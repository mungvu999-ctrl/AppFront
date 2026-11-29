/**
 * NHA-10 — đường người dùng "duyệt bộ hồ sơ → xác nhận → thấy mái → duyệt mái", hai nửa:
 *
 * 1. Màn bộ hồ sơ trên bộ mẫu (`VITE_USE_MOCK_API`): tải một PDF, khối "Ngôi nhà" đưa đề xuất tầng và mái, cảnh báo
 *    chưa xem thì chưa xác nhận được, xác nhận xong sang màn xử lý.
 * 2. Trang 3D trên máy chủ giả (`installFakeApi`): mái do tác vụ ráp nhà của BE dựng (`roof_golden.json`, bản chép
 *    nguyên văn từ AppBack) hiện trong cảnh với nhãn "cần duyệt"; bấm "Duyệt mái" thì lượt tự lưu ghi
 *    `source: human`, và tải lại vẫn là "Bạn đã duyệt".
 *
 * CHỖ NỐI KHÔNG ĐƯỢC KIỂM Ở ĐÂY: sau khi xác nhận, chính AppBack ráp nhà rồi ghi mái vào đồ thị (NHA-07a). Bộ mẫu
 * của FE không ráp nhà, và trang 3D không dùng bộ mẫu (xem `fixtures/fakeApi.ts`), nên nửa 2 nhận mái từ fixture chứ
 * không từ lượt xác nhận của nửa 1. Chỗ nối đó chỉ kiểm được bằng chuỗi `e2e/fullstack` trên AppBack thật.
 *
 * Cũng không kiểm: chọn mái bằng chuột khi bộ dựng hình phần mềm bấm trượt (khi đó chọn qua đầu dò và ghi chú thích
 * `select-fallback`, như `pascal-edit-path.spec.ts`); thẻ duyệt mái khi đang cầm công cụ, xem thử hay đi bộ; màn hẹp.
 */
import { readFileSync } from 'node:fs';

import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

import { fixtureF1 } from '../../src/lib/pascal/__fixtures__';
import { installFakeApi, type WireGraphDocument } from '../fixtures/fakeApi';
import { ROUTES, pathOf } from '../fixtures/routes';
import { FIRST_PAINT_TIMEOUT_MS, PROJECT_ID, pdfFile } from '../v4v5/files';

/** Đọc bằng `fs` như `src/lib/pascal/__fixtures__/index.ts`: Playwright chạy ESM thuần. */
const golden = JSON.parse(
  readFileSync(
    new URL('../../src/pascal-page/__tests__/roof_golden.json', import.meta.url),
    'utf8',
  ),
) as readonly { name: string; nodes: readonly { id: string; type: string }[] }[];
/** Hai mái bằng thật của bộ hồ sơ DS-267 (node BE phát nguyên văn, chỉ đổi mã): hai tấm và ba tấm chồng nhau. */
const realFlat = JSON.parse(
  readFileSync(new URL('./roof-flat-real.json', import.meta.url), 'utf8'),
) as typeof golden;

const VIEWPORT = { width: 1440, height: 900 } as const;
const READ_TIMEOUT_MS = 30_000;

test('bộ hồ sơ: tải lên, khối "Ngôi nhà" có tầng và mái, xem hết cảnh báo rồi xác nhận', async ({
  page,
}) => {
  await page.setViewportSize(VIEWPORT);
  await page.goto(ROUTES.project.drawingSets(PROJECT_ID));
  await page
    .getByTestId('drawing-set-file-input')
    .setInputFiles([pdfFile('nha-pho-6-trang.pdf', 6)], { timeout: FIRST_PAINT_TIMEOUT_MS });
  await page.getByRole('button', { name: 'Tải lên', exact: true }).click();

  const house = page.getByRole('region', { name: 'Ngôi nhà' });
  await expect(house).toBeVisible({ timeout: READ_TIMEOUT_MS });
  await expect(house.getByText('Các tầng', { exact: true })).toBeVisible();
  // Đúng một thẻ mái (mỗi thẻ có một ô "không dựng mái").
  await expect(house.getByLabel('Không dựng mái, tôi tự vẽ')).toHaveCount(1);

  // Mỗi mặt bằng phải có tầng đích: ở đây mỗi hình một tầng mới.
  const targets = page.getByLabel('Tầng của hình này');
  const plans = await targets.count();
  expect(plans).toBeGreaterThan(0);
  for (let index = 0; index < plans; index += 1) {
    await targets.nth(index).selectOption({ label: 'Tạo tầng mới' });
    await page
      .getByLabel('Tên tầng mới')
      .nth(index)
      .fill(`Tầng thử ${index + 1}`);
  }

  // Cảnh báo T-07 (chiều cao tầng trên cùng và dạng mái đều là mặc định) chưa xem thì chưa xác nhận được.
  const confirm = page.getByRole('button', { name: 'Xác nhận và dựng', exact: true });
  const seen = house.getByRole('button', { name: /^Đã xem: / });
  await expect(seen.first()).toBeVisible();
  await expect(confirm).toBeDisabled();

  // Mỗi lượt bấm đánh dấu một cảnh báo; nút đã bấm rời danh sách.
  const warnings = await seen.count();
  for (let index = 0; index < warnings; index += 1) await seen.first().click();
  await expect(seen).toHaveCount(0);
  await expect(confirm).toBeEnabled({ timeout: READ_TIMEOUT_MS });

  await confirm.click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Xác nhận và dựng', exact: true })
    .click();

  const done = page.getByRole('region', { name: 'Bộ hồ sơ đã xác nhận' });
  await expect(done).toBeVisible({ timeout: READ_TIMEOUT_MS });
  await done.getByRole('button', { name: 'Xem tiến độ xử lý' }).click();
  await expect.poll(() => pathOf(page.url())).toBe(ROUTES.project.pipeline(PROJECT_ID));
});

const PASCAL_PROJECT_ID = 'P-FIXTURE0001';
const READY_TIMEOUT_MS = 150_000;
const SAVE_TIMEOUT_MS = 30_000;
// Cộng CSG hai tấm thật chiếm luồng chính hàng chục giây; dựng không CSG thì lượt dài nhất là nạp trang.
const MAX_FREEZE_MS = 5_000;
const NEEDS_REVIEW = 'Mái do máy dựng — cần duyệt';
const APPROVED = 'Bạn đã duyệt';

interface Probe {
  ready(): boolean;
  counts(): Record<string, number>;
  select(id: string): void;
  screenOf(id: string): Promise<{ x: number; y: number } | null>;
}
interface ProbeWindow {
  __pascalProbe?: Probe;
}
interface WireRoof {
  id: string;
  source?: string;
  reviewed?: boolean;
}
interface PutBody {
  body: { layer?: { roofs?: WireRoof[] } };
}

const roofCase = golden.find((entry) => entry.name === 'rect_gable_turned')!;
const roofNodeId = roofCase.nodes.find((node) => node.type === 'roof')!.id;
const segmentNodeId = roofCase.nodes.find((node) => node.type === 'roof-segment')!.id;
const roofId = roofNodeId.replace(/^roof_/u, '');

/** F1-ext + một mái như tác vụ ráp nhà của BE ghi: nguồn AI, chưa duyệt. */
const graphWith = (nodes: readonly { id: string; type: string }[]): WireGraphDocument => {
  const doc = fixtureF1({ ext: true }).doc as unknown as WireGraphDocument;
  const roof = {
    id: nodes.find((node) => node.type === 'roof')!.id.replace(/^roof_/u, ''),
    levelId: doc.graph.levels[0]!.id,
    nodes,
    confidence: 0.6,
    source: 'ai',
    reviewed: false,
  };

  return { ...doc, graph: { ...doc.graph, roofs: [roof] } };
};
const graphDoc = graphWith(roofCase.nodes);

const waitRoofBuilt = (page: Page) =>
  page.waitForFunction(
    () => {
      const probe = (window as unknown as ProbeWindow).__pascalProbe;

      return (
        probe?.ready() === true &&
        (probe.counts()['roof'] ?? 0) === 1 &&
        (probe.counts()['roof-segment'] ?? 0) >= 1
      );
    },
    null,
    { timeout: READY_TIMEOUT_MS },
  );

/** Chọn mái: bấm chuột thật vào mặt mái; trượt (SwiftShader) thì chọn qua đầu dò và ghi lại. */
async function selectRoof(page: Page, label: string, usedFallback: string[]): Promise<void> {
  const status = page.getByRole('status').filter({ hasText: label });
  const at = await page.evaluate(
    (id) => (window as unknown as ProbeWindow).__pascalProbe!.screenOf(id),
    segmentNodeId,
  );

  if (at !== null) await page.mouse.click(at.x, at.y);

  try {
    await expect(status).toBeVisible({ timeout: 5_000 });
  } catch {
    usedFallback.push(label);
    await page.evaluate(
      (id) => (window as unknown as ProbeWindow).__pascalProbe!.select(id),
      roofNodeId,
    );
    await expect(status).toBeVisible();
  }
}

test.describe('Trang 3D: mái do máy dựng', () => {
  test.describe.configure({ timeout: 420_000 });

  test('thấy mái kèm nhãn cần duyệt, "Duyệt mái" ghi nguồn người duyệt, tải lại vẫn đã duyệt', async ({
    browser,
  }, testInfo) => {
    const page = await browser.newPage({ viewport: VIEWPORT });
    const backend = await installFakeApi(page, { projectId: PASCAL_PROJECT_ID, graphDoc });
    const usedFallback: string[] = [];
    const savedRoof = () =>
      (backend.puts.at(-1) as PutBody | undefined)?.body.layer?.roofs?.find(
        (roof) => roof.id === roofId,
      );

    try {
      await page.goto(`/editor3d.html?project=${PASCAL_PROJECT_ID}&probe=1`);
      await waitRoofBuilt(page);

      await selectRoof(page, NEEDS_REVIEW, usedFallback);
      await page.getByRole('button', { name: 'Duyệt mái', exact: true }).click();
      await expect(page.getByRole('status').filter({ hasText: APPROVED })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Duyệt mái', exact: true })).toHaveCount(0);

      // Lượt tự lưu ghi mái với nguồn người duyệt (zod và BE đều cấm `ai` đi cùng `reviewed: true`). Chờ đúng lượt
      // ghi mang mái đã duyệt, không chờ "có một PUT". Máy chủ giả từ chối lượt ghi thì bước tải lại bên dưới sẽ đỏ.
      await expect
        .poll(savedRoof, { timeout: SAVE_TIMEOUT_MS, message: 'chờ lượt tự lưu mang mái đã duyệt' })
        .toMatchObject({ source: 'human', reviewed: true });

      await page.reload();
      await waitRoofBuilt(page);
      await selectRoof(page, APPROVED, usedFallback);
      await expect(page.getByRole('button', { name: 'Duyệt mái', exact: true })).toHaveCount(0);
      // Trang còn hỏi vài tuyến đọc mà máy chủ giả không có (bối cảnh thiết kế, nướng ánh sáng); chỉ cấm lượt GHI lạ.
      expect(
        backend.unexpected.filter((call) => !call.startsWith('GET ')),
        'lượt ghi máy chủ giả không biết trả lời',
      ).toEqual([]);
    } finally {
      if (usedFallback.length > 0)
        testInfo.annotations.push({
          type: 'select-fallback',
          description: usedFallback.join(' | '),
        });
      await page.close();
    }
  });

  // NO-624 (thiết kế AppBack §2.C Câu 2): BE chỉ được phát mái bằng chữ L/T/U khi bộ dựng hình thật dựng đúng các
  // tấm `flat` chồng nhau. Ca ba tấm từng làm trang treo: cộng CSG các tấm đồng phẳng không kết thúc. Đầu dò chỉ đếm
  // node, không nhìn được hình: bài này bắt việc treo và lỗi ném ra; vùng chồng có sạch không là ở hai ảnh đính kèm.
  // NO-633: một cửa trời (phụ kiện khoét mái) từng đẩy cả mái về đường cộng CSG; đặt nó lên mái ba tấm làm trang treo.
  // Ca `fascia`: tấm bằng mang ván diềm không bị khoét, khác thuộc tính với các khối đã khoét; gộp hỏng thì mái
  // trống và bộ dựng ghi `[RoofSystem]` ra console (bắt ở dưới).
  for (const { name, skylight, fascia = false } of [
    { name: 'hai_tam', skylight: false },
    { name: 'ba_tam', skylight: false },
    { name: 'ba_tam', skylight: true },
    { name: 'ba_tam', skylight: true, fascia: true },
  ])
    test(`mái bằng nhiều tấm (${name}${fascia ? ', có ván diềm' : ''}) ${skylight ? 'nhận thêm cửa trời' : 'dựng xong'}, trang không treo`, async ({
      browser,
    }, testInfo) => {
      const entry = realFlat.find((candidate) => candidate.name === name)!;
      const flat = fascia
        ? {
            ...entry,
            nodes: entry.nodes.map((node) => (node.type === 'roof-segment' ? { ...node, fascia: true } : node)),
          }
        : entry;
      const segments = flat.nodes.filter((node) => node.type === 'roof-segment').length;
      const page = await browser.newPage({ viewport: VIEWPORT });
      const pageErrors: string[] = [];

      page.on('pageerror', (error) => pageErrors.push(error.message));
      // Bộ dựng mái bắt lỗi CSG rồi chỉ ghi ra console và để mái trống: không tính là `pageerror`.
      page.on('console', (message) => {
        if (/CSG failed|\[RoofSystem\]/u.test(message.text())) pageErrors.push(message.text());
      });
      await page.addInitScript(() => {
        // "Tường: cắt" (mặc định lúc mở) cắt bỏ mọi thứ trên cao, kể cả mái: chụp ở kiểu tường đầy đủ.
        window.localStorage.setItem('appfront.pascal.wallMode.v1', 'up');
        // Cộng CSG chạy trọn trong một lượt của luồng chính: lượt dài nhất là thước đo việc trang đứng hình.
        const record = window as unknown as { __longestTaskMs: number };

        record.__longestTaskMs = 0;
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries())
            record.__longestTaskMs = Math.max(record.__longestTaskMs, entry.duration);
        }).observe({ type: 'longtask', buffered: true });
      });
      await installFakeApi(page, { projectId: PASCAL_PROJECT_ID, graphDoc: graphWith(flat.nodes) });

      try {
        await page.goto(`/editor3d.html?project=${PASCAL_PROJECT_ID}&probe=1`);
        await page.waitForFunction(
          (expected) => {
            const probe = (window as unknown as ProbeWindow).__pascalProbe;

            return (
              probe?.ready() === true &&
              (probe.counts()['roof'] ?? 0) === 1 &&
              (probe.counts()['roof-segment'] ?? 0) === expected
            );
          },
          segments,
          { timeout: READY_TIMEOUT_MS },
        );
        await page.evaluate(
          (id) => (window as unknown as ProbeWindow).__pascalProbe!.select(id),
          flat.nodes.find((node) => node.type === 'roof')!.id,
        );
        await expect(page.getByRole('status').filter({ hasText: NEEDS_REVIEW })).toBeVisible();
        // Mái được dựng sau khi trang nạp xong nội thất; chụp sớm hơn thì mới thấy khung máng xối.
        await expect(page.getByText(/^Đang chuẩn bị nội thất/u)).toHaveCount(0, {
          timeout: READY_TIMEOUT_MS,
        });

        for (const view of ['3d', 'tu-tren']) {
          const shot = testInfo.outputPath(`${name}-${view}.png`);

          if (view === 'tu-tren') await page.getByRole('button', { name: 'Nhìn từ trên' }).click();
          await page.waitForTimeout(2_000); // hình mái dựng xong; máy quay trượt sang góc nhìn mới
          await page.screenshot({ path: shot });
          await testInfo.attach(`${name}-${view}`, { path: shot, contentType: 'image/png' });
        }
        if (skylight) {
          // Đang nhìn từ trên: tâm mái nằm trên tấm lớn nhất. Tấm con không có lưới riêng khi mái dựng gộp,
          // nên hỏi vị trí của chính node mái.
          const at = await page.evaluate(
            (id) => (window as unknown as ProbeWindow).__pascalProbe!.screenOf(id),
            flat.nodes.find((node) => node.type === 'roof')!.id,
          );
          const shot = testInfo.outputPath(`${name}-cua-troi.png`);

          expect(at, 'đầu dò không cho vị trí của tấm mái trên màn hình').not.toBeNull();
          // Trang treo thì lệnh hỏi không trả lời: mỗi lượt hỏi có trần, -1 nghĩa là trang không trả lời.
          const skylights = () =>
            Promise.race([
              page.evaluate(() => (window as unknown as ProbeWindow).__pascalProbe!.counts()['skylight'] ?? 0),
              new Promise<number>((resolve) => setTimeout(() => resolve(-1), 10_000)),
            ]);
          // Khi máy bận (nhiều trang WebGL chạy song song) cú bấm đầu có thể tới trước khung xem thử của công cụ:
          // công cụ vẫn cầm sau cú trượt, nên bấm lại vào mái tối đa ba lần. Bấm trượt thì đếm ra 0; treo thì ra -1 và hỏng ngay.
          let placed = 0;
          await page.getByRole('button', { name: 'Add Skylight' }).click();
          for (let attempt = 0; attempt < 3 && placed === 0; attempt += 1) {
            await page.mouse.move(at!.x - 20, at!.y - 10);
            await page.mouse.move(at!.x, at!.y, { steps: 8 });
            await page.waitForTimeout(500);
            await page.mouse.click(at!.x, at!.y);
            await expect.poll(skylights, { timeout: 8_000 }).not.toBe(0).catch(() => undefined);
            placed = await skylights();
            expect(placed, 'trang 3D không trả lời sau khi đặt cửa trời').not.toBe(-1);
          }
          expect(placed, 'cửa trời không được đặt lên mái sau ba lần bấm').toBe(1);
          await page.waitForTimeout(2_000); // lỗ khoét được dựng ở khung hình kế tiếp
          await page.screenshot({ path: shot });
          await testInfo.attach(`${name}-cua-troi`, { path: shot, contentType: 'image/png' });
        }
        // Trang treo thì lệnh hỏi không bao giờ trả lời: hỏi lại sau khi mái đã hiện, có trần để hỏng nhanh.
        const alive = await Promise.race([
          page.evaluate(() => true),
          new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 10_000)),
        ]);

        expect(alive, 'trang 3D không còn trả lời sau khi dựng mái').toBe(true);
        const longestTaskMs = await page.evaluate(
          () => (window as unknown as { __longestTaskMs: number }).__longestTaskMs,
        );

        testInfo.annotations.push({ type: 'longest-task-ms', description: String(longestTaskMs) });
        expect(longestTaskMs, 'trang 3D đứng hình quá lâu khi dựng mái').toBeLessThan(
          MAX_FREEZE_MS,
        );
        expect(pageErrors, 'trang 3D ném lỗi khi dựng mái bằng nhiều tấm').toEqual([]);
      } finally {
        await page.close();
      }
    });

  test('người xem thấy nhãn cần duyệt nhưng không có nút "Duyệt mái"', async ({
    browser,
  }, testInfo) => {
    const page = await browser.newPage({ viewport: VIEWPORT });
    const backend = await installFakeApi(page, {
      projectId: PASCAL_PROJECT_ID,
      graphDoc,
      role: 'viewer',
    });
    const usedFallback: string[] = [];

    try {
      await page.goto(`/editor3d.html?project=${PASCAL_PROJECT_ID}&probe=1`);
      await waitRoofBuilt(page);
      await selectRoof(page, NEEDS_REVIEW, usedFallback);
      await expect(page.getByRole('button', { name: 'Duyệt mái', exact: true })).toHaveCount(0);
      expect(backend.puts, 'người xem không được ghi').toEqual([]);
    } finally {
      if (usedFallback.length > 0)
        testInfo.annotations.push({
          type: 'select-fallback',
          description: usedFallback.join(' | '),
        });
      await page.close();
    }
  });
});
