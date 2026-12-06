// e2e-contract: SET-001 fp=f74ab9f3d34b
// e2e-contract: SET-002 fp=d6094be01c87
// e2e-contract: SET-003 fp=621f379b1b9a
// e2e-contract: SET-004 fp=fb50f852f8d5
// e2e-contract: SET-005 fp=f648408ce802
// e2e-contract: SET-007 fp=afad9c758356
// e2e-contract: SET-008 fp=e1fb40ef350e
// e2e-contract: STK-001 fp=d33eb647383d
// e2e-contract: STK-002 fp=a3827fba24aa
// e2e-contract: ROOF-002 fp=7b2e0cd9aae4
// e2e-contract: ROOF-003 fp=b733b8ef621a
/**
 * J-DRAWING-SET on profile B (DRAWING_SET_ENABLED=true, real ML). Each test owns a project, reads its own set and
 * deletes the project afterwards. Types and floors are set explicitly except where the AC is about the machine output.
 * Fixture values are read from the screen in precondition steps (no recorded `sets.json` exists yet).
 */
import type { APIRequestContext, Locator, Page } from '@playwright/test';

import { ROUTES } from '@/routes/paths';

import { qcLayer, writeLayer } from '../../../qa/tests/support/layerSeed';
import {
  envDrawingPng,
  uploadDrawing,
  waitForRunOutcome,
} from '../../../qa/tests/support/phase03Seed';
import {
  expect,
  HOLD,
  holdsFor,
  needsEnvFile,
  requireDrawingSets,
  requireEnvFile,
  test,
  uniqueSlug,
  type Projects,
} from './fixtures';
import {
  ASSEMBLY_TIMEOUT_MS,
  BUILD_TIMEOUT_MS,
  FIGURE_TYPES,
  READ_TIMEOUT_MS,
  ROOF_FORMS,
  ROOF_NEEDS_REVIEW,
  confirmButton,
  confirmSet,
  confirmedRegion,
  conflictGroups,
  figureCards,
  houseBlock,
  openEditor,
  probeCount,
  readSet,
  resolveConflictsAndWarnings,
  selectRoof,
  waitForAllFloorsProcessed,
  waitForRoof,
} from './house';
import { approveAll, qcProject } from './seed';

const READ_TEST_MS = READ_TIMEOUT_MS + 300_000;
const BUILD_TEST_MS = READ_TIMEOUT_MS + BUILD_TIMEOUT_MS + ASSEMBLY_TIMEOUT_MS + 600_000;
const NO_PLAN = 'Chọn tầng cho ít nhất một hình mặt bằng rồi mới xác nhận được.';
const ONE_PLAN_PER_FLOOR =
  'Tầng này đã được chọn cho một hình mặt bằng khác. Mỗi tầng chỉ có một mặt bằng.';
const MACHINE_CHIP = /Máy đọc từ |Theo quy ước|Máy giả định/u;
/** Elevation shown by the house block and the floor table: "+3.600", "±0.000", "−0.450" (see `elevationSignedText`). */
const ELEVATION = /([+−]\d[\d.]*|±0\.000) m/u;

/* ---- private helpers (setup only; every AC assertion stays in the test body) ---- */

const esc = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');

/** Hand-written like the floor table: 3600 → "+3.600" (whole mm ≥ 1000 or 0). */
const signedElevation = (mm: number): string =>
  mm === 0 ? '±0.000' : `${mm > 0 ? '+' : '−'}${(Math.abs(mm) / 1000).toFixed(3)}`;
/** "+3.600 m" → 3600. */
const mmOfElevation = (text: string): number => {
  const raw = ELEVATION.exec(text)?.[1];
  if (raw === undefined) throw new Error(`setup: no elevation in "${text}"`);
  return raw === '±0.000'
    ? 0
    : (raw.startsWith('−') ? -1 : 1) * Number(raw.slice(1).replace(/\./gu, ''));
};

/** Own project with `floors` at the given elevations; tracked for deletion. */
async function newProject(
  api: APIRequestContext,
  projects: Projects,
  slug: string,
  floors: readonly { name: string; elevationMm: number }[],
): Promise<string> {
  const created = await api.post('/api/projects', {
    data: {
      name: slug,
      floors: floors.map((floor, order) => ({
        name: floor.name,
        order,
        elevationMm: floor.elevationMm,
        heightMm: 3_000,
      })),
    },
  });
  expect(created.status(), `setup: POST /api/projects "${slug}"`).toBe(201);
  const id = String(((await created.json()) as { id: unknown }).id);
  return projects.track(id);
}

const floorRows = (page: Page): Locator => page.getByRole('row', { name: /, cao độ / });
const floorRow = (page: Page, name: string): Locator =>
  page.getByRole('row', { name: new RegExp(`^${esc(name)}, cao độ `, 'u') });

async function openFloors(page: Page, projectId: string, anyFloor: string): Promise<void> {
  await page.goto(ROUTES.project.floors(projectId));
  await expect(floorRow(page, anyFloor), 'setup: floor table loaded').toBeVisible();
}

const targetOf = (card: Locator): Locator => card.getByLabel('Tầng của hình này');
const kindOf = (card: Locator): Locator => card.getByLabel('Loại hình');
const checkedOption = (select: Locator): Locator => select.locator('option:checked');

/** Cards whose type is `plan` right now (re-read each call; the card order is by sheet, not by type). */
async function cardsByKind(page: Page): Promise<{ plans: Locator[]; others: Locator[] }> {
  const plans: Locator[] = [];
  const others: Locator[] = [];
  for (const card of await figureCards(page).all()) {
    ((await kindOf(card).count()) > 0 && (await kindOf(card).inputValue()) === 'plan'
      ? plans
      : others
    ).push(card);
  }
  return { plans, others };
}

/** Every plan card gets 'Tạo tầng mới'; `names(i)` names it, or `null` keeps the machine's storey name (typed only when empty). */
async function assignNewFloors(
  cards: readonly Locator[],
  names: (index: number) => string | null,
): Promise<string[]> {
  const out: string[] = [];
  for (const [index, card] of cards.entries()) {
    await targetOf(card).selectOption({ label: 'Tạo tầng mới' });
    const input = card.getByLabel('Tên tầng mới');
    const wanted = names(index);
    if (wanted !== null) await input.fill(wanted);
    else if ((await input.inputValue()).trim() === '')
      await input.fill(`Tầng thử ${String(index + 1)}`);
    out.push((await input.inputValue()).trim());
  }
  return out;
}

/** House block level rows (each has 'Sửa cốt của <tầng>'). */
const levelRows = (page: Page): Locator =>
  houseBlock(page)
    .getByRole('row')
    .filter({ has: page.getByRole('button', { name: /^Sửa cốt của / }) });
const elevationCell = (page: Page, levelName: string): Locator =>
  houseBlock(page)
    .getByRole('cell')
    .filter({ has: page.getByRole('button', { name: `Sửa cốt của ${levelName}`, exact: true }) });

async function levelNameOf(row: Locator): Promise<string> {
  const label = await row.getByRole('button', { name: /^Sửa cốt của / }).getAttribute('aria-label');
  return (label ?? '').slice('Sửa cốt của '.length);
}

async function typeElevation(page: Page, levelName: string, mm: number): Promise<void> {
  await page.getByRole('button', { name: `Sửa cốt của ${levelName}`, exact: true }).click();
  const input = page.getByLabel(`Cốt của ${levelName} (mm)`, { exact: true });
  await input.fill(String(mm));
  await input.press('Enter');
}

const roofCard = (page: Page): Locator =>
  houseBlock(page)
    .getByRole('group')
    .filter({ has: page.getByRole('checkbox', { name: 'Không dựng mái, tôi tự vẽ' }) });
/** The first candidate of F's elevation conflict whose value differs from the house table value of F ("" when none). */
async function sourceDifferingFromMachine(page: Page, floorF: string): Promise<string> {
  const shown = signedElevation(
    mmOfElevation((await elevationCell(page, floorF).textContent()) ?? ''),
  );
  const group = page.getByRole('radiogroup', { name: `Cốt tầng — ${floorF}`, exact: true });
  const values = [
    ...((await group.textContent()) ?? '').matchAll(new RegExp(ELEVATION.source, 'gu')),
  ].map((m) => m[1] ?? '');
  return values.find((value) => value !== shown) ?? '';
}

const problemsAlert = (page: Page): Locator =>
  page.getByRole('status').filter({ hasText: 'Chưa xác nhận được' });

/** A drawing on `<reviewed>` plus an all-approved layer (written after the real run settled, so it is the current one). */
async function reviewedFloorProject(
  api: APIRequestContext,
  layerApi: Parameters<typeof qcProject>[0],
  projects: Projects,
  slug: string,
  reviewed: string,
): Promise<{ projectId: string; floorId: string }> {
  const [floor] = await qcProject(layerApi, projects, slug, {
    floors: [reviewed],
    layer: approveAll,
  });
  const uploadId = await uploadDrawing(
    api,
    floor!.projectId,
    floor!.floorId,
    envDrawingPng(),
    'drawing.png',
  );
  await waitForRunOutcome(api, floor!.projectId, uploadId);
  await writeLayer(layerApi, floor!.projectId, floor!.floorId, (levelId) =>
    approveAll(qcLayer(levelId)),
  );
  return { projectId: floor!.projectId, floorId: floor!.floorId };
}

test.describe('Drawing set review and build @J-DRAWING-SET', () => {
  test(
    'SET-001 nothing is built until confirm, then exactly the new floors exist',
    { tag: ['@SET-001', '@fs-b'], annotation: needsEnvFile('E2E_SET_HOUSE') },
    async ({ adminPage, api, projects }, testInfo) => {
      test.setTimeout(BUILD_TEST_MS);
      const file = requireEnvFile('E2E_SET_HOUSE');
      const existing = 'Tầng có sẵn e2e';
      const slug = uniqueSlug(testInfo, 'SET-001');
      const projectId = await newProject(api, projects, slug, [{ name: existing, elevationMm: 0 }]);
      await requireDrawingSets(api, projectId);
      const review = await adminPage.context().newPage();
      let before = 0;
      let names: string[] = [];

      await test.step('precondition: floor review shows the floor count before the upload', async () => {
        await openFloors(review, projectId, existing);
        before = await floorRows(review).count();
        await expect(floorRows(review)).toHaveCount(1);
      });

      await test.step('upload the set and wait for the proposal', async () => {
        await readSet(adminPage, projectId, [file]);
      });

      await test.step('SET-001.AC1: before confirming, floor review shows the same floor count', async () => {
        await review.reload();
        await expect(floorRow(review, existing)).toBeVisible();
        await expect(floorRows(review)).toHaveCount(before);
      });

      await test.step('give every plan figure a new floor and open the summary', async () => {
        const { plans } = await cardsByKind(adminPage);
        names = await assignNewFloors(plans, (index) => `Tầng SET1 ${String(index + 1)}`);
        await resolveConflictsAndWarnings(adminPage);
        await confirmButton(adminPage).click();
      });

      await test.step('SET-001.AC2: the summary says N new floors (N = plan figures)', async () => {
        expect(names.length, 'fixture: the set has plan figures').not.toBe(0);
        await expect(adminPage.getByRole('dialog')).toContainText('Xác nhận và dựng?');
        await expect(adminPage.getByRole('dialog')).toContainText(
          `tạo ${String(names.length)} tầng mới`,
        );
      });

      await test.step('confirm', async () => {
        await adminPage
          .getByRole('dialog')
          .getByRole('button', { name: 'Xác nhận và dựng', exact: true })
          .click();
        await expect(confirmedRegion(adminPage)).toBeVisible({ timeout: 60_000 });
      });

      await test.step('SET-001.AC3: after "Đã xác nhận bộ hồ sơ", floor review shows exactly those floors', async () => {
        await expect(confirmedRegion(adminPage)).toContainText('Đã xác nhận bộ hồ sơ');
        await review.reload();
        await expect(floorRows(review)).toHaveCount(before + names.length);
        for (const name of names) await expect(floorRow(review, name)).toHaveCount(1);
      });

      await test.step('SET-001.AC4: Xử lý shows one processing run per new floor', async () => {
        await confirmedRegion(adminPage).getByRole('button', { name: 'Xem tiến độ xử lý' }).click();
        await expect(adminPage).toHaveURL(new RegExp(`/projects/${projectId}/pipeline`, 'u'));
        await adminPage.getByRole('tab', { name: 'Nhật ký', exact: true }).click();
        const runs = adminPage
          .getByRole('region', { name: 'Các lượt xử lý gần đây' })
          .getByRole('listitem');
        for (const name of names)
          await expect(runs.filter({ hasText: name })).toHaveCount(1, { timeout: 120_000 });
        await expect(runs.filter({ hasText: existing })).toHaveCount(0);
      });
    },
  );

  test(
    'SET-002 every machine guess is shown as a proposal, never as verified',
    { tag: ['@SET-002', '@fs-b'], annotation: needsEnvFile('E2E_SET_HOUSE') },
    async ({ adminPage, api, projects }, testInfo) => {
      test.setTimeout(READ_TEST_MS);
      const file = requireEnvFile('E2E_SET_HOUSE');
      const projectId = await newProject(api, projects, uniqueSlug(testInfo, 'SET-002'), []);
      await requireDrawingSets(api, projectId);
      await readSet(adminPage, projectId, [file]);
      const cards = await figureCards(adminPage).all();
      const { plans } = await cardsByKind(adminPage);
      const typeLabel = new RegExp(`^(${FIGURE_TYPES.join('|')})$`, 'u');

      await test.step('SET-002.AC1: each figure shows one of the seven types; plans show a proposed floor', async () => {
        expect(cards.length, 'fixture: the machine split figures').not.toBe(0);
        for (const card of cards) await expect(checkedOption(kindOf(card))).toHaveText(typeLabel);
        for (const plan of plans) {
          await expect(
            plan,
            'the machine proposes a storey for every plan figure',
          ).not.toContainText('Chưa rõ tầng');
        }
      });

      await test.step('SET-002.AC2: machine values are labelled as proposals; nothing carries a verified mark', async () => {
        await expect(
          adminPage.getByText('Đây là đề xuất của máy, chưa có người duyệt.'),
        ).toContainText('chưa có người duyệt');
        for (const card of cards) {
          await expect(card).toContainText(/Máy đề xuất|Chưa chắc/u);
          await expect(card).not.toContainText(/Đã duyệt|Bạn đã duyệt/u);
        }
        for (const row of await levelRows(adminPage).all())
          await expect(row).toContainText(MACHINE_CHIP);
        // 'Người duyệt nhập' is the only verified chip of the house block (setBuilding chipOf).
        await expect(houseBlock(adminPage)).not.toContainText(
          /Người duyệt nhập|Đã duyệt|Bạn đã duyệt/u,
        );
      });
    },
  );

  test(
    'SET-003 the corrected type and floor are what gets built',
    { tag: ['@SET-003', '@fs-b'], annotation: needsEnvFile('E2E_SET_HOUSE') },
    async ({ adminPage, api, projects }, testInfo) => {
      test.setTimeout(BUILD_TEST_MS);
      const file = requireEnvFile('E2E_SET_HOUSE');
      const existing = 'Tầng có sẵn e2e';
      const newFloor = `Tầng mới SET3 ${testInfo.workerIndex}`;
      const projectId = await newProject(api, projects, uniqueSlug(testInfo, 'SET-003'), [
        { name: existing, elevationMm: 0 },
      ]);
      await requireDrawingSets(api, projectId);
      await readSet(adminPage, projectId, [file]);
      let before = 0;
      let expectedNew = 0;

      await test.step('precondition: record the floor count', async () => {
        const review = await adminPage.context().newPage();
        await openFloors(review, projectId, existing);
        before = await floorRows(review).count();
        await review.close();
      });

      await test.step('make a non-plan figure a plan on <newFloor>, set a plan figure to "Khác", give the rest new floors', async () => {
        const { plans, others } = await cardsByKind(adminPage);
        expect(others.length, 'fixture: the set has a non-plan figure').not.toBe(0);
        expect(plans.length, 'fixture: the set has a plan figure').not.toBe(0);
        await kindOf(others[0]!).selectOption({ label: 'Mặt bằng' });
        await targetOf(others[0]!).selectOption({ label: 'Tạo tầng mới' });
        await others[0]!.getByLabel('Tên tầng mới').fill(newFloor);
        await kindOf(plans[0]!).selectOption({ label: 'Khác' });
        const rest = await assignNewFloors(
          plans.slice(1),
          (index) => `Tầng SET3 ${String(index + 1)}`,
        );
        expectedNew = rest.length + 1;
        await resolveConflictsAndWarnings(adminPage);
        await confirmButton(adminPage).click();
      });

      await test.step('SET-003.AC1: the summary counts <newFloor> and not the "Khác" figure', async () => {
        await expect(adminPage.getByRole('dialog')).toContainText(
          `tạo ${String(expectedNew)} tầng mới`,
        );
      });

      await test.step('confirm', async () => {
        await adminPage
          .getByRole('dialog')
          .getByRole('button', { name: 'Xác nhận và dựng', exact: true })
          .click();
        await expect(confirmedRegion(adminPage)).toBeVisible({ timeout: 60_000 });
      });

      await test.step('SET-003.AC2: <newFloor> exists and no floor came from the "Khác" figure', async () => {
        await openFloors(adminPage, projectId, existing);
        await expect(floorRow(adminPage, newFloor)).toHaveCount(1);
        await expect(floorRows(adminPage)).toHaveCount(before + expectedNew);
      });
    },
  );

  test(
    'SET-004 two plans on the same floor block confirmation',
    { tag: ['@SET-004', '@fs-b'], annotation: needsEnvFile('E2E_SET_HOUSE') },
    async ({ adminPage, api, projects }, testInfo) => {
      test.setTimeout(READ_TEST_MS);
      const file = requireEnvFile('E2E_SET_HOUSE');
      const shared = 'Tầng chung e2e';
      const projectId = await newProject(api, projects, uniqueSlug(testInfo, 'SET-004'), [
        { name: shared, elevationMm: 0 },
      ]);
      await requireDrawingSets(api, projectId);
      await readSet(adminPage, projectId, [file]);
      let pair: Locator[] = [];

      await test.step('assign two plan figures to the same floor, the others to new floors', async () => {
        const { plans } = await cardsByKind(adminPage);
        expect(plans.length, 'fixture: the set has at least two plan figures').not.toBeLessThan(2);
        pair = plans.slice(0, 2);
        for (const card of pair) await targetOf(card).selectOption({ label: shared });
        await assignNewFloors(plans.slice(2), (index) => `Tầng SET4 ${String(index + 1)}`);
        await resolveConflictsAndWarnings(adminPage);
      });

      await test.step('SET-004.AC1: both affected cards say a floor takes only one plan', async () => {
        for (const card of pair) await expect(card).toContainText(ONE_PLAN_PER_FLOOR);
      });

      await test.step('SET-004.AC2: confirming is refused and no floor is created', async () => {
        await expect(confirmButton(adminPage)).toBeDisabled();
        await openFloors(adminPage, projectId, shared);
        await expect(floorRows(adminPage)).toHaveCount(1);
      });
    },
  );

  test(
    'SET-005 a set with no plan figure cannot build floors',
    { tag: ['@SET-005', '@fs-b'], annotation: needsEnvFile('E2E_SET_HOUSE') },
    async ({ adminPage, api, projects }, testInfo) => {
      test.setTimeout(READ_TEST_MS);
      const file = requireEnvFile('E2E_SET_HOUSE');
      const existing = 'Tầng có sẵn e2e';
      const projectId = await newProject(api, projects, uniqueSlug(testInfo, 'SET-005'), [
        { name: existing, elevationMm: 0 },
      ]);
      await requireDrawingSets(api, projectId);
      await readSet(adminPage, projectId, [file]);

      await test.step('set every plan figure to another type', async () => {
        const { plans } = await cardsByKind(adminPage);
        for (const card of plans) await kindOf(card).selectOption({ label: 'Khác' });
        await expect(targetOf(figureCards(adminPage))).toHaveCount(0);
      });

      await test.step('SET-005.AC1: a message says at least one plan figure must have a floor', async () => {
        await expect(problemsAlert(adminPage)).toContainText(NO_PLAN);
      });

      await test.step('SET-005.AC2: confirm is refused and the floor list is unchanged', async () => {
        await expect(confirmButton(adminPage)).toBeDisabled();
        await openFloors(adminPage, projectId, existing);
        await expect(floorRows(adminPage)).toHaveCount(1);
      });
    },
  );

  test(
    'SET-007 a set never silently replaces a reviewed drawing',
    { tag: ['@SET-007', '@fs-b'], annotation: needsEnvFile('E2E_SET_HOUSE') },
    async ({ adminPage, api, layerApi, projects }, testInfo) => {
      test.setTimeout(BUILD_TEST_MS);
      const file = requireEnvFile('E2E_SET_HOUSE');
      const reviewed = 'Tầng đã duyệt e2e';
      const { projectId, floorId } = await reviewedFloorProject(
        api,
        layerApi,
        projects,
        uniqueSlug(testInfo, 'SET-007'),
        reviewed,
      );
      await requireDrawingSets(api, projectId);
      const counter = adminPage.getByText(/\d+\/\d+ tường đã duyệt/u);
      let recorded = '';
      let planCard: Locator = figureCards(adminPage);

      await test.step('precondition: <reviewed> has a drawing and all walls approved (record the count)', async () => {
        await adminPage.goto(ROUTES.project.walls(projectId, floorId));
        await expect(counter).toContainText(/^(\d+)\/\1 tường đã duyệt/u);
        recorded = (await counter.textContent()) ?? '';
        await openFloors(adminPage, projectId, reviewed);
        await expect(floorRow(adminPage, reviewed)).not.toHaveAccessibleName(/chưa có bản vẽ$/u);
      });

      await test.step('read the set; assign a plan figure to <reviewed> without "Thay bản vẽ cũ"', async () => {
        await readSet(adminPage, projectId, [file]);
        const { plans } = await cardsByKind(adminPage);
        expect(plans.length, 'fixture: the set has a plan figure').not.toBe(0);
        planCard = plans[0]!;
        await targetOf(planCard).selectOption({ label: `${reviewed} (đã có bản vẽ)` });
        await assignNewFloors(plans.slice(1), (index) => `Tầng SET7 ${String(index + 1)}`);
        await resolveConflictsAndWarnings(adminPage);
      });

      await test.step('SET-007.AC1: the card shows a violation and confirming is refused', async () => {
        await expect(planCard).toContainText(
          `${reviewed} đã có bản vẽ. Chọn “Thay bản vẽ cũ” nếu muốn thay, hoặc chọn tầng khác.`,
        );
        await expect(confirmButton(adminPage)).toBeDisabled();
      });

      await test.step('SET-007.AC2: with "Thay bản vẽ cũ" the summary names <reviewed> as replaced and to re-review', async () => {
        await planCard.getByRole('checkbox', { name: 'Thay bản vẽ cũ' }).check();
        await confirmButton(adminPage).click();
        await expect(adminPage.getByRole('dialog')).toContainText(
          `Bản vẽ cũ của ${reviewed} sẽ bị thay, và các tầng đó phải duyệt lại.`,
        );
      });

      await test.step('SET-007.AC3: after cancelling, <reviewed> keeps its drawing and its approved walls', async () => {
        await adminPage
          .getByRole('dialog')
          .getByRole('button', { name: 'Huỷ', exact: true })
          .click();
        await expect(adminPage.getByRole('dialog')).toHaveCount(0);
        await openFloors(adminPage, projectId, reviewed);
        await expect(floorRow(adminPage, reviewed)).not.toHaveAccessibleName(/chưa có bản vẽ$/u);
        await adminPage.goto(ROUTES.project.walls(projectId, floorId));
        await expect(counter).toHaveText(recorded);
      });
    },
  );

  test(
    'SET-008 set review corrections survive reload',
    { tag: ['@SET-008', '@fs-b'], annotation: needsEnvFile('E2E_SET_HOUSE') },
    async ({ adminPage, api, projects }, testInfo) => {
      test.setTimeout(READ_TEST_MS);
      const file = requireEnvFile('E2E_SET_HOUSE');
      const projectId = await newProject(api, projects, uniqueSlug(testInfo, 'SET-008'), []);
      await requireDrawingSets(api, projectId);
      await readSet(adminPage, projectId, [file]);
      const floorName = `Tầng sửa SET8 ${testInfo.workerIndex}`;
      const changed: { card: Locator; label: string }[] = [];
      let planCard: Locator = figureCards(adminPage);
      let level = '';
      let elevationMm = 0;

      await test.step('change two figure types, one figure floor and one "Ngôi nhà" elevation', async () => {
        const { plans, others } = await cardsByKind(adminPage);
        expect(others.length, 'fixture: two non-plan figures').not.toBeLessThan(2);
        expect(plans.length, 'fixture: a plan figure').not.toBe(0);
        for (const [index, card] of others.slice(0, 2).entries()) {
          const current = await kindOf(card).inputValue();
          const label =
            index === 0
              ? current === 'detail'
                ? 'Tổng thể'
                : 'Chi tiết'
              : current === 'site'
                ? 'Chi tiết'
                : 'Tổng thể';
          await kindOf(card).selectOption({ label });
          changed.push({ card, label });
        }
        planCard = plans[0]!;
        await assignNewFloors([planCard], () => floorName);
        const rows = await levelRows(adminPage).all();
        expect(rows.length, 'fixture: the house block proposes levels').not.toBe(0);
        level = await levelNameOf(rows[0]!);
        elevationMm =
          mmOfElevation((await elevationCell(adminPage, level).textContent()) ?? '') + 137;
        await typeElevation(adminPage, level, elevationMm);
      });

      await test.step('SET-008.AC1: "Đã lưu bản duyệt" is shown before the reload', async () => {
        await expect(
          adminPage.getByRole('status').filter({ hasText: 'Đã lưu bản duyệt' }),
        ).toContainText('Đã lưu bản duyệt', { timeout: 30_000 });
      });

      await test.step('SET-008.AC2: after reload the two types, the floor and the elevation show the corrected values', async () => {
        await adminPage.reload();
        await expect(houseBlock(adminPage)).toBeVisible({ timeout: 60_000 });
        for (const { card, label } of changed)
          await expect(checkedOption(kindOf(card))).toHaveText(label);
        await expect(checkedOption(targetOf(planCard))).toHaveText('Tạo tầng mới');
        await expect(planCard.getByLabel('Tên tầng mới')).toHaveValue(floorName);
        await expect(elevationCell(adminPage, level)).toContainText(
          `${signedElevation(elevationMm)} m`,
        );
      });
    },
  );

  test(
    'STK-001 edited floor values are used, untouched floors take the machine value',
    { tag: ['@STK-001', '@fs-b'], annotation: needsEnvFile('E2E_SET_HOUSE') },
    async ({ adminPage, api, projects }, testInfo) => {
      test.setTimeout(BUILD_TEST_MS);
      const file = requireEnvFile('E2E_SET_HOUSE');
      const existing = 'Tầng có sẵn e2e';
      const existingMm = 50_000; // clear of any proposed elevation (Q-048)
      const projectId = await newProject(api, projects, uniqueSlug(testInfo, 'STK-001'), [
        { name: existing, elevationMm: existingMm },
      ]);
      await requireDrawingSets(api, projectId);
      await readSet(adminPage, projectId, [file]);
      let floorA = '';
      let floorB = '';
      let valueV = 0;
      let machineM = '';

      await test.step('give the plans new floors with the machine storey names', async () => {
        const { plans } = await cardsByKind(adminPage);
        await assignNewFloors(plans, () => null);
        const rows = await levelRows(adminPage).all();
        expect(rows.length, 'fixture: two proposed floors A and B').not.toBeLessThan(2);
        floorA = await levelNameOf(rows[0]!);
        floorB = await levelNameOf(rows[1]!);
      });

      await test.step('STK-001.AC1: before confirming, the machine values are shown as proposals', async () => {
        for (const name of [floorA, floorB]) {
          await expect(elevationCell(adminPage, name)).toContainText(MACHINE_CHIP);
          await expect(elevationCell(adminPage, name)).not.toContainText('Người duyệt nhập');
        }
      });

      await test.step('edit A to V (≠ machine), leave B and record its machine value M, confirm', async () => {
        valueV = mmOfElevation((await elevationCell(adminPage, floorA).textContent()) ?? '') + 250;
        machineM = signedElevation(
          mmOfElevation((await elevationCell(adminPage, floorB).textContent()) ?? ''),
        );
        await typeElevation(adminPage, floorA, valueV);
        await expect(elevationCell(adminPage, floorA)).toContainText('Người duyệt nhập');
        await resolveConflictsAndWarnings(adminPage);
        await confirmSet(adminPage);
        await openFloors(adminPage, projectId, existing);
      });

      await test.step('STK-001.AC2: floor A has elevation V', async () => {
        await expect(floorRow(adminPage, floorA)).toContainText(signedElevation(valueV));
      });

      await test.step('STK-001.AC3: floor B has elevation M (the machine value)', async () => {
        await expect(floorRow(adminPage, floorB)).toContainText(machineM);
      });

      await test.step('STK-001.AC4: <existing> keeps its recorded elevation', async () => {
        await expect(floorRow(adminPage, existing)).toContainText(signedElevation(existingMm));
      });
    },
  );

  test(
    'STK-002 disagreeing sources and unseen warnings block confirmation',
    { tag: ['@STK-002', '@fs-b'], annotation: needsEnvFile('E2E_SET_CONFLICT') },
    async ({ adminPage, api, projects }, testInfo) => {
      test.setTimeout(BUILD_TEST_MS);
      const file = requireEnvFile('E2E_SET_CONFLICT');
      const projectId = await newProject(api, projects, uniqueSlug(testInfo, 'STK-002'), []);
      await requireDrawingSets(api, projectId);
      await readSet(adminPage, projectId, [file]);
      let floorF = '';
      let valueW = '';
      let groupF: Locator = conflictGroups(adminPage);
      let radioW: Locator = groupF;

      await test.step('precondition: plans on new floors; an elevation conflict for F with a source W ≠ the machine default', async () => {
        const { plans } = await cardsByKind(adminPage);
        await assignNewFloors(plans, () => null);
        const title = adminPage.getByText(/^Cốt tầng — /u);
        await expect(title, 'fixture: exactly one elevation conflict').toHaveCount(1);
        floorF = ((await title.textContent()) ?? '').slice('Cốt tầng — '.length).trim();
        groupF = adminPage.getByRole('radiogroup', { name: `Cốt tầng — ${floorF}`, exact: true });
        valueW = await sourceDifferingFromMachine(adminPage, floorF);
        radioW = groupF.getByRole('radio', { name: new RegExp(`^${esc(valueW)} m · `, 'u') });
        expect(valueW, 'fixture: one source of F differs from the machine default').not.toBe('');
        await expect(
          adminPage.getByRole('button', { name: /^Đã xem: /u }),
          'fixture: at least one warning',
        ).not.toHaveCount(0);
      });

      await test.step('STK-002.AC1: with the source not chosen, confirming is refused with the disagreement message', async () => {
        await expect(problemsAlert(adminPage)).toContainText('mâu thuẫn chưa chọn nguồn');
        await expect(confirmButton(adminPage)).toBeDisabled();
      });

      await test.step('STK-002.AC2: with a warning not marked "Đã xem", confirming is refused with its own message', async () => {
        await radioW.check();
        await expect(problemsAlert(adminPage)).not.toContainText('mâu thuẫn chưa chọn nguồn');
        await expect(problemsAlert(adminPage)).toContainText('cảnh báo chưa xem');
        await expect(confirmButton(adminPage)).toBeDisabled();
      });

      await test.step('STK-002.AC3: after both, "Đã xác nhận bộ hồ sơ" appears', async () => {
        await resolveConflictsAndWarnings(adminPage);
        await confirmButton(adminPage).click();
        await adminPage
          .getByRole('dialog')
          .getByRole('button', { name: 'Xác nhận và dựng', exact: true })
          .click();
        await expect(confirmedRegion(adminPage)).toContainText('Đã xác nhận bộ hồ sơ', {
          timeout: 60_000,
        });
      });

      await test.step('STK-002.AC4: floor F elevation in the floor table equals W', async () => {
        await adminPage.goto(ROUTES.project.floors(projectId));
        await expect(floorRow(adminPage, floorF)).toContainText(valueW);
      });
    },
  );

  test(
    'ROOF-002 an unreadable roof plan asks the user to choose a roof shape',
    { tag: ['@ROOF-002', '@fs-b'], annotation: needsEnvFile('E2E_SET_NOROOF') },
    async ({ adminPage, api, projects }, testInfo) => {
      test.setTimeout(BUILD_TEST_MS);
      const file = requireEnvFile('E2E_SET_NOROOF');
      const projectId = await newProject(api, projects, uniqueSlug(testInfo, 'ROOF-002'), []);
      await requireDrawingSets(api, projectId);
      await readSet(adminPage, projectId, [file]);
      const card = roofCard(adminPage);

      await test.step('ROOF-002.AC1: the roof card asks for a shape and offers "Không dựng mái, tôi tự vẽ"', async () => {
        await expect(card, 'fixture: one roof card').toHaveCount(1);
        for (const form of ROOF_FORMS)
          await expect(card.getByRole('radio', { name: form, exact: true })).toBeVisible();
        await expect(
          card.getByRole('checkbox', { name: 'Không dựng mái, tôi tự vẽ' }),
        ).toBeVisible();
      });

      await test.step('ROOF-002.AC2: after choosing, the roof card shows "Mái hai dốc"', async () => {
        await card.getByRole('radio', { name: 'Mái hai dốc', exact: true }).check();
        await expect(card.getByRole('radio', { name: 'Mái hai dốc', exact: true })).toBeChecked();
        await expect(card).toContainText('Mái hai dốc');
      });

      await test.step('confirm, build every floor, wait for the assembled roof', async () => {
        const { plans } = await cardsByKind(adminPage);
        await assignNewFloors(plans, () => null);
        await resolveConflictsAndWarnings(adminPage);
        await confirmSet(adminPage);
        await waitForAllFloorsProcessed(adminPage, projectId);
      });

      await test.step('ROOF-002.AC3: the top floor roof in 3D shows "Mái do máy dựng — cần duyệt"', async () => {
        const roof = await waitForRoof(api, projectId);
        await openEditor(adminPage, projectId);
        await selectRoof(adminPage, roof, ROOF_NEEDS_REVIEW);
        await expect(
          adminPage.getByRole('status').filter({ hasText: ROOF_NEEDS_REVIEW }),
        ).toContainText(ROOF_NEEDS_REVIEW);
      });
    },
  );

  test(
    'ROOF-003 "Không dựng mái, tôi tự vẽ" builds no roof',
    { tag: ['@ROOF-003', '@fs-b'], annotation: needsEnvFile('E2E_SET_HOUSE') },
    async ({ adminPage, api, projects }, testInfo) => {
      test.setTimeout(BUILD_TEST_MS);
      const file = requireEnvFile('E2E_SET_HOUSE');
      const projectId = await newProject(api, projects, uniqueSlug(testInfo, 'ROOF-003'), []);
      await requireDrawingSets(api, projectId);
      await readSet(adminPage, projectId, [file]);

      await test.step('choose "Không dựng mái, tôi tự vẽ", confirm, build every floor', async () => {
        await expect(roofCard(adminPage), 'fixture: the set offers a roof').toHaveCount(1);
        await roofCard(adminPage)
          .getByRole('checkbox', { name: 'Không dựng mái, tôi tự vẽ' })
          .check();
        const { plans } = await cardsByKind(adminPage);
        await assignNewFloors(plans, () => null);
        await resolveConflictsAndWarnings(adminPage);
        await confirmSet(adminPage);
        await waitForAllFloorsProcessed(adminPage, projectId);
      });

      await test.step('one assembly cycle passes and N15 still carries no roof', async () => {
        const noRoof = async (): Promise<boolean> => {
          const res = await api.get(`/api/projects/${projectId}/spatial`);
          const roofs =
            ((await res.json()) as { graph?: { roofs?: unknown[] } }).graph?.roofs ?? [];
          return res.status() === 200 && roofs.length === 0;
        };
        await expect
          .poll(holdsFor(noRoof, 90_000), { timeout: ASSEMBLY_TIMEOUT_MS, intervals: [5_000] })
          .toBe('held');
      });

      await test.step('ROOF-003.AC1: 3D shows no roof on the top floor', async () => {
        await openEditor(adminPage, projectId);
        await expect
          .poll(
            holdsFor(async () => (await probeCount(adminPage, 'roof-segment')) === 0),
            { ...HOLD, intervals: [...HOLD.intervals] },
          )
          .toBe('held');
        await expect.poll(() => probeCount(adminPage, 'roof')).toBe(0);
      });

      await test.step('ROOF-003.AC2: processing lists no "Mái do máy dựng chưa được duyệt…" to-do', async () => {
        await adminPage.goto(ROUTES.project.pipeline(projectId));
        await expect(adminPage.getByText(/^Đã (?:xử lý )?xong ([1-9]\d*)\/\1 tầng/u)).toBeVisible();
        await expect(adminPage.getByText(/^Mái do máy dựng chưa được duyệt/u)).toHaveCount(0);
      });
    },
  );
});
