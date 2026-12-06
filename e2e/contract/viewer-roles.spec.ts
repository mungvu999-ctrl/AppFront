// e2e-contract: FLR-003 fp=1b01d22cc1a7
// e2e-contract: UPL-006 fp=f0b19fdae8e5
// e2e-contract: M3D-004 fp=1fd3bd1aad28
//
// Mock track (in-app mock API; `node scripts/run-playwright.mjs e2e/contract`). The subject is the client-side role
// gating of the viewer; the role is input data (`viewer@example.com` through the real sign-in form, `e2e/fixtures/session.ts`).
// The session lives in page memory, so each screen is reached with its own `signInAs(…, destination)`.
// Floor `L-LEVEL000001` of `project-1` is served by the mock with the A14 sample layer (walls, rooms, objects).
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

import { fixtureF1 } from '../../src/lib/pascal/__fixtures__';
import { installFakeApi, type WireGraphDocument } from '../fixtures/fakeApi';
import { ROUTES } from '../fixtures/routes';
import { signInAs } from '../fixtures/session';
import { dismissTour } from '../fixtures/tour';

const PROJECT_ID = 'project-1';
const A14_FLOOR = 'L-LEVEL000001';
const FIRST_PAINT_TIMEOUT_MS = 15_000;
const PASCAL_READY_TIMEOUT_MS = 90_000;

/**
 * Edit actions named in FLR-003.AC2 (add, delete, draw, rename, merge), with the labels the engineer sees on these
 * screens ('Thêm thủ công', 'Thêm nội thất', 'Xoá đoạn này', 'Xoá đối tượng', 'Vẽ tường (phím W)', 'Vẽ cửa đi',
 * 'Nối đoạn', 'Tách đoạn', 'Gộp phòng', 'Tách phòng', 'Đổi tên …'). 'Xoá ô tìm' clears a search box and is not an edit.
 */
const EDIT_ACTION = /^(Thêm|Xoá(?! ô tìm)|Xóa|Vẽ|Đổi tên|Gộp|Nối|Tách)/u;

/** Enabled controls offering an edit action: a disabled control is not an available action. */
const availableEditActions = (page: Page): Locator =>
  page
    .getByRole('button', { name: EDIT_ACTION, disabled: false })
    .or(page.getByRole('menuitem', { name: EDIT_ACTION, disabled: false }))
    .or(page.getByRole('radio', { name: EDIT_ACTION, disabled: false }));

interface ProbeItem {
  id: string;
  /** Scene position (m), as `src/pascal-page/createProbe.ts` reports it. */
  position: [number, number, number] | undefined;
}
interface ProbeWall {
  id: string;
}
interface Probe {
  ready(): boolean;
  counts(): Record<string, number>;
  items(): ProbeItem[];
  walls(): ProbeWall[];
  select(id: string): void;
  screenOf(id: string): Promise<{ x: number; y: number } | null>;
}
interface ProbeWindow {
  __pascalProbe?: Probe;
}

const probeOf = (page: Page) => ({
  items: () => page.evaluate(() => (window as unknown as ProbeWindow).__pascalProbe!.items()),
  walls: () => page.evaluate(() => (window as unknown as ProbeWindow).__pascalProbe!.walls()),
  count: (type: string) =>
    page.evaluate((t) => (window as unknown as ProbeWindow).__pascalProbe!.counts()[t] ?? 0, type),
  screenOf: (id: string) =>
    page.evaluate((i) => (window as unknown as ProbeWindow).__pascalProbe!.screenOf(i), id),
  select: (id: string) =>
    page.evaluate((i) => (window as unknown as ProbeWindow).__pascalProbe!.select(i), id),
});

/** `expect.poll` value: 'held' once `check` stayed true for `ms`, 'broken' for good once it is false. */
function holdsFor(check: () => boolean | Promise<boolean>, ms = 3_000): () => Promise<string> {
  let start: number | undefined;
  let broken = false;
  return async () => {
    start ??= Date.now();
    if (broken || !(await check())) {
      broken = true;
      return 'broken';
    }
    return Date.now() - start >= ms ? 'held' : 'waiting';
  };
}
const HOLD = { timeout: 10_000, intervals: [250] };

test.use({ screenshot: 'only-on-failure' });

test.describe('Viewer role in floor review @J-FLOOR-REVIEW', () => {
  test(
    'FLR-003 viewer in floor review has no add, delete, draw, rename or merge actions',
    { tag: ['@FLR-003'] },
    async ({ page }) => {
      await test.step('FLR-003.AC1: walls review states the viewer role', async () => {
        await signInAs(page, 'viewer', ROUTES.project.walls(PROJECT_ID, A14_FLOOR));
        const list = page.getByRole('listbox', { name: 'Danh sách đoạn tường' });
        await expect(list.getByRole('option').first()).toBeVisible({
          timeout: FIRST_PAINT_TIMEOUT_MS,
        });
        await dismissTour(page);
        // Any wall: the notice sits in the inspector of the selected wall; which wall does not matter for role gating.
        await list.getByRole('option').first().click();
        await expect(page.getByText(/^Bạn đang xem với vai người xem/u)).toBeVisible();
      });

      await test.step('FLR-003.AC2: walls review offers no edit action', async () => {
        await expect(availableEditActions(page)).toHaveCount(0);
      });

      await test.step('FLR-003.AC1: objects review states that no object can be edited', async () => {
        await signInAs(page, 'viewer', ROUTES.project.objects(PROJECT_ID, A14_FLOOR));
        await dismissTour(page, { waitMs: 2_000 });
        await expect(page.getByText(/không sửa được đối tượng nào/u)).toBeVisible({
          timeout: FIRST_PAINT_TIMEOUT_MS,
        });
      });

      await test.step('FLR-003.AC2: objects review offers no edit action', async () => {
        await expect(availableEditActions(page)).toHaveCount(0);
      });

      await test.step('FLR-003.AC1: rooms review states the viewer role', async () => {
        await signInAs(page, 'viewer', ROUTES.project.rooms(PROJECT_ID, A14_FLOOR));
        await dismissTour(page, { waitMs: 2_000 });
        await expect(page.getByText(/^Bạn đang xem với vai người xem/u).first()).toBeVisible({
          timeout: FIRST_PAINT_TIMEOUT_MS,
        });
      });

      await test.step('FLR-003.AC2: rooms review offers no edit action', async () => {
        await expect(availableEditActions(page)).toHaveCount(0);
      });
    },
  );
});

test.describe('Viewer role on the upload screen @J-INTAKE', () => {
  test(
    'UPL-006 viewer on the upload screen sees only the file list',
    { tag: ['@UPL-006'] },
    async ({ page }) => {
      await test.step('open the upload screen as viewer@example.com', async () => {
        await signInAs(page, 'viewer', ROUTES.project.upload(PROJECT_ID));
        // The screen has painted when its breadcrumb names it (precondition, not the AC).
        await expect(page.getByRole('navigation', { name: 'Đường dẫn trang' })).toContainText(
          'Tải lên bản vẽ',
          {
            timeout: FIRST_PAINT_TIMEOUT_MS,
          },
        );
      });

      await test.step('UPL-006.AC3: the read-only role sentence is shown', async () => {
        await expect(
          page.getByText('Vai hiện tại chỉ được xem danh sách tệp, không tải lên và không sửa.', {
            exact: true,
          }),
        ).toBeVisible();
      });

      await test.step("UPL-006.AC1: no drop zone and no 'Chọn tệp'", async () => {
        await expect(page.getByTestId('floor-upload-dropzone')).toHaveCount(0);
        await expect(page.getByTestId('floor-upload-file-input')).toHaveCount(0);
        await expect(page.getByRole('button', { name: 'Chọn tệp', exact: true })).toHaveCount(0);
      });

      await test.step("UPL-006.AC2: 'Bắt đầu xử lý' is absent", async () => {
        await expect(page.getByRole('button', { name: 'Bắt đầu xử lý' })).toHaveCount(0);
      });
    },
  );
});

test.describe('Viewer role in 3D @J-3D-MODEL', () => {
  test(
    'M3D-004 viewer in 3D can view and measure but not edit',
    { tag: ['@M3D-004'] },
    async ({ page }) => {
      test.setTimeout(180_000);
      const probe = probeOf(page);
      let backend: { unexpected: string[]; puts: unknown[] } = { unexpected: [], puts: [] };
      let itemCount = 0;
      let itemId = '';
      let startPosition = '';

      await test.step('open the 3D page as viewer (fake backend answers the viewer role)', async () => {
        await page.setViewportSize({ width: 1440, height: 900 });
        backend = await installFakeApi(page, {
          projectId: 'P-FIXTURE0001',
          graphDoc: fixtureF1({ ext: true }).doc as unknown as WireGraphDocument,
          role: 'viewer',
        });
        await page.goto('/editor3d.html?project=P-FIXTURE0001&probe=1');
        await page.waitForFunction(
          () => {
            const p = (window as unknown as ProbeWindow).__pascalProbe;
            return p?.ready() === true && (p.counts()['wall'] ?? 0) > 0 && p.items().length > 0;
          },
          null,
          { timeout: PASCAL_READY_TIMEOUT_MS },
        );
        itemCount = (await probe.items()).length;
      });

      await test.step('try to select, move and delete a furniture item', async () => {
        const item = (await probe.items())[0]!;
        itemId = item.id;
        if (item.position === undefined)
          throw new Error('setup: the probe reports no position for the item');
        startPosition = JSON.stringify(item.position);
        const at = await probe.screenOf(itemId);
        // AUD-014: a real right-click and drag need the item on screen (no probe-selection fallback here).
        if (at === null)
          throw new Error('setup: the furniture item is not on screen to right-click and drag');

        await page.mouse.click(at.x, at.y, { button: 'right' });
        const menu = page.getByRole('menu', { name: 'Thao tác với đối tượng' });
        // Bounded wait for a branch decision, not an assertion: the viewer may legitimately get no menu at all.
        const menuOpened = await menu.waitFor({ state: 'visible', timeout: 2_000 }).then(
          () => true,
          () => false,
        );
        test.info().annotations.push({
          type: 'M3D-004 context menu',
          description: menuOpened
            ? 'opened for the viewer'
            : 'none for the viewer (menu items not checkable)',
        });
        // Meaningful when the annotation says 'opened'; with no menu the viewer has no menu action at all.
        await test.step('M3D-004.AC1: the context menu offers no move or delete', async () => {
          await expect(menu.getByRole('menuitem', { name: 'Di chuyển' })).toHaveCount(0);
          await expect(menu.getByRole('menuitem', { name: /^Xoá/u })).toHaveCount(0);
        });
        if (menuOpened) await page.keyboard.press('Escape');
        await expect(menu, 'no menu left open before the drag').toHaveCount(0);

        // Move attempt: a left click selects (a second press on a selected item lifts it), then a real drag.
        await page.mouse.click(at.x, at.y);
        await page.mouse.move(at.x, at.y);
        await page.mouse.down();
        await page.mouse.move(at.x + 120, at.y + 60, { steps: 12 });
        await page.mouse.up();
        await page.keyboard.press('Delete');
      });

      await test.step('M3D-004.AC1: the item cannot be moved or deleted and no save indicator change occurs', async () => {
        await expect(page.getByRole('menuitem', { name: 'Di chuyển' })).toHaveCount(0);
        await expect(page.getByRole('menuitem', { name: /^Xoá/u })).toHaveCount(0);
        await expect
          .poll(
            holdsFor(async () => {
              const now = (await probe.items()).find((entry) => entry.id === itemId);
              return now !== undefined && JSON.stringify(now.position) === startPosition;
            }),
            HOLD,
          )
          .toBe('held');
        await expect.poll(async () => (await probe.items()).length).toBe(itemCount);
        await expect(
          page.getByRole('status').filter({ hasText: /^(Đã lưu|Đang lưu|Chưa lưu)/u }),
        ).toHaveCount(0);
        await expect
          .poll(
            holdsFor(() => backend.puts.length === 0),
            HOLD,
          )
          .toBe('held');
        await page.keyboard.press('Escape');
      });

      await test.step('M3D-004.AC3: a point-to-point measurement shows a value', async () => {
        const measure = page.getByRole('button', { name: /^Đo: /u });
        await expect(measure).toBeVisible();
        await measure.click();
        await expect(measure).toHaveAttribute('aria-pressed', 'true');
        const [wallA, wallB] = await probe.walls();
        const from = await probe.screenOf(wallA!.id);
        const to = await probe.screenOf(wallB!.id);
        if (from === null || to === null)
          throw new Error('setup: the two walls to measure between are not on screen');
        await page.mouse.click(from.x, from.y);
        await page.mouse.click(to.x, to.y);
        await expect.poll(() => probe.count('measurement')).toBe(1);
        // The measurement label is a plain HTML overlay of the vendor viewer (no role): a length with its unit.
        await expect(page.getByText(/^\d+(?:[.,]\d+)?\s?(?:mm|cm|m)$/u)).toHaveCount(1);
      });
    },
  );
});
