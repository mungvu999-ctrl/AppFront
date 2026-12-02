// e2e-contract: FLR-001 fp=b1c88f119ef7
// e2e-contract: FLR-002 fp=254feeada86e
// e2e-contract: FLR-004 fp=441d045dc713
// e2e-contract: FLR-005 fp=0dae96f08727
// e2e-contract: FLR-006 fp=021b4a1d63be
// e2e-contract: FLR-007 fp=1dccc6251c48
//
// J-FLOOR-REVIEW on the real stack (`.e2e/plan/test-plan.md` section 4): profile A (`@fs-a`), except FLR-005 on profile B
// (`@fs-b`, real ML + E2E_ESTIMATE_PNG: a machine-estimated scale needs onnx, plan section 3). FLR-003 is a mock test
// (`e2e/contract/viewer-roles.spec.ts`). Wall codes (`#W-001`…) are the app's display codes of the seeded ids (sorted order), read
// with the same pure function the screen uses, so each step can name the exact wall it acts on.
import { readFileSync } from 'node:fs';

import type { Locator, Page } from '@playwright/test';

import { displayCodesOf } from '../../../src/domain/spatial/ids';
import { layerPathOf, writeDimensions } from '../../../qa/tests/support/layerSeed';
import {
  createPipelineDrawingProject,
  createProject,
  envDrawingPng,
} from '../../../qa/tests/support/phase03Seed';
import { ROUTES } from '../../fixtures/routes';
import { TOUR_APPEAR_TIMEOUT_MS, dismissTour } from '../../fixtures/tour';
import { AUTOSAVE_TIMEOUT_MS } from '../env';
import { expect, needsEnvFile, requireEnvFile, test, uniqueSlug } from './fixtures';
import { qcProject, wallsOf, withOuterWallDoors } from './seed';

/* ---- wall review (SCR-16) locators ---- */

const esc = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');
const wallList = (page: Page): Locator =>
  page.getByRole('listbox', { name: 'Danh sách đoạn tường', exact: true });
const wallRows = (page: Page): Locator => wallList(page).getByRole('option');
const wallOption = (page: Page, code: string): Locator =>
  wallList(page).getByRole('option', { name: new RegExp(`^${esc(code)} — `, 'u') });
const approvedRows = (page: Page): Locator =>
  wallList(page).getByRole('option', { name: / — Đã duyệt$/u });
/**
 * Approved walls move into the list's 'Đã duyệt: N' group, which starts collapsed (`WallLayerList.tsx`); open it so the
 * approved rows are in the list again (HEAL: FLR-001). No-op when the group is already open.
 */
async function openApprovedGroup(page: Page): Promise<void> {
  const toggle = page.getByRole('button', { name: /^Đã duyệt: \d+$/u });
  await expect(toggle, "setup: the 'Đã duyệt' group is listed").toBeVisible();
  if ((await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
}
const askCard = (page: Page): Locator =>
  page.getByRole('region', { name: 'Chi tiết mục đang chọn', exact: true });
const statusBar = (page: Page): Locator =>
  page.getByRole('status', { name: 'Thanh trạng thái', exact: true });
const toasts = (page: Page): Locator =>
  page.getByRole('region', { name: 'Thông báo', exact: true });

async function openWalls(page: Page, projectId: string, floorId: string): Promise<void> {
  await page.goto(ROUTES.project.walls(projectId, floorId));
  await expect(
    page.getByRole('region', { name: 'Duyệt lớp tường', exact: true }),
    'setup: wall review open',
  ).toBeVisible();
  await dismissTour(page, { waitMs: TOUR_APPEAR_TIMEOUT_MS });
}

async function selectWall(page: Page, code: string): Promise<void> {
  await wallOption(page, code).click();
  await expect(wallOption(page, code), `setup: ${code} selected`).toHaveAttribute(
    'aria-selected',
    'true',
  );
}

const codeOf = (ids: readonly string[], id: string): string =>
  `#${displayCodesOf(ids).get(id) ?? id}`;

/** Length column of a wall row (`#W-001` / length / thickness are separate flex items, one per line of innerText). */
async function rowLengthText(page: Page, code: string): Promise<string> {
  const lines = (await wallOption(page, code).innerText())
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  return lines[lines.indexOf(code) + 1] ?? '';
}

/** "4.000,00 mm" / "≈ 4,25 m" → millimetres and half of the last displayed digit (display precision), in mm. */
// A bare number ("2.580") is in mm: the wall list puts the unit in its column header 'Dài, mm' (asserted by the caller).
function parseLength(text: string): { mm: number; halfStepMm: number } | null {
  const match = /(\d[\d.]*)(?:,(\d+))?(?:\s*(mm|m)\b)?/u.exec(text);
  if (match === null) return null;
  const decimals = match[2] ?? '';
  const value = Number(`${match[1]!.replace(/\./gu, '')}.${decimals || '0'}`);
  const unit = match[3] === 'm' ? 1000 : 1;
  return { mm: value * unit, halfStepMm: 0.5 * 10 ** -decimals.length * unit };
}

/* ---- floor table (SCR-09) ---- */

const floorRow = (page: Page, name: string): Locator =>
  page.getByRole('row', { name: new RegExp(`^${esc(name)}, cao độ `, 'u') });

test.describe('Floor review @J-FLOOR-REVIEW', () => {
  test(
    'FLR-001 approved walls stay approved after reload',
    { tag: ['@FLR-001', '@fs-a'] },
    async ({ adminPage: page, layerApi, projects }, testInfo) => {
      let ids: string[] = [];
      const [floor] = await qcProject(layerApi, projects, uniqueSlug(testInfo, 'FLR-001'), {
        scale: true,
        layer: (layer) => {
          ids = wallsOf(layer).map((wall) => wall.id);
          return layer;
        },
      });
      const code = codeOf(ids, ids[0]!);

      await test.step('precondition: at least two unapproved walls, none approved', async () => {
        await openWalls(page, floor!.projectId, floor!.floorId);
        await expect(wallRows(page)).toHaveCount(ids.length);
        await expect(approvedRows(page)).toHaveCount(0);
        await expect(wallOption(page, code)).not.toHaveAccessibleName(/ — Đã duyệt$/u);
      });

      await test.step("select the wall and press 'Duyệt đoạn này'", async () => {
        await selectWall(page, code);
        await askCard(page).getByRole('button', { name: 'Duyệt đoạn này', exact: true }).click();
      });

      await test.step('FLR-001.AC1: the wall is approved and the next wall becomes selected', async () => {
        await openApprovedGroup(page);
        await expect(wallOption(page, code)).toHaveAccessibleName(`${code} — Đã duyệt`);
        const selected = wallList(page).getByRole('option', { selected: true });
        await expect(selected).toHaveCount(1);
        await expect(selected).not.toHaveAccessibleName(new RegExp(`^${esc(code)} — `, 'u'));
        await expect(selected).not.toHaveAccessibleName(/ — Đã duyệt$/u);
      });

      await test.step("FLR-001.AC2: no 'Lưu' button exists on the screen", async () => {
        await expect(page.getByRole('button', { name: 'Lưu', exact: true })).toHaveCount(0);
      });

      await test.step('FLR-001.AC3: after reload the wall is still approved and the approved count is one higher', async () => {
        await expect(statusBar(page)).toContainText('Đã lưu', { timeout: AUTOSAVE_TIMEOUT_MS });
        await page.reload();
        await expect(
          page.getByRole('region', { name: 'Duyệt lớp tường', exact: true }),
        ).toBeVisible();
        await openApprovedGroup(page);
        await expect(wallOption(page, code)).toHaveAccessibleName(`${code} — Đã duyệt`);
        await expect(approvedRows(page)).toHaveCount(1);
      });
    },
  );

  test(
    'FLR-002 deleting an outer or long wall asks first and removes its doors',
    { tag: ['@FLR-002', '@fs-a'] },
    async ({ adminPage: page, layerApi, projects }, testInfo) => {
      const doors = 2;
      let ids: string[] = [];
      let wallId = '';
      const [floor] = await qcProject(layerApi, projects, uniqueSlug(testInfo, 'FLR-002'), {
        scale: true,
        layer: (layer) => {
          const withDoors = withOuterWallDoors(layer, doors);
          wallId = withDoors.wallId;
          ids = wallsOf(withDoors.layer).map((wall) => wall.id);
          return withDoors.layer;
        },
      });
      const { projectId, floorId } = floor!;
      const code = codeOf(ids, wallId);
      // qcLayer has one door of its own on the left wall; the outer 4 m wall carries the `doors` added for this test.
      const doorRows = page.getByRole('option', { name: /^#D-\d+ Cửa (đơn|đôi) — /u });
      const doorsOnFloor = doors + 1;

      await test.step('precondition: the floor lists its doors and every wall', async () => {
        await page.goto(ROUTES.project.objects(projectId, floorId));
        await dismissTour(page, { waitMs: TOUR_APPEAR_TIMEOUT_MS });
        await expect(doorRows).toHaveCount(doorsOnFloor);
        await openWalls(page, projectId, floorId);
        await expect(wallRows(page)).toHaveCount(ids.length);
      });

      const ask = page.getByText('Đây là tường bao hoặc tường dài hơn 3 m. Xoá thật?');

      await test.step('select the 4 m outer wall and delete it', async () => {
        await selectWall(page, code);
        await askCard(page).getByRole('button', { name: 'Xoá đoạn này', exact: true }).click();
      });

      await test.step("FLR-002.AC1: before anything is removed, the ask reads 'Đây là tường bao hoặc tường dài hơn 3 m. Xoá thật?'", async () => {
        await expect(ask).toBeVisible();
        await expect(wallOption(page, code)).toHaveCount(1);
        await expect(wallRows(page)).toHaveCount(ids.length);
      });

      await test.step('FLR-002.AC2: after cancelling, the wall and its doors are still listed', async () => {
        await page.getByRole('button', { name: 'Giữ lại', exact: true }).click();
        await expect(ask).toHaveCount(0);
        await expect(wallOption(page, code)).toHaveCount(1);
        await page.goto(ROUTES.project.objects(projectId, floorId));
        await dismissTour(page, { waitMs: TOUR_APPEAR_TIMEOUT_MS });
        await expect(doorRows).toHaveCount(doorsOnFloor);
      });

      await test.step('delete it again and confirm', async () => {
        await openWalls(page, projectId, floorId);
        await selectWall(page, code);
        await askCard(page).getByRole('button', { name: 'Xoá đoạn này', exact: true }).click();
        await page.getByRole('button', { name: 'Xoá thật', exact: true }).click();
      });

      await test.step(`FLR-002.AC3: the message names the wall and says '${String(doors)} cửa gắn trên tường' were removed too`, async () => {
        const message = toasts(page).getByRole('status').filter({ hasText: 'Đã xoá tường' });
        await expect(message).toContainText(code);
        await expect(message).toContainText(`${String(doors)} cửa gắn trên tường`);
      });

      await test.step("FLR-002.AC4: the wall is no longer in the list or the floor's wall count", async () => {
        await expect(wallOption(page, code)).toHaveCount(0);
        await expect(wallRows(page)).toHaveCount(ids.length - 1);
      });
    },
  );

  test(
    'FLR-004 confirming a real dimension sets the scale and every derived size follows',
    { tag: ['@FLR-004', '@fs-a'] },
    async ({ adminPage: page, api, projects }, testInfo) => {
      const seeded = await createPipelineDrawingProject(
        api,
        uniqueSlug(testInfo, 'FLR-004'),
        envDrawingPng(),
      );
      const { projectId, floorId } = seeded;
      projects.track(projectId);
      const scaleOf = async (): Promise<number> => {
        const res = await api.get(`/api/projects/${projectId}/floors/${floorId}/spatial/layer`);
        const level = ((await res.json()) as { level?: { scaleMillimetresPerPixel?: number } })
          .level;
        return level?.scaleMillimetresPerPixel ?? Number.NaN;
      };
      const code = '#W-001'; // first wall in display order (BE ids sort by creation)
      let oldScale = Number.NaN;
      let oldLength: { mm: number; halfStepMm: number } | null = null;

      await test.step('precondition: record the current scale and one wall length on wall review', async () => {
        oldScale = await scaleOf();
        expect(Number.isFinite(oldScale), 'setup: the processed floor has a (machine) scale').toBe(
          true,
        );
        await openWalls(page, projectId, floorId);
        await expect(
          page.getByText('Dài, mm', { exact: true }),
          'setup: bare lengths in the wall list are millimetres',
        ).toBeVisible();
        oldLength = parseLength(await rowLengthText(page, code));
        expect(oldLength !== null, `setup: ${code} shows a length`).toBe(true);
      });

      const canvas = page.getByRole('group', {
        name: 'Bản vẽ đã nắn, kéo để vẽ đường tham chiếu',
        exact: true,
      });
      const lengthField = page.getByLabel('Chiều dài thật', { exact: true });
      const lineEnd = page.getByRole('button', {
        name: 'Cuối đoạn tham chiếu, dùng phím mũi tên để nhích',
        exact: true,
      });
      const openScale = async (): Promise<void> => {
        await page.goto(ROUTES.project.scale(projectId, floorId));
        await expect(canvas, 'setup: scale screen shows the drawing').toBeVisible({
          timeout: 45_000,
        });
        await dismissTour(page, { waitMs: TOUR_APPEAR_TIMEOUT_MS });
      };

      await test.step("draw the reference line, enter 'Chiều dài thật' = 5000 and apply to this floor only", async () => {
        await openScale();
        await canvas.scrollIntoViewIfNeeded();
        const box = await canvas.boundingBox();
        if (box === null) throw new Error('setup: the scale canvas has no box');
        await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.5);
        await page.mouse.down();
        await page.mouse.move(box.x + box.width * 0.8, box.y + box.height * 0.5, { steps: 8 });
        await page.mouse.up();
        await expect(lineEnd).toBeVisible();
        await lengthField.fill('5000');
        await page
          .getByRole('radiogroup', { name: 'Phạm vi áp tỷ lệ', exact: true })
          .getByRole('radio', { name: 'Tầng này', exact: true })
          .check();
        await page.getByRole('button', { name: /^(Áp dụng tỷ lệ|Xác nhận tỷ lệ)$/u }).click();
      });

      await test.step("FLR-004.AC1: 'Đã áp tỷ lệ cho bản vẽ' is shown", async () => {
        await expect(page.getByText('Đã áp tỷ lệ cho bản vẽ', { exact: true })).toBeVisible();
      });

      await test.step("FLR-004.AC2: the noted wall's length follows the new/old scale ratio and carries no '≈' or 'tạm'", async () => {
        let newScale = Number.NaN;
        await expect
          .poll(async () => (newScale = await scaleOf()), {
            message: 'the confirmed scale reached the server',
          })
          .not.toBe(oldScale);
        await openWalls(page, projectId, floorId);
        const ratio = newScale / oldScale;
        const before = oldLength!;
        await expect
          .poll(async () => {
            const text = await rowLengthText(page, code);
            const now = parseLength(text);
            if (now === null || /≈|tạm/u.test(text))
              return `not a plain confirmed length: "${text}"`;
            const tolerance = before.halfStepMm * ratio + now.halfStepMm;
            return Math.abs(now.mm - before.mm * ratio) <= tolerance
              ? 'follows the ratio'
              : `${String(now.mm)} mm, expected ${String(before.mm * ratio)} mm`;
          })
          .toBe('follows the ratio');
      });

      await test.step('FLR-004.AC3: reopening the scale screen shows the confirmed scale and the reference line', async () => {
        await openScale();
        await expect(
          page
            .getByRole('region', { name: 'Bảng hiệu chỉnh tỷ lệ', exact: true })
            .getByText('Đã duyệt', { exact: true }),
        ).toBeVisible();
        await expect(
          page.getByText('Tỷ lệ tạm — số đo chưa tin được, hãy hiệu chỉnh tỷ lệ.', { exact: true }),
        ).toHaveCount(0);
        await expect(lineEnd).toBeVisible();
        await expect(lengthField).toHaveValue(/^5\.?000$/u);
      });
    },
  );

  test(
    'FLR-005 a machine-estimated scale is never shown as confirmed',
    { tag: ['@FLR-005', '@fs-b'], annotation: needsEnvFile('E2E_ESTIMATE_PNG') },
    async ({ adminPage: page, api, projects }, testInfo) => {
      // Real upload + onnx run with the project scale left unset: the build estimates the scale (doors / wall thickness).
      const seeded = await createPipelineDrawingProject(
        api,
        uniqueSlug(testInfo, 'FLR-005'),
        readFileSync(requireEnvFile('E2E_ESTIMATE_PNG')),
      );
      const { projectId, floorId } = seeded;
      projects.track(projectId);
      const scaleUrl = ROUTES.project.scale(projectId, floorId);
      const confirmedBadge = page.getByText('Tỷ lệ đã xác nhận', { exact: true });

      await test.step('precondition: N16 reports a machine-estimated scale (estimated, pipeline, unresolved, no source conflict) with walls and rooms', async () => {
        const res = await api.get(layerPathOf(projectId, floorId));
        expect(res.status(), 'setup: N16 of the processed floor').toBe(200);
        const body = (await res.json()) as {
          scaleState?: string;
          scaleSource?: string;
          scaleStatus?: string;
          scaleReasons?: string[];
          layer?: { walls?: unknown[]; rooms?: unknown[] };
        };
        const state = {
          scaleState: body.scaleState,
          scaleSource: body.scaleSource,
          scaleStatus: body.scaleStatus,
          scaleReasons: body.scaleReasons,
          walls: body.layer?.walls?.length ?? 0,
          rooms: body.layer?.rooms?.length ?? 0,
        };
        const met =
          state.scaleState === 'estimated' &&
          state.scaleSource === 'pipeline' &&
          state.scaleStatus === 'unresolved' &&
          !(state.scaleReasons ?? []).includes('sourceConflict') &&
          state.walls >= 1 &&
          state.rooms >= 1;
        expect(met, `precondition not met: N16 scale state ${JSON.stringify(state)}`).toBe(true);
      });

      await test.step("on the scale screen accept the machine estimate ('Dùng tạm tỷ lệ máy ước lượng')", async () => {
        await page.goto(scaleUrl);
        await dismissTour(page, { waitMs: TOUR_APPEAR_TIMEOUT_MS });
        await page
          .getByRole('button', { name: 'Dùng tạm tỷ lệ máy ước lượng', exact: true })
          .click();
        const ask = page.getByRole('dialog').filter({ hasText: 'Dùng tạm tỷ lệ máy ước lượng?' });
        await ask.getByRole('button', { name: 'Vẫn dùng số máy', exact: true }).click();
        await expect(ask).toHaveCount(0);
        // A fresh server read, whatever screen the apply leads to: AC1 reads what the server stored, not the cache.
        await page.goto(scaleUrl);
        await dismissTour(page, { waitMs: TOUR_APPEAR_TIMEOUT_MS });
      });

      await test.step("FLR-005.AC1: on the scale screen the floor is not labelled 'Tỷ lệ đã xác nhận'; its basis reads 'Bạn đã chấp nhận số của máy, chưa nhập kích thước thật'", async () => {
        // Positive first, so the negative below cannot pass on a screen that has not painted yet.
        await expect(page.getByRole('region', { name: 'Cách đặt tỷ lệ' })).toContainText(
          'Bạn đã chấp nhận số của máy, chưa nhập kích thước thật',
        );
        await expect(confirmedBadge).toHaveCount(0);
      });

      await test.step("FLR-005.AC2: every wall length and every room area of the floor carries the estimate marker ('≈ …' / 'tạm'), never a plain confirmed number", async () => {
        // shortcut: both lists are virtualised, so this covers the rendered rows; scroll if a floor outgrows the viewport.
        // Walls: each option is one wall; its length cell reads '≈ 5.757 (ước lượng)' (the thickness cell has no '(…)').
        await openWalls(page, projectId, floorId);
        const markedLength = /≈ [\d.,]+ \((?:tạm|ước lượng)\)/u;
        await expect(wallRows(page).first(), 'the wall list shows walls').toBeVisible();
        const walls = await wallRows(page).count();
        await expect(
          wallRows(page).filter({ hasNotText: markedLength }),
          'no plain length',
        ).toHaveCount(0);
        await expect(
          wallRows(page).filter({ hasText: markedLength }),
          'one marked length per wall',
        ).toHaveCount(walls);
        await expect(confirmedBadge).toHaveCount(0);

        // Rooms (read only): the area sits in each row's accessible name and hover title ('… · ≈ 13,93 m² thông thuỷ
        // (ước lượng) · …', RoomLabelList.tsx), not in its visible text, so the name is what is checked.
        await page.goto(ROUTES.project.rooms(projectId, floorId));
        await dismissTour(page, { waitMs: TOUR_APPEAR_TIMEOUT_MS });
        const roomList = page.getByRole('listbox', { name: 'Danh sách phòng', exact: true });
        await expect(
          roomList.getByRole('option').first(),
          'the room list shows rooms',
        ).toBeVisible();
        const rooms = await roomList.getByRole('option').count();
        await expect(
          roomList.getByRole('option', { name: /≈ [\d.,]+.*\((?:tạm|ước lượng)\)/u }),
          'one marked area per room',
        ).toHaveCount(rooms);
        await expect(confirmedBadge).toHaveCount(0);
      });
    },
  );

  test(
    'FLR-006 deleting a floor can be undone within the undo window',
    { tag: ['@FLR-006', '@fs-a'] },
    async ({ adminPage: page, api, projects }, testInfo) => {
      const scratch = `Tầng nháp ${testInfo.workerIndex}-${Date.now().toString(36)}`;
      const seeded = await createProject(api, uniqueSlug(testInfo, 'FLR-006'), ['Tầng 1', scratch]);
      projects.track(seeded.projectId);
      const toast = page.getByRole('status').filter({ hasText: `Đã xoá tầng ${scratch}.` });

      await test.step(`open the floor table and delete '${scratch}' from its menu`, async () => {
        await page.goto(ROUTES.project.floors(seeded.projectId));
        await expect(floorRow(page, scratch), 'setup: the scratch floor is listed').toHaveCount(1);
        await page
          .getByRole('button', { name: `Thao tác khác cho tầng ${scratch}`, exact: true })
          .click();
        await page
          .getByRole('menu', { name: 'Tuỳ chọn' })
          .getByRole('menuitem', { name: 'Xoá tầng', exact: true })
          .click();
      });

      await test.step(`FLR-006.AC1: 'Đã xoá tầng ${scratch}.' is shown with 'Hoàn tác' and the floor leaves the table`, async () => {
        await expect(toast).toBeVisible();
        await expect(toast.getByRole('button', { name: 'Hoàn tác', exact: true })).toBeVisible();
        await expect(floorRow(page, scratch)).toHaveCount(0);
      });

      await test.step("FLR-006.AC2: after 'Hoàn tác' the floor is back in the table, also after reload", async () => {
        await toast.hover();
        await toast.getByRole('button', { name: 'Hoàn tác', exact: true }).click();
        await expect(floorRow(page, scratch)).toHaveCount(1);
        await page.reload();
        await expect(floorRow(page, scratch)).toHaveCount(1);
      });
    },
  );

  test(
    'FLR-007 dimension review never claims a save that did not happen',
    { tag: ['@FLR-007', '@fs-a'] },
    async ({ adminPage: page, api, layerApi, projects }, testInfo) => {
      const seeded = await createPipelineDrawingProject(
        api,
        uniqueSlug(testInfo, 'FLR-007'),
        envDrawingPng(),
      );
      const { projectId, floorId } = seeded;
      projects.track(projectId);
      // One OCR dimension of the machine (counter-led id → display code #M-001), unreviewed.
      await writeDimensions(layerApi, projectId, floorId, (levelId) => [
        {
          confidence: 0.9,
          id: 'M-000001DIMS',
          kind: 'linear',
          levelId,
          line: { start: { x: 0, y: 0 }, end: { x: 3000, y: 0 } },
          referenceIds: [],
          reviewed: false,
          source: 'ai',
          valueMm: 3000,
        },
      ]);
      const code = '#M-001';
      const edited = 3250;
      const valueInput = page.getByRole('textbox', {
        name: `Giá trị kích thước ${code}`,
        exact: true,
      });
      let sawSaved = false;

      await test.step('edit the dimension value and approve it, then record whether a saved label shows within 2 s', async () => {
        await page.goto(ROUTES.project.dimensions(projectId, floorId));
        await dismissTour(page, { waitMs: TOUR_APPEAR_TIMEOUT_MS });
        await page.getByRole('option', { name: code, exact: true }).click();
        await valueInput.fill(String(edited));
        await valueInput.blur(); // NumericField commits on blur
        await page.getByRole('button', { name: `Duyệt kích thước ${code}`, exact: true }).click();
        sawSaved = await page
          .getByText(/Đã lưu/u)
          .first()
          .waitFor({ state: 'visible', timeout: 2_000 })
          .then(
            () => true,
            () => false,
          );
        testInfo.annotations.push({
          type: 'FLR-007 saved label shown',
          description: String(sawSaved),
        });
        await page.reload();
        await page.getByRole('option', { name: code, exact: true }).click();
      });

      await test.step("FLR-007.AC1: if 'Đã lưu lúc…' (or any saved label) was shown, the edited value is still there after reload", async () => {
        await expect
          .poll(
            async () =>
              !sawSaved || (await valueInput.inputValue()).replace(/\D/gu, '') === String(edited),
            {
              message: `saved label shown: ${String(sawSaved)}; the value after reload must be ${String(edited)}`,
            },
          )
          .toBe(true);
      });
    },
  );
});
