/**
 * Fixtures of the fullstack contract suite (`.e2e/plan/test-plan.md` section 5). Real AppBack only; the single
 * interception allowed is {@link serverFault}, one method + path, for the "made to fail" preconditions.
 *
 * - `api`: Bearer client of the admin (`E2E_ADMIN_EMAIL` / `E2E_ADMIN_PASSWORD`, never logged) for seeding.
 * - `layerApi`: the same client in the shape `qa/tests/support/layerSeed.ts` takes.
 * - `projects.track(id)`: every seeded project is deleted by id after the test (200/404 tolerated, never throws).
 * - `adminPage`: the built-in `page`, signed in as the admin through its own context (one API login per test; no shared
 *   storageState because AppBack rotates the refresh cookie). `/api/` responses are logged and printed on failure.
 * - `downloads`: counts `download` events of `adminPage` and saves each file under the test's output dir.
 * - `nonMemberEngineer`: the pool engineer `contract-nonmember`, never added to any test's project.
 */
import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';

import { test as base, expect } from '@playwright/test';
import type {
  APIRequestContext,
  Browser,
  BrowserContext,
  Download,
  Page,
  TestInfo,
} from '@playwright/test';

import { signedInApi } from '../../../qa/tests/support/api';
import { readAdminCredentials } from '../../../qa/tests/support/auth';
import { deleteSeededProject } from '../../../qa/tests/support/drawingSeed';
import type { LayerApi } from '../../../qa/tests/support/layerSeed';
import { poolUser, type PoolUser } from '../../../qa/tests/support/phase03Seed';
import { EMAIL_LABEL, PASSWORD_LABEL, SIGN_IN_LABEL } from '../../fixtures/session';
import { describeEntry, watchApi, type ApiEntry } from '../apiWatch';
import { readBaseUrl } from '../env';

export { expect };

export interface SavedDownload {
  readonly name: string;
  readonly path: string;
}

export interface Downloads {
  /** `download` events seen so far (counted synchronously on the event). */
  readonly count: number;
  /** The `index`-th download, once saved to disk. */
  saved(index: number): Promise<SavedDownload>;
}

export interface Projects {
  /** Registers a seeded project for deletion after the test; returns the id. */
  track(projectId: string): string;
}

interface ContractFixtures {
  envFileGuard: void;
  api: APIRequestContext;
  layerApi: LayerApi;
  projects: Projects;
  adminPage: Page;
  apiLog: ApiEntry[];
  downloads: Downloads;
  nonMemberEngineer: PoolUser;
}

/** Signs `context` in as the admin through `POST /api/auth/login` (its own cookie jar). */
export async function signInAdminContext(context: BrowserContext): Promise<void> {
  const { email, password } = readAdminCredentials();
  const login = await context.request.post('/api/auth/login', {
    data: { email, password, rememberMe: false },
    headers: { Origin: readBaseUrl() },
  });
  expect(login.status(), 'setup: POST /api/auth/login (admin)').toBe(204);
}

/** A second, independent admin session (SAV-002 tab B): own context, own cookies. Caller closes the context. */
export async function openAdminPage(
  browser: Browser,
): Promise<{ context: BrowserContext; page: Page }> {
  const context = await browser.newContext({
    baseURL: readBaseUrl(),
    viewport: { width: 1440, height: 900 },
    acceptDownloads: true,
  });
  await signInAdminContext(context);
  return { context, page: await context.newPage() };
}

/** Real sign-in form (permission scenarios): lands on `destination` (default: dashboard). */
export async function signInThroughForm(
  page: Page,
  email: string,
  password: string,
): Promise<void> {
  await page.goto('/login');
  await page.getByLabel(EMAIL_LABEL, { exact: true }).fill(email);
  await page.getByLabel(PASSWORD_LABEL, { exact: true }).fill(password);
  await page.getByRole('button', { name: SIGN_IN_LABEL, exact: true }).click();
  await expect
    .poll(() => new URL(page.url()).pathname, {
      message: 'setup: sign-in form lands on the dashboard',
    })
    .toBe('/');
}

/**
 * The only interception of the suite: answers `method` requests whose pathname matches `path` with a 500 JSON error.
 * Everything else goes to the real backend. Returns the remover (call it before any reload that checks persistence).
 */
export async function serverFault(
  page: Page,
  method: string,
  path: RegExp,
): Promise<() => Promise<void>> {
  const matcher = (url: URL): boolean => path.test(url.pathname);
  const handler = async (route: Parameters<Parameters<Page['route']>[1]>[0]): Promise<void> => {
    if (route.request().method() !== method) {
      await route.fallback();
      return;
    }
    await route.fulfill({
      status: 500,
      json: { code: 'INTERNAL_ERROR', message: 'e2e injected fault', requestId: 'e2e-fault' },
    });
  };
  await page.route(matcher, handler);
  return () => page.unroute(matcher, handler);
}

/** `e2e-<SCENARIO>-<worker>-<time>-<uuid8>` (plan section 5). */
export function uniqueSlug(testInfo: TestInfo, scenarioId: string): string {
  return `e2e-${scenarioId}-${String(testInfo.workerIndex)}-${Date.now().toString(36)}-${randomUUID().slice(0, 8)}`;
}

/**
 * A floor name whose slug is known in advance: `Tầng e2e <hex6>` → `tang-e2e-<hex6>` (spec v2, CR-006/CR-008).
 * The slug is written here by hand on purpose, not computed with the app's slug function.
 */
export function slugFloorName(): { readonly name: string; readonly slug: string } {
  const hex = randomUUID().replace(/-/gu, '').slice(0, 6);
  return { name: `Tầng e2e ${hex}`, slug: `tang-e2e-${hex}` };
}

const NEEDS_ENV_FILE = 'needs-env-file';

/**
 * Test-details annotation naming the fixture-file variable a test needs. `envFileGuard` skips the test on it BEFORE any
 * admin login: a body-level skip comes after the `api`/`adminPage` logins, and a run of skipped tests then exhausts
 * AppBack's login budget (30 per 60 s per IP) and the next real test gets 429 (HEAL-007).
 */
export function needsEnvFile(name: string): { type: string; description: string } {
  return { type: NEEDS_ENV_FILE, description: name };
}

/** Why `name` cannot be used: unset or pointing to a missing file; `null` when usable. */
function envFileProblem(name: string): string | null {
  const value = process.env[name]?.trim() ?? '';
  if (value === '') return `${name} is not set: this scenario needs that fixture file (not verified)`;
  if (!existsSync(value)) return `${name} points to a missing file "${value}" (not verified)`;
  return null;
}

/** Path of a fixture file from env; skips the test with the variable's name when it is unset or missing. */
export function requireEnvFile(name: string): string {
  const problem = envFileProblem(name);
  test.info().skip(problem !== null, problem ?? '');
  return process.env[name]!.trim();
}

/** Profile B guard: skips (not verified) when the stack runs with DRAWING_SET_ENABLED off (`house-proposal` disabled). */
export async function requireDrawingSets(api: APIRequestContext, projectId: string): Promise<void> {
  const res = await api.get(`/api/projects/${projectId}/house-proposal`);
  expect(res.status(), 'setup: GET house-proposal').toBe(200);
  const body = (await res.json()) as { enabled?: unknown };
  test
    .info()
    .skip(
      body.enabled !== true,
      'DRAWING_SET_ENABLED is off on this stack (profile A): profile-B scenario not verified',
    );
}

/**
 * For `expect.poll(holdsFor(check, ms), HOLD).toBe('held')`: 'held' once `check` stayed true for `ms`, 'broken' (for
 * good) as soon as it is false once. Proves "stays absent / unchanged" over a window without a hard sleep.
 */
export function holdsFor(
  check: () => boolean | Promise<boolean>,
  ms = 3_000,
): () => Promise<string> {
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

/** Poll options for {@link holdsFor} with the default 3 s window. */
export const HOLD: { timeout: number; intervals: number[] } = { timeout: 10_000, intervals: [250] };

export const test = base.extend<ContractFixtures>({
  // eslint-disable-next-line no-empty-pattern -- Playwright fixtures must destructure their first argument
  envFileGuard: async ({}, use, testInfo) => {
    for (const note of testInfo.annotations.filter((item) => item.type === NEEDS_ENV_FILE)) {
      const problem = envFileProblem(note.description ?? '');
      testInfo.skip(problem !== null, problem ?? '');
    }
    await use();
  },

  api: async ({ envFileGuard }, use) => {
    void envFileGuard; // dependency only: the guard skips before this login
    const { email, password } = readAdminCredentials();
    const api = await signedInApi(email, password);
    try {
      await use(api);
    } finally {
      await api.dispose();
    }
  },

  layerApi: async ({ api }, use) => {
    await use({ request: api, headers: {} });
  },

  // eslint-disable-next-line no-empty-pattern -- Playwright fixtures must destructure their first argument
  projects: async ({}, use, testInfo) => {
    const ids: string[] = [];
    await use({
      track: (projectId) => {
        ids.push(projectId);
        return projectId;
      },
    });
    if (ids.length === 0) return;
    // Fresh client: a long profile-B test can outlive the access token of `api`.
    const { email, password } = readAdminCredentials();
    const admin = await signedInApi(email, password);
    try {
      for (const id of ids) {
        const problem = await deleteSeededProject(admin, id);
        if (problem !== null) testInfo.annotations.push({ type: 'cleanup', description: problem });
      }
    } finally {
      await admin.dispose();
    }
  },

  apiLog: async ({ page }, use) => {
    await use(watchApi(page));
  },

  adminPage: async ({ envFileGuard, page, context, apiLog }, use, testInfo) => {
    void envFileGuard; // dependency only: the guard skips before this login
    await signInAdminContext(context);
    await use(page);
    if (testInfo.status !== testInfo.expectedStatus) {
      for (const entry of apiLog.filter((item) => item.status >= 400))
        console.error(`[contract] API error: ${describeEntry(entry)}`);
    }
  },

  downloads: async ({ adminPage }, use, testInfo) => {
    const saved: Promise<SavedDownload>[] = [];
    const onDownload = (download: Download): void => {
      const name = download.suggestedFilename();
      const path = testInfo.outputPath(`download-${String(saved.length)}-${name}`);
      saved.push(download.saveAs(path).then(() => ({ name, path })));
    };
    adminPage.on('download', onDownload);
    await use({
      get count() {
        return saved.length;
      },
      saved: async (index) => {
        await expect
          .poll(() => saved.length, { message: `download #${String(index)} started` })
          .toBeGreaterThan(index);
        return saved[index]!;
      },
    });
    adminPage.off('download', onDownload);
  },

  nonMemberEngineer: async ({ api }, use) => {
    await use(await poolUser(api, 'engineer', 'contract-nonmember'));
  },
});
