// e2e-contract: RUL-001 fp=ef12debc6d97
// e2e-contract: RUL-002 fp=b5248283f0ac
// e2e-contract: RUL-003 fp=f17fe12ee8d9
//
// J-RULES on AppBack compose, profile A (`--grep @fs-a`). Plan section 4 "J-RULES". Each test seeds its own project.
import { randomUUID } from 'node:crypto';

import type { Locator, Page } from '@playwright/test';

import { ROUTES } from '@/routes/paths';

import { createProject } from '../../../qa/tests/support/phase03Seed';
import { dismissTour } from '../../fixtures/tour';
import { HOLD, expect, holdsFor, test, uniqueSlug } from './fixtures';
import { approveAll, qcProject, wallsOf, type Json } from './seed';

/** Mutable copy of HOLD (its `as const` intervals do not fit `expect.poll` options). */
const POLL = { timeout: HOLD.timeout, intervals: [...HOLD.intervals] };
const SUMMARY_LABELS = [
  'Luật đã kiểm',
  'Luật đạt',
  'Luật có gợi ý',
  'Luật cảnh báo',
  'Luật nghiêm trọng',
] as const;
const rerun = (page: Page): Locator =>
  page.getByRole('button', { name: 'Kiểm tra lại', exact: true });
/** The five-figure strip (a `dl`: label term, number definition). */
const summaryStrip = (page: Page): Locator =>
  page.locator('dl').filter({ hasText: 'Luật đã kiểm' });

/**
 * Critical default rule OPENING-IN-WALL ('Lỗ mở nằm trọn trong tường chứa nó', src/domain/rules/registry.ts): a window
 * on the 4000 mm bottom wall `walls[1]` at offset 3600 mm, 1200 mm wide, ends 800 mm past the wall's end.
 */
function withOverflowingWindow(layer: Json): Json {
  const wall = wallsOf(layer)[1]!;
  const id = `D-${randomUUID().replace(/-/gu, '').toUpperCase().slice(0, 20)}`;
  const window = {
    confidence: 0.9,
    reviewed: false,
    source: 'ai',
    heightMm: 1200,
    id,
    kind: 'window',
    offsetMm: 3600,
    sillHeightMm: 900,
    swing: 'fixed',
    wallId: wall.id,
    widthMm: 1200,
  };
  return {
    ...layer,
    walls: wallsOf(layer).map((item) =>
      item.id === wall.id
        ? { ...item, openingIds: [...((item.openingIds as string[]) ?? []), id] }
        : item,
    ),
    openings: [...((layer.openings as Json[]) ?? []), window],
  };
}

/** Number shown under `label` in the strip's text ("Luật đã kiểm12Luật đạt10…"). */
function figure(text: string, label: string): number {
  const match = new RegExp(`${label}\\s*([\\d.]+)`, 'u').exec(text);
  if (match === null) throw new Error(`no number under "${label}" in "${text}"`);
  return Number(match[1]!.replace(/\./gu, ''));
}

test.describe('Rule check @J-RULES', () => {
  test(
    'RUL-001 running the rule check gives consistent totals',
    { tag: ['@RUL-001', '@fs-a'] },
    async ({ adminPage: page, layerApi, projects }, testInfo) => {
      const [floor] = await qcProject(layerApi, projects, uniqueSlug(testInfo, 'RUL-001'));
      let text = '';

      await test.step("open the rule report and press 'Kiểm tra lại'", async () => {
        await page.goto(ROUTES.project.rules(floor!.projectId));
        await dismissTour(page, { waitMs: 3_000 });
        await rerun(page).click();
        await expect(page.getByText('Đang kiểm tra', { exact: true })).toHaveCount(0);
      });

      await test.step('RUL-001.AC1: the summary shows the total checked and the count per outcome', async () => {
        await expect(summaryStrip(page)).toHaveText(
          new RegExp(SUMMARY_LABELS.map((label) => `${label}\\s*[\\d.]+`).join('\\s*'), 'u'),
        );
        // The figures count up: read them once they stopped changing for a full second.
        let last = '';
        await expect
          .poll(
            async () => {
              const now = (await summaryStrip(page).textContent()) ?? '';
              const settled = now === last;
              last = now;
              return settled;
            },
            { message: 'summary figures settled', intervals: [1_000], timeout: 20_000 },
          )
          .toBe(true);
        text = last;
      });

      await test.step('RUL-001.AC2: the total checked equals the sum of the outcome counts', async () => {
        const [total, ...outcomes] = SUMMARY_LABELS.map((label) => figure(text, label));
        expect(total).toBe(outcomes.reduce((sum, value) => sum + value, 0));
      });
    },
  );

  test(
    'RUL-002 no model means no rule result, never a pass',
    { tag: ['@RUL-002', '@fs-a'] },
    async ({ adminPage: page, api, projects }, testInfo) => {
      const project = await createProject(api, uniqueSlug(testInfo, 'RUL-002'), 2);
      projects.track(project.projectId);

      await test.step('open the rule report of a project with floors and no processed drawing', async () => {
        await page.goto(ROUTES.project.rules(project.projectId));
        await dismissTour(page, { waitMs: 3_000 });
      });

      await test.step("RUL-002.AC1: 'Chưa có mô hình để kiểm tra luật' is shown", async () => {
        await expect(
          page.getByText('Chưa có mô hình để kiểm tra luật', { exact: true }),
        ).toBeVisible();
      });

      await test.step("RUL-002.AC2: no 'Không có vi phạm', 'Luật đạt' or ratio like '23/23'", async () => {
        await expect(page.getByText('Không có vi phạm')).toHaveCount(0);
        await expect(page.getByText('Luật đạt')).toHaveCount(0);
        await expect(page.getByText(/\b\d+\/\d+\b/u)).toHaveCount(0);
      });

      await test.step("RUL-002.AC3: 'Kiểm tra lại' is absent or disabled", async () => {
        await expect(
          page.getByRole('button', { name: 'Kiểm tra lại', exact: true, disabled: false }),
        ).toHaveCount(0);
      });
    },
  );

  test(
    'RUL-003 going to export with serious findings asks once',
    { tag: ['@RUL-003', '@fs-a'] },
    async ({ adminPage: page, layerApi, projects, downloads }, testInfo) => {
      // Approved floor (every entity reviewed, person-confirmed scale) that still breaks the critical OPENING-IN-WALL rule.
      const [floor] = await qcProject(layerApi, projects, uniqueSlug(testInfo, 'RUL-003'), {
        layer: (layer) => approveAll(withOverflowingWindow(layer)),
        scale: true,
      });
      const projectId = floor!.projectId;
      const seriousQuestion = page.getByRole('dialog').filter({ hasText: /lỗi nghiêm trọng/u });

      await test.step('precondition: the rule report has a serious finding', async () => {
        await page.goto(ROUTES.project.rules(projectId));
        await dismissTour(page, { waitMs: 3_000 });
        await expect(page.getByText(/^\d+ luật vi phạm nghiêm trọng$/u)).toBeVisible();
      });

      await test.step("press 'Sang Xuất'", async () => {
        await page.getByRole('button', { name: 'Sang Xuất', exact: true }).click();
      });

      await test.step("RUL-003.AC1: dialog 'Sang Xuất khi còn lỗi nghiêm trọng?' offers 'Ở lại sửa' and 'Vẫn sang Xuất'", async () => {
        const dialog = page
          .getByRole('dialog')
          .filter({ hasText: 'Sang Xuất khi còn lỗi nghiêm trọng?' });
        await expect(dialog).toBeVisible();
        await expect(dialog.getByRole('button', { name: 'Ở lại sửa', exact: true })).toBeVisible();
        await expect(
          dialog.getByRole('button', { name: 'Vẫn sang Xuất', exact: true }),
        ).toBeVisible();
      });

      await test.step("choose 'Vẫn sang Xuất', then press 'Xuất' on the Export Panel", async () => {
        await page.getByRole('button', { name: 'Vẫn sang Xuất', exact: true }).click();
        await expect(page).toHaveURL(new RegExp(`/projects/${projectId}/export$`, 'u'));
        await dismissTour(page, { waitMs: 3_000 });
        await page
          .getByRole('radiogroup', { name: 'Định dạng xuất' })
          .getByRole('radio', { name: /\(\.json\)/u })
          .click();
        await page.getByRole('button', { name: 'Xuất .json', exact: true }).click();
      });

      await test.step('RUL-003.AC2: the Export Panel opened and no further serious-findings question before the file', async () => {
        await expect(page).toHaveURL(new RegExp(`/projects/${projectId}/export$`, 'u'));
        const file = await downloads.saved(0);
        expect(file.name).toMatch(/\.json$/u);
        await expect
          .poll(
            holdsFor(async () => (await seriousQuestion.count()) === 0),
            POLL,
          )
          .toBe('held');
        await expect(
          page.getByRole('alertdialog').filter({ hasText: /nghiêm trọng/u }),
        ).toHaveCount(0);
      });
    },
  );
});
