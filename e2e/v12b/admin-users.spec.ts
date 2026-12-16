import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

import { ROUTES } from '../fixtures/routes';
import { signInAs } from '../fixtures/session';

import { FIRST_PAINT_TIMEOUT_MS } from './firstPaint';

/**
 * Nhóm V12b — `adminUsers` (`/admin/users`), `plan.md` mục 8 · V12 · 10.
 *
 * Mục đáng đi sâu nhất nhóm: **vai quyết định nội dung**, và đây là nhánh `forbidden`
 * đầy đủ nhất repo. Đơn vị (`UserManagement.test.tsx`) đã phủ ma trận 3 × 7, nút xoá
 * khoá khi thư lệch, ô mời; e2e không lặp những thứ đó.
 *
 * **Cổng phía client, không phải "máy chủ từ chối" (F10).** Hook chặn trước bằng
 * `enabled: canManage` (`useUserManagement.ts`), nên nhánh 403 của bộ mẫu
 * (`src/api/__mocks__/client.ts`) không bao giờ được gọi tới. UM-1 chứng minh vai thấp
 * KHÔNG thấy danh sách người — không chứng minh máy chủ ép quyền.
 *
 * G2-25: từ đợt sửa UI, `AdminGate` chặn cả khu `/admin/*` trước khi màn dựng, nên vai
 * thấp thấy cổng "Khu Quản trị chỉ dành cho quản trị viên" thay cho dải forbidden và ma
 * trận quyền cũ. Ý của UM-1 giữ nguyên: vai thấp không thấy ai, không có nút ghi.
 *
 * Phiên là biến module của bộ mẫu: vào màn bằng `signInAs(…, ROUTES.adminUsers)`,
 * không `goto` lần hai.
 */

const ADMIN_GATE_TITLE = 'Khu Quản trị chỉ dành cho quản trị viên';
const FORBIDDEN_TEXT =
  'Vai của bạn chưa quản lý được người dùng nên danh sách tài khoản không hiện; bảng dưới đây cho biết mỗi vai làm được những việc gì';

/** Một người không phải chính quản trị đang đăng nhập (`Phạm An`). */
const TARGET = { name: 'Nguyễn Bình', email: 'engineer@example.com' } as const;
/** Người không trùng vai đăng nhập nào của bài — địa chỉ của họ chỉ hiện nếu danh sách rò. */
const BYSTANDER_EMAIL = 'le.dung@example.com';

function targetRow(page: Page) {
  return page.getByRole('row').filter({ hasText: TARGET.email });
}

const ROLE_ROWS = [
  { label: 'không đăng nhập (vai mặc định kỹ sư)', role: null, canManage: false },
  { label: 'engineer', role: 'engineer', canManage: false },
  { label: 'viewer', role: 'viewer', canManage: false },
  { label: 'admin', role: 'admin', canManage: true },
] as const;

for (const row of ROLE_ROWS) {
  test(`UM-1 ${row.label}: ${row.canManage ? 'thấy danh sách người dùng' : 'bị cổng quản trị chặn, không thấy ai'} (A11 forbidden, cổng phía client)`, async ({
    page,
  }) => {
    if (row.role === null) {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(ROUTES.adminUsers);
    } else {
      await signInAs(page, row.role, ROUTES.adminUsers);
    }

    const invite = page.getByRole('button', { name: 'Mời người dùng' });
    if (row.canManage) {
      await expect(invite).toBeVisible({ timeout: FIRST_PAINT_TIMEOUT_MS });
      await expect(page.getByRole('alert').filter({ hasText: FORBIDDEN_TEXT })).toHaveCount(0);
      await expect(targetRow(page)).toBeVisible();
      // G2-2: dòng của chính mình chỉ hiện nhãn "Bạn" thay ba câu giải thích; vẫn không
      // có ô đổi vai hay nút ghi nào — trong khi dòng người khác có ô đổi vai.
      const selfRow = page.getByRole('row').filter({ hasText: 'admin@example.com' });
      await expect(selfRow.getByText('Bạn', { exact: true })).toBeVisible();
      await expect(selfRow.getByRole('combobox')).toHaveCount(0);
      await expect(selfRow.getByRole('button', { name: 'Vô hiệu hoá' })).toHaveCount(0);
      await expect(selfRow.getByRole('button', { name: 'Xoá', exact: true })).toHaveCount(0);
      await expect(targetRow(page).getByRole('combobox', { name: `Vai của ${TARGET.name}` })).toBeVisible();
      return;
    }

    // G2-25: cổng thay cả trang — không thanh tab quản trị, không dải forbidden cũ.
    await expect(page.getByRole('heading', { level: 1, name: ADMIN_GATE_TITLE })).toBeVisible({ timeout: FIRST_PAINT_TIMEOUT_MS });
    await expect(page.getByRole('button', { name: 'Về trang Dự án' })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Mục quản trị' })).toHaveCount(0);
    // Không rò người: không hàng, không địa chỉ của ai, không nút ghi.
    await expect(page.getByText(BYSTANDER_EMAIL)).toHaveCount(0);
    await expect(page.getByRole('row')).toHaveCount(0);
    await expect(invite).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Vô hiệu hoá' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Xoá' })).toHaveCount(0);
  });
}

test.describe('admin', () => {
  test.beforeEach(async ({ page }) => {
    await signInAs(page, 'admin', ROUTES.adminUsers);
    await expect(targetRow(page)).toBeVisible({ timeout: FIRST_PAINT_TIMEOUT_MS });
  });

  test('UM-2 · B-V12b-06 vô hiệu hoá có toast "Hoàn tác"; bấm nó thì tài khoản hoạt động lại và toast đi mất (A8)', async ({
    page,
  }) => {
    const row = targetRow(page);
    await row.locator('summary').click(); // UX 26/10: row actions live in the "⋯" menu
    await row.getByRole('button', { name: 'Vô hiệu hoá' }).click();

    await expect(row).toContainText('Đã vô hiệu hoá');
    await row.locator('summary').click();
    await expect(row.getByRole('button', { name: 'Bật lại', exact: true })).toBeAttached();
    await row.locator('summary').click();
    const toast = page.getByRole('status').filter({ hasText: `đã vô hiệu hoá tài khoản — ${TARGET.name}` });
    await expect(toast).toBeVisible();

    await toast.getByRole('button', { name: 'Hoàn tác' }).click();

    await row.locator('summary').click();
    await expect(row.getByRole('button', { name: 'Vô hiệu hoá' })).toBeAttached();
    await expect(row).toContainText('Đang hoạt động');
    // Lời mời hoàn tác đã dùng xong không được còn treo đó hứa thêm một lần nữa.
    await expect(toast).toHaveCount(0);
  });

  test('UM-3 · B-V12b-01 bấm "Xoá" trên hàng hỏi trước bằng hộp thoại; Esc đóng nó, người vẫn còn (A9, A12)', async ({
    page,
  }) => {
    const row = targetRow(page);
    const opener = row.getByRole('button', { name: 'Xoá', exact: true });
    await row.locator('summary').click(); // menu "⋯" cuối dòng
    await opener.click();

    const dialog = page.getByRole('dialog', { name: `Xoá hẳn ${TARGET.name}?` });
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText('không hoàn tác được');
    await expect(dialog.getByRole('button', { name: 'Xác nhận xoá vĩnh viễn' })).toBeDisabled();
    await expect(dialog.locator(':focus')).toHaveCount(1);

    await page.keyboard.press('Escape');

    await expect(dialog).toBeHidden();
    await expect(row).toBeVisible();
    // Menu "⋯" đóng ngay khi chọn mục, nên tiêu điểm không trả về nút "Xoá" trong menu.
  });

  test('UM-3b · B-V12b-07 hộp thoại mở trên tấm chi tiết: Esc thứ nhất đóng hộp thoại, Esc thứ hai đóng tấm (A12)', async ({
    page,
  }) => {
    await page.getByRole('button', { name: TARGET.name, exact: true }).click();
    const detail = page.getByRole('complementary', { name: 'Chi tiết người dùng' });
    await expect(detail).toBeVisible();

    await targetRow(page).locator('summary').click();
    await targetRow(page).getByRole('button', { name: 'Xoá', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: `Xoá hẳn ${TARGET.name}?` });
    await expect(dialog.locator(':focus')).toHaveCount(1);

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(detail).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(detail).toBeHidden();
  });

  test('UM-4 · B-V12b-02 Esc đóng khối mời người dùng (A12)', async ({ page }) => {
    await page.getByRole('button', { name: 'Mời người dùng' }).click();
    const emails = page.getByRole('textbox', { name: /Email người được mời/u });
    await expect(emails).toBeVisible();

    await page.keyboard.press('Escape');

    await expect(emails).toBeHidden();
  });
});
