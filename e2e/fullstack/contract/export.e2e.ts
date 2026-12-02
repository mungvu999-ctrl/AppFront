// e2e-contract: EXP-001 fp=86b5f5279dcf
// e2e-contract: EXP-002 fp=7de626e684f3
// e2e-contract: EXP-003 fp=aa93fac7f104
// e2e-contract: EXP-005 fp=e127c1bb4e6b
// e2e-contract: EXP-009 fp=731af5bf7ee3
// e2e-contract: EXP-011 fp=e99a2aeac1af
// e2e-contract: EXP-012 fp=d5a936b7dd8a
//
// J-EXPORT / J-EXPORT-ACCESS on AppBack compose, profile A (`--grep @fs-a`). Plan section 4 "J-EXPORT".
// Each test seeds its own project; "approved floor with confirmed scale" = qc floor with every entity reviewed
// (seed.ts). The only interception is EXP-005's fault on the export graph request (POST …/exports).
import { readFileSync, statSync } from 'node:fs';

import type { Locator, Page } from '@playwright/test';

import { ROUTES } from '@/routes/paths';

import { createProject } from '../../../qa/tests/support/phase03Seed';
import { dismissTour } from '../../fixtures/tour';
import {
  HOLD,
  expect,
  holdsFor,
  serverFault,
  signInThroughForm,
  slugFloorName,
  test,
  uniqueSlug,
} from './fixtures';
import { approveAll, cleanLayer, qcProject } from './seed';

const READY_TEXT = 'Sẵn sàng xuất';
const UNAPPROVED_WARNING = 'Còn tầng chưa được duyệt. Vẫn xuất được, nhưng nên kiểm tra lại trước.';
const FAILURE_TEXT = 'Không xuất được tệp lần này.';
/** A .glb is built in a worker: slower than the instant .json. */
const GLB_TIMEOUT_MS = 120_000;
/** Mutable copy of HOLD (its `as const` intervals do not fit `expect.poll` options). */
const POLL = { timeout: HOLD.timeout, intervals: [...HOLD.intervals] };

const formatGroup = (page: Page): Locator =>
  page.getByRole('radiogroup', { name: 'Định dạng xuất' });
const formatRadio = (page: Page, ext: 'json' | 'glb'): Locator =>
  formatGroup(page).getByRole('radio', { name: ext === 'json' ? /\(\.json\)/u : /\(\.glb\)/u });
const history = (page: Page): Locator => page.getByRole('region', { name: 'Tệp đã xuất' });
/** Body rows only: the header row has column headers, not cells. */
const historyRows = (page: Page): Locator =>
  history(page)
    .getByRole('row')
    .filter({ has: page.getByRole('cell') });
const exportedStatus = (page: Page): Locator =>
  page.getByRole('status').filter({ hasText: /^Đã xuất / });
const preflight = (page: Page): Locator =>
  page.getByRole('region', { name: 'Kiểm tra trước khi xuất' });
const confirmDialog = (page: Page): Locator =>
  page.getByRole('alertdialog', { name: 'Xác nhận xuất' });
const scopeFloor = (page: Page, floorName: string): Locator =>
  page
    .getByRole('region', { name: 'Phạm vi' })
    .getByRole('checkbox', { name: floorName, exact: true });

/** True when some match of `locator` has a real on-screen box (an sr-only live region is 1 × 1 px). */
const shownOnScreen = (locator: Locator) => (): Promise<boolean> =>
  locator.evaluateAll((elements) =>
    elements.some((element) => {
      const box = element.getBoundingClientRect();
      return box.width > 1 && box.height > 1;
    }),
  );

async function openExport(page: Page, projectId: string): Promise<void> {
  await page.goto(ROUTES.project.export(projectId));
  await expect(formatGroup(page), 'setup: export panel loaded').toBeVisible();
  await dismissTour(page, { waitMs: 3_000 });
}

test.describe('Export @J-EXPORT', () => {
  test(
    'EXP-001 engineer exports the spatial data as .json and gets the file',
    { tag: ['@EXP-001', '@fs-a'] },
    async ({ adminPage: page, layerApi, projects, downloads }, testInfo) => {
      const [floor] = await qcProject(layerApi, projects, uniqueSlug(testInfo, 'EXP-001'), {
        // Rule-clean, approved, scale confirmed: the scenario's "no open rule findings" precondition (HEAL-005).
        layer: (_layer, levelId) => approveAll(cleanLayer(levelId)),
        scale: true,
      });
      let before = 0;

      await test.step('precondition: export panel of a fully approved project with no open rule findings', async () => {
        await openExport(page, floor!.projectId);
        // Runtime wording for zero findings (exportPanelGateway.ts); the old text was a Storybook fixture (HEAL-012).
        await expect(preflight(page)).toContainText('Không còn vi phạm nào.');
        before = await historyRows(page).count();
      });

      await test.step("EXP-001.AC1: 'Sẵn sàng xuất' shown, no unapproved-floor warning", async () => {
        await expect(page.getByText(READY_TEXT, { exact: true })).toBeVisible();
        await expect(page.getByText(UNAPPROVED_WARNING)).toHaveCount(0);
      });

      await test.step("set 'Định dạng xuất' to .json and press 'Xuất'", async () => {
        await formatRadio(page, 'json').click();
        await expect(formatRadio(page, 'json')).toHaveAttribute('aria-checked', 'true');
        await page.getByRole('button', { name: 'Xuất .json', exact: true }).click();
      });

      const file = await downloads.saved(0);

      await test.step("EXP-001.AC2: 'Đã xuất <tên tệp>' is shown and the .json file has that name", async () => {
        await expect(exportedStatus(page)).toHaveText(`Đã xuất ${file.name}`);
        // CR-001 rejected: the message must be visible, not only an sr-only live region.
        await expect
          .poll(shownOnScreen(page.getByText(`Đã xuất ${file.name}`, { exact: true })), {
            message: 'message visible on screen',
          })
          .toBe(true);
        expect(file.name).toMatch(/\.json$/u);
      });

      await test.step("EXP-001.AC3: 'Tệp đã xuất' has exactly one more row with name, time and non-zero size", async () => {
        await expect(historyRows(page)).toHaveCount(before + 1);
        const row = historyRows(page).filter({ hasText: file.name });
        await expect(row).toHaveCount(1);
        await expect(row.getByRole('cell')).toHaveText([file.name, /\S/u, /[1-9]/u, /Tải về lại/u]);
      });

      await test.step('EXP-001.AC4: the downloaded file is not empty and parses as JSON', async () => {
        expect(statSync(file.path).size).not.toBe(0);
        expect(() => JSON.parse(readFileSync(file.path, 'utf8')) as unknown).not.toThrow();
      });

      await test.step("EXP-001.AC5: no failure text, 'Định dạng xuất' still visible", async () => {
        await expect(page.getByText(FAILURE_TEXT)).toHaveCount(0);
        await expect(formatGroup(page)).toBeVisible();
      });
    },
  );

  test(
    "EXP-002 engineer exports a floor's 3D model as .glb",
    { tag: ['@EXP-002', '@fs-a'] },
    async ({ adminPage: page, layerApi, projects, downloads }, testInfo) => {
      const floorName = slugFloorName();
      const [floor] = await qcProject(layerApi, projects, uniqueSlug(testInfo, 'EXP-002'), {
        floors: [floorName.name],
        layer: approveAll,
      });
      let before = 0;

      await test.step(`open export, choose .glb and keep only '${floorName.name}' in 'Phạm vi'`, async () => {
        await openExport(page, floor!.projectId);
        before = await historyRows(page).count();
        await formatRadio(page, 'glb').click();
        await scopeFloor(page, floorName.name).check();
      });

      await test.step("EXP-002.AC1: with .glb and the floor selected, 'Xuất' is enabled", async () => {
        await expect(formatRadio(page, 'glb')).toHaveAttribute('aria-checked', 'true');
        await expect(scopeFloor(page, floorName.name)).toBeChecked();
        await expect(page.getByRole('button', { name: 'Xuất .glb', exact: true })).toBeEnabled();
      });

      await test.step("press 'Xuất'", async () => {
        await page.getByRole('button', { name: 'Xuất .glb', exact: true }).click();
        await expect(historyRows(page)).toHaveCount(before + 1, { timeout: GLB_TIMEOUT_MS });
      });

      const file = await downloads.saved(0);

      await test.step('EXP-002.AC2: a .glb whose name contains the floor slug is downloaded', async () => {
        expect(file.name).toMatch(/\.glb$/u);
        // Slug written by hand ('Tầng e2e <hex6>' → 'tang-e2e-<hex6>'), not computed with the app's slug function.
        expect(file.name).toContain(floorName.slug);
      });

      await test.step("EXP-002.AC3: the file is not empty and begins with 'glTF'", async () => {
        const bytes = readFileSync(file.path);
        expect(bytes.length).not.toBe(0);
        expect(bytes.subarray(0, 4).toString('latin1')).toBe('glTF');
      });

      await test.step("EXP-002.AC4: 'Tệp đã xuất' has exactly one more row with that file name", async () => {
        await expect(historyRows(page)).toHaveCount(before + 1);
        await expect(historyRows(page).filter({ hasText: file.name })).toHaveCount(1);
      });
    },
  );

  test(
    'EXP-003 unapproved floor: warned, asked to confirm, and still able to export',
    { tag: ['@EXP-003', '@fs-a'] },
    async ({ adminPage: page, layerApi, projects, downloads }, testInfo) => {
      // qc layer as the machine left it: walls not reviewed, so 'Tầng 1' is processed but not approved.
      const [floor] = await qcProject(layerApi, projects, uniqueSlug(testInfo, 'EXP-003'));
      const { projectId, floorName } = floor!;
      let before = 0;

      await test.step(`open export and select '${floorName}' in 'Phạm vi'`, async () => {
        await openExport(page, projectId);
        before = await historyRows(page).count();
        await scopeFloor(page, floorName).check();
      });

      await test.step(`EXP-003.AC1: 'Kiểm tra trước khi xuất' shows 'Còn 1 tầng chưa duyệt: ${floorName}.'`, async () => {
        await expect(preflight(page)).toContainText(`Còn 1 tầng chưa duyệt: ${floorName}.`);
      });

      await test.step(`EXP-003.AC2: '${floorName}' carries 'Chưa duyệt' and its checkbox can be ticked`, async () => {
        // The project has this one floor only, so the scope's single badge belongs to it.
        const scope = page.getByRole('region', { name: 'Phạm vi' });
        await expect(scope.getByRole('checkbox')).toHaveCount(1);
        await expect(scope.getByText('Chưa duyệt', { exact: true })).toBeVisible();
        await expect(scopeFloor(page, floorName)).toBeChecked();
      });

      await test.step("select .json and press 'Xuất'", async () => {
        await formatRadio(page, 'json').click();
        await page.getByRole('button', { name: 'Xuất .json', exact: true }).click();
      });

      await test.step("EXP-003.AC3: a dialog ending '… Vẫn xuất?' offers 'Duyệt trước' and 'Vẫn xuất'", async () => {
        await expect(confirmDialog(page).getByText(/Vẫn xuất\?$/u)).toBeVisible();
        await expect(
          confirmDialog(page).getByRole('button', { name: 'Duyệt trước', exact: true }),
        ).toBeVisible();
        await expect(
          confirmDialog(page).getByRole('button', { name: 'Vẫn xuất', exact: true }),
        ).toBeVisible();
      });

      await test.step("choose 'Duyệt trước'", async () => {
        await confirmDialog(page).getByRole('button', { name: 'Duyệt trước', exact: true }).click();
      });

      await test.step("EXP-003.AC4: after 'Duyệt trước' no file is downloaded and 'Tệp đã xuất' gains no row", async () => {
        await expect
          .poll(
            holdsFor(() => downloads.count === 0),
            POLL,
          )
          .toBe('held');
        // Q-032: 'Duyệt trước' may leave the panel; the history is re-read on /export.
        await openExport(page, projectId);
        await expect(historyRows(page)).toHaveCount(before);
      });

      await test.step("return to export, press 'Xuất' again and choose 'Vẫn xuất'", async () => {
        await formatRadio(page, 'json').click();
        await page.getByRole('button', { name: 'Xuất .json', exact: true }).click();
        await confirmDialog(page).getByRole('button', { name: 'Vẫn xuất', exact: true }).click();
      });

      const file = await downloads.saved(0);

      await test.step("EXP-003.AC5: 'Đã xuất <tên tệp>' is shown and 'Tệp đã xuất' gains exactly one row", async () => {
        await expect(exportedStatus(page)).toHaveText(`Đã xuất ${file.name}`);
        // CR-001 rejected: visible confirmation, not only an sr-only live region.
        await expect
          .poll(shownOnScreen(page.getByText(`Đã xuất ${file.name}`, { exact: true })), {
            message: 'message visible on screen',
          })
          .toBe(true);
        await expect(historyRows(page)).toHaveCount(before + 1);
        await expect(historyRows(page).filter({ hasText: file.name })).toHaveCount(1);
      });
    },
  );

  test(
    'EXP-005 a failed export says so and leaves no file behind',
    { tag: ['@EXP-005', '@fs-a'] },
    async ({ adminPage: page, layerApi, projects, downloads }, testInfo) => {
      const [floor] = await qcProject(layerApi, projects, uniqueSlug(testInfo, 'EXP-005'), {
        // Rule-clean, approved, scale confirmed: the scenario's "no open rule findings" precondition (HEAL-005).
        layer: (_layer, levelId) => approveAll(cleanLayer(levelId)),
        scale: true,
      });
      let before = 0;

      await test.step('precondition: approved project open on export; the export request is made to fail', async () => {
        await openExport(page, floor!.projectId);
        before = await historyRows(page).count();
        await expect(page.getByText(READY_TEXT, { exact: true })).toBeVisible();
        // The .json export first fetches the permission-checked graph (`POST /api/projects/:id/exports`).
        await serverFault(page, 'POST', /^\/api\/projects\/[^/]+\/exports$/u);
      });

      await test.step("set .json and press 'Xuất'", async () => {
        await formatRadio(page, 'json').click();
        await page.getByRole('button', { name: 'Xuất .json', exact: true }).click();
      });

      await test.step("EXP-005.AC1: 'Không xuất được tệp lần này.' and 'Xuất chưa thành công'", async () => {
        await expect(page.getByText('Xuất chưa thành công', { exact: true })).toBeVisible();
        await expect(page.getByText(FAILURE_TEXT)).toBeVisible();
      });

      await test.step("EXP-005.AC2: 'Tệp đã xuất' gains no row", async () => {
        await expect(historyRows(page)).toHaveCount(before);
      });

      await test.step("EXP-005.AC3: no file downloaded and no 'Đã xuất'", async () => {
        await expect
          .poll(
            holdsFor(() => downloads.count === 0),
            POLL,
          )
          .toBe('held');
        await expect(exportedStatus(page)).toHaveCount(0);
      });

      await test.step("EXP-005.AC4: 'Định dạng xuất' still visible", async () => {
        await expect(formatGroup(page)).toBeVisible();
      });
    },
  );

  test(
    "EXP-009 export before anything is processed shows 'nothing to export'",
    { tag: ['@EXP-009', '@fs-a'] },
    async ({ adminPage: page, api, projects, downloads }, testInfo) => {
      // Two floors, no drawing, no layer: nothing has finished processing.
      const project = await createProject(api, uniqueSlug(testInfo, 'EXP-009'), 2);
      projects.track(project.projectId);
      const exportJson = page.getByRole('button', { name: 'Xuất .json', exact: true });

      await test.step('open export', async () => {
        await page.goto(ROUTES.project.export(project.projectId));
        await dismissTour(page, { waitMs: 3_000 });
      });

      await test.step("EXP-009.AC1: the panel shows 'Chưa có mô hình để xuất'", async () => {
        await expect(page.getByText('Chưa có mô hình để xuất', { exact: true })).toBeVisible();
      });

      await test.step("EXP-009.AC2: 'Sẵn sàng xuất' is not shown", async () => {
        await expect(page.getByText(READY_TEXT)).toHaveCount(0);
      });

      await test.step('try to export as .json (only if the panel offers it)', async () => {
        if ((await formatRadio(page, 'json').count()) > 0) await formatRadio(page, 'json').click();
        if ((await exportJson.count()) > 0 && (await exportJson.isEnabled()))
          await exportJson.click();
      });

      await test.step("EXP-009.AC3: no download and 'Tệp đã xuất' gains no row", async () => {
        await expect(page.getByRole('button', { name: /^Xuất /u, disabled: false })).toHaveCount(0);
        await expect
          .poll(
            holdsFor(() => downloads.count === 0),
            POLL,
          )
          .toBe('held');
        await expect(historyRows(page)).toHaveCount(0);
      });
    },
  );

  test(
    "EXP-011 double-clicking 'Xuất' produces one file and one row",
    { tag: ['@EXP-011', '@fs-a'] },
    async ({ adminPage: page, layerApi, projects, downloads }, testInfo) => {
      const [floor] = await qcProject(layerApi, projects, uniqueSlug(testInfo, 'EXP-011'), {
        layer: approveAll,
        scale: true,
      });
      let before = 0;

      await test.step("open export, select .json and double-click 'Xuất'", async () => {
        await openExport(page, floor!.projectId);
        before = await historyRows(page).count();
        await formatRadio(page, 'json').click();
        await page.getByRole('button', { name: 'Xuất .json', exact: true }).dblclick();
        await expect(historyRows(page)).not.toHaveCount(before);
      });

      await test.step('EXP-011.AC1: exactly one file is downloaded', async () => {
        await expect
          .poll(
            holdsFor(() => downloads.count === 1),
            POLL,
          )
          .toBe('held');
      });

      await test.step("EXP-011.AC2: 'Tệp đã xuất' has exactly one more row", async () => {
        await expect(historyRows(page)).toHaveCount(before + 1);
      });
    },
  );
});

test.describe('Export access @J-EXPORT-ACCESS', () => {
  test(
    'EXP-012 a signed-in non-member cannot export',
    { tag: ['@EXP-012', '@fs-a'] },
    async ({ page, layerApi, projects, nonMemberEngineer }, testInfo) => {
      // Seeded by the admin; the pool engineer is never added as a member. `page` is a fresh, signed-out context.
      const [floor] = await qcProject(layerApi, projects, uniqueSlug(testInfo, 'EXP-012'), {
        layer: approveAll,
        scale: true,
      });
      let downloads = 0;
      page.on('download', () => {
        downloads += 1;
      });
      const exportButton = page.getByRole('button', { name: 'Xuất .json', exact: true });
      const confirm = confirmDialog(page).getByRole('button', { name: 'Vẫn xuất', exact: true });
      // Denials the app can show instead of the panel: the project gate, or BR-211's permission caption.
      const notFound = page.getByText(/^Không tìm thấy dự án này/u);
      const forbiddenCaption = page.getByText(
        'Chỉ chủ dự án hoặc thành viên được mời mới xuất được bản vẽ này.',
        { exact: true },
      );
      // BR-211's server refusal after a press (the AC allows 'Xuất' to stay shown with it).
      const refusal = page.getByText(/^Tài khoản này không có quyền xuất mô hình/u);

      await test.step('sign in as the non-member engineer through the form and open the export panel', async () => {
        await signInThroughForm(page, nonMemberEngineer.email, nonMemberEngineer.password);
        await page.goto(ROUTES.project.export(floor!.projectId));
        await dismissTour(page, { waitMs: 3_000 });
        // AUD-004: a settled screen before trying, so a slow or blank page cannot pass AC1 by never being tried.
        await expect(
          formatGroup(page).or(notFound).or(forbiddenCaption).first(),
          'setup: the export panel or a denial message is shown',
        ).toBeVisible();
      });

      await test.step("try to export: press 'Xuất' if offered, 'Vẫn xuất' if asked", async () => {
        const panelShown = await formatGroup(page).isVisible();
        const branch = panelShown
          ? 'format group'
          : (await notFound.isVisible())
            ? 'Không tìm thấy dự án này'
            : 'permission caption';
        testInfo.annotations.push({ type: 'EXP-012 settled screen', description: branch });
        if (!panelShown) return;
        await formatRadio(page, 'json').click();
        const offered = await exportButton.isEnabled();
        testInfo.annotations.push({ type: "EXP-012 'Xuất' enabled", description: String(offered) });
        if (!offered) return;
        await exportButton.click();
        // Bounded wait for the press's outcome so a late 'Vẫn xuất?' question is still answered (not an assertion).
        const reacted = await confirm
          .or(refusal)
          .or(exportedStatus(page))
          .first()
          .waitFor({ state: 'visible', timeout: HOLD.timeout })
          .then(
            () => true,
            () => false,
          );
        testInfo.annotations.push({
          type: 'EXP-012 press reaction seen',
          description: String(reacted),
        });
        if (await confirm.isVisible()) await confirm.click();
      });

      await test.step("EXP-012.AC1: no file downloaded, no row in 'Tệp đã xuất', no 'Đã xuất' message", async () => {
        await expect
          .poll(
            holdsFor(() => downloads === 0),
            POLL,
          )
          .toBe('held');
        await expect(historyRows(page)).toHaveCount(0);
        await expect(page.getByText(/^Đã xuất /u)).toHaveCount(0);
      });
    },
  );
});
