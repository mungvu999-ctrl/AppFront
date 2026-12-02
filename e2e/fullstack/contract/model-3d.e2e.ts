// e2e-contract: M3D-001 fp=c976ee54e2f4
// e2e-contract: M3D-002 fp=45419dd336be
// e2e-contract: M3D-003 fp=5517a2c4b8ca
// e2e-contract: M3D-005 fp=55360dc5334d
//
// J-3D-MODEL on the fake-ML stack (profile A, `--grep @fs-a`). The Pascal canvas has no accessible objects, so a
// furniture item is selected by a real mouse click at the probe's screen point (`?probe=1`), falling back to the probe's
// `select` with a `select-fallback` annotation (convention of `houseset.fullstack.ts`). Rejected CRs keep their steps
// strict and are expected red until the app changes: M3D-001.AC1 (CR-012), M3D-003.AC1 (CR-013).
import { readFileSync } from 'node:fs';

import type { APIRequestContext, Page } from '@playwright/test';

import { ROUTES } from '@/routes/paths';

import { layerPathOf } from '../../../qa/tests/support/layerSeed';
import { dismissTour } from '../../fixtures/tour';
import { AUTOSAVE_TIMEOUT_MS, PASCAL_RENDER_TIMEOUT_MS, readBaseUrl } from '../env';
import {
  HOLD,
  expect,
  holdsFor,
  signInThroughForm,
  test,
  uniqueSlug,
  type Downloads,
  type SavedDownload,
} from './fixtures';
import { probeCount, waitForPage } from './house';
import { approveAll, qcProject } from './seed';

interface ProbeItem {
  id: string;
  rotation?: number[];
}
interface ItemProbe {
  ready(): boolean;
  counts(): Record<string, number>;
  items(): ProbeItem[];
  node(id: string): unknown;
  select(id: string): void;
  screenOf(id: string): Promise<{ x: number; y: number } | null>;
}
interface ProbeWindow {
  __pascalProbe?: ItemProbe;
}

// `HOLD` is declared `as const` (readonly intervals) in fixtures.ts; expect.poll wants a mutable array.
const hold = { timeout: HOLD.timeout, intervals: [...HOLD.intervals] };
const OFFLINE_TEXTS =
  /^(Ngoại tuyến — sẽ lưu khi có mạng|Mất mạng — chưa gửi được|Đang ngoại tuyến, sẽ lưu khi có mạng\.)/u;
const savedChip = (page: Page) => page.getByRole('status').filter({ hasText: /^Đã lưu/u });
const itemCard = (page: Page) => page.getByRole('region', { name: /^Thao tác nhanh: /u });
const esc = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');

/** Opens `/projects/<id>/3d` (it hands over to the Pascal page) and waits until the scene has walls and items. */
async function open3d(page: Page, projectId: string): Promise<void> {
  await page.goto(`${ROUTES.project.viewer(projectId)}?probe=1`);
  await waitForPage(
    page,
    () => {
      const probe = (window as unknown as ProbeWindow).__pascalProbe;
      return (
        probe?.ready() === true && (probe.counts()['wall'] ?? 0) > 0 && probe.items().length > 0
      );
    },
    'setup: the 3D scene is ready with walls and items',
  );
  await dismissTour(page, { waitMs: 3_000 });
}

/** Pascal node id of the seeded furniture item (its id carries the wire id from N16). */
async function seededItemId(
  page: Page,
  api: APIRequestContext,
  projectId: string,
  floorId: string,
): Promise<string> {
  const read = await api.get(layerPathOf(projectId, floorId));
  expect(read.status(), 'setup: N16 of the seeded floor').toBe(200);
  const wireId = String(
    ((await read.json()) as { layer: { furniture: { id: string }[] } }).layer.furniture[0]?.id,
  );
  const ids = await page.evaluate(() =>
    (window as unknown as ProbeWindow).__pascalProbe!.items().map((item) => item.id),
  );
  const id = ids.find((candidate) => candidate.includes(wireId));
  expect(id, `setup: the 3D scene shows the seeded furniture ${wireId}`).toBeDefined();
  return id!;
}

const rotationOf = (page: Page, id: string): Promise<number> =>
  page.evaluate(
    (itemId) =>
      (window as unknown as ProbeWindow).__pascalProbe?.items().find((item) => item.id === itemId)
        ?.rotation?.[1] ?? Number.NaN,
    id,
  );

/**
 * Smallest difference between two angles in radians, in [0, π]: the same orientation read back as −3π/2 instead of π/2
 * (the scene stores the yaw unwrapped after a reload) is a gap of 0 (HEAL: M3D-001/002 AC3).
 */
const angleGap = (a: number, b: number): number =>
  Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

/** Selects the item with a real click; the probe selects it when the click misses (annotated). */
async function selectItem(page: Page, id: string): Promise<void> {
  // The page adds machine furniture ('AI thêm') that can sit under the seeded item's screen point: a click that opens
  // another item's card is a miss too (HEAL: M3D-002 flake). The card is named after the node ('Thao tác nhanh: <name>'),
  // so it identifies the seeded item only when no other item shares its name; otherwise the probe selects it.
  const { name, unique } = await page.evaluate((itemId) => {
    const probe = (window as unknown as ProbeWindow).__pascalProbe!;
    const nameOf = (nodeId: string): string =>
      (probe.node(nodeId) as { name?: string } | null)?.name ?? '';
    const own = nameOf(itemId);
    return {
      name: own,
      unique:
        own !== '' && !probe.items().some((item) => item.id !== itemId && nameOf(item.id) === own),
    };
  }, id);
  const ownCard = page.getByRole('region', { name: `Thao tác nhanh: ${name}`, exact: true });
  const at = await page.evaluate(
    (itemId) => (window as unknown as ProbeWindow).__pascalProbe!.screenOf(itemId),
    id,
  );
  if (at !== null && unique) await page.mouse.click(at.x, at.y);
  const hit =
    at !== null &&
    unique &&
    (await ownCard.waitFor({ state: 'visible', timeout: 5_000 }).then(
      () => true,
      () => false,
    ));
  if (!hit) {
    test.info().annotations.push({ type: 'select-fallback', description: id });
    await page.evaluate(
      (itemId) => (window as unknown as ProbeWindow).__pascalProbe!.select(itemId),
      id,
    );
  }
  await expect(itemCard(page), 'setup: the item card opens for the selected item').toBeVisible();
  if (name !== '')
    await expect(itemCard(page), 'setup: the card belongs to the seeded item').toHaveAccessibleName(
      `Thao tác nhanh: ${name}`,
    );
}

/** Export Panel: .json, press 'Xuất .json'; the unreviewed-objects question (not under test here) is answered 'Vẫn xuất'. */
async function exportSpatialJson(
  page: Page,
  projectId: string,
  downloads: Downloads,
): Promise<SavedDownload> {
  await page.goto(ROUTES.project.export(projectId));
  await dismissTour(page);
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

/** "16,0 m²" → 16; number of decimals of the UI text is the precision used to compare. */
const areaOf = (text: string): { value: number; decimals: number } => {
  const match = /(\d+(?:[.,]\d+)?)\s*m²/u.exec(text);
  if (match === null) throw new Error(`no area in "${text}"`);
  const raw = match[1]!.replace(',', '.');
  return {
    value: Number(raw),
    decimals: raw.includes('.') ? raw.length - raw.indexOf('.') - 1 : 0,
  };
};

test.describe('3D model @J-3D-MODEL', () => {
  test.describe.configure({ timeout: 600_000 });

  test(
    'M3D-001 an edit in the 3D editor survives reload',
    { tag: ['@M3D-001', '@fs-a'] },
    async ({ adminPage: page, api, layerApi, projects }, testInfo) => {
      const [floor] = await qcProject(layerApi, projects, uniqueSlug(testInfo, 'M3D-001'), {
        layer: approveAll,
        scale: true,
      });
      let itemId = '';
      let before = 0;
      let after = 0;

      await test.step('precondition: the 3D scene shows the seeded floor and its furniture item', async () => {
        await open3d(page, floor!.projectId);
        itemId = await seededItemId(page, api, floor!.projectId, floor!.floorId);
        await expect
          .poll(() => probeCount(page, 'wall'), { message: 'all 10 seeded walls are in the scene' })
          .toBe(10);
        before = await rotationOf(page, itemId);
      });

      await test.step('rotate the furniture item a quarter turn', async () => {
        await selectItem(page, itemId);
        await itemCard(page).getByRole('button', { name: 'Xoay 90°', exact: true }).click();
        await expect.poll(() => rotationOf(page, itemId)).not.toBeCloseTo(before, 3);
        after = await rotationOf(page, itemId);
      });

      await test.step("M3D-001.AC2: the save indicator reaches 'Đã lưu'", async () => {
        await expect(savedChip(page)).toBeVisible({ timeout: AUTOSAVE_TIMEOUT_MS });
      });

      await test.step('M3D-001.AC3: after reload the item keeps its new rotation', async () => {
        await page.reload();
        await open3d(page, floor!.projectId);
        await expect
          .poll(async () => angleGap(await rotationOf(page, itemId), after))
          .toBeCloseTo(0, 3);
      });

      await test.step("M3D-001.AC1: the 3D view 'Khung nhìn mô hình' renders the building (not blank)", async () => {
        // CR-012 rejected: the routed Pascal page carries no such name today — expected red (app-bug candidate).
        const view = page
          .getByRole('img', { name: 'Khung nhìn mô hình' })
          .or(page.getByRole('region', { name: 'Khung nhìn mô hình' }));
        await expect(view).toBeVisible();
        await expect.poll(() => probeCount(page, 'wall')).toBe(10);
      });
    },
  );

  test(
    'M3D-002 offline edits in 3D are not reported as saved and sync on reconnect',
    { tag: ['@M3D-002', '@fs-a'] },
    async ({ adminPage: page, api, layerApi, projects }, testInfo) => {
      const [floor] = await qcProject(layerApi, projects, uniqueSlug(testInfo, 'M3D-002'), {
        layer: approveAll,
        scale: true,
      });
      let itemId = '';
      let after = 0;

      await test.step('precondition: 3D editor open with the seeded item selected', async () => {
        await open3d(page, floor!.projectId);
        itemId = await seededItemId(page, api, floor!.projectId, floor!.floorId);
        await selectItem(page, itemId);
        await expect(savedChip(page)).toHaveCount(0);
      });

      await test.step('go offline and rotate the item', async () => {
        const before = await rotationOf(page, itemId);
        await page.context().setOffline(true);
        await itemCard(page).getByRole('button', { name: 'Xoay 90°', exact: true }).click();
        await expect.poll(() => rotationOf(page, itemId)).not.toBeCloseTo(before, 3);
        after = await rotationOf(page, itemId);
      });

      await test.step("M3D-002.AC1: offline the indicator shows an offline state and never 'Đã lưu'", async () => {
        await expect(page.getByRole('status').filter({ hasText: OFFLINE_TEXTS })).toBeVisible({
          timeout: AUTOSAVE_TIMEOUT_MS,
        });
        await expect
          .poll(
            holdsFor(async () => (await savedChip(page).count()) === 0),
            hold,
          )
          .toBe('held');
      });

      await test.step("M3D-002.AC2: after reconnecting the indicator reaches 'Đã lưu' or 'Đã đồng bộ xong.'", async () => {
        await page.context().setOffline(false);
        await expect(
          page.getByRole('status').filter({ hasText: /^(Đã lưu|Đã đồng bộ xong\.)/u }),
        ).toBeVisible({
          timeout: AUTOSAVE_TIMEOUT_MS * 2,
        });
      });

      await test.step('M3D-002.AC3: after reload the edit is present', async () => {
        await page.reload();
        await open3d(page, floor!.projectId);
        await expect
          .poll(async () => angleGap(await rotationOf(page, itemId), after))
          .toBeCloseTo(0, 3);
      });
    },
  );

  test(
    "M3D-003 a room's area is the same on every screen and in the export",
    { tag: ['@M3D-003', '@fs-a'] },
    async ({ adminPage: page, layerApi, projects, downloads }, testInfo) => {
      const room = 'Bếp';
      const [floor] = await qcProject(layerApi, projects, uniqueSlug(testInfo, 'M3D-003'), {
        layer: approveAll,
        scale: true,
      });
      let areaText = '';

      await test.step(`precondition: room review shows the area of '${room}'`, async () => {
        await page.goto(ROUTES.project.rooms(floor!.projectId, floor!.floorId));
        await dismissTour(page);
        const option = page.getByRole('option', { name: new RegExp(` · ${esc(room)} · `, 'u') });
        // HEAL-041: with a confirmed scale (HEAL-037) the floor is fully approved and room review opens on the done summary;
        // 'Mở lại bước Phòng' brings the room list back in this session only (floorDoneModel.ts reopenFloor, no server write).
        const reopen = page.getByRole('button', { name: 'Mở lại bước Phòng', exact: true }).first();
        await expect(option.or(reopen).first()).toBeVisible();
        if (await reopen.isVisible()) await reopen.click();
        await expect(option).toHaveAccessibleName(/\d+(?:,\d+)?\s*m²/u);
        areaText = /(\d+(?:,\d+)?\s*m²)/u.exec(
          (await option.getAttribute('aria-label')) ?? '',
        )![1]!;
      });

      await test.step(`M3D-003.AC2: the exported .json gives the same clear (thông thủy) area for '${room}' (clearAreaM2)`, async () => {
        const file = await exportSpatialJson(page, floor!.projectId, downloads);
        const graph = JSON.parse(readFileSync(file.path, 'utf8')) as {
          rooms: { name: string; clearAreaM2?: unknown }[];
        };
        const exported = graph.rooms.filter((item) => item.name === room);
        expect(exported, `exactly one '${room}' in the file`).toHaveLength(1);
        const clear = exported[0]!.clearAreaM2;
        expect(typeof clear, `'${room}' carries clearAreaM2 as a number`).toBe('number');
        // clearAreaM2 is already m²: the "unit conversion" is rounding to the UI's precision.
        const ui = areaOf(areaText);
        expect((clear as number).toFixed(ui.decimals)).toBe(ui.value.toFixed(ui.decimals));
      });

      await test.step(`M3D-003.AC1: the 3D area table, the 3D inspector and room review show the same area for '${room}'`, async () => {
        // CR-013 rejected: the routed /3d has no area table and no inspector area today — expected red (app-bug candidate).
        await open3d(page, floor!.projectId);
        const table = page.getByRole('region', { name: 'Bảng diện tích phòng' });
        await expect(
          table.getByRole('button', {
            name: new RegExp(`^Xem cách tính và khuôn hình vào phòng ${esc(room)}, `, 'u'),
          }),
        ).toHaveAccessibleName(new RegExp(`, ${esc(areaText)}`, 'u'));
        await table
          .getByRole('button', {
            name: new RegExp(`^Xem cách tính và khuôn hình vào phòng ${esc(room)}, `, 'u'),
          })
          .click();
        await expect(page.getByLabel('Diện tích', { exact: true })).toContainText(areaText);
      });
    },
  );

  test(
    "M3D-005 non-member opening a project's 3D link sees no model",
    { tag: ['@M3D-005', '@fs-a'] },
    async ({ browser, layerApi, projects, nonMemberEngineer }, testInfo) => {
      const [floor] = await qcProject(layerApi, projects, uniqueSlug(testInfo, 'M3D-005'), {
        layer: approveAll,
      });
      const context = await browser.newContext({
        baseURL: readBaseUrl(),
        viewport: { width: 1440, height: 900 },
      });
      const page = await context.newPage();
      const graphReads: number[] = [];
      page.on('response', (response) => {
        if (new URL(response.url()).pathname === `/api/projects/${floor!.projectId}/spatial`)
          graphReads.push(response.status());
      });

      await test.step('sign in as a global engineer who is not a member, open the 3D link', async () => {
        await signInThroughForm(page, nonMemberEngineer.email, nonMemberEngineer.password);
        await page.goto(`${ROUTES.project.viewer(floor!.projectId)}?probe=1`);
      });

      await test.step("M3D-005.AC2: a message beginning 'Không tìm thấy dự án này' is shown", async () => {
        await expect(page.getByText(/^Không tìm thấy dự án này/u)).toBeVisible({
          timeout: PASCAL_RENDER_TIMEOUT_MS,
        });
      });

      await test.step('M3D-005.AC1: no building is rendered', async () => {
        await expect
          .poll(
            holdsFor(async () => (await probeCount(page, 'wall')) === 0),
            hold,
          )
          .toBe('held');
        expect(graphReads, 'the graph of the project was never served').not.toContain(200);
      });
      await context.close();
    },
  );
});
