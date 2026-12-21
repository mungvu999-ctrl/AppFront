// e2e-contract: MAIN-002 fp=12184f84f352
// e2e-contract: MAIN-001 fp=582b08522c8a
/**
 * End-to-end journeys. MAIN-002 (profile B, real ML, `@fs-b`): drawing set → floors → stack → roof → 3D → export.
 * MAIN-001 (profile A, fake ML, `@fs-a`): one drawing → processing → review → 3D → export.
 * Wall approval and scale confirmation are setup (one #35 write per floor through the FE schema); the roof review,
 * processing, 3D and export are driven through the screens.
 */
import { readFileSync } from 'node:fs';

import type { APIRequestContext, Locator, Page } from '@playwright/test';

import { FloorLayerWriteSchema } from '@/api/schemas/spatialLayer';
import { ROUTES } from '@/routes/paths';

import { createProject, envDrawingPng, listFloors } from '../../../qa/tests/support/phase03Seed';
import { dismissTour } from '../../fixtures/tour';
import { passPreUpload } from '../../fixtures/preUpload';
import { waitForApi } from '../apiWatch';
import { AUTOSAVE_TIMEOUT_MS, PIPELINE_TIMEOUT_MS } from '../env';
import {
  expect,
  needsEnvFile,
  requireDrawingSets,
  requireEnvFile,
  slugFloorName,
  test,
  uniqueSlug,
  type Downloads,
} from './fixtures';
import {
  ASSEMBLY_TIMEOUT_MS,
  BUILD_TIMEOUT_MS,
  READ_TIMEOUT_MS,
  ROOF_APPROVED,
  ROOF_NEEDS_REVIEW,
  confirmSet,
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
import { approveAll, type Json } from './seed';

const esc = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');
const floorRow = (page: Page, name: string): Locator =>
  page.getByRole('row', { name: new RegExp(`^${esc(name)}, cao độ `, 'u') });
const summary = (page: Page): Locator =>
  page.getByRole('status').filter({ hasText: /^Đã (?:xử lý )?xong / });
const historyRows = (page: Page): Locator =>
  page
    .getByRole('region', { name: 'Tệp đã xuất' })
    .getByRole('row')
    .filter({ has: page.getByRole('cell') });

/** Setup: every wall/opening/room/furniture item of the floor reviewed by a person, its scale confirmed as measured. */
async function approveFloorAndConfirmScale(
  api: APIRequestContext,
  projectId: string,
  floorId: string,
): Promise<void> {
  const path = `/api/projects/${projectId}/floors/${floorId}/spatial/layer`;
  const read = await api.get(path);
  expect(read.status(), `setup: GET ${path}`).toBe(200);
  const doc = (await read.json()) as {
    revision: number;
    level: { scaleMillimetresPerPixel?: number };
    layer: Json;
  };
  const layer = Object.fromEntries(
    Object.entries(doc.layer).filter(([key]) => !key.startsWith('suggestion')),
  );
  const scale = doc.level.scaleMillimetresPerPixel;
  const data = {
    baseVersion: doc.revision,
    body: {
      layer: approveAll(layer),
      ...(scale === undefined
        ? {}
        : { scaleMillimetresPerPixel: scale, scaleEvidence: 'measured' }),
    },
  };
  FloorLayerWriteSchema.parse(data);
  const put = await api.put(path, { data });
  expect(put.status(), `setup: PUT ${path} (approve + scale)`).toBe(200);
}

/** Opens the Export Panel with `ext` selected; returns the history row count before exporting. */
async function openExport(page: Page, projectId: string, ext: 'json' | 'glb'): Promise<number> {
  await page.goto(ROUTES.project.export(projectId));
  await dismissTour(page);
  const formats = page.getByRole('radiogroup', { name: 'Định dạng xuất' });
  await formats.getByRole('radio', { name: new RegExp(`\\(\\.${ext}\\)`, 'u') }).click();
  return historyRows(page).count();
}

/** Presses 'Xuất .<ext>' and answers 'Vẫn xuất' when the unreviewed-floor question shows up. */
async function pressExport(page: Page, ext: 'json' | 'glb'): Promise<void> {
  await page.getByRole('button', { name: `Xuất .${ext}`, exact: true }).click();
  const still = page
    .getByRole('alertdialog', { name: 'Xác nhận xuất' })
    .getByRole('button', { name: 'Vẫn xuất' });
  const asked = await still.waitFor({ timeout: 3_000 }).then(
    () => true,
    () => false,
  );
  if (asked) await still.click();
}

/** Distinct colours in a sample of a PNG (decoded on about:blank, which has no CSP). */
async function distinctColours(page: Page, png: Buffer): Promise<number> {
  const scratch = await page.context().newPage();
  try {
    return await scratch.evaluate(
      async (src) => {
        const img = new Image();
        img.src = src;
        await img.decode();
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (ctx === null) return 0;
        ctx.drawImage(img, 0, 0);
        const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        const seen = new Set<number>();
        for (let i = 0; i < data.length && seen.size < 64; i += 4 * 97)
          seen.add((data[i]! << 16) | (data[i + 1]! << 8) | data[i + 2]!);
        return seen.size;
      },
      `data:image/png;base64,${png.toString('base64')}`,
    );
  } finally {
    await scratch.close();
  }
}

/** Plan cards get new floors `<prefix> 1..n`; returns names grouped by the sheet (`<file> · trang <n>`) they come from. */
async function assignPlanFloors(
  page: Page,
  prefix: string,
): Promise<{ names: string[]; bySheet: Map<string, string[]> }> {
  const names: string[] = [];
  const bySheet = new Map<string, string[]>();
  for (const card of await figureCards(page).all()) {
    const kind = card.getByLabel('Loại hình');
    if ((await kind.count()) === 0 || (await kind.inputValue()) !== 'plan') continue;
    const name = `${prefix} ${String(names.length + 1)}`;
    await card.getByLabel('Tầng của hình này').selectOption({ label: 'Tạo tầng mới' });
    await card.getByLabel('Tên tầng mới').fill(name);
    names.push(name);
    const sheet = (await card.getByRole('article').getAttribute('aria-label')) ?? '';
    bySheet.set(sheet, [...(bySheet.get(sheet) ?? []), name]);
  }
  return { names, bySheet };
}

/**
 * Enters every proposed elevation and height explicitly. shortcut: no recorded fixture values exist yet
 * (`sets.json`, plan section 5), so the values typed are the ones the machine shows; switch to the recorded values
 * once the owner records them.
 */
async function enterLevelValues(page: Page): Promise<void> {
  const rows = houseBlock(page)
    .getByRole('row')
    .filter({ has: page.getByRole('button', { name: /^Sửa cốt của / }) });
  for (const row of await rows.all()) {
    const name = (
      (await row.getByRole('button', { name: /^Sửa cốt của / }).getAttribute('aria-label')) ?? ''
    ).slice('Sửa cốt của '.length);
    const text = (await row.textContent()) ?? '';
    const elevation = /([+−]\d[\d.]*|±0\.000) m/u.exec(text)?.[1];
    const height = /(\d[\d.]*) mm/u.exec(text)?.[1];
    const fields: [string, string, string | undefined][] = [
      [
        'cốt',
        'Cốt',
        elevation === undefined
          ? undefined
          : elevation === '±0.000'
            ? '0'
            : `${elevation.startsWith('−') ? '-' : ''}${elevation.slice(1).replace(/\./gu, '')}`,
      ],
      ['chiều cao', 'Chiều cao', height?.replace(/\./gu, '')],
    ];
    for (const [lower, title, mm] of fields) {
      if (mm === undefined) continue;
      await page.getByRole('button', { name: `Sửa ${lower} của ${name}`, exact: true }).click();
      const input = page.getByLabel(`${title} của ${name} (mm)`, { exact: true });
      await input.fill(mm);
      await input.press('Enter');
    }
  }
}

async function savedJson(
  downloads: Downloads,
  index: number,
): Promise<{ name: string; levels: unknown[] }> {
  const file = await downloads.saved(index);
  const parsed = JSON.parse(readFileSync(file.path, 'utf8')) as { levels?: unknown[] };
  return { name: file.name, levels: parsed.levels ?? [] };
}

test.describe('End to end from a drawing set @J-DRAWING-SET', () => {
  test(
    'MAIN-002 drawing set → floors → stack → roof → 3D → export',
    { tag: ['@MAIN-002', '@fs-b'], annotation: needsEnvFile('E2E_SET_HOUSE') },
    async ({ adminPage, api, projects, downloads }, testInfo) => {
      test.setTimeout(READ_TIMEOUT_MS + BUILD_TIMEOUT_MS + ASSEMBLY_TIMEOUT_MS + 900_000);
      const file = requireEnvFile('E2E_SET_HOUSE');
      const project = await createProject(api, uniqueSlug(testInfo, 'MAIN-002'), 0);
      const projectId = projects.track(project.projectId);
      await requireDrawingSets(api, projectId);
      let names: string[] = [];
      let shared: string[] = [];

      await test.step('upload the set; set every plan floor, elevation and height explicitly; confirm', async () => {
        await readSet(adminPage, projectId, [file]);
        const assigned = await assignPlanFloors(adminPage, 'Tầng nhà e2e');
        names = assigned.names;
        shared = [...assigned.bySheet.values()].find((group) => group.length === 2) ?? [];
        expect(shared, 'fixture: one sheet splits into exactly two plan figures').toHaveLength(2);
        await enterLevelValues(adminPage);
        await resolveConflictsAndWarnings(adminPage);
        await confirmSet(adminPage);
      });

      await test.step('MAIN-002.AC1: the two plan figures of the shared sheet become two separate floors', async () => {
        await adminPage.goto(ROUTES.project.floors(projectId));
        for (const name of shared) await expect(floorRow(adminPage, name)).toHaveCount(1);
      });

      await test.step('MAIN-002.AC2: processing shows "Đã xử lý xong N/N tầng" with N plan floors', async () => {
        await waitForAllFloorsProcessed(adminPage, projectId);
        const n = String(names.length);
        await expect(summary(adminPage)).toHaveText(
          new RegExp(`^Đã xử lý xong ${n}/${n} tầng`, 'u'),
        );
      });

      await test.step('approve walls and confirm the scale of every plan floor (setup)', async () => {
        for (const floor of await listFloors(api, projectId)) {
          if (names.includes(floor.name))
            await approveFloorAndConfirmScale(api, projectId, floor.id);
        }
      });

      await test.step('MAIN-002.AC3: after review the roof shows "Bạn đã duyệt"', async () => {
        const roof = await waitForRoof(api, projectId);
        await openEditor(adminPage, projectId);
        await selectRoof(adminPage, roof, ROOF_NEEDS_REVIEW);
        await expect(
          adminPage.getByRole('status').filter({ hasText: ROOF_NEEDS_REVIEW }),
        ).toContainText(ROOF_NEEDS_REVIEW);
        const saved = waitForApi(
          adminPage,
          'PUT',
          /\/floors\/[^/]+\/spatial\/layer$/u,
          [200],
          AUTOSAVE_TIMEOUT_MS * 2,
        );
        await adminPage.getByRole('button', { name: 'Duyệt mái', exact: true }).click();
        await expect(
          adminPage.getByRole('status').filter({ hasText: ROOF_APPROVED }),
        ).toContainText(ROOF_APPROVED);
        await saved;
      });

      await test.step('MAIN-002.AC4: 3D shows N floors and a roof', async () => {
        await openEditor(adminPage, projectId);
        await expect.poll(() => probeCount(adminPage, 'level')).toBe(names.length);
        await expect.poll(() => probeCount(adminPage, 'roof-segment')).not.toBe(0);
      });

      await test.step('MAIN-002.AC5: the exported .json has N floors', async () => {
        const before = downloads.count;
        await openExport(adminPage, projectId, 'json');
        await pressExport(adminPage, 'json');
        const exported = await savedJson(downloads, before);
        expect(exported.name).toMatch(/\.json$/u);
        expect(exported.levels).toHaveLength(names.length);
      });
    },
  );
});

test.describe('End to end from one drawing @J-INTAKE', () => {
  test(
    'MAIN-001 one drawing → processing → review → 3D → export',
    { tag: ['@MAIN-001', '@fs-a'] },
    async ({ adminPage, api, projects, downloads }, testInfo) => {
      test.setTimeout(PIPELINE_TIMEOUT_MS + 600_000);
      const floor = slugFloorName();
      const project = await createProject(api, uniqueSlug(testInfo, 'MAIN-001'), [floor.name]);
      const projectId = projects.track(project.projectId);
      const floorId = project.floors[0]!.id;

      await test.step('upload drawing.png and assign it to the floor', async () => {
        await adminPage.goto(ROUTES.project.upload(projectId));
        await passPreUpload(adminPage);
        const complete = waitForApi(adminPage, 'POST', /\/drawings\/uploads\/[^/]+\/complete$/u, [
          200,
        ]);
        await adminPage
          .getByTestId('floor-upload-file-input')
          .setInputFiles({ name: 'drawing.png', mimeType: 'image/png', buffer: envDrawingPng() });
        // One file into a one-floor project is attached to that floor directly (useFloorUploadScreen.ts: "chỉ còn đúng
        // một tầng trống: tệp vào tầng đó, không rơi vào khay", U53); assign from the tray only if it landed there.
        const trayPicker = adminPage.getByRole('combobox', { name: 'Gán cho tầng', exact: true });
        const attached = adminPage
          .getByRole('listitem')
          .filter({ has: adminPage.getByRole('heading', { name: floor.name, exact: true }) })
          .filter({ hasText: 'Đã có bản vẽ' });
        await expect(
          trayPicker.or(attached).first(),
          'setup: the file is attached or waits in the tray',
        ).toBeVisible();
        if (await trayPicker.isVisible()) {
          await trayPicker.click();
          await adminPage.getByRole('option', { name: floor.name, exact: true }).click();
        }
        await expect(attached, 'setup: the floor shows its drawing').toBeVisible();
        await complete;
      });

      await test.step('MAIN-001.AC1: "Đã xử lý xong N/N tầng" appears', async () => {
        await adminPage.goto(ROUTES.project.pipeline(projectId));
        await expect(summary(adminPage)).toHaveText(/^Đã xử lý xong 1\/1 tầng/u, {
          timeout: PIPELINE_TIMEOUT_MS,
        });
      });

      await test.step('approve walls and set the scale (setup)', async () => {
        await approveFloorAndConfirmScale(api, projectId, floorId);
      });

      await test.step('MAIN-001.AC2: 3D renders the floor (not blank)', async () => {
        await openEditor(adminPage, projectId);
        await expect.poll(() => probeCount(adminPage, 'wall')).not.toBe(0);
        const shot = await adminPage.locator('canvas').first().screenshot();
        const colours = await distinctColours(adminPage, shot);
        expect(colours, 'the 3D canvas is not a single colour').toBeGreaterThan(1);
      });

      await test.step('MAIN-001.AC3: "Tệp đã xuất" gains one row whose file name contains the floor slug', async () => {
        const before = await openExport(adminPage, projectId, 'glb');
        const downloadsBefore = downloads.count;
        await pressExport(adminPage, 'glb');
        await expect(historyRows(adminPage)).toHaveCount(before + 1);
        await expect(historyRows(adminPage).filter({ hasText: floor.slug })).toHaveCount(1);
        const file = await downloads.saved(downloadsBefore);
        expect(file.name).toContain(floor.slug);
        expect(file.name).toMatch(/\.glb$/u);
      });
    },
  );
});
