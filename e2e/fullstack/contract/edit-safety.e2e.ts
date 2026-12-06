// e2e-contract: SAV-001 fp=10267fb3a1e9
// e2e-contract: SAV-002 fp=07d3c9632c3b
// e2e-contract: SAV-003 fp=118684bb496a
// e2e-contract: SAV-004 fp=01c85ffbd602
//
// J-EDIT-SAFETY on the real stack, profile A (`.e2e/plan/test-plan.md` section 4). Every test owns a qc floor (8 × 6 m,
// walls of 220/200 mm). The only interception is SAV-004's injected 500 on the layer save.
import type { Locator, Page } from '@playwright/test';

import { displayCodesOf } from '../../../src/domain/spatial/ids';
import { ROUTES } from '../../fixtures/routes';
import { TOUR_APPEAR_TIMEOUT_MS, dismissTour } from '../../fixtures/tour';
import { waitForApiWhere } from '../apiWatch';
import { AUTOSAVE_TIMEOUT_MS } from '../env';
import { HOLD, expect, holdsFor, openAdminPage, serverFault, test, uniqueSlug } from './fixtures';
import { qcProject, wallsOf, withShortInteriorWall } from './seed';

const esc = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');
const wallList = (page: Page): Locator =>
  page.getByRole('listbox', { name: 'Danh sách đoạn tường', exact: true });
const wallOption = (page: Page, code: string): Locator =>
  wallList(page).getByRole('option', { name: new RegExp(`^${esc(code)} — `, 'u') });
const askCard = (page: Page): Locator =>
  page.getByRole('region', { name: 'Chi tiết mục đang chọn', exact: true });
const thickness = (page: Page): Locator =>
  askCard(page).getByRole('combobox', { name: 'Độ dày tường', exact: true });
const statusBar = (page: Page): Locator =>
  page.getByRole('status', { name: 'Thanh trạng thái', exact: true });
const toasts = (page: Page): Locator =>
  page.getByRole('region', { name: 'Thông báo', exact: true });
const savedLabel = (page: Page): Locator => page.getByText(/^Đã lưu/u);
const codeOf = (ids: readonly string[], id: string): string =>
  `#${displayCodesOf(ids).get(id) ?? id}`;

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

test.describe('Edit safety @J-EDIT-SAFETY', () => {
  test(
    'SAV-001 reloading right after an edit keeps it',
    { tag: ['@SAV-001', '@fs-a'] },
    async ({ adminPage: page, layerApi, projects }, testInfo) => {
      let ids: string[] = [];
      const [floor] = await qcProject(layerApi, projects, uniqueSlug(testInfo, 'SAV-001'), {
        scale: true,
        layer: (layer) => {
          ids = wallsOf(layer).map((wall) => wall.id);
          return layer;
        },
      });
      const code = codeOf(ids, ids[0]!);
      page.on('dialog', (dialog) => void dialog.accept()); // "leave the page?" — the scenario accepts it

      await test.step("change the wall's thickness and reload before the autosave timer can fire", async () => {
        // Fake timers from the first load; frozen once the screen is up, so the 800 ms autosave debounce cannot run.
        await page.clock.install();
        await openWalls(page, floor!.projectId, floor!.floorId);
        await selectWall(page, code);
        await expect(thickness(page), 'setup: the seeded thickness').toHaveValue('220');
        const now = await page.evaluate(() => Date.now());
        await page.clock.pauseAt(new Date(now + 1_000));
        await thickness(page).selectOption('300');
        // Validity of the run (scenario action): 'Đã lưu' must not have appeared for this edit before the reload.
        await expect(
          savedLabel(page),
          'run validity: the edit was not saved by the timer before the reload',
        ).toHaveCount(0);
        await page.reload();
        await page.clock.resume();
      });

      await test.step('SAV-001.AC1: after the reload the wall shows the new thickness', async () => {
        await expect(
          page.getByRole('region', { name: 'Duyệt lớp tường', exact: true }),
        ).toBeVisible();
        await dismissTour(page, { waitMs: TOUR_APPEAR_TIMEOUT_MS });
        await selectWall(page, code);
        await expect(thickness(page)).toHaveValue('300');
      });
    },
  );

  test(
    'SAV-002 a change made elsewhere is not overwritten',
    { tag: ['@SAV-002', '@fs-a'] },
    async ({ adminPage: pageA, browser, layerApi, projects }, testInfo) => {
      let ids: string[] = [];
      const [floor] = await qcProject(layerApi, projects, uniqueSlug(testInfo, 'SAV-002'), {
        scale: true,
        layer: (layer) => {
          ids = wallsOf(layer).map((wall) => wall.id);
          return layer;
        },
      });
      const { projectId, floorId } = floor!;
      const code = codeOf(ids, ids[0]!);
      const tabB = await openAdminPage(browser);
      const pageB = tabB.page;
      const conflict = pageB
        .getByRole('alert')
        .filter({ hasText: 'Tầng này vừa được sửa ở nơi khác' });
      const confirm = pageB.getByRole('dialog', {
        name: 'Bỏ thay đổi chưa lưu của tầng này?',
        exact: true,
      });

      await test.step('open the same floor in tabs A and B; B goes offline and changes wall W (unsent)', async () => {
        await openWalls(pageA, projectId, floorId);
        await openWalls(pageB, projectId, floorId);
        await tabB.context.setOffline(true);
        await selectWall(pageB, code);
        await thickness(pageB).selectOption('300');
        await expect(statusBar(pageB), 'setup: B reports it is offline').toContainText(
          /ngoại tuyến|Mất mạng/iu,
          { timeout: AUTOSAVE_TIMEOUT_MS },
        );
      });

      await test.step("A changes wall W to another thickness and waits for 'Đã lưu'; B comes back online", async () => {
        await selectWall(pageA, code);
        await thickness(pageA).selectOption('400');
        await expect(statusBar(pageA)).toContainText('Đã lưu', { timeout: AUTOSAVE_TIMEOUT_MS });
        await tabB.context.setOffline(false);
      });

      await test.step("SAV-002.AC1: tab B shows 'Tầng này vừa được sửa ở nơi khác…' and its change is not saved over tab A's", async () => {
        await expect(conflict).toBeVisible({ timeout: AUTOSAVE_TIMEOUT_MS * 2 });
        await pageA.reload();
        await expect(
          pageA.getByRole('region', { name: 'Duyệt lớp tường', exact: true }),
        ).toBeVisible();
        await dismissTour(pageA, { waitMs: TOUR_APPEAR_TIMEOUT_MS });
        await selectWall(pageA, code);
        await expect(thickness(pageA)).toHaveValue('400');
      });

      await test.step("SAV-002.AC2: before discarding, B asks 'Bỏ thay đổi chưa lưu của tầng này?' and still shows its own value", async () => {
        await conflict.getByRole('button', { name: 'Tải lại', exact: true }).click();
        await expect(confirm).toBeVisible();
        await expect(
          confirm.getByRole('button', { name: 'Tải lại và bỏ thay đổi', exact: true }),
        ).toBeVisible();
        await expect(thickness(pageB)).toHaveValue('300');
      });

      await test.step("SAV-002.AC3: after confirming, B says the floor was reloaded and W shows A's thickness in both tabs", async () => {
        await confirm.getByRole('button', { name: 'Tải lại và bỏ thay đổi', exact: true }).click();
        await expect(
          pageB.getByText('Đã tải lại bản mới nhất của tầng; các thay đổi chưa lưu đã bị bỏ.', {
            exact: true,
          }),
        ).toBeVisible();
        await selectWall(pageB, code);
        await expect(thickness(pageB)).toHaveValue('400');
        await expect(thickness(pageA)).toHaveValue('400');
      });

      await tabB.context.close();
    },
  );

  test(
    'SAV-003 undo restores a deleted wall and the restored state is saved',
    { tag: ['@SAV-003', '@fs-a'] },
    async ({ adminPage: page, layerApi, projects }, testInfo) => {
      let ids: string[] = [];
      let wallId = '';
      const [floor] = await qcProject(layerApi, projects, uniqueSlug(testInfo, 'SAV-003'), {
        scale: true,
        layer: (layer, levelId) => {
          const short = withShortInteriorWall(layer, levelId);
          wallId = short.wallId;
          ids = wallsOf(short.layer).map((wall) => wall.id);
          return short.layer;
        },
      });
      const { projectId, floorId } = floor!;
      const code = codeOf(ids, wallId);
      const undoToast = toasts(page)
        .getByRole('status')
        .filter({ has: page.getByRole('button', { name: 'Hoàn tác', exact: true }) });

      await test.step('select the 2 m interior wall and delete it', async () => {
        await openWalls(page, projectId, floorId);
        await selectWall(page, code);
        await askCard(page).getByRole('button', { name: 'Xoá đoạn này', exact: true }).click();
      });

      await test.step("SAV-003.AC1: deleting shows a toast with 'Hoàn tác'", async () => {
        await expect(undoToast).toBeVisible();
        await expect(
          undoToast.getByRole('button', { name: 'Hoàn tác', exact: true }),
        ).toBeVisible();
        await expect(wallOption(page, code)).toHaveCount(0);
      });

      // Register before the undo: the save that carries the wall back (the earlier save of the delete does not match).
      const restoredSave = waitForApiWhere(
        page,
        (response) =>
          response.request().method() === 'PUT' &&
          /\/spatial\/layer$/u.test(new URL(response.url()).pathname) &&
          (response.request().postData() ?? '').includes(wallId),
        AUTOSAVE_TIMEOUT_MS * 2,
        'PUT …/spatial/layer carrying the restored wall',
      );

      await test.step("SAV-003.AC2: after 'Hoàn tác' (pointer kept on the toast) the wall is back in the list", async () => {
        await undoToast.hover();
        await undoToast.getByRole('button', { name: 'Hoàn tác', exact: true }).click();
        await expect(wallOption(page, code)).toHaveCount(1);
      });

      await test.step('SAV-003.AC3: after the save and a reload the wall is still present', async () => {
        const saved = await restoredSave;
        expect(saved.response.status(), 'the restored layer was saved').toBe(200);
        await expect(statusBar(page)).toContainText('Đã lưu', { timeout: AUTOSAVE_TIMEOUT_MS });
        await page.reload();
        await expect(
          page.getByRole('region', { name: 'Duyệt lớp tường', exact: true }),
        ).toBeVisible();
        await expect(wallOption(page, code)).toHaveCount(1);
      });
    },
  );

  test(
    'SAV-004 a failed save is reported as failed, never as saved',
    { tag: ['@SAV-004', '@fs-a'] },
    async ({ adminPage: page, layerApi, projects }, testInfo) => {
      let ids: string[] = [];
      const [floor] = await qcProject(layerApi, projects, uniqueSlug(testInfo, 'SAV-004'), {
        scale: true,
        layer: (layer) => {
          ids = wallsOf(layer).map((wall) => wall.id);
          return layer;
        },
      });
      const code = codeOf(ids, ids[0]!);

      await test.step("the server rejects saves; change a wall's thickness and wait past the autosave delay", async () => {
        await openWalls(page, floor!.projectId, floor!.floorId);
        await serverFault(page, 'PUT', /\/floors\/[^/]+\/spatial\/layer$/u);
        await selectWall(page, code);
        await thickness(page).selectOption('300');
      });

      await test.step("SAV-004.AC1: the save indicator or the floor banner shows a not-saved state ('Lưu thất bại…' / 'Chưa lưu…')", async () => {
        const notSaved = statusBar(page)
          .or(page.getByRole('alert'))
          .filter({ hasText: /Lưu thất bại|Chưa lưu/u });
        await expect(notSaved.first()).toBeVisible({ timeout: AUTOSAVE_TIMEOUT_MS * 2 });
      });

      await test.step("SAV-004.AC2: 'Đã lưu' is not shown for this change", async () => {
        await expect
          .poll(
            holdsFor(async () => (await savedLabel(page).count()) === 0),
            { ...HOLD, intervals: [...HOLD.intervals] },
          )
          .toBe('held');
      });
    },
  );
});
