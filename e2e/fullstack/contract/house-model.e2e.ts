// e2e-contract: STK-003 fp=0c27d51cd030
// e2e-contract: STK-004 fp=67ca6bef5c19
// e2e-contract: ROOF-001 fp=2540c1d5a588
// e2e-contract: M3D-006 fp=d4acd339e5e1
// e2e-contract: M3D-007 fp=a4b997e684ef
// e2e-contract: EXP-018 fp=c7dec747e7d6
//
// J-HOUSE-MODEL on the drawing-set stack (profile B: DRAWING_SET_ENABLED=true, real ML; `--grep @fs-b --workers=1`).
// Every test builds its own house from E2E_SET_HOUSE (`confirmedHouse`): 3 plan figures → 3 new floors with explicit
// storey heights, confirmed, processed, walls approved and scale set by a person (#35), roof from the assembly cycle.
// Rejected CRs keep their steps strict and are expected red until the app changes: M3D-006.AC2 and AC6 (CR-014),
// M3D-007.AC1, AC2 and AC4 (CR-015).
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';

import type { APIRequestContext, Locator, Page, TestInfo } from '@playwright/test';

import { ROUTES } from '@/routes/paths';

import { layerPathOf } from '../../../qa/tests/support/layerSeed';
import { createProject, listFloors } from '../../../qa/tests/support/phase03Seed';
import { dismissTour } from '../../fixtures/tour';
import { AUTOSAVE_TIMEOUT_MS, PASCAL_RENDER_TIMEOUT_MS } from '../env';
import {
  expect,
  needsEnvFile,
  requireDrawingSets,
  requireEnvFile,
  serverFault,
  test,
  uniqueSlug,
  type Downloads,
  type Projects,
  type SavedDownload,
} from './fixtures';
import {
  ASSEMBLY_TIMEOUT_MS,
  BUILD_TIMEOUT_MS,
  READ_TIMEOUT_MS,
  ROOF_APPROVED,
  ROOF_NEEDS_REVIEW,
  confirmSet,
  figureCards,
  houseBlock,
  openEditor,
  readSet,
  resolveConflictsAndWarnings,
  selectRoof,
  waitForAllFloorsProcessed,
  waitForRoof,
  type WireRoof,
} from './house';
import { approveAll, type Json } from './seed';

const HOUSE_TIMEOUT_MS = READ_TIMEOUT_MS + BUILD_TIMEOUT_MS + ASSEMBLY_TIMEOUT_MS + 600_000;
/** Explicit storey height typed for every floor in set review (odd on purpose, so the machine proposal differs). */
const HEIGHT_MM = 3_170;
const ROOF_TODO = /^Mái do máy dựng chưa được duyệt/u;
const FLOOR_SAVE_PATH = /^\/api\/projects\/[^/]+\/floors\/[^/]+\/spatial$/u;

interface HouseFloor {
  readonly id: string;
  readonly name: string;
}
interface House {
  readonly projectId: string;
  /** Bottom to top (stack order). */
  readonly floors: readonly HouseFloor[];
  readonly roof: WireRoof | null;
}

const esc = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');
/** Floor table elevation as written on screen: metres with 3 decimals and '.' grouping (3170 → "+3.170", 0 → "±0.000"). */
const elevationText = (mm: number): string => {
  if (mm === 0) return '±0.000';
  const abs = Math.abs(mm);
  const body =
    abs < 1000 ? `0.${String(abs).padStart(3, '0')}` : new Intl.NumberFormat('de-DE').format(abs);
  return `${mm > 0 ? '+' : '−'}${body}`;
};
const mmOfElevation = (text: string): number => {
  const value = Number(text.replace(/[^\d]/gu, ''));
  return text.startsWith('−') ? -value : value;
};
const floorRow = (page: Page, name: string) =>
  page.getByRole('row', { name: new RegExp(`^${esc(name)}, cao độ `, 'u') });
const historyRows = (page: Page) =>
  page
    .getByRole('region', { name: 'Tệp đã xuất' })
    .getByRole('row')
    .filter({ has: page.getByRole('cell') });
const areaTable = (page: Page) => page.getByRole('region', { name: 'Bảng diện tích phòng' });
const areaRowButtons = (scope: Locator) =>
  scope.getByRole('button', { name: /^Xem cách tính và khuôn hình vào phòng /u });
const areaOfName = (name: string): number =>
  Number((/, (\d+(?:,\d+)?) m²$/u.exec(name)?.[1] ?? 'NaN').replace(',', '.'));

/** Elevation (mm) of `name` read from its floor-table row. */
async function elevationOf(page: Page, name: string): Promise<number> {
  const label = (await floorRow(page, name).getAttribute('aria-label')) ?? '';
  return mmOfElevation(/, cao độ ([^,]+), cao /u.exec(label)?.[1] ?? '');
}

/** "N tường, M phòng, <area>" of a floor-table row. */
async function summaryOf(page: Page, name: string): Promise<{ rooms: number; area: string }> {
  const text = (await floorRow(page, name).textContent()) ?? '';
  const match = /(\d+) tường, (\d+) phòng, ([^\n]*?m²)/u.exec(text);
  if (match === null)
    throw new Error(`floor table row of ${name} has no "N tường, M phòng, diện tích": "${text}"`);
  return { rooms: Number(match[2]), area: match[3]!.replace(/^≈\s*/u, '') };
}

/** A person approves every wall/opening/room/furniture item and confirms the current scale (#35, `scale_source` human). */
async function approveFloor(
  api: APIRequestContext,
  projectId: string,
  floorId: string,
): Promise<void> {
  const path = layerPathOf(projectId, floorId);
  for (let attempt = 0; ; attempt += 1) {
    const read = await api.get(path);
    expect(read.status(), `setup: GET ${path}`).toBe(200);
    const doc = (await read.json()) as {
      revision: number;
      layer: Json;
      level: { scaleMillimetresPerPixel?: number };
    };
    const put = await api.put(path, {
      data: {
        baseVersion: doc.revision,
        body: {
          layer: approveAll(doc.layer),
          scaleMillimetresPerPixel: doc.level.scaleMillimetresPerPixel ?? 1,
        },
      },
    });
    // The assembly task may write the roof in between: re-read once more on a revision conflict.
    if (put.status() === 409 && attempt < 3) continue;
    expect(
      put.status(),
      `setup: PUT ${path} (approve + confirm scale): ${(await put.text()).slice(0, 300)}`,
    ).toBe(200);
    return;
  }
}

/**
 * Own house from E2E_SET_HOUSE: plan figures typed 'Mặt bằng' and given new floors `H<k> <hex>`, every storey height
 * typed as {@link HEIGHT_MM}, conflicts/warnings resolved, confirmed, processed, approved. Waits for the roof when asked.
 */
async function confirmedHouse(
  page: Page,
  api: APIRequestContext,
  projects: Projects,
  testInfo: TestInfo,
  scenarioId: string,
  withRoof: boolean,
): Promise<House> {
  const file = requireEnvFile('E2E_SET_HOUSE');
  const { projectId } = await createProject(api, uniqueSlug(testInfo, scenarioId), 0);
  projects.track(projectId);
  await requireDrawingSets(api, projectId);
  await readSet(page, projectId, [file]);

  const hex = randomUUID().slice(0, 6);
  const names: string[] = [];
  for (const card of await figureCards(page).all()) {
    const target = card.getByLabel('Tầng của hình này');
    if ((await target.count()) === 0) continue;
    const name = `H${String(names.length + 1)} ${hex}`;
    await card.getByLabel('Loại hình').selectOption({ label: 'Mặt bằng' });
    await target.selectOption({ label: 'Tạo tầng mới' });
    await card.getByLabel('Tên tầng mới').fill(name);
    names.push(name);
  }
  expect(
    names,
    'setup: E2E_SET_HOUSE yields exactly 3 plan figures (fixture drift otherwise)',
  ).toHaveLength(3);
  for (const name of names) {
    await houseBlock(page)
      .getByRole('button', { name: `Sửa chiều cao của ${name}`, exact: true })
      .click();
    const input = houseBlock(page).getByLabel(`Chiều cao của ${name} (mm)`);
    await input.fill(String(HEIGHT_MM));
    await input.press('Enter');
  }
  await resolveConflictsAndWarnings(page);
  await confirmSet(page);
  await waitForAllFloorsProcessed(page, projectId);

  const floors = (await listFloors(api, projectId)).filter((floor) => names.includes(floor.name));
  expect(floors.map((floor) => floor.name).sort(), 'setup: the 3 new floors exist').toEqual(
    [...names].sort(),
  );
  for (const floor of floors) await approveFloor(api, projectId, floor.id);
  const roof = withRoof ? await waitForRoof(api, projectId) : null;
  return { projectId, floors: floors.map(({ id, name }) => ({ id, name })), roof };
}

/** Export Panel: tick every floor, .json, 'Xuất .json'; the unreviewed-objects question (not under test) gets 'Vẫn xuất'. */
async function exportSpatialJson(
  page: Page,
  projectId: string,
  downloads: Downloads,
): Promise<SavedDownload> {
  await page.goto(ROUTES.project.export(projectId));
  await dismissTour(page);
  for (const box of await page.getByRole('region', { name: 'Phạm vi' }).getByRole('checkbox').all())
    await box.check();
  await page
    .getByRole('radiogroup', { name: 'Định dạng xuất' })
    .getByRole('radio', { name: /\(\.json\)/u })
    .check();
  const index = downloads.count;
  await page.getByRole('button', { name: 'Xuất .json', exact: true }).click();
  const confirm = page.getByRole('alertdialog', { name: 'Xác nhận xuất' });
  await expect
    .poll(async () => downloads.count > index || (await confirm.isVisible()), {
      message: 'setup: export started or asked once',
    })
    .toBe(true);
  if (await confirm.isVisible())
    await confirm.getByRole('button', { name: 'Vẫn xuất', exact: true }).click();
  return downloads.saved(index);
}

interface ExportedGraph {
  levels: ({ id: string; name: string } & Record<string, unknown>)[];
  rooms: { levelId: string; name: string; areaM2: number }[];
}
const readGraph = (file: SavedDownload): ExportedGraph =>
  JSON.parse(readFileSync(file.path, 'utf8')) as ExportedGraph;

/** Opens the floor table and returns the proposal 'Nhận' button for the height of `lower` (precondition of STK-003/004). */
async function heightProposal(page: Page, house: House) {
  const lower = house.floors[0]!;
  await page.goto(ROUTES.project.floors(house.projectId));
  await dismissTour(page);
  await expect(page.getByText('Đề xuất của máy cho cả nhà')).toBeVisible();
  const accept = page.getByRole('button', {
    name: new RegExp(`^Nhận chiều cao đề xuất cho ${esc(lower.name)}: `, 'u'),
  });
  await expect(
    accept,
    `setup: the machine proposes a height for ${lower.name} other than ${String(HEIGHT_MM)} mm (fixture drift otherwise)`,
  ).toBeVisible();
  return accept;
}

test.describe('House model @J-HOUSE-MODEL', () => {
  test.describe.configure({ timeout: HOUSE_TIMEOUT_MS });

  test(
    'STK-003 accepting a floor-table proposal updates the stack and lists the moved floors',
    { tag: ['@STK-003', '@fs-b'], annotation: needsEnvFile('E2E_SET_HOUSE') },
    async ({ adminPage: page, api, projects }, testInfo) => {
      const house = await confirmedHouse(page, api, projects, testInfo, 'STK-003', false);
      const [lower, ...above] = house.floors;
      const recorded = new Map<string, number>();
      let delta = 0;

      await test.step("precondition: no floor uses 'Ghi đè'; record every elevation and H0 → H1 of the lowest floor", async () => {
        const accept = await heightProposal(page, house);
        await expect(page.getByText('Ghi đè', { exact: true })).toHaveCount(0);
        for (const floor of house.floors)
          recorded.set(floor.name, await elevationOf(page, floor.name));
        const proposed = Number(
          /: ([\d.]+) mm$/u
            .exec((await accept.getAttribute('aria-label')) ?? '')?.[1]
            ?.replace(/\./gu, '') ?? 'NaN',
        );
        delta = proposed - HEIGHT_MM;
        expect(delta, 'H1 differs from H0').not.toBe(0);
      });

      await test.step("STK-003.AC1: before 'Nhận' the floor table shows the recorded values", async () => {
        for (const floor of house.floors) {
          await expect(floorRow(page, floor.name)).toHaveAccessibleName(
            new RegExp(
              `^${esc(floor.name)}, cao độ ${esc(elevationText(recorded.get(floor.name)!))}, `,
              'u',
            ),
          );
        }
      });

      await test.step(`STK-003.AC2: after 'Nhận' the 'Đã nhận …' message lists exactly the floors above ${lower!.name}`, async () => {
        await page
          .getByRole('button', {
            name: new RegExp(`^Nhận chiều cao đề xuất cho ${esc(lower!.name)}: `, 'u'),
          })
          .click();
        await expect(page.getByText(/^Đã nhận /u)).toHaveText(
          new RegExp(
            `^Đã nhận chiều cao ${esc(lower!.name)}: .*\\. Cao độ ${esc(above.map((floor) => floor.name).join(', '))} dời `,
            'u',
          ),
        );
      });

      await test.step(`STK-003.AC3: after reload every floor above moved by H1 − H0, ${lower!.name} and below kept`, async () => {
        await page.reload();
        await expect(floorRow(page, lower!.name)).toHaveAccessibleName(
          new RegExp(`, cao độ ${esc(elevationText(recorded.get(lower!.name)!))}, `, 'u'),
        );
        for (const floor of above) {
          await expect(floorRow(page, floor.name)).toHaveAccessibleName(
            new RegExp(
              `^${esc(floor.name)}, cao độ ${esc(elevationText(recorded.get(floor.name)! + delta))}, `,
              'u',
            ),
          );
        }
      });
    },
  );

  test(
    'STK-004 a proposal that could not be saved is never reported as accepted',
    { tag: ['@STK-004', '@fs-b'], annotation: needsEnvFile('E2E_SET_HOUSE') },
    async ({ adminPage: page, api, projects }, testInfo) => {
      const house = await confirmedHouse(page, api, projects, testInfo, 'STK-004', false);
      const recorded = new Map<string, string>();
      let removeFault: () => Promise<void> = async () => undefined;

      await test.step('precondition: record every floor-table value; saving floor changes is made to fail', async () => {
        const accept = await heightProposal(page, house);
        for (const floor of house.floors)
          recorded.set(
            floor.name,
            (await floorRow(page, floor.name).getAttribute('aria-label')) ?? '',
          );
        removeFault = await serverFault(page, 'PATCH', FLOOR_SAVE_PATH);
        await accept.click();
      });

      await test.step("STK-004.AC1: 'Đã đổi trên màn hình nhưng chưa lưu được lên máy chủ' or 'Chưa nhận được …' is shown, no 'Đã nhận …'", async () => {
        await expect(
          page.getByText(/^(Đã đổi trên màn hình nhưng chưa lưu được lên máy chủ|Chưa nhận được)/u),
        ).toBeVisible();
        await expect(page.getByText(/^Đã nhận /u)).toHaveCount(0);
        await removeFault();
      });

      await test.step('STK-004.AC2: after reload the floor table shows the original values', async () => {
        await page.reload();
        for (const floor of house.floors) {
          const [, elevation, height] =
            /, cao độ ([^,]+), cao ([^,]+),/u.exec(recorded.get(floor.name)!) ?? [];
          await expect(floorRow(page, floor.name)).toHaveAccessibleName(
            new RegExp(
              `^${esc(floor.name)}, cao độ ${esc(elevation ?? '?')}, cao ${esc(height ?? '?')},`,
              'u',
            ),
          );
        }
      });
    },
  );

  test(
    'ROOF-001 the machine roof must be reviewed before the floor is ready, and the review sticks',
    { tag: ['@ROOF-001', '@fs-b'], annotation: needsEnvFile('E2E_SET_HOUSE') },
    async ({ adminPage: page, api, projects }, testInfo) => {
      const house = await confirmedHouse(page, api, projects, testInfo, 'ROOF-001', true);
      const roof = house.roof!;

      await test.step(`ROOF-001.AC1: before review the roof shows '${ROOF_NEEDS_REVIEW}' and processing lists the roof to-do`, async () => {
        await page.goto(ROUTES.project.pipeline(house.projectId));
        await expect(page.getByText(ROOF_TODO)).toBeVisible();
        await expect(page.getByRole('region', { name: 'Sẵn sàng duyệt tầng' })).toHaveCount(0);
        await openEditor(page, house.projectId);
        await selectRoof(page, roof, ROOF_NEEDS_REVIEW);
        await expect(page.getByRole('status').filter({ hasText: ROOF_NEEDS_REVIEW })).toBeVisible();
      });

      await test.step(`ROOF-001.AC2: after 'Duyệt mái' the card shows '${ROOF_APPROVED}'`, async () => {
        await page.getByRole('button', { name: 'Duyệt mái', exact: true }).click();
        await expect(page.getByRole('status').filter({ hasText: ROOF_APPROVED })).toBeVisible();
        await expect(page.getByRole('status').filter({ hasText: /^Đã lưu/u })).toBeVisible({
          timeout: AUTOSAVE_TIMEOUT_MS,
        });
      });

      await test.step(`ROOF-001.AC3: after reload '${ROOF_APPROVED}' remains and processing has no roof to-do`, async () => {
        await openEditor(page, house.projectId);
        await selectRoof(page, roof, ROOF_APPROVED);
        await expect(page.getByRole('status').filter({ hasText: ROOF_APPROVED })).toBeVisible();
        await expect(page.getByRole('button', { name: 'Duyệt mái', exact: true })).toHaveCount(0);
        await page.goto(ROUTES.project.pipeline(house.projectId));
        await expect(page.getByText(/^Đã (?:xử lý )?xong (\d+)\/\1 tầng/u)).toBeVisible();
        await expect(page.getByText(ROOF_TODO)).toHaveCount(0);
      });
    },
  );

  test(
    'M3D-006 the 3D model shows every floor stacked at its elevation with the roof on top',
    { tag: ['@M3D-006', '@fs-b'], annotation: needsEnvFile('E2E_SET_HOUSE') },
    async ({ adminPage: page, api, projects }, testInfo) => {
      const house = await confirmedHouse(page, api, projects, testInfo, 'M3D-006', true);
      const roof = house.roof!;
      const top = house.floors[house.floors.length - 1]!;
      const topDown = [...house.floors].reverse().map((floor) => floor.name);
      const elevation = new Map<string, number>();
      const levelButtons = page.getByRole('button', {
        name: new RegExp(`^(${topDown.map(esc).join('|')})$`, 'u'),
      });

      await test.step('precondition: record the accepted elevations from the floor table', async () => {
        await page.goto(ROUTES.project.floors(house.projectId));
        await dismissTour(page);
        for (const floor of house.floors) {
          await expect(floorRow(page, floor.name)).toBeVisible();
          elevation.set(floor.name, await elevationOf(page, floor.name));
        }
      });

      await test.step('M3D-006.AC1: the 3D floor selector lists exactly the 3 floors, in elevation order', async () => {
        await openEditor(page, house.projectId);
        await expect(page.getByRole('button', { name: /^Reorder /u })).toHaveCount(3);
        await expect(levelButtons).toHaveText(topDown);
      });

      await test.step('M3D-006.AC3: a roof is shown above the top floor, selectable, with its review state', async () => {
        expect(roof.levelId, `the roof sits on the top floor ${top.name}`).toBe(top.id);
        await selectRoof(page, roof, ROOF_NEEDS_REVIEW);
        await expect(page.getByRole('status').filter({ hasText: ROOF_NEEDS_REVIEW })).toBeVisible();
      });

      await test.step('M3D-006.AC4: after reload the same floors and roof are shown', async () => {
        await page.reload();
        await openEditor(page, house.projectId);
        await expect(page.getByRole('button', { name: /^Reorder /u })).toHaveCount(3);
        await expect(levelButtons).toHaveText(topDown);
        await selectRoof(page, roof, ROOF_NEEDS_REVIEW);
        await expect(page.getByRole('status').filter({ hasText: ROOF_NEEDS_REVIEW })).toBeVisible();
      });

      await test.step('M3D-006.AC5: side orthographic view with floors stacked matches the approved baseline', async () => {
        await page.keyboard.press('Escape');
        await page.getByRole('button', { name: /^Cách xem tầng, đang chọn: /u }).click();
        await page.getByRole('menuitem', { name: 'Tầng: chồng' }).click();
        await page.getByLabel('Xem — phong cách, ánh sáng, chất lượng hình, hiển thị').click();
        await page
          .getByRole('button', { name: 'Cài đặt hiển thị: lưới, bóng, đơn vị, kết xuất' })
          .click();
        await page.getByRole('menuitem', { name: /^Kết xuất/u }).click();
        await page.getByRole('menuitem', { name: /^Phẳng/u }).click();
        await page.keyboard.press('Escape');
        // Side view, orthographic projection (probe pose; the page has no named side-view control).
        await page.evaluate(() =>
          (
            window as unknown as {
              __pascalProbe?: { setCamera(p: number[], t: number[], f: 'top-ortho'): void };
            }
          ).__pascalProbe!.setCamera([30, 5, 4], [0, 5, 4], 'top-ortho'),
        );
        await expect(page).toHaveScreenshot('M3D-006-side-ortho.png', {
          maxDiffPixelRatio: 0.01,
          animations: 'disabled',
          timeout: PASCAL_RENDER_TIMEOUT_MS,
        });
      });

      await test.step("M3D-006.AC2: each floor's elevation shown in 3D equals the floor table value", async () => {
        // CR-014 rejected: Pascal shows no per-floor elevation today — expected red (app-bug candidate).
        for (const floor of house.floors) {
          await expect(
            page.getByText(
              new RegExp(
                `${esc(floor.name)}.*${esc(elevationText(elevation.get(floor.name)!))}`,
                'u',
              ),
            ),
          ).toBeVisible();
        }
      });

      await test.step("M3D-006.AC6: on the measure screen ('Độ tách' locked) floor k → k+1 measures floor k's height", async () => {
        // CR-014 rejected: the real-elevation measure screen with 'Độ tách' is not routed today — expected red (app-bug candidate).
        await page.goto(`${ROUTES.project.measure(house.projectId)}?probe=1`);
        // Screen precondition only — 'Độ tách' locked proves nothing about the heights.
        await expect(page.getByRole('slider', { name: 'Độ tách' })).toBeDisabled({
          timeout: PASCAL_RENDER_TIMEOUT_MS,
        });
        // AUD-017: no reliable floor k → k+1 measurement exists to drive: the measure screen is not routed (CR-014), the
        // probe exposes no level elevations or slab points, and the fixture records no per-floor height. Until one
        // exists, this AC fails as NOT VERIFIED instead of passing without a measurement.
        testInfo.annotations.push({
          type: 'M3D-006.AC6 not verified',
          description: 'no floor-to-floor measurement path on the measure screen (CR-014)',
        });
        throw new Error(
          'M3D-006.AC6 NOT VERIFIED: no floor k → k+1 height measurement can be taken on the measure screen yet',
        );
      });
    },
  );

  test(
    'M3D-007 floor, room and area numbers agree across floor table, 3D and export for the whole house',
    { tag: ['@M3D-007', '@fs-b'], annotation: needsEnvFile('E2E_SET_HOUSE') },
    async ({ adminPage: page, api, projects, downloads }, testInfo) => {
      const house = await confirmedHouse(page, api, projects, testInfo, 'M3D-007', true);
      const summary = new Map<string, { rooms: number; area: string }>();

      await test.step("precondition: read each floor's 'N tường, M phòng, diện tích' in the floor table", async () => {
        await page.goto(ROUTES.project.floors(house.projectId));
        await dismissTour(page);
        for (const floor of house.floors) {
          await expect(floorRow(page, floor.name)).toContainText(/\d+ tường, \d+ phòng, /u);
          summary.set(floor.name, await summaryOf(page, floor.name));
        }
      });

      await test.step('M3D-007.AC3: the exported .json gives the same room count per floor', async () => {
        const graph = readGraph(await exportSpatialJson(page, house.projectId, downloads));
        const perFloor = house.floors.map(
          (floor) => graph.rooms.filter((room) => room.levelId === floor.id).length,
        );
        expect(perFloor).toEqual(house.floors.map((floor) => summary.get(floor.name)!.rooms));
      });

      await test.step('M3D-007.AC1: per floor, room count and floor area in the floor table equal the 3D area table', async () => {
        // CR-015 rejected: the routed 3D page has no area table today — expected red (app-bug candidate).
        await openEditor(page, house.projectId);
        for (const floor of house.floors) {
          const group = areaTable(page).getByRole('region', { name: floor.name });
          await expect(areaRowButtons(group)).toHaveCount(summary.get(floor.name)!.rooms);
          await expect(group).toContainText(summary.get(floor.name)!.area);
        }
      });

      await test.step("M3D-007.AC2: the 'Toàn nhà' total equals the sum of the listed rooms, and N equals the room rows", async () => {
        // CR-015 rejected — expected red (app-bug candidate).
        const whole = areaTable(page).getByText(/^Toàn nhà/u);
        await expect(whole).toBeVisible();
        const names = await areaRowButtons(areaTable(page)).evaluateAll((buttons) =>
          buttons.map((button) => button.getAttribute('aria-label') ?? ''),
        );
        const text = (await whole.textContent()) ?? '';
        const n = Number(/(\d+)\s*phòng/u.exec(text)?.[1] ?? 'NaN');
        const total = Number((/(\d+(?:,\d+)?)\s*m²/u.exec(text)?.[1] ?? 'NaN').replace(',', '.'));
        expect(n).toBe(names.length);
        expect(total).toBeCloseTo(
          names.reduce((sum, name) => sum + areaOfName(name), 0),
          1,
        );
      });

      await test.step("M3D-007.AC4: the 'Toàn nhà' room count equals the sum of the floor-table room counts", async () => {
        // CR-015 rejected — expected red (app-bug candidate).
        const sum = house.floors.reduce(
          (total, floor) => total + summary.get(floor.name)!.rooms,
          0,
        );
        await expect(areaTable(page).getByText(/^Toàn nhà/u)).toContainText(
          new RegExp(`\\b${String(sum)}\\s*phòng`, 'u'),
        );
      });
    },
  );

  test(
    'EXP-018 exporting the house includes every floor',
    { tag: ['@EXP-018', '@fs-b'], annotation: needsEnvFile('E2E_SET_HOUSE') },
    async ({ adminPage: page, api, projects, downloads }, testInfo) => {
      const house = await confirmedHouse(page, api, projects, testInfo, 'EXP-018', true);
      let floorCount = 0;
      let rowsBefore = 0;
      let file: SavedDownload | undefined;

      await test.step('precondition: /data shows the floor count', async () => {
        await page.goto(ROUTES.project.data(house.projectId));
        const counts = page.getByText(/^\d+ tầng · /u);
        await expect(counts).toBeVisible();
        floorCount = Number(/^(\d+) tầng/u.exec((await counts.textContent()) ?? '')?.[1]);
        await page.goto(ROUTES.project.export(house.projectId));
        await dismissTour(page);
        rowsBefore = await historyRows(page).count();
      });

      await test.step("EXP-018.AC1: 'Tệp đã xuất' gains exactly one row and a .json file is obtained", async () => {
        file = await exportSpatialJson(page, house.projectId, downloads);
        expect(file.name).toMatch(/\.json$/u);
        await expect(historyRows(page)).toHaveCount(rowsBefore + 1);
      });

      await test.step('EXP-018.AC2: every floor-table name appears once in the .json; the floor count equals /data', async () => {
        const graph = readGraph(file!);
        expect(
          house.floors.map(
            (floor) => graph.levels.filter((level) => level.name === floor.name).length,
          ),
        ).toEqual(house.floors.map(() => 1));
        expect(graph.levels).toHaveLength(floorCount);
      });

      await test.step('EXP-018.AC3: each floor in the file carries its scale status', async () => {
        const { levels } = readGraph(file!);
        expect(levels.map((level) => typeof level.isTrusted)).toEqual(levels.map(() => 'boolean'));
      });
    },
  );
});
