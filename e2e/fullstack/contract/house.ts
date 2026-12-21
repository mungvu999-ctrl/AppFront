/**
 * Drawing-set helpers for profile B (DRAWING_SET_ENABLED=true, real ML), lifted from `../houseset.fullstack.ts`
 * without its hard waits and XPath. These are preconditions, not assertions under test: each helper fails loudly with
 * the screen's own words when the stack does not get there.
 */
import { expect, test } from '@playwright/test';
import type { APIRequestContext, Locator, Page } from '@playwright/test';

import { ROUTES, editor3dHref } from '@/routes/paths';

import { dismissTour } from '../../fixtures/tour';
import { passPreUpload } from '../../fixtures/preUpload';
import { PASCAL_RENDER_TIMEOUT_MS } from '../env';

/** The machine reads the whole set with real OCR: tens of seconds per A3 page on CPU. */
export const READ_TIMEOUT_MS = 900_000;
/** Every new floor runs the real pipeline (minutes per floor on CPU). */
export const BUILD_TIMEOUT_MS = 1_800_000;
/** The house assembly task runs every 60 s after the floors finish. */
export const ASSEMBLY_TIMEOUT_MS = 240_000;
const RELOAD_EVERY_MS = 30_000;

export const ROOF_NEEDS_REVIEW = 'Mái do máy dựng — cần duyệt';
export const ROOF_APPROVED = 'Bạn đã duyệt';
export const FIGURE_TYPES = [
  'Mặt bằng',
  'Mặt cắt',
  'Mặt đứng',
  'Mái',
  'Tổng thể',
  'Chi tiết',
  'Khác',
] as const;
export const ROOF_FORMS = ['Mái bằng', 'Mái một dốc', 'Mái hai dốc', 'Mái bốn dốc'] as const;

export interface Probe {
  ready(): boolean;
  counts(): Record<string, number>;
  select(id: string): void;
  screenOf(id: string): Promise<{ x: number; y: number } | null>;
}
interface ProbeWindow {
  __pascalProbe?: Probe;
}
export interface WireRoof {
  id: string;
  levelId?: string;
  source?: string;
  reviewed?: boolean;
  nodes: { id: string; type: string }[];
}

/* ---- set review locators (plan section 4, J-DRAWING-SET shared locators) ---- */

export const houseBlock = (page: Page): Locator => page.getByRole('region', { name: 'Ngôi nhà' });
export const figureCards = (page: Page): Locator =>
  page.getByRole('list', { name: 'Các hình máy tách được' }).getByRole('listitem');
export const confirmButton = (page: Page): Locator =>
  page.getByRole('button', { name: 'Xác nhận và dựng', exact: true });
export const confirmedRegion = (page: Page): Locator =>
  page.getByRole('region', { name: 'Bộ hồ sơ đã xác nhận' });
/** Conflict groups of the house block; the roof cards' shape radiogroups are left out. */
export const conflictGroups = (page: Page): Locator =>
  houseBlock(page)
    .getByRole('radiogroup')
    .filter({ hasNot: page.getByRole('radio', { name: /^Mái bằng/u }) });
export const seenButtons = (page: Page): Locator =>
  houseBlock(page).getByRole('button', { name: /^Đã xem: /u });

/** Uploads `files` as one set on `/drawing-sets` and waits for the machine's proposal ('Ngôi nhà' block). */
export async function readSet(
  page: Page,
  projectId: string,
  files: readonly string[],
): Promise<void> {
  await page.goto(ROUTES.project.drawingSets(projectId));
  await passPreUpload(page);
  await page.getByTestId('drawing-set-file-input').setInputFiles([...files]);
  await page.getByRole('button', { name: 'Tải lên', exact: true }).click();
  const failed = page.getByText('Bộ hồ sơ chưa dùng được', { exact: true });
  await expect(
    houseBlock(page).or(failed).first(),
    'setup: the machine finishes reading the set',
  ).toBeVisible({
    timeout: READ_TIMEOUT_MS,
  });
  await expect(failed, 'setup: the machine could read the set').toHaveCount(0);
}

/** Picks the first source of every unresolved conflict and marks every warning seen (setup for confirm). */
export async function resolveConflictsAndWarnings(page: Page): Promise<void> {
  for (const group of await conflictGroups(page).all()) {
    if ((await group.getByRole('radio', { checked: true }).count()) === 0)
      await group.getByRole('radio').first().check();
  }
  const seen = seenButtons(page);
  for (let left = await seen.count(); left > 0; left -= 1) await seen.first().click();
  await expect(seen, 'setup: every warning marked seen').toHaveCount(0);
}

/** 'Xác nhận và dựng' → summary dialog → 'Xác nhận và dựng' → 'Bộ hồ sơ đã xác nhận'. */
export async function confirmSet(page: Page): Promise<void> {
  await expect(confirmButton(page), 'setup: confirm is enabled').toBeEnabled({
    timeout: PASCAL_RENDER_TIMEOUT_MS,
  });
  await confirmButton(page).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Xác nhận và dựng', exact: true })
    .click();
  await expect(confirmedRegion(page), 'setup: set confirmed').toBeVisible({
    timeout: PASCAL_RENDER_TIMEOUT_MS,
  });
}

/** On the processing screen: reloads every 30 s (a missed SSE event freezes the page) until 'Đã xử lý xong N/N tầng'. */
export async function waitForAllFloorsProcessed(page: Page, projectId: string): Promise<void> {
  await page.goto(ROUTES.project.pipeline(projectId));
  const done = page.getByText(/^Đã (?:xử lý )?xong ([1-9]\d*)\/\1 tầng/u);
  const failure = page.getByRole('button', { name: 'Chi tiết kỹ thuật', exact: true });
  const deadline = Date.now() + BUILD_TIMEOUT_MS;
  for (;;) {
    const settled = await done
      .or(failure)
      .first()
      .waitFor({ timeout: RELOAD_EVERY_MS })
      .then(
        () => true,
        () => false,
      );
    if (settled) break;
    if (Date.now() > deadline)
      throw new Error('setup: timed out waiting for every floor to finish processing');
    await page.reload();
  }
  await expect(failure, 'setup: no floor failed processing').toHaveCount(0);
}

/** Reads N15 until the house assembly put a roof on it (positive signal for the 60 s assembly cycle). */
export async function waitForRoof(api: APIRequestContext, projectId: string): Promise<WireRoof> {
  let roof: WireRoof | undefined;
  await expect
    .poll(
      async () => {
        const res = await api.get(`/api/projects/${projectId}/spatial`);
        if (res.status() !== 200) return `N15 ${String(res.status())}`;
        roof = ((await res.json()) as { graph?: { roofs?: WireRoof[] } }).graph?.roofs?.[0];
        return roof === undefined ? 'no roof yet' : 'roof';
      },
      {
        message: 'setup: N15 carries a roof after the assembly cycle',
        timeout: ASSEMBLY_TIMEOUT_MS,
        intervals: [10_000],
      },
    )
    .toBe('roof');
  return roof!;
}

/**
 * Waits until `predicate` is true in the page. Not Playwright's wait-for-function: 1.45 rebuilds that predicate with
 * `new Function` inside the page, which the production CSP (no 'unsafe-eval') refuses; `page.evaluate` is exempt (HEAL-006).
 */
export async function waitForPage(
  page: Page,
  predicate: () => boolean,
  message: string,
  timeout = PASCAL_RENDER_TIMEOUT_MS,
): Promise<void> {
  await expect
    .poll(() => page.evaluate(predicate), { message, timeout, intervals: [250] })
    .toBe(true);
}

/** Opens the Pascal 3D page with the probe and waits until the scene has walls. */
export async function openEditor(page: Page, projectId: string): Promise<void> {
  await page.goto(editor3dHref(projectId, 'probe=1'));
  await waitForPage(
    page,
    () => {
      const probe = (window as unknown as ProbeWindow).__pascalProbe;
      return probe?.ready() === true && (probe.counts()['wall'] ?? 0) > 0;
    },
    'setup: the 3D scene is ready with walls',
  );
  await dismissTour(page, { waitMs: 3_000 });
}

/** Probe count of `type` nodes in the 3D scene (e.g. 'roof-segment', 'wall', 'level'). */
export function probeCount(page: Page, type: string): Promise<number> {
  return page.evaluate(
    (t) => (window as unknown as ProbeWindow).__pascalProbe?.counts()[t] ?? 0,
    type,
  );
}

/**
 * Selects the roof: a real mouse click on its segment; if the click misses (software GL), the probe selects it and the
 * test gets a `select-fallback` annotation (convention of `houseset.fullstack.ts`). The caller asserts `label`.
 */
export async function selectRoof(page: Page, roof: WireRoof, label: string): Promise<void> {
  const nodeOf = (type: string): string => {
    const node = roof.nodes.find((item) => item.type === type);
    if (node === undefined) throw new Error(`setup: roof has no "${type}" node`);
    return node.id;
  };
  const status = page.getByRole('status').filter({ hasText: label });
  await waitForPage(
    page,
    () => ((window as unknown as ProbeWindow).__pascalProbe?.counts()['roof-segment'] ?? 0) >= 1,
    'setup: the roof segment is in the scene',
  );
  const at = await page.evaluate(
    (id) => (window as unknown as ProbeWindow).__pascalProbe!.screenOf(id),
    nodeOf('roof-segment'),
  );
  if (at !== null) await page.mouse.click(at.x, at.y);
  const hit = await status
    .first()
    .waitFor({ state: 'visible', timeout: 5_000 })
    .then(
      () => true,
      () => false,
    );
  if (!hit) {
    test.info().annotations.push({ type: 'select-fallback', description: label });
    await page.evaluate(
      (id) => (window as unknown as ProbeWindow).__pascalProbe!.select(id),
      nodeOf('roof'),
    );
  }
}
