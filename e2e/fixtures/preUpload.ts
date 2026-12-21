/**
 * K19 L5 — thẻ "Trước khi tải bản vẽ" cho bài e2e: dự án chưa có phong cách và loại nhà thì vùng tải bị khoá tới
 * khi chọn và lưu. Hàm chọn bằng chính giao diện (nhãn của radio), rồi chờ dòng tóm tắt. Dự án đã chọn thì không làm gì.
 * Chữ gõ tay như `tour.ts`: bài e2e đọc màn, không nhập mã của màn.
 */
import { expect } from '@playwright/test';
import type { Page } from '@playwright/test';

export const PRE_UPLOAD_STYLE = 'Ấm áp';
export const PRE_UPLOAD_HOUSE = 'Nhà phố';

export async function passPreUpload(page: Page, choice = { style: PRE_UPLOAD_STYLE, house: PRE_UPLOAD_HOUSE }): Promise<void> {
  const styles = page.getByRole('radiogroup', { name: 'Phong cách' });
  const summary = page.getByText(/^Phong cách: .+ · Loại nhà: .+$/u).first();

  await expect(styles.or(summary)).toBeVisible({ timeout: 30_000 });
  if (!(await styles.isVisible())) return;
  await styles.getByText(choice.style, { exact: true }).click();
  await page.getByRole('radiogroup', { name: 'Loại nhà' }).getByText(choice.house, { exact: true }).click();
  await page.getByRole('button', { name: 'Lưu và tiếp tục' }).click();
  await expect(summary).toBeVisible();
}
