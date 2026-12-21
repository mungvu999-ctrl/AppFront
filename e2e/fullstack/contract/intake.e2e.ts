// e2e-contract: UPL-001 fp=608964282d7b
// e2e-contract: UPL-004 fp=6c062b730404
// e2e-contract: QLT-001 fp=2dd0a6b9de55
// e2e-contract: QLT-002 fp=eb7b882625ec
// e2e-contract: PRC-001 fp=0e708729f9bd
// e2e-contract: PRC-002 fp=cdec870a4dd5
// e2e-contract: PRC-005 fp=c8247e0c1aff
//
// J-INTAKE on AppBack compose, profile A (ML_BACKEND=fake, E2E_DRAWING_PNG = render_plan(7)). Run:
//   pnpm exec playwright test -c e2e/fullstack/contract.config.ts --grep @fs-a
// Every test seeds its own project through the real API and deletes it afterwards (`projects.track`).
import { readFileSync } from 'node:fs';

import type { Browser, Locator, Page } from '@playwright/test';

import { ROUTES } from '@/routes/paths';

import { createMeasuredFloorsProject } from '../../../qa/tests/support/drawingSeed';
import { layerPathOf, qcLayer, writeLayer } from '../../../qa/tests/support/layerSeed';
import {
  createFailedRunProject,
  createPipelineDrawingProject,
  createProject,
  createSkewedDrawingProject,
  envDrawingPng,
  rotatedPng,
  SKEW_DEG,
} from '../../../qa/tests/support/phase03Seed';
import { passPreUpload } from '../../fixtures/preUpload';
import { dismissTour } from '../../fixtures/tour';
import { PIPELINE_TIMEOUT_MS } from '../env';
import { HOLD, expect, holdsFor, test, uniqueSlug } from './fixtures';

const esc = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');

/** The env drawing under a name that gives no floor hint, so the app cannot place it by name. */
const drawingPng = (): { name: string; mimeType: string; buffer: Buffer } => ({
  name: 'drawing.png',
  mimeType: 'image/png',
  buffer: readFileSync(process.env.E2E_DRAWING_PNG ?? ''),
});

/** The PNG at `pngPath` scaled by `factor` with nearest-neighbour sampling (lines stay as sharp as the source). */
async function upscaledPng(browser: Browser, pngPath: string, factor: number): Promise<Buffer> {
  const page = await browser.newPage();
  try {
    const dataUrl = await page.evaluate(
      async ({ src, scale }) => {
        const img = new Image();
        img.src = src;
        await img.decode();
        const canvas = document.createElement('canvas');
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        const ctx = canvas.getContext('2d');
        if (ctx === null) throw new Error('no 2d canvas');
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        return canvas.toDataURL('image/png');
      },
      { src: `data:image/png;base64,${readFileSync(pngPath).toString('base64')}`, scale: factor },
    );
    return Buffer.from(dataUrl.slice(dataUrl.indexOf(',') + 1), 'base64');
  } finally {
    await page.close();
  }
}

/** A floor card of the upload screen: the list item carrying the floor's heading. */
const floorCard = (page: Page, floorName: string): Locator =>
  page
    .getByRole('listitem')
    .filter({ has: page.getByRole('heading', { name: floorName, exact: true }) });

/** The processing screen's overall line, e.g. "Đã xử lý xong 2/2 tầng". */
const overallStatus = (page: Page): Locator =>
  page.getByRole('status').filter({ hasText: /^Đã xử lý xong / });

const qualityReport = (page: Page): Locator =>
  page.getByRole('region', { name: 'Báo cáo chất lượng' });

test.describe('Intake: upload, quality, processing @J-INTAKE', () => {
  test(
    'UPL-001 engineer attaches a drawing to a floor',
    { tag: ['@UPL-001', '@fs-a'] },
    async ({ adminPage: page, api, projects, browser }, testInfo) => {
      const names = ['Tầng 1', 'Tầng 2', 'Tầng 3'];
      const seeded = await createProject(api, uniqueSlug(testInfo, 'UPL-001'), names);
      projects.track(seeded.projectId);
      const floorName = 'Tầng 2';
      const hint = 'Đã tự gán tệp vào tầng này — kiểm tra lại cho đúng tầng';
      const trayFiles = page
        .getByRole('region', { name: 'Tệp chưa gán tầng' })
        .getByRole('listitem');
      let firstEmpty = '';

      await test.step('precondition: every floor has no drawing; the first card on screen is not the target floor', async () => {
        await page.goto(ROUTES.project.upload(seeded.projectId));
        await passPreUpload(page);
        for (const name of names)
          await expect(floorCard(page, name)).toContainText('Chưa có bản vẽ');
        // Screen order of the cards, read from the screen (DOM order of their headings), not assumed.
        const headings = page.getByRole('listitem').getByRole('heading', { name: /^Tầng [123]$/u });
        await expect(headings).toHaveCount(names.length);
        firstEmpty = (await headings.allInnerTexts())[0]!.trim();
        expect(firstEmpty, 'setup: the first empty floor differs from the target floor').not.toBe(
          floorName,
        );
      });

      await test.step('choose drawing.png (one file the app cannot place by name)', async () => {
        await page.getByTestId('floor-upload-file-input').setInputFiles(drawingPng());
      });

      await test.step(`UPL-001.AC1: drawing.png is attached to the first floor without a drawing, which shows '${hint}'`, async () => {
        await expect(floorCard(page, firstEmpty)).toContainText('drawing.png');
        await expect(floorCard(page, firstEmpty)).toContainText(hint);
        await expect(
          page
            .getByRole('listitem')
            .filter({ has: page.getByRole('heading', { name: /^Tầng [123]$/u }) })
            .filter({ hasText: hint }),
          'exactly one floor card carries the hint',
        ).toHaveCount(1);
      });

      await test.step("move it to the target floor with 'Gán cho tầng khác'", async () => {
        await floorCard(page, firstEmpty)
          .getByRole('combobox', { name: 'Gán cho tầng khác' })
          .click();
        await page.getByRole('option', { name: floorName, exact: true }).click();
      });

      await test.step("UPL-001.AC2: the floor shows 'Đã có bản vẽ' and no longer 'Chưa có bản vẽ'", async () => {
        await expect(floorCard(page, floorName)).toContainText('Đã có bản vẽ');
        await expect(floorCard(page, floorName)).not.toContainText('Chưa có bản vẽ');
      });

      await test.step("UPL-001.AC3: no file is left under 'Tệp chưa gán tầng' (absent or empty)", async () => {
        await expect(trayFiles).toHaveCount(0);
      });

      await test.step("UPL-001.AC4: two files the app cannot place are both listed under 'Tệp chưa gán tầng'", async () => {
        // At least two free floors: with exactly one free floor a file is attached, not trayed (U28).
        for (const name of names.filter((item) => item !== floorName))
          await expect(floorCard(page, name)).toContainText('Chưa có bản vẽ');
        // One call with two files; names without a floor token; bytes that differ from drawing.png and from each other
        // (a byte copy would reach the tray through the duplicate / same-content checks instead).
        const pngPath = process.env.E2E_DRAWING_PNG ?? '';
        await page.getByTestId('floor-upload-file-input').setInputFiles([
          {
            name: 'drawing-x.png',
            mimeType: 'image/png',
            buffer: await rotatedPng(browser, pngPath, 90),
          },
          {
            name: 'drawing-y.png',
            mimeType: 'image/png',
            buffer: await rotatedPng(browser, pngPath, 180),
          },
        ]);
        // Two files raise the apartment question first; 'Các tầng của một nhà' keeps the floor path that trays files
        // it cannot place (useApartmentSplit.ts:5,29-30). HEAL-045.
        await page.getByRole('button', { name: 'Các tầng của một nhà', exact: true }).click();
        await expect(trayFiles).toHaveCount(2);
        await expect(page.getByRole('region', { name: 'Tệp chưa gán tầng' })).toContainText(
          'drawing-x.png',
        );
        await expect(page.getByRole('region', { name: 'Tệp chưa gán tầng' })).toContainText(
          'drawing-y.png',
        );
      });
    },
  );

  test(
    'UPL-004 starting processing with an empty floor names that floor',
    { tag: ['@UPL-004', '@fs-a'] },
    async ({ adminPage: page, api, projects }, testInfo) => {
      const seeded = await createProject(api, uniqueSlug(testInfo, 'UPL-004'), [
        'Tầng 1',
        'Tầng 2',
      ]);
      projects.track(seeded.projectId);
      const drawnFloor = seeded.floors[0]!;
      const emptyFloor = seeded.floors[1]!;

      await test.step('precondition: one floor has a drawing attached, the other none', async () => {
        await page.goto(ROUTES.project.upload(seeded.projectId));
        await passPreUpload(page);
        await page
          .getByLabel(`Tải bản vẽ cho tầng này ${drawnFloor.name}`, { exact: true })
          .setInputFiles(drawingPng());
        await expect(floorCard(page, drawnFloor.name)).toContainText('Đã có bản vẽ');
        await expect(floorCard(page, emptyFloor.name)).toContainText('Chưa có bản vẽ');
      });

      // A message (alert / status / toast) caused by the press; the row label "Chưa có bản vẽ" does not count, and
      // neither does the static readiness line 'Bỏ qua tầng chưa có bản vẽ: Tầng 2.' (not an alert/status region).
      const named = new RegExp(
        `${esc(emptyFloor.name)} chưa có bản vẽ\\.|Bỏ qua tầng chưa có bản vẽ:[^.]*${esc(emptyFloor.name)}`,
        'u',
      );
      const pressMessage = page
        .getByRole('alert')
        .or(page.getByRole('status'))
        .filter({ hasText: named });

      await test.step("press 'Bắt đầu xử lý'", async () => {
        // AUD-005: absent before the press, so a message already on screen cannot satisfy AC1.
        await expect(
          pressMessage,
          'no alert/status names the empty floor before the press',
        ).toHaveCount(0);
        await page.getByRole('button', { name: 'Bắt đầu xử lý', exact: true }).click();
      });

      await test.step('UPL-004.AC1: a message caused by the press names the empty floor', async () => {
        await expect(pressMessage.first()).toBeVisible();
      });

      await test.step('wait for the drawn floor to finish processing', async () => {
        await page.goto(ROUTES.project.pipeline(seeded.projectId));
        await expect(overallStatus(page)).toHaveText('Đã xử lý xong 1/1 tầng', {
          timeout: PIPELINE_TIMEOUT_MS,
        });
      });

      await test.step('UPL-004.AC2: no processing result for the empty floor', async () => {
        await expect(page.getByRole('list', { name: 'Tầng chưa có bản vẽ' })).toContainText(
          emptyFloor.name,
        );
        await expect
          .poll(
            async () => (await api.get(layerPathOf(seeded.projectId, emptyFloor.id))).status(),
            {
              message: 'N16 of the empty floor has no layer',
            },
          )
          .toBe(404);
      });
    },
  );

  test(
    "QLT-001 a poor-quality drawing: pressing 'Vẫn xử lý' is the consent",
    { tag: ['@QLT-001', '@fs-a'] },
    async ({ adminPage: page, api, projects, browser }, testInfo) => {
      const png = await rotatedPng(browser, process.env.E2E_DRAWING_PNG ?? '', SKEW_DEG);
      const seeded = await createSkewedDrawingProject(api, uniqueSlug(testInfo, 'QLT-001'), png);
      projects.track(seeded.projectId);

      await test.step('open the quality report', async () => {
        await page.goto(ROUTES.project.quality(seeded.projectId));
      });

      await test.step("QLT-001.AC1: 'Báo cáo chất lượng' shows 'Cần chú ý' with a finding at level 'Kém'", async () => {
        await expect(qualityReport(page)).toContainText('Cần chú ý');
        await expect(
          qualityReport(page).getByRole('listitem').filter({ hasText: 'Kém' }).first(),
        ).toBeVisible();
      });

      await test.step("QLT-001.AC2: one press of 'Vẫn xử lý' is the consent and opens the pipeline, no acknowledgement checkbox", async () => {
        await expect(page.getByRole('checkbox', { name: /Tôi đã đọc cảnh báo/u })).toHaveCount(0);
        // exact: the consent caption 'Vẫn xử lý: có thể phải vẽ tay tường bị sót.' must not match.
        await page.getByRole('button', { name: 'Vẫn xử lý', exact: true }).click();
        await expect(page).toHaveURL(new RegExp(`/projects/${seeded.projectId}/pipeline$`, 'u'));
      });
    },
  );

  test(
    'QLT-002 a good-quality drawing continues without the acknowledgement box',
    { tag: ['@QLT-002', '@fs-a'] },
    async ({ adminPage: page, api, projects, browser }, testInfo) => {
      // The env drawing (1600 × 1200) reads 'Cần chú ý' for resolution (short edge < 2000 px); twice its size meets
      // the "all metrics 'Tốt'" precondition with the same drawing (HEAL: QLT-002).
      const seeded = await createPipelineDrawingProject(
        api,
        uniqueSlug(testInfo, 'QLT-002'),
        await upscaledPng(browser, process.env.E2E_DRAWING_PNG ?? '', 2),
      );
      projects.track(seeded.projectId);

      await test.step("precondition: every quality metric reads 'Tốt' (otherwise the fixture drawing is wrong)", async () => {
        await page.goto(ROUTES.project.quality(seeded.projectId));
        await expect(
          qualityReport(page).getByRole('listitem').filter({ hasText: 'Tốt' }).first(),
        ).toBeVisible();
        await expect(
          qualityReport(page)
            .getByRole('listitem')
            .filter({ hasText: /Cần chú ý|Kém/u }),
        ).toHaveCount(0);
      });

      await test.step("QLT-002.AC1: the box 'Tôi đã đọc cảnh báo và vẫn muốn xử lý bản vẽ này' is not shown", async () => {
        await expect(
          page.getByRole('checkbox', { name: 'Tôi đã đọc cảnh báo và vẫn muốn xử lý bản vẽ này' }),
        ).toHaveCount(0);
        await expect(
          page.getByText('Tôi đã đọc cảnh báo và vẫn muốn xử lý bản vẽ này'),
        ).toHaveCount(0);
      });

      await test.step("QLT-002.AC2: 'Bắt đầu xử lý' opens the pipeline", async () => {
        await page.getByRole('button', { name: 'Bắt đầu xử lý', exact: true }).click();
        await expect(page).toHaveURL(new RegExp(`/projects/${seeded.projectId}/pipeline$`, 'u'));
      });
    },
  );

  test(
    'PRC-001 processing finishes for every floor with a drawing',
    { tag: ['@PRC-001', '@fs-a'] },
    async ({ adminPage: page, api, projects }, testInfo) => {
      const seeded = await createMeasuredFloorsProject(
        api,
        uniqueSlug(testInfo, 'PRC-001'),
        envDrawingPng(),
        ['Tầng 1', 'Tầng 2'],
      );
      projects.track(seeded.projectId);
      const n = String(seeded.floors.length);
      const floorIds = seeded.floors.map((floor) => esc(floor.id)).join('|');

      await test.step('open the processing screen', async () => {
        await page.goto(ROUTES.project.pipeline(seeded.projectId));
      });

      await test.step(`PRC-001.AC1: 'Đã xử lý xong N/N tầng' with N = floors with drawings`, async () => {
        await expect(overallStatus(page)).toHaveText(`Đã xử lý xong ${n}/${n} tầng`, {
          timeout: PIPELINE_TIMEOUT_MS,
        });
      });

      // floorId → its scale is unchecked (N16 readiness reason 'scaleUnresolved'); server data, not the screen's decision.
      const uncheckedScale = new Map<string, boolean>();

      await test.step('precondition: read from N16 whether each processed floor still has an unchecked scale', async () => {
        for (const floor of seeded.floors) {
          const res = await api.get(layerPathOf(seeded.projectId, floor.id));
          expect(res.status(), `setup: N16 of ${floor.name}`).toBe(200);
          const body = (await res.json()) as { readiness?: { reasons?: string[] } };
          uncheckedScale.set(
            floor.id,
            body.readiness?.reasons?.includes('scaleUnresolved') === true,
          );
        }
        testInfo.annotations.push({
          type: 'PRC-001 unchecked scale by floor',
          description: JSON.stringify(Object.fromEntries(uncheckedScale)),
        });
      });

      await test.step("PRC-001.AC2: 'Sang Duyệt tầng' opens the scale step of a processed floor when its scale is unchecked, otherwise its wall review", async () => {
        await page.getByRole('button', { name: 'Sang Duyệt tầng', exact: true }).click();
        const opened = new RegExp(
          `/projects/${seeded.projectId}/floors/(${floorIds})/(scale|layers/walls)$`,
          'u',
        );
        await expect(page).toHaveURL(opened);
        const floorId = opened.exec(new URL(page.url()).pathname)![1]!;
        const step = uncheckedScale.get(floorId) === true ? 'scale' : 'layers/walls';
        await expect(page).toHaveURL(
          new RegExp(`/projects/${seeded.projectId}/floors/${esc(floorId)}/${step}$`, 'u'),
        );
      });
    },
  );

  test(
    'PRC-002 failed processing names the step and offers recovery',
    { tag: ['@PRC-002', '@fs-a'] },
    async ({ adminPage: page, api, projects }, testInfo) => {
      // The crafted PNG passes upload checks and fails in the worker's first step (preprocess).
      const seeded = await createFailedRunProject(
        api,
        uniqueSlug(testInfo, 'PRC-002'),
        'FILE_CORRUPT',
      );
      projects.track(seeded.projectId);
      const failure = page.getByRole('alert').filter({ hasText: 'không hoàn tất được' });

      await test.step('open the processing screen and wait for the failure', async () => {
        await page.goto(ROUTES.project.pipeline(seeded.projectId));
      });

      await test.step("PRC-002.AC1: an error is shown and, for this file failure, no 'Sao chép mã lỗi' is offered", async () => {
        await expect(failure).toBeVisible({ timeout: PIPELINE_TIMEOUT_MS });
        // The negative runs only once the failure is on screen and its details are open.
        await page.getByRole('button', { name: 'Chi tiết kỹ thuật', exact: true }).click();
        await expect(page.getByRole('button', { name: 'Sao chép mã lỗi' })).toHaveCount(0);
      });

      await test.step(`PRC-002.AC2: the message reads 'Bước Tiền xử lý ở ${seeded.floorName} không hoàn tất được.' followed by 'Tệp bản vẽ bị hỏng nên không mở được.'`, async () => {
        // One regex so the order ("followed by") is enforced, not just both sentences somewhere.
        await expect(failure).toContainText(
          new RegExp(
            `Bước Tiền xử lý ở ${esc(seeded.floorName)} không hoàn tất được\\.[\\s\\S]*Tệp bản vẽ bị hỏng nên không mở được\\.`,
            'u',
          ),
        );
      });

      await test.step("PRC-002.AC3: 'Chọn tệp khác hoặc tải bản vẽ rõ hơn' is offered", async () => {
        const recovery = { name: 'Chọn tệp khác hoặc tải bản vẽ rõ hơn', exact: true } as const;
        await expect(
          page.getByRole('button', recovery).or(page.getByRole('link', recovery)).first(),
        ).toBeVisible();
      });

      await test.step("PRC-002.AC4: 'Đã xử lý xong N/N tầng' is not shown", async () => {
        await expect(page.getByText(/Đã xử lý xong (\d+)\/\1 tầng/u)).toHaveCount(0);
      });
    },
  );

  test(
    'PRC-005 a re-run never fakes progress or loses approved walls',
    { tag: ['@PRC-005', '@fs-a'] },
    async ({ adminPage: page, api, layerApi, projects }, testInfo) => {
      const seeded = await createPipelineDrawingProject(
        api,
        uniqueSlug(testInfo, 'PRC-005'),
        envDrawingPng(),
      );
      projects.track(seeded.projectId);
      const approved = 2;
      // N approved walls: the qc layer with its first two walls reviewed by a person.
      await writeLayer(layerApi, seeded.projectId, seeded.floorId, (levelId) => {
        const layer = qcLayer(levelId) as { walls: Record<string, unknown>[] };
        layer.walls = layer.walls.map((wall, index) =>
          index < approved ? { ...wall, reviewed: true, source: 'human', confidence: 1 } : wall,
        );
        return layer;
      });
      // Wall review counts approved walls in its 'Đã duyệt: N' group header (WallLayerList.tsx); the 'N/M tường đã
      // duyệt' text the test used exists only on the dashboard card (HEAL: PRC-005).
      const counter = `Đã duyệt: ${String(approved)}`;
      const wallCounter = page.getByRole('button', { name: /^Đã duyệt: \d+$/u });
      const rerun = page.getByRole('button', { name: 'Chạy lại từ bước này', exact: true });
      // AUD-006: only the re-run's own feedback counts — the step detail panel that holds the button and its warning
      // group, or an alert/status the press raises — with the AC's sentences, never any page text.
      const rerunFeedback = page
        .getByRole('complementary', { name: 'Chi tiết bước đang chọn' })
        .or(page.getByRole('alert'))
        .or(page.getByRole('status'));
      const honestMessage = rerunFeedback
        .getByText(
          new RegExp(
            `^Chưa phát được lệnh chạy lại|chưa .* được|sẽ dựng lại ${String(approved)} tường đã duyệt`,
            'u',
          ),
        )
        .first();
      let offered = false;

      await test.step('precondition: wall review shows the N approved walls', async () => {
        await page.goto(ROUTES.project.walls(seeded.projectId, seeded.floorId));
        await dismissTour(page);
        await expect(wallCounter).toHaveAccessibleName(counter);
      });

      await test.step("on the processing screen look for 'Chạy lại từ bước này' and try it", async () => {
        await page.goto(ROUTES.project.pipeline(seeded.projectId));
        await expect(overallStatus(page)).toHaveText('Đã xử lý xong 1/1 tầng', {
          timeout: PIPELINE_TIMEOUT_MS,
        });
        // HEAL-042 (AUD-020): the re-run control lives only in the step detail panel of /pipeline/graph
        // (PipelineGraphPanel.tsx, a step is selected on open); wait for that panel before deciding 'offered'.
        await page.goto(ROUTES.project.pipelineGraph(seeded.projectId));
        await dismissTour(page);
        // The panel sits inside the 'Chi tiết kỹ thuật' disclosure, closed on open (PipelineGraph.tsx:13).
        await page.getByRole('button', { name: 'Chi tiết kỹ thuật', exact: true }).click();
        await expect(
          page.getByRole('complementary', { name: 'Chi tiết bước đang chọn' }),
        ).toBeVisible();
        offered = (await rerun.count()) > 0;
        testInfo.annotations.push({ type: 'PRC-005 re-run offered', description: String(offered) });
        await expect(honestMessage, 'no re-run feedback before the press').toHaveCount(0);
        if (offered) {
          await rerun.click();
          const keep = page.getByLabel('Giữ lại phần đã duyệt');
          if ((await keep.count()) > 0) await keep.check();
        }
      });

      await test.step("PRC-005.AC1: the action is absent, says it cannot run, or warns about the N approved walls; no fake 'đang chạy'", async () => {
        await expect
          .poll(async () => {
            if (!offered) return (await rerun.count()) === 0 ? 'honest' : 'appeared';
            return (await honestMessage.count()) > 0 ? 'honest' : 'silent';
          })
          .toBe('honest');
        await expect
          .poll(
            holdsFor(async () => (await page.getByText('đang chạy').count()) === 0),
            { ...HOLD, intervals: [...HOLD.intervals] },
          )
          .toBe('held');
      });

      await test.step('PRC-005.AC2: the N walls are still approved, also after reload', async () => {
        await page.goto(ROUTES.project.walls(seeded.projectId, seeded.floorId));
        await dismissTour(page);
        await expect(wallCounter).toHaveAccessibleName(counter);
        await page.reload();
        await dismissTour(page);
        await expect(wallCounter).toHaveAccessibleName(counter);
      });
    },
  );
});
