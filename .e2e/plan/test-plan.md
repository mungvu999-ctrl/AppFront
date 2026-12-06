# E2E test plan — AppFront main flow (drawing sets, multi-floor house, roof, export)

Spec version: v3 (2026-12-01; v2 APR-002, v1 frozen 2026-11-30) · Framework: Playwright 1.45.2, Chrome channel · Author: e2e-architect · Plan date: 2026-12-01 (updated for v3: UPL-001, QLT-001, QLT-002, PRC-001, PRC-002, FLR-005, M3D-003)

The expected behaviour is the frozen contract in `.e2e/scenarios.json` (spec v3). This plan only decides **how** to prove it. Where the code disagrees with a frozen acceptance criterion, the plan still asserts the criterion as written. All 22 change requests are decided (section 8): CR-001…CR-015 against v1 (10 accepted into v2, 5 rejected) and CR-016…CR-022 against v2 (all 7 accepted into v3). Steps under the rejected ones are expected red, as app-bug candidates. No step is weakened, skipped or marked `fixme` to make it pass.

## 1. Scope

**Planned (53 approved, `layer: "e2e"`):**

| Journey | Scenarios |
|---|---|
| J-DRAWING-SET (12) | SET-001, SET-002, SET-003, SET-004, SET-005, SET-007, SET-008, STK-001, STK-002, ROOF-002, ROOF-003, MAIN-002 |
| J-HOUSE-MODEL (6) | STK-003, STK-004, ROOF-001, M3D-006, M3D-007, EXP-018 |
| J-INTAKE (9) | UPL-001, UPL-004, UPL-006, QLT-001, QLT-002, PRC-001, PRC-002, PRC-005, MAIN-001 |
| J-FLOOR-REVIEW (7) | FLR-001 … FLR-007 |
| J-3D-MODEL (5) | M3D-001 … M3D-005 |
| J-EDIT-SAFETY (4) | SAV-001 … SAV-004 |
| J-RULES (3) | RUL-001, RUL-002, RUL-003 |
| J-EXPORT (6) | EXP-001, EXP-002, EXP-003, EXP-005, EXP-009, EXP-011 |
| J-EXPORT-ACCESS (1) | EXP-012 |

**Approved but lower layer (not E2E, 2):** EXP-015 (`.glb` with no floor ticked → button disabled + caption `Chọn ít nhất một tầng để xuất mô hình 3D.`) and UPL-003 (`.txt` rejected). Recommended as component/integration tests next to `ExportPanel.test.tsx` and the `FloorUploadScreen` tests (vitest + Testing Library). They are not in this plan's test files.

**Out of scope, deferred (31), not planned:**
- Waiting on a question (12): STK-005 (Q-054), EXP-004 (Q-001), EXP-006 (Q-028), EXP-014 (Q-027), EXP-016 (Q-009), UPL-002 (Q-023), UPL-005 (Q-025), FLR-008 (Q-038), FLR-010 (Q-033), PRC-004 (Q-046), SET-006 (Q-047), STK-006 (Q-048).
- Outside the owner's scope (19): AUTH-001…004, DASH-001…003, VER-001…004, ADM-001, ADM-002, REG-001, SHR-001, EXP-007, EXP-008, EXP-010, EXP-017.
- Rejected: none.

## 2. Environment and execution

### Two tracks

| Track | Target | Start | Config | Scenarios |
|---|---|---|---|---|
| **Mock** | Vite dev, in-app mock API (`VITE_USE_MOCK_API`), `http://127.0.0.1:${E2E_PORT:-5173}` | `node scripts/run-playwright.mjs e2e/contract` (builds Pascal assets, starts and warms Vite; no `webServer` in config) | root `playwright.config.ts` (unchanged) | FLR-003, UPL-006, M3D-004 |
| **Fullstack** | AppBack compose, `E2E_FULLSTACK_BASE_URL` (must be `localhost`, must equal BE `PUBLIC_BASE_URL`) | brought up by the owner per `e2e/fullstack/README.md` (preconditions 1–5) | **new** `e2e/fullstack/contract.config.ts` (test infra) | the other 50 (FLR-005 moved here in v3, CR-016) |

Fullstack runs in two compose profiles, because the drawing-set flow needs real ML and the single-drawing seeds need the fake ML (`render_plan(7)` is the only image the fake ML returns walls for):

| Profile | Compose env | Tag | Scenarios |
|---|---|---|---|
| **A: fake ML** | `ML_BACKEND=fake`, `FEATURE_FLAGS='{"scene.pascal-viewer": true}'`, Mailpit on, `E2E_DRAWING_PNG` | `@fs-a` | J-INTAKE, J-FLOOR-REVIEW (except FLR-005), J-3D-MODEL (except M3D-004), J-EDIT-SAFETY, J-RULES, J-EXPORT, J-EXPORT-ACCESS |
| **B: drawing set / real ML** | `DRAWING_SET_ENABLED=true`, `ML_BACKEND=onnx` (GPU per owner preference), `E2E_SET_*` fixture sets, `E2E_ESTIMATE_PNG` | `@fs-b` | J-DRAWING-SET, J-HOUSE-MODEL, FLR-005 (a machine-estimated scale needs real ML, see section 3) |

Commands:
- Mock: `node scripts/run-playwright.mjs e2e/contract --reporter=list,json`
- Fullstack A: `pnpm exec playwright test -c e2e/fullstack/contract.config.ts --grep @fs-a --workers=2`
- Fullstack B: `pnpm exec playwright test -c e2e/fullstack/contract.config.ts --grep @fs-b --workers=1`

A profile-B test run against a profile-A stack skips with an explicit reason (`DRAWING_SET_ENABLED` off is detected from `GET …/house-proposal` returning `{enabled:false}`). The run summary must report skipped tests as **not verified**, never as passed.

### Never production

- Mock track: base URL is hard-wired to `127.0.0.1` (root config and `run-playwright.mjs`).
- Fullstack: the contract config refuses to start unless the base URL host is `localhost` (reuse `readBaseUrl()` plus a host check in `globalSetup`). Production is never targeted: tests create and delete data, invite users, and inject server faults.

### Files and discovery

- Mock files: `e2e/contract/<journey>.spec.ts`, picked up by the root config's default `testMatch`.
- Fullstack files: `e2e/fullstack/contract/<journey>.e2e.ts`. The suffix `.e2e.ts` is matched by `.e2e/config.json` `testGlobs` (so `e2e-cli validate` sees them), **not** by the root config (so `pnpm e2e` never runs them against the mock), and **not** by the existing `e2e/fullstack/playwright.config.ts` (`/\.fullstack\.ts$/`, so the F-14 chain is unchanged).
- `e2e/fullstack/contract.config.ts`: `testDir: './contract'`, `testMatch: /\.e2e\.ts$/`, `globalSetup: './globalSetup.ts'` (reused), timeouts from `./env.ts`, `forbidOnly: true`, `retries: 0`, `fullyParallel: true`, `outputDir: ../../test-results/fullstack-contract`.

### Browsers and projects

- One project, `chromium` with `channel: 'chrome'`, viewport 1440×900 (both tracks, same as the existing configs).
- No `setup` project: see section 6 (refresh-token rotation makes a shared `storageState` unsafe on the fullstack track; the mock track has no persistent session).

### Parallelism

- Mock: `fullyParallel: true` (root config). Every test owns its page and the in-page mock state.
- Fullstack A: `fullyParallel: true`, 2 workers. Each test owns its project (created and deleted by a fixture). The shared admin account is only a login identity; nothing global is mutated.
- Fullstack B: 1 worker. Real ML reading and pipeline runs share one ML service. Parallel reads make the run times unbounded and the roof assembly (scheduled every 60 s) ambiguous.
- Login budget: `POST /api/auth/login` is limited to 120 per 60 s per IP. One login per test is well inside it.

### Observability

| Setting | Mock | Fullstack |
|---|---|---|
| Reporters | `list` + `json` (added on the command line; root config keeps `html`) | `list` + `json` + `html` (`playwright-report/fullstack-contract`) |
| Trace | `on-first-retry` (root config) | `off` by default. The README forbids `--trace` on the 3D page (the trace step hangs up to 15 min), and traces hold session cookies and access tokens. `E2E_TRACE=1` turns on `retain-on-failure` for non-3D files only, on the owner's machine only. |
| Screenshot | `only-on-failure` (added in the contract describe via `test.use`) | `only-on-failure` |
| Video | off | `retain-on-failure` |
| API errors | — | `watchApi`/`expectNoApiErrors` from `e2e/fullstack/apiWatch.ts` attached to every page; the list of failed `/api/` calls is printed on failure |

### Retries

- Local: 0 on both tracks.
- CI: only the mock track could ever run in CI (existing jobs use `--retries=1`). The contract specs are not added to CI by this plan.
- A test that passes on retry is reported **flaky** and investigated. Probe flakiness with `--repeat-each=5 --retries=0` (mock) or `--repeat-each=2` (fullstack A).

## 3. Test layout (by journey)

Each scenario is one `test()` tagged `@<ID>` plus its track tag. Each acceptance criterion is one `test.step('<ID>.<ACn>: …')`. The describe carries the journey tag. Each file starts with the contract header lines from `e2e-cli fingerprint <ID>` (first 12 hex of the lock fingerprint).

| File | Journey | Scenarios | Fixtures |
|---|---|---|---|
| `e2e/contract/viewer-roles.spec.ts` | J-FLOOR-REVIEW, J-INTAKE, J-3D-MODEL (viewer slice) | FLR-003, UPL-006, M3D-004 | `signInAs` (session.ts), `seedSpatial`, `installFakeApi` (role `viewer`), `dismissTour`, `fixtureF1` graph |
| ~~`e2e/contract/floor-review.spec.ts`~~ | — | none (retired in v3: FLR-005 moved to `floor-review.e2e.ts`; the mock `simulateProvisionalScale` precondition is dropped at implementation) | — |
| `e2e/fullstack/contract/drawing-set.e2e.ts` | J-DRAWING-SET | SET-001, SET-002, SET-003, SET-004, SET-005, SET-007, SET-008, STK-001, STK-002, ROOF-002, ROOF-003 | `adminPage`, `freshProject`, `readSet(name)`, `reviewedFloorProject` (SET-007) |
| `e2e/fullstack/contract/house-model.e2e.ts` | J-HOUSE-MODEL | STK-003, STK-004, ROOF-001, M3D-006, M3D-007, EXP-018 | `adminPage`, `confirmedHouse`, `serverFault` (STK-004), `downloads` |
| `e2e/fullstack/contract/main-flow.e2e.ts` | J-DRAWING-SET + J-INTAKE end to end | MAIN-002 (`@fs-b`), MAIN-001 (`@fs-a`) | `adminPage`, `freshProject`, set files, `E2E_DRAWING_PNG` |
| `e2e/fullstack/contract/intake.e2e.ts` | J-INTAKE | UPL-001, UPL-004, QLT-001, QLT-002, PRC-001, PRC-002, PRC-005 | `createProject` (3 empty floors for UPL-001), `E2E_DRAWING_PNG` as `drawing.png`, `rotatedPng` (two extra unplaceable files, UPL-001.AC4), `createSkewedDrawingProject` (QLT-001), `upscaledPng` ×2 (QLT-002), `createPipelineDrawingProject` (PRC-001), `createFailedRunProject('FILE_CORRUPT')` (PRC-002) |
| `e2e/fullstack/contract/floor-review.e2e.ts` | J-FLOOR-REVIEW | FLR-001, FLR-002, FLR-004, FLR-006, FLR-007 (`@fs-a`); FLR-005 (`@fs-b`, v3) | `qcProject(layerOptions)`, `processedProject` (FLR-007 OCR dimensions); FLR-005: `createPipelineDrawingProject(api, slug, E2E_ESTIMATE_PNG bytes)` + N16 precondition guard, `requireEnvFile('E2E_ESTIMATE_PNG')` |
| `e2e/fullstack/contract/model-3d.e2e.ts` | J-3D-MODEL | M3D-001, M3D-002, M3D-003, M3D-005 | `qcProject` (named closed room `Bếp`, approved walls, confirmed scale), `nonMemberEngineer`, `downloads` |
| `e2e/fullstack/contract/edit-safety.e2e.ts` | J-EDIT-SAFETY | SAV-001, SAV-002, SAV-003, SAV-004 | `qcProject`, second browser context, `serverFault` |
| `e2e/fullstack/contract/rules.e2e.ts` | J-RULES | RUL-001, RUL-002, RUL-003 | `qcProject` (clean / with a critical violation), `freshProject` |
| `e2e/fullstack/contract/export.e2e.ts` | J-EXPORT, J-EXPORT-ACCESS | EXP-001, EXP-002, EXP-003, EXP-005, EXP-009, EXP-011, EXP-012 | `qcProject`, `freshProject`, `serverFault`, `downloads`, `nonMemberEngineer` |
| `e2e/contract/fixtures.ts` | — | mock helpers (re-exports only, no new logic) | — |
| `e2e/fullstack/contract/fixtures.ts` | — | `test.extend` fixtures listed in section 5 | reuses `qa/tests/support/{api,phase03Seed,drawingSeed,layerSeed,mailpit}.ts`, `e2e/fullstack/{apiWatch,env}.ts`, `e2e/fixtures/{routes,tour,session}.ts` |
| `e2e/fullstack/contract/house.ts` | — | helpers lifted from `houseset.fullstack.ts`: `uploadSet`, `waitForSetReview`, `waitForAllFloorsProcessed`, `openEditorWithRoof`, `selectRoof` | — |

**Why each scenario sits on its track:**

- **Mock (3):**
  - FLR-003, UPL-006 and M3D-004 say "Mock suite: viewer@example.com" in their preconditions. The subject is the client-side role gating; the role is input data.
- **FLR-005 on fullstack profile B (v3, CR-016).** The v2 plan's reason for the mock was wrong. Plan G7's "ScaleCalibration auto-sources" are the detected-geometry capabilities of the scale gateway (`SCALE_MISSING_CAPABILITIES`, `scaleCalibrationGateway.ts:67-89`). A machine-estimated scale does not come from them. It comes from N16 `GET …/floors/:f/spatial/layer` (`scaleStatus`, `scaleSource`, `scaleState`, `scaleReasons`; AppBack `apps/api/spatial_read/router.py:110-133`), and the real stack produces it:
  - Pipeline: when no dimension chain, paired figure or `TL 1:N` note is read, the project scale is unset (default 1 mm/px) and walls exist, the build estimates the scale from doors or wall thickness (`apps/worker/pipeline_build/build.py:966-972`, `_estimate` at `:567-573`) with source `pipeline`.
  - Read: basis `door`/`wallThickness`/`note` without `sourceConflict` gives `scaleState: 'estimated'` (`apps/api/spatial_read/readiness.py:60,165-166`). Source `pipeline` gives `scaleStatus: 'unresolved'` and `scaleSource: 'pipeline'` (`apps/api/spatial_read/assemble.py:41-54`).
  - FE: that makes the floor's ratio a machine proposal (`useScaleCalibration.ts:1030,1232-1233,1298-1306,2885-2888`), and `machineScaleGateOf` turns on the secondary button `Dùng tạm tỷ lệ máy ước lượng` (`machineScaleGate.ts:15-23,29`; wired at `useScaleCalibration.ts:2989`).
  - After acceptance the server keeps the machine's state and adds `userAccepted` (`readiness.py:145-150`), and the scale screen shows `Bạn đã chấp nhận số của máy, chưa nhập kích thước thật` (`provisionalScale.ts:124` via `scaleCheck.ts` `r9StatusOf`).
  - **Not on profile A.** Every synthetic page draws dimension strings (`packages/ml_contracts/synthetic.py:390-404,493`), and the fake OCR returns them (`packages/ml_contracts/fakes.py:57-63`). So the basis is `chain`, giving `determined` (`readiness.py:163-164`), `machineScaleGateOf` returns `null` (`machineScaleGate.ts:20`) and the button is absent. Any non-synthetic image gets no walls from the fake ML, so it never reaches the estimate branch.
  - **So FLR-005 needs real ML (`ML_BACKEND=onnx`, profile B) and a drawing with walls but no readable dimension figures** (`E2E_ESTIMATE_PNG`, owner-provided, section 5). A precondition guard on N16 makes a wrong fixture fail as "precondition not met", never as an AC result.
- **Fullstack, everything else.** On the mock track:
  1. The in-app mock state lives in page memory, so a reload resets it. Every "after reload" AC (FLR-001/006/007, M3D-001/002, SAV-001/003, STK-003/004, ROOF-001, M3D-006, SET-008) would pass or fail for the wrong reason.
  2. The mock drawing-set client never creates floors on confirm and never produces source conflicts (`src/api/__mocks__/setBuildingMock.ts` header). SET-001/003/004/005, STK-001/002 and EXP-018 would be vacuous.
  3. Server-side authorization (EXP-012, M3D-005) would only be the test's own scripted 404.
  4. Faults cannot be injected into the in-app mock (no network, no fault hooks).
  5. `e2e/nha10/house-roof.spec.ts` itself notes that the confirm → roof seam is only checkable against real AppBack.

## 4. Acceptance criterion → assertion design

Conventions used below:
- **Web-first** means `await expect(locator).toHaveText/toContainText/toHaveCount/toBeEnabled/toBeDisabled/toHaveValue/toHaveURL(...)`.
- `region('X')` = `page.getByRole('region', { name: 'X' })`.
- `dl` = the `downloads` fixture. It counts `page.on('download')` events and saves each file to `testInfo.outputPath()`.
- "Row count +1" is always measured against a count read in a precondition step, so the AC cannot pass on a stale list.
- "No download" is asserted after the outcome text is visible: `expect.poll(() => dl.count).toBe(before)` over a 3 s window (`expect.poll` with `intervals`, no `waitForTimeout`).

### J-EXPORT / J-EXPORT-ACCESS (`export.e2e.ts`, fullstack A)

Shared locators:
- format radio `getByRole('radiogroup', { name: 'Định dạng xuất' }).getByRole('radio', { name: /\(\.json\)/ })`
- export button `getByRole('button', { name: 'Xuất .json' })` (the action "Press 'Xuất'" is this button; the label always names the format)
- history `region('Tệp đã xuất').getByRole('row')` minus the header row
- preflight `region('Kiểm tra trước khi xuất')`
- confirm dialog `getByRole('dialog', { name: 'Xác nhận xuất' })`

| Scenario.AC | User-visible proof | Locator / matcher | Why not weaker |
|---|---|---|---|
| EXP-001.AC1 | chip reads ready, warning absent | `getByText('Sẵn sàng xuất', { exact: true })` toBeVisible; `getByText('Còn tầng chưa được duyệt. Vẫn xuất được, nhưng nên kiểm tra lại trước.')` toHaveCount(0) | the chip has three states; exact text rules out "Xuất được · còn N việc" |
| EXP-001.AC2 | message names the file; download has the same name and `.json` | `getByRole('status').filter({ hasText: /^Đã xuất / })` toHaveText(`Đã xuất ${name}`) **and** toBeVisible (visible confirmation, as frozen); `download.suggestedFilename()` equals `name` and ends `.json` | name equality ties message, file and row together. CR-001 rejected: today the text is only in an sr-only live region, so the visibility check is expected red (app-bug candidate) |
| EXP-001.AC3 | exactly one more row; same name, a time, non-zero size | rows toHaveCount(before+1); new row cells: name toHaveText(name), time cell not empty, size cell toHaveText(/[1-9]/) | a count alone passes on a wrong-name row |
| EXP-001.AC4 | file not empty and parses as JSON | `fs.statSync(path).size > 0`; `JSON.parse(readFileSync)` does not throw (file assertion, not UI) | — |
| EXP-001.AC5 | no failure text; format control still there | `getByText('Không xuất được tệp lần này.')` toHaveCount(0); radiogroup `Định dạng xuất` toBeVisible | — |
| EXP-002.AC1 | button enabled with .glb + floor | scope checkbox for `<floorName>` toBeChecked (others unchecked); `getByRole('button', { name: 'Xuất .glb' })` toBeEnabled | — |
| EXP-002.AC2 | .glb name contains the floor slug | `suggestedFilename()` toMatch(`.glb$`) and contains the hand-written slug of `<floorName>` (floor named `Tầng e2e <uuid6>` → expected `tang-e2e-<uuid6>`) | v2 (CR-008 accepted). A Vietnamese name with diacritics makes the slug rule observable; the expected slug is written in the test, not computed with the app's `toFileSlug` (that would be circular) |
| EXP-002.AC3 | glTF header | first 4 bytes of the saved file are `glTF` | extension alone proves nothing |
| EXP-002.AC4 | one more row with that name | rows +1; new row name toHaveText(file name) | — |
| EXP-003.AC1 | preflight sentence | preflight toContainText(`Còn 1 tầng chưa duyệt: ${floorName}.`) (N = 1 unapproved floor in the seed) | exact v2 text with the real count and name (CR-002 accepted) |
| EXP-003.AC2 | badge + tickable | scope row for `<floorName>`: `getByText('Chưa duyệt', { exact: true })` visible inside the row; its checkbox `.check()` then toBeChecked | badge scoped to the row, so another floor's badge cannot satisfy it |
| EXP-003.AC3 | dialog text and choices | dialog toContainText(/Vẫn xuất\?$/); buttons `Duyệt trước`, `Vẫn xuất` visible | — |
| EXP-003.AC4 | no file, no row after 'Duyệt trước' | `dl.count` unchanged; rows count unchanged (re-read after returning to `/export`, per Q-032 action) | — |
| EXP-003.AC5 | message + one row after 'Vẫn xuất' | as EXP-001.AC2/AC3, including the visibility check | CR-001 rejected: the visible-message part is expected red (app-bug candidate) |
| EXP-005.AC1 | failure text + chip | `getByText('Không xuất được tệp lần này.')` visible; `getByText('Xuất chưa thành công', { exact: true })` visible | precondition: `serverFault(POST /api/projects/:id/exports → 500)`, the only interception; everything else real |
| EXP-005.AC2 | no row | rows count == before | — |
| EXP-005.AC3 | no download, no 'Đã xuất' | `dl.count` == before; `getByRole('status').filter({ hasText: /^Đã xuất / })` toHaveCount(0) | — |
| EXP-005.AC4 | format still visible | radiogroup visible | — |
| EXP-009.AC1 | nothing-to-export state | `getByText('Chưa có mô hình để xuất', { exact: true })` visible | — |
| EXP-009.AC2 | no ready text | `getByText('Sẵn sàng xuất')` toHaveCount(0) | — |
| EXP-009.AC3 | no file, no row | export button absent or disabled, or pressed with `dl.count` unchanged; `region('Tệp đã xuất')` toHaveCount(0) or rows unchanged | — |
| EXP-011.AC1 | exactly one file | `exportButton.dblclick()`; after the first row appears, `expect.poll(dl.count)` stays 1 for 3 s | — |
| EXP-011.AC2 | exactly one more row | rows == before+1 after the same window | — |
| EXP-012.AC1 | non-member gets nothing | signed in as `nonMemberEngineer` (real login form); if `Xuất .json` exists press it (and `Vẫn xuất` if asked); `dl.count == 0`; no history rows; no `Đã xuất` status | business outcome only, per AC |

### J-INTAKE (`intake.e2e.ts`, fullstack A; MAIN-001 in `main-flow.e2e.ts`; UPL-006 mock)

| Scenario.AC | User-visible proof | Locator / matcher | Why not weaker |
|---|---|---|---|
| UPL-001 (setup) | 3 empty floors; `<floorName>` is not the first | `createProject(api, slug, ['Tầng 1', 'Tầng 2', 'Tầng 3'])`, `<floorName>` = `Tầng 2`. Precondition step on `/upload`: every card (`floorCard` = `listitem` that has `heading` `<name>`) toContainText('Chưa có bản vẽ'), and the card order is recorded. `firstEmpty` = the first card in screen order, so it is read from the screen and not hard-coded | the order and the emptiness come from the screen. If `firstEmpty` were `<floorName>`, the move action would be vacuous, so the precondition fails |
| UPL-001.AC1 | single unplaceable file auto-attached with the check hint | `getByTestId('floor-upload-file-input').setInputFiles({ name: 'drawing.png', buffer: E2E_DRAWING_PNG bytes })`; `floorCard(firstEmpty)` toContainText('drawing.png') **and** toContainText('Đã tự gán tệp vào tầng này — kiểm tra lại cho đúng tầng'); cards with that hint toHaveCount(1) | v3 (CR-018). The hint alone could sit on the wrong card, and the file name alone does not show it was an automatic guess. Both are scoped to the first empty card (`useFloorUploadScreen.ts:108,882-889`, `FloorUploadCard.tsx:323-324`) |
| UPL-001.AC2 | moved to `<floorName>` | `floorCard(firstEmpty).getByRole('combobox', { name: 'Gán cho tầng khác' })` → `getByRole('option', { name: floorName, exact: true })` (sr-only label, `FloorUploadCard.tsx:44,356`); `floorCard(floorName)` toContainText('Đã có bản vẽ') and not.toContainText('Chưa có bản vẽ') | both halves are needed, because the card can briefly show both during upload (CR-003 wording kept) |
| UPL-001.AC3 | tray absent or empty | `region('Tệp chưa gán tầng').getByRole('listitem')` toHaveCount(0) | one matcher covers both "absent" and "empty" (the tray is a `section` named by its title with one `li` per file, `FloorUploadTray.tsx:59-71`). It runs after AC2, when placement has settled |
| UPL-001.AC4 | two unplaceable files both wait in the tray | precondition inside the step: `Tầng 1` and `Tầng 3` cards still toContainText('Chưa có bản vẽ') (≥ 2 free floors). Then `setInputFiles([{ name: 'drawing-x.png', buffer: rotatedPng(browser, E2E_DRAWING_PNG, 90) }, { name: 'drawing-y.png', buffer: rotatedPng(browser, E2E_DRAWING_PNG, 180) }])` in **one** call. `region('Tệp chưa gán tầng').getByRole('listitem')` toHaveCount(2); the region toContainText('drawing-x.png') and toContainText('drawing-y.png') | v3 (CR-018). Count and names together. The data rules out every other route to the tray: (a) one call with 2 files keeps `fallbackToFirstFree` false (`useFloorUploadScreen.ts:937-944`); (b) ≥ 2 free floors, because with exactly one free floor the file is attached, not trayed (`:888-889`); (c) names without a floor token (no digit, no `tang/lau/tret/ham/floor/ground/basement`, `src/lib/upload/validate.ts:354`); (d) bytes that differ from `drawing.png` and from each other (`rotatedPng`, existing helper from `qa/tests/support/phase03Seed.ts`). A byte copy would trip the duplicate check (`:817-829`) or the same-content check against `<floorName>`'s drawing (`:859-873,1749-1761`) and land in the tray for the wrong reason |
| UPL-004.AC1 | press-caused message names the empty floor | message region (gate panel alert / toast) toContainText(`${emptyFloor} chưa có bản vẽ.`), checked only **after** the press, inside the gate/alert region, not the row status cell | AC excludes the row label `Chưa có bản vẽ` |
| UPL-004.AC2 | no result for that floor | on `/pipeline`, the row of `<emptyFloor>` shows no completed/processing result; API cross-check `GET …/drawings/uploads/latest?floor=` 404 (setup sanity only) | — |
| UPL-006.AC1 (mock) | no drop zone or picker | `getByRole('button', { name: 'Chọn tệp' })` toHaveCount(0); drop-zone region toHaveCount(0) | — |
| UPL-006.AC2 | no start | `getByRole('button', { name: 'Bắt đầu xử lý' })` toHaveCount(0) | — |
| UPL-006.AC3 | role sentence | `getByText('Vai hiện tại chỉ được xem danh sách tệp, không tải lên và không sửa.')` visible | — |
| QLT-001.AC1 | report has a poor finding | `region('Báo cáo chất lượng')` toContainText('Cần chú ý') and a finding item in it toContainText('Kém') | data: `createSkewedDrawingProject` (8° skew → poor by the shared thresholds). Unchanged in v3; it passed in the 2026-12-01 run (CR-019 text) |
| QLT-001.AC2 | 'Vẫn xử lý' = consent → pipeline | `getByRole('checkbox', { name: /Tôi đã đọc cảnh báo/ })` toHaveCount(0); click `getByRole('button', { name: 'Vẫn xử lý', exact: true })` **once**; toHaveURL(`/projects/${id}/pipeline`) | v3 (CR-019): the label of the warning state is `Vẫn xử lý` (`inputQualitySummary.ts` kind `warning`, `primaryLabel`). `exact: true` keeps the consent caption `Vẫn xử lý: có thể phải vẽ tay tường bị sót.` from matching. One press must navigate, so a hidden second step fails |
| QLT-002.AC1 | no ack box | `getByRole('checkbox', { name: 'Tôi đã đọc cảnh báo và vẫn muốn xử lý bản vẽ này' })` toHaveCount(0) | data: `upscaledPng(E2E_DRAWING_PNG, 2)` (3200×2400; all four metrics read `Tốt` in the 2026-12-01 run, CR-022). The precondition step first asserts every metric reads `Tốt`; otherwise the data is wrong, not the app |
| QLT-002.AC2 | 'Bắt đầu xử lý' → pipeline | click `getByRole('button', { name: 'Bắt đầu xử lý', exact: true })`; toHaveURL(`/projects/${id}/pipeline`) | v3 (CR-022): pass-state `primaryLabel` (`inputQualitySummary.ts` kind `pass`). The URL proves the press opened processing; the button name proves which control did it |
| PRC-001.AC1 | done count | `getByRole('status').filter({ hasText: /^Đã xử lý xong / })` toHaveText(`Đã xử lý xong ${N}/${N} tầng`) (N = floors with drawings, from the fixture) | exact count and runtime wording (CR-005). Unchanged in v3 |
| PRC-001.AC2 | 'Sang Duyệt tầng' opens the right first step of a processed floor | precondition (setup read, not UI): for each processed floor, N16 `GET …/floors/:f/spatial/layer` → `uncheckedScale[f] = readiness.reasons.includes('scaleUnresolved')` (AppBack `readiness.py:266-268`). Then click `getByRole('button', { name: 'Sang Duyệt tầng', exact: true })` (exactly one exists: primary when ready, secondary when the scale is unchecked, `processingGate.ts:68,250-270`, `ProcessingGatePanel.tsx:195-216`). toHaveURL(regex `/projects/${id}/floors/(${processedFloorIds})/(scale\|layers/walls)$`). Then parse `<floorId>` from the URL and assert the suffix is `scale` iff `uncheckedScale[floorId]`, else `layers/walls` | v3 (CR-020). A bare OR of the two URLs would pass on the wrong step. The expected step comes from server data, not from the screen's own decision. The floor id must be one of the processed floors |
| PRC-002 (setup) | real file failure | `createFailedRunProject(api, slug, 'FILE_CORRUPT')` (crafted PNG passes upload checks and fails in the worker's preprocess step; floor `Tầng 1`; the helper already asserts run `failed` + `FILE_CORRUPT`) | no interception; this is the only failure reachable on the real stack (CR-021) |
| PRC-002.AC1 | an error, and no copy-code action | wait (≤ `PIPELINE_TIMEOUT_MS`) for `getByRole('alert').filter({ hasText: 'không hoàn tất được' })` toBeVisible; expand `getByRole('button', { name: 'Chi tiết kỹ thuật', exact: true })`; then `getByRole('button', { name: 'Sao chép mã lỗi' })` toHaveCount(0) on the whole page | v3 (CR-021): file errors hide the code and its copy button (U48, `PipelineFailureAlert.tsx:176-181`). The negative runs only after the alert is visible and details are open, so it cannot pass on a screen that has not failed yet. The log's own `Sao chép` button is a different name |
| PRC-002.AC2 | step + floor, then the file cause | the same alert toContainText(/Bước Tiền xử lý ở Tầng 1 không hoàn tất được\.[\s\S]*Tệp bản vẽ bị hỏng nên không mở được\./) | one regex enforces "followed by": title `summarySentence` (`pipelineFailureText.ts:211-212`) before message `FILE_CORRUPT` (`pipelineErrorText.ts:69`), inside the `role=alert` `InlineAlert`. Two separate `toContainText` calls would not prove the order |
| PRC-002.AC3 | file recovery offered | `getByRole('button', { name: 'Chọn tệp khác hoặc tải bản vẽ rõ hơn', exact: true }).or(getByRole('link', { same }))` first() toBeVisible | v3 label (`pipelineFailureText.ts:62`, used at `usePipelineFailure.ts:870`) |
| PRC-002.AC4 | not done | `getByText(/Đã xử lý xong (\d+)\/\1 tầng/)` toHaveCount(0) | the backreference matches only N/N, so a partial line (`0/1`) is allowed and a false "all done" is not |
| PRC-005.AC1 | honest re-run | branch on what the screen offers: `Chạy lại từ bước này` absent → pass; present → after click, one of `Chưa phát được lệnh chạy lại…` / text matching `/chưa .* được/` / `… sẽ dựng lại ${N} tường đã duyệt` visible; in all branches no step row reads `đang chạy` (`getByText('đang chạy')` toHaveCount(0) for 3 s) | N recorded in the precondition from wall review |
| PRC-005.AC2 | approved walls kept | reload; wall review approved counter toHaveText(N) | count before vs after reload |
| MAIN-001.AC1 | processing done | as PRC-001.AC1 (`Đã xử lý xong N/N tầng`) | v2 (CR-006 accepted) |
| MAIN-001.AC2 | 3D not blank | `/3d?probe=1`: probe reports ready and wall count > 0 (`expect.poll`), and a canvas screenshot is not single-colour | there is no accessible name on the Pascal canvas (see CR-012) |
| MAIN-001.AC3 | one row, name contains floor slug | rows +1; row name contains the hand-written slug of the floor name (`Tầng e2e <uuid6>` → `tang-e2e-<uuid6>`) | v2 (CR-006 accepted) |

### J-FLOOR-REVIEW (`floor-review.e2e.ts` fullstack A, FLR-005 fullstack B; FLR-003 mock)

| Scenario.AC | User-visible proof | Locator / matcher | Why not weaker |
|---|---|---|---|
| FLR-001.AC1 | wall approved; next selected | in list `Danh sách đoạn tường`, row W status toHaveText(approved label); row W+1 `aria-selected`/`aria-current` true | — |
| FLR-001.AC2 | no Lưu button | `getByRole('button', { name: 'Lưu', exact: true })` toHaveCount(0) | — |
| FLR-001.AC3 | persisted after reload | wait for `/^Đã lưu/` status, reload; row W approved; approved counter == before+1 | counter from the precondition step |
| FLR-002.AC1 | ask first | `getByRole('dialog')` toContainText('Đây là tường bao hoặc tường dài hơn 3 m. Xoá thật?'); wall row still present | data: outer 4.5 m wall carrying N=2 doors (layer builder) |
| FLR-002.AC2 | cancel keeps all | `Huỷ`; wall row present; doors still listed in objects (count == N) | — |
| FLR-002.AC3 | message names wall + N doors | status/toast toContainText(wall name) and toContainText(`${N} cửa gắn trên tường`) | — |
| FLR-002.AC4 | gone from list and count | row toHaveCount(0); wall counter == before−1 | — |
| FLR-003.AC1 (mock) | walls/rooms state the role; objects state no edit | walls: `getByText(/^Bạn đang xem với vai người xem/)`; rooms: same matcher; objects: `getByText(/không sửa được đối tượng nào/)` | each screen checked on its own page; v2 (CR-011 accepted) |
| FLR-003.AC2 | no edit actions | per screen `getByRole('button', { name: /^(Thêm\|Xoá\|Vẽ\|Đổi tên\|Gộp)/ })` toHaveCount(0) plus the screen's rail draw tools absent | the action-name list is fixed in the test from the engineer view of the same screens (recorded once at implementation) |
| FLR-004.AC1 | applied message | `getByText('Đã áp tỷ lệ cho bản vẽ')` visible | button `Áp dụng tỷ lệ` (exists) |
| FLR-004.AC2 | wall length follows ratio | wall review: noted wall length text == round(old × new/old scale) within display precision; no `≈`/`tạm` in that row | numbers recorded in the precondition |
| FLR-004.AC3 | confirmed scale and line | scale screen shows the confirmed value and the reference line item (`Chiều dài thật` value 5000) | — |
| FLR-005 (setup, `@fs-b`) | processed floor with a machine-estimated scale | `requireEnvFile('E2E_ESTIMATE_PNG')` (missing → skipped with reason, reported **not verified**); `createPipelineDrawingProject(api, slug, readFileSync(E2E_ESTIMATE_PNG))` (real upload + onnx run, project scale left unset). **Guard** (setup read): N16 `GET …/floors/:f/spatial/layer` has `scaleState === 'estimated'`, `scaleSource === 'pipeline'`, `scaleStatus === 'unresolved'`, `scaleReasons` without `sourceConflict`, ≥ 1 wall and ≥ 1 room. Otherwise it fails as "precondition not met: N16 scale state <x>", never as an AC failure | the guard is the honest form of "a processed floor with a machine-estimated scale (fullstack track)". Walls and rooms are required so that both halves of AC2 (lengths and areas) have something to check |
| FLR-005 (action) | accept the estimate on the scale screen | `goto /projects/<id>/floors/<f>/scale`; `getByRole('button', { name: 'Dùng tạm tỷ lệ máy ước lượng', exact: true })` click; `getByRole('dialog').filter({ hasText: 'Dùng tạm tỷ lệ máy ước lượng?' }).getByRole('button', { name: 'Vẫn dùng số máy', exact: true })` (`machineScaleGate.ts:30-36`) click; dialog toHaveCount(0). Then `page.goto` the same scale URL again (a fresh server read, whatever screen the apply leads to) | the reload makes AC1 read what the server stored (`scaleAccepted` → `userAccepted`, `readiness.py:145-150`), not the optimistic cache (`confirmedLayerDocument`, `useScaleCalibration.ts:360-385`) |
| FLR-005.AC1 | not confirmed; basis on the scale screen | `getByText('Tỷ lệ đã xác nhận', { exact: true })` toHaveCount(0) on the page; `region('Cách đặt tỷ lệ')` (sidebar `section`, `ScaleCalibrationSidebar.tsx:25,44-62`) toContainText('Bạn đã chấp nhận số của máy, chưa nhập kích thước thật') | v3 (CR-016): the basis is asserted on the scale screen (`provisionalScale.ts:124`, sentence built by `scaleCheck.ts` `r9StatusOf`). The page-wide negative also covers the badge (`SCALE_STATE_VIEWS.confirmed.name`) |
| FLR-005.AC2 | every length and area of that floor carries the estimate marker | open `/projects/<id>/floors/<f>/layers/walls`: every `getByRole('listbox', { name: 'Danh sách đoạn tường' }).getByRole('option')` toHaveText(/≈ [\d.,]+ \((?:tạm\|ước lượng)\)/). Count without the marker == 0 and count with it == the number of options (as HEAL-036). Then `/projects/<id>/floors/<f>/layers/rooms` (read only): every room row's area toHaveText(/≈ [\d.,]+.*\((?:tạm\|ước lượng)\)/), with the same count rule. Page-wide `getByText('Tỷ lệ đã xác nhận', { exact: true })` toHaveCount(0) on both screens | "never as plain numbers" means **every** value, not one. Lengths come from `wallReviewQueue.ts` and areas from `roomLabelReviewGateway.ts`, both through `measureTextOfState` (`≈ n (ước lượng)` unless the scale is measured or confirmed). The scale screen's plan size `≈ … × … m` (`scaleCheck.ts:139`) always has `≈` whatever the state, so it is not used as proof. The room screen adds a read the actions do not list; it is needed because AC2 names areas. Shortcut, as HEAL-036: the lists are virtualised, so scroll if the floor outgrows the viewport |
| FLR-006.AC1 | toast + gone | toast toContainText(`Đã xoá tầng ${scratch}.`) with button `Hoàn tác`; table row `<scratch>` toHaveCount(0) | — |
| FLR-006.AC2 | back, also after reload | click `Hoàn tác` (pointer kept on toast); row visible; reload; row visible | — |
| FLR-007.AC1 | no fake save | after edit+approve, poll 2 s for a saved label (`/Đã lưu lúc/`); record; reload; if recorded, the edited value input toHaveValue(new) | conditional exactly as the AC; on the fullstack plan G7 says dimension persistence is off, which is the case the AC targets |

### J-3D-MODEL (`model-3d.e2e.ts` fullstack A; M3D-004 mock)

The Pascal canvas has no accessible objects. Selecting a furniture item or roof uses the existing `?probe=1` hook (`screenOf` → real mouse click; fallback `probe.select` with a `select-fallback` annotation, same as `houseset.fullstack.ts`). Assertions use user-visible text where it exists: save chip, inspector inputs, status cards.

| Scenario.AC | User-visible proof | Locator / matcher | Why not weaker |
|---|---|---|---|
| M3D-001.AC1 | 3D view 'Khung nhìn mô hình' renders | `getByRole('img', { name: 'Khung nhìn mô hình' })` (or `region`) visible + probe wall count > 0 + non-uniform canvas screenshot | CR-012 rejected: the routed Pascal page has no such name, so this step is expected red (app-bug candidate) |
| M3D-001.AC2 | saved | Pascal save chip `getByRole('status').filter({ hasText: /^Đã lưu/ })` visible after the edit | — |
| M3D-001.AC3 | position/rotation persisted | rotate via the inspector's rotation input (or `Di chuyển` with a fixed offset); reload; inspector value toHaveValue(new) for the same item | value equality, not "still renders" |
| M3D-002.AC1 | offline never "saved" | `context.setOffline(true)`; edit; chip toHaveText(one of the three offline texts); `expect.poll` over 3 s that `/^Đã lưu/` count stays 0 | — |
| M3D-002.AC2 | synced | `setOffline(false)`; chip toHaveText(/^Đã lưu\|Đã đồng bộ xong\./) | — |
| M3D-002.AC3 | edit present after reload | as M3D-001.AC3 | — |
| M3D-003 (setup) | named closed room, every floor approved, scale confirmed | `qcProject` with room `Bếp` (outline 8000 × 2000 mm on wall centrelines, 220/200 mm walls), walls approved, confirmed scale; the precondition step reads `Bếp`'s area in room review (`option` named ` · Bếp · `) as `{ value, decimals }` parsed from `'13,93 m²'` (comma decimal, A15) | the UI number is read once and reused by AC1 and AC2 |
| M3D-003.AC1 | same area in three places | read the 3D area table, the inspector and room review for `<room>`; compare numbers | CR-013 rejected: the routed `/3d` has no area table, so this step is expected red (app-bug candidate). Unchanged in v3 |
| M3D-003.AC2 | export's clear area agrees | press `Xuất .json`; parse the saved file; `rooms.filter(r => r.name === room)` toHaveLength(1); `exported.clearAreaM2.toFixed(ui.decimals)` === `ui.value.toFixed(ui.decimals)` (the field is already m², so the "unit conversion" is the m² → UI rounding) | v3 (CR-017): the room's area is the clear area (thông thủy), field `clearAreaM2` (AppBack `apps/api/spatial_read/wire.py:355-361`), **not** the centreline `areaM2` (16 vs 13,93 for this seed). Exactly-one-match rules out a same-named room satisfying it. A missing `clearAreaM2` fails the step (`toFixed` of undefined is an explicit assertion error, so check `typeof === 'number'` first) |
| M3D-004.AC1 (mock) | cannot move or delete | `installFakeApi({ role: 'viewer' })`; select an item via probe; `Di chuyển`/`Xoá` menu items absent; save chip toHaveCount(0); fake backend `puts` stays empty | — |
| M3D-004.AC3 | measurement value | `getByRole('button', { name: /^Đo: / })`; two canvas clicks at probe coordinates; measurement label toHaveText(/\d/) | — |
| M3D-005.AC1 | no building | non-member engineer opens `/projects/<id>/3d?probe=1`; probe wall count 0 or probe not ready; no `GET …/spatial` 200 | — |
| M3D-005.AC2 | message prefix | `getByText(/^Không tìm thấy dự án này/)` visible | — |

### J-EDIT-SAFETY (`edit-safety.e2e.ts`, fullstack A)

| Scenario.AC | User-visible proof | Locator / matcher | Why not weaker |
|---|---|---|---|
| SAV-001.AC1 | thickness kept after early reload | `page.clock.install()` before load (so the 800 ms autosave timer cannot fire); edit `Độ dày tường`; assert `/^Đã lưu/` count 0 (run-validity check from the action); accept the leave dialog if shown; reload; `clock.resume()`; wall's `Độ dày tường` toHaveValue(new) | the clock makes "reload before autosave" deterministic instead of a 300 ms race |
| SAV-002.AC1 | conflict, no overwrite | contexts A and B (separate sessions, same admin); B offline + edit; A edits + `/^Đã lưu/`; B online; B toContainText('Tầng này vừa được sửa ở nơi khác'); A after reload still shows A's value | two contexts: `setOffline` is per context, so two tabs in one context cannot be split |
| SAV-002.AC2 | ask before discard | B: dialog `Bỏ thay đổi chưa lưu của tầng này?` with `Tải lại và bỏ thay đổi`; B input still toHaveValue(B's value) | — |
| SAV-002.AC3 | discarded and aligned | B status toHaveText('Đã tải lại bản mới nhất của tầng; các thay đổi chưa lưu đã bị bỏ.'); W shows A's thickness in A and B | — |
| SAV-003.AC1 | undo toast | toast with button `Hoàn tác` visible | data: interior wall < 3 m (no confirm dialog) |
| SAV-003.AC2 | wall back | `Hoàn tác` while hovering the toast; row visible | — |
| SAV-003.AC3 | persisted | `/^Đã lưu/`, reload, row visible | — |
| SAV-004.AC1 | not-saved state | `serverFault(PUT …/spatial/layer → 500)`; edit; chip/banner toHaveText(/Lưu thất bại\|Chưa lưu/) | — |
| SAV-004.AC2 | never "saved" | `/^Đã lưu/` count stays 0 over 3 s after the failure text | — |

### J-RULES (`rules.e2e.ts`, fullstack A)

| Scenario.AC | User-visible proof | Locator / matcher | Why not weaker |
|---|---|---|---|
| RUL-001.AC1 | total and per-outcome counts | press `Kiểm tra lại` (`getByRole('button', { name: 'Kiểm tra lại', exact: true })`); after `loading` ends, the summary region shows a total and each outcome count (read as numbers) | v2 action (CR-010 accepted) |
| RUL-001.AC2 | total = sum | numeric equality of the numbers read in AC1 | — |
| RUL-002.AC1 | no-model message | `getByText('Chưa có mô hình để kiểm tra luật')` visible | project with floors, no drawing |
| RUL-002.AC2 | no pass claims | `getByText('Không có vi phạm')`, `getByText('Luật đạt')`, `getByText(/\b\d+\/\d+\b/)` each toHaveCount(0) | — |
| RUL-002.AC3 | no re-run | `getByRole('button', { name: 'Kiểm tra lại', exact: true })` toHaveCount(0) or toBeDisabled | v2 (CR-009 accepted); the AC is now falsifiable: the button exists on a project with a model |
| RUL-003.AC1 | serious-findings dialog | `Sang Xuất`; dialog `Sang Xuất khi còn lỗi nghiêm trọng?` with `Ở lại sửa`, `Vẫn sang Xuất` | data: layer built to violate one critical preset rule (chosen at implementation from `src/domain/rules/presets.ts`, recorded in the fixture) |
| RUL-003.AC2 | no second ask | after `Vẫn sang Xuất`: toHaveURL(`/export`); press `Xuất .json`; download happens; `getByRole('dialog', { name: /lỗi nghiêm trọng/ })` toHaveCount(0) throughout | — |

### J-DRAWING-SET (`drawing-set.e2e.ts`, MAIN-002 in `main-flow.e2e.ts`, fullstack B)

Shared locators:
- figures `getByRole('list', { name: 'Các hình máy tách được' }).getByRole('listitem')`; each card is an `article` named `<file> · trang <n>`, with `getByLabel('Loại hình')`, `getByLabel('Tầng của hình này')`, `getByLabel('Tên tầng mới')`, `getByLabel('Thay bản vẽ cũ')`
- house block `region('Ngôi nhà')`; conflicts `getByRole('radiogroup', { name: <conflict title> })`; warnings `getByRole('button', { name: /^Đã xem: / })`
- confirm `getByRole('button', { name: 'Xác nhận và dựng', exact: true })`; summary `getByRole('dialog')` with header `Xác nhận và dựng?`; done `region('Bộ hồ sơ đã xác nhận')`
- save state `getByRole('status')` with `Đã lưu bản duyệt`

To remove real-ML nondeterminism, every test sets the types and floors it relies on explicitly. The exceptions are the ACs that are about the machine output itself (SET-002, the STK-001 untouched floor, STK-002, ROOF-002), and those use fixture sets whose machine output was recorded once (section 5).

| Scenario.AC | User-visible proof | Locator / matcher | Why not weaker |
|---|---|---|---|
| SET-001.AC1 | nothing built before confirm | second page on `/projects/<id>/floors`: floor rows count == count recorded before upload (re-read after the proposal appears) | — |
| SET-001.AC2 | summary says N new floors | dialog toContainText(`tạo ${N} tầng mới`) (N = fixture plan count; runtime text from `confirmSummaryText`) | number, not presence |
| SET-001.AC3 | exactly those floors | after `Đã xác nhận bộ hồ sơ`, floor table rows == before + N and names == the N names typed | — |
| SET-001.AC4 | one run per new floor | `Xem tiến độ xử lý`; processing rows for the N new floor names, each with a run state | — |
| SET-002.AC1 | type of the seven + proposed floor for plans | for each card: `Loại hình` value ∈ {Mặt bằng, Mặt cắt, Mặt đứng, Mái, Tổng thể, Chi tiết, Khác}; plan cards show a proposed floor (selected option ≠ `Chưa chọn tầng`, or the storey proposal text) | risk: when the machine proposes no storey the select reads `Chưa chọn tầng` |
| SET-002.AC2 | proposals, never verified | each card toContainText(/Máy đề xuất\|Chưa chắc/); page toContainText('chưa có người duyệt'); house values carry the machine source chip; **no verified mark** | the negative needs an accessible marker for the verified badge (app-code item 1); until approved the step checks `Đã duyệt`/`Bạn đã duyệt` text is absent and records the gap |
| SET-003.AC1 | summary follows corrections | set figure X to `Mặt bằng` + `Tạo tầng mới` `<newFloor>`; figure Y to `Khác`; dialog toContainText(`tạo ${expectedNew} tầng mới`) where expectedNew counts X and not Y | — |
| SET-003.AC2 | built as corrected | floor table contains `<newFloor>`; rows == before + expectedNew (no floor for Y) | — |
| SET-004.AC1 | violation on both cards | both cards toContainText('Tầng này đã được chọn cho một hình mặt bằng khác. Mỗi tầng chỉ có một mặt bằng.') | — |
| SET-004.AC2 | refused, no floor | confirm toBeDisabled; floor table rows == before | — |
| SET-005.AC1 | needs a plan | all figures set to non-plan types; `getByText('Chọn tầng cho ít nhất một hình mặt bằng rồi mới xác nhận được.')` visible | — |
| SET-005.AC2 | unchanged | confirm disabled; floor rows == before | — |
| SET-007.AC1 | violation, refused | plan figure → `<reviewed>` (option `<reviewed> (đã có bản vẽ)`); card shows a violation; confirm disabled or the dialog submit shows `role=alert` and no confirm | data: `reviewedFloorProject` (render_plan-like layer with approved walls on `<reviewed>`) |
| SET-007.AC2 | replaced floor named | tick `Thay bản vẽ cũ`; dialog toContainText(`Bản vẽ cũ của ${reviewed} sẽ bị thay, và các tầng đó phải duyệt lại.`) | — |
| SET-007.AC3 | untouched after cancel | `Huỷ`; upload screen `<reviewed>` still has its drawing; wall review approved counter == recorded | — |
| SET-008.AC1 | saved before reload | after the four corrections, status toHaveText('Đã lưu bản duyệt') | — |
| SET-008.AC2 | corrections survive | reload; the two `Loại hình` values, the floor select and the edited `Cốt` cell toHaveValue/toHaveText(corrected) | — |
| STK-001.AC1 | machine values are proposals | `region('Ngôi nhà')` values for A and B carry the machine source chip (`Máy đề xuất`) | — |
| STK-001.AC2 | A = V | after confirm, floor table elevation of A toHaveText(format(V)) | V ≠ machine value, chosen in the test |
| STK-001.AC3 | B = M | floor table elevation of B == M recorded from the house block | — |
| STK-001.AC4 | existing unchanged | `<existing>` elevation == recorded | data: project pre-created with floor `<existing>` at an elevation clear of the proposals |
| STK-002.AC1 | refused: disagreement | without picking, the general problem alert toContainText('mâu thuẫn chưa chọn nguồn') and confirm disabled | needs fixture set FS-CONFLICT (section 5) |
| STK-002.AC2 | refused: unseen warning | after picking W, alert toContainText('cảnh báo chưa xem'), confirm disabled | — |
| STK-002.AC3 | confirmed | all `Đã xem` pressed; dialog submit; `region('Bộ hồ sơ đã xác nhận')` heading `Đã xác nhận bộ hồ sơ` | — |
| STK-002.AC4 | F elevation = W | floor table elevation of F == W | — |
| ROOF-002.AC1 | asks for a shape | roof card shows the shape radios `Mái bằng`, `Mái một dốc`, `Mái hai dốc`, `Mái bốn dốc` and `getByLabel('Không dựng mái, tôi tự vẽ')` | needs FS-NOROOF (unreadable roof plan); prompt wording Q-051 |
| ROOF-002.AC2 | card shows choice | radio `Mái hai dốc` toBeChecked and card toContainText('Mái hai dốc') | — |
| ROOF-002.AC3 | 3D roof needs review | after confirm + build + assembly: `openEditorWithRoof`, `selectRoof`; status toHaveText('Mái do máy dựng — cần duyệt') | — |
| ROOF-003.AC1 | no roof in 3D | after build + one assembly cycle: `GET …/spatial` has no roof for the top level (setup read) and probe `roof-segment` count 0 | the AC is a negative; the 60 s assembly cycle is awaited via a positive signal (all floors processed + one N15 read after the next cycle) |
| ROOF-003.AC2 | no roof to-do | processing screen `getByText(/^Mái do máy dựng chưa được duyệt/)` toHaveCount(0) | — |
| MAIN-002.AC1 | shared sheet → two floors | two figures from the shared sheet assigned two new floors; floor table has both names | fixture FS-HOUSE has a known two-plan sheet |
| MAIN-002.AC2 | done N/N | `Đã xử lý xong ${N}/${N} tầng` | v2 (CR-007 accepted) |
| MAIN-002.AC3 | roof reviewed | `Duyệt mái`; status `Bạn đã duyệt` | — |
| MAIN-002.AC4 | 3D N floors + roof | Pascal level list has N entries; probe `roof-segment` ≥ 1 | — |
| MAIN-002.AC5 | export has N floors | export .json; parsed floors length == N | — |

### J-HOUSE-MODEL (`house-model.e2e.ts`, fullstack B)

`confirmedHouse` builds one house per test: 3 plan floors, explicit elevations and heights, roof on top, walls approved and scale set via API.

| Scenario.AC | User-visible proof | Locator / matcher | Why not weaker |
|---|---|---|---|
| STK-003.AC1 | unchanged before 'Nhận' | floor table elevations == recorded | — |
| STK-003.AC2 | message lists floors above | `Nhận` on `<lower>` height (`getByRole('button', { name: 'Nhận chiều cao của <lower>' })`, label pattern from `HouseLevelTable`/`FloorProposalRow`); message toHaveText(/^Đã nhận /) and its listed floors == the floors above `<lower>` | exact set |
| STK-003.AC3 | Δ applied after reload | reload; each floor above: elevation == recorded + (H1 − H0); `<lower>` and below == recorded | — |
| STK-004.AC1 | not accepted | `serverFault(floor save → 500)`; `Nhận`; text `Đã đổi trên màn hình nhưng chưa lưu được lên máy chủ…` or `/^Chưa nhận được/` visible; `/^Đã nhận /` toHaveCount(0) | — |
| STK-004.AC2 | original after reload | reload (fault removed); all elevations == recorded | meaningful only on the real backend |
| ROOF-001.AC1 | needs review before | 3D roof status `Mái do máy dựng — cần duyệt`; processing toContainText(/Mái do máy dựng chưa được duyệt/) and not `Sẵn sàng duyệt tầng` for the top floor | — |
| ROOF-001.AC2 | reviewed | `Duyệt mái`; status `Bạn đã duyệt` | — |
| ROOF-001.AC3 | sticks | reload 3D; select roof; `Bạn đã duyệt`; button `Duyệt mái` toHaveCount(0); processing no roof to-do | — |
| M3D-006.AC1 | 3 floors in order | Pascal level list items toHaveText([names in elevation order]) | — |
| M3D-006.AC2 | elevations equal floor table | per floor, 3D elevation text == floor table value | CR-014 rejected: no per-floor elevation display in Pascal, so expected red (app-bug candidate) |
| M3D-006.AC3 | roof above top | probe `roof-segment` ≥ 1 on the top level; selecting it shows its review status | — |
| M3D-006.AC4 | same after reload | AC1 and AC3 again after reload | — |
| M3D-006.AC5 | visual baseline | level mode `Tầng: chồng`, render `Phẳng`, side orthographic camera via probe, `waitCameraStill`; `expect(canvasLocator).toHaveScreenshot('M3D-006-side-ortho.png', { maxDiffPixelRatio: 0.01, animations: 'disabled' })` | the AC requires the image check; the baseline (`*-chromium-win32.png`) is created once and approved by the owner (section 9) |
| M3D-006.AC6 | measured heights | measure screen with floors at real elevation and `Độ tách` locked; floor k → k+1 height == recorded height of floor k at display precision | CR-014 rejected: `Độ tách` and the real-elevation measure screen are not routed, so expected red (app-bug candidate) |
| M3D-007.AC1 | floor table = 3D area table | per floor room count and area | CR-015 rejected: expected red (app-bug candidate) |
| M3D-007.AC2 | 'Toàn nhà' total = sum, N = rows | — | CR-015 rejected: expected red (app-bug candidate) |
| M3D-007.AC3 | export room counts | parsed .json rooms per floor == floor table counts | — |
| M3D-007.AC4 | 'Toàn nhà' N = sum of floor table | — | CR-015 rejected: expected red (app-bug candidate) |
| EXP-018.AC1 | one row + .json | rows +1; download `.json` | — |
| EXP-018.AC2 | every floor name once; count equals `/data` | `/projects/<id>/data` floor count recorded first; parsed floors: each floor-table name appears exactly once; length == recorded count | names, not just counts |
| EXP-018.AC3 | scale status per floor | every parsed floor has a scale-status field (key fixed at implementation from `spatialJsonScale`) | — |

## 5. Test data and isolation

Unique names: `e2e-<SCENARIO>-<workerIndex>-<Date.now()>-<uuid8>`. Floors whose name must appear in a `.glb` file name are named `Tầng e2e <uuid6>`, so the expected slug `tang-e2e-<uuid6>` is known in advance (EXP-002, MAIN-001; spec v2). Every fullstack fixture creates its own project and deletes it in `finally` (`deleteSeededProject`, which tolerates 200/404 and never throws). Nothing reads data another test created. Pool users are the only reused records (immutable once created).

| Precondition | Creation path | Unique per test | Cleanup |
|---|---|---|---|
| Admin session (fullstack) | `adminPage`: `context.request.post('/api/auth/login', { email, password, rememberMe: false })` with `Origin`, credentials from `E2E_ADMIN_EMAIL`/`E2E_ADMIN_PASSWORD` | own session per test | context closed |
| Empty project with floors | `createProject(admin, slug, n)` (`qa/tests/support/phase03Seed.ts`) | yes | delete project |
| Floor with reviewed/unreviewed layer, scale state | `qcProject(options)`: `createQcProject` + `writeLayer` (#35) with a contract builder extending `qcLayer` (`reviewed` flags, outer 4.5 m wall with N doors, interior < 3 m wall, furniture item, a named room, a critical-rule violation); scale via the scale endpoint the screen uses (`scaleCalibrationGateway`) | yes | delete project |
| Processed floor (pipeline) | `createPipelineDrawingProject(admin, slug, envDrawingPng())` (real upload + fake-ML run) | yes | delete project |
| Poor-quality drawing | `createSkewedDrawingProject` (8° rotated `render_plan(7)`, canvas rotate, no dependency) | yes | delete project |
| Failed run | `createFailedRunProject(admin, slug, 'FILE_CORRUPT')` | yes | delete project |
| OCR dimensions (FLR-007) | `writeDimensions` (layerSeed) on a processed floor | yes | delete project |
| Non-member engineer | `poolUser(admin, 'engineer', 'contract-nonmember')`: invitation + Mailpit token + accept, reused across runs; never added to the test's project | reused identity (read-only for these tests) | not deleted by tests; `releasePoolUsers` after the run by the operator |
| Read drawing set | `readSet(name)`: own project → `/drawing-sets` → `getByTestId('drawing-set-file-input').setInputFiles(E2E_SET_<NAME>)` → `Tải lên` → wait for `region('Ngôi nhà')` (≤ 15 min). The upload is UI because replicating the N55 chunk protocol in Node adds code; it is a precondition, not under test (except SET-001, where it is the listed action). | yes | delete project |
| Confirmed house | `confirmedHouse`: `readSet('HOUSE')` + explicit types/floors/elevations/heights + confirm + `waitForAllFloorsProcessed` + `openEditorWithRoof` + walls approved/scale set via API | yes | delete project |
| Downloads | `downloads` fixture (event counter + saved files under `testInfo.outputPath()`) | per test | Playwright output dir |
| Mock viewer | `signInAs(page, 'viewer', destination)` (`viewer@example.com`, real form against the mock); `seedSpatial(page, { projectId: 'project-1' })` after landing | page-local state | none |
| Machine-estimated scale (FLR-005, v3) | `createPipelineDrawingProject(api, slug, readFileSync(E2E_ESTIMATE_PNG))` on profile B (onnx), then the N16 guard in section 4. Not seedable through the API: `scaleState` derives from the latest completed run's `quality_summary.scaleBasis` (`readiness.py:115-167`, `latest_run_facts` `:297-319`), and the acceptance snapshot is also taken from that run (`spatial_write/writer.py:467-526`). The mock dev hook `simulateProvisionalScale` is no longer used | yes (own project) | delete project |
| Two unplaceable files (UPL-001.AC4, v3) | `rotatedPng(browser, E2E_DRAWING_PNG, 90)` and `(…, 180)` from `qa/tests/support/phase03Seed.ts`, named `drawing-x.png` / `drawing-y.png`, kept in memory. They stay in the tray and are never uploaded | per test | none (no server record) |
| Mock 3D viewer | `installFakeApi(page, { projectId, graphDoc: fixtureF1 doc, role: 'viewer' })` | page-local | none |

**Fixture drawing sets** (data files, outside the repo, because the repos are public). Paths come from env:

| Env | Content | Used by | Known values to record once (`e2e/fullstack/contract/sets.json`, committed, values only) |
|---|---|---|---|
| `E2E_SET_HOUSE` | multi-page PDF: 3 plan figures (one sheet with two plans), section with readable levels, elevation, roof plan | SET-001/002/003/004/005/008, STK-001, ROOF-003, MAIN-002, `confirmedHouse` | figure count, sheet → figure split, machine elevations/heights, roof form |
| `E2E_SET_CONFLICT` | set where plan/section/elevation disagree for one floor and at least one warning appears | STK-002 | floor F, candidate values, W |
| `E2E_SET_NOROOF` | set whose roof plan the ML cannot read (roof form falls back to default with a `T-07 roofForm default` warning) | ROOF-002 | — |

The machine output is recorded from one approved run on the owner's ML version. If a later run differs, the precondition step fails with "fixture drift", not the AC.

**Approvals needed for data:**
- `db-data`: **yes**. Fullstack tests create and delete projects, floors, uploads, drawing sets and layers in the local compose database, and invite or accept one pool engineer through Mailpit.
- `destructive`: **no**. Only per-test projects are deleted, by id. No truncation, no registry or flag changes.

## 6. Authentication

- **Fullstack, auth not the subject (47 tests):** a per-test API login into the test's own browser context (`adminPage` fixture). A shared `storageState` setup project is **not** used, for two reasons:
  - AppBack rotates the refresh cookie (`appback_refresh`; qa phase01 has rotation tests). Parallel tests replaying one stored cookie would race or trip reuse detection.
  - The README says a trace or state file holds live session secrets.

  Credentials come only from env (`E2E_ADMIN_EMAIL`, `E2E_ADMIN_PASSWORD`), never logged and never copied into `.e2e/`.
- **Fullstack, permission scenarios (EXP-012, M3D-005):** the real sign-in form (`EMAIL_LABEL`, `PASSWORD_LABEL`, `SIGN_IN_LABEL` from `e2e/fixtures/session.ts`) as the pool non-member engineer, in a fresh context.
- **Mock, viewer scenarios (FLR-003, UPL-006):** `signInAs(page, 'viewer', destination)`. The role comes from the mock email; the session lives in page memory, so each screen is reached through `destination` or in-app navigation, never a second `goto`. M3D-004 runs on `/editor3d.html` with `installFakeApi({ role: 'viewer' })`, which answers `/api/auth/refresh` with the viewer role.
- **FLR-005 (v3):** fullstack `adminPage` like every other non-auth fullstack test; the mock `MOCK_FALLBACK_ROLES` route is no longer used.

## 7. Mocking boundaries

| Dependency | Third-party? | Strategy | Justification |
|---|---|---|---|
| AppBack API (fullstack) | no, core | **real** | business flows run end to end |
| Single endpoint fault: `POST /api/projects/:id/exports` (EXP-005), `PUT …/floors/:f/spatial/layer` (SAV-004), floor-table save endpoint (STK-004) | no | `page.route` returning 500 for that one method+path, installed in the step that needs it and removed before any reload that checks persistence | the precondition "export/save is made to fail" has no black-box trigger on a healthy stack; the behaviour under test (truthful failure reporting, no row, no "Đã lưu") stays real |
| Processing failure (PRC-002) | no | real failure from a corrupt PNG (`createFailedRunProject`) | no interception needed |
| Network loss (M3D-002, SAV-002) | — | `context.setOffline()` | browser emulation, not a mock |
| Email (invitations) | yes | Mailpit (compose service) via `qa/tests/support/mailpit.ts` | real one-time tokens without real mail |
| ML service | in-house service | `ML_BACKEND=fake` (profile A) / `onnx` (profile B), set by compose | environment, not test interception |
| In-app mock API (mock track) | no, core | the project's dev backend fake | only for the 3 mock scenarios; their subject is client-side role gating, and the fake only supplies the precondition |
| `fakeApi.ts` (`/editor3d.html` on mock) | no, core | `page.route` fake backend | M3D-004 only (viewer cannot edit in 3D); `puts` must stay empty |
| Analytics, maps, payments | n/a | none present | — |

The core backend is not mocked in any fullstack business journey. No interception touches the behaviour under test.

## 8. Findings against the frozen spec

CR-001…CR-015 were recorded with `e2e-cli change-request add --source architect` and decided by the owner on 2026-12-01 (spec v2, APR-002). CR-016…CR-022 were raised by heal from the 2026-12-01 runs and accepted by the owner on 2026-12-01 ('Đồng ý cả 7'). The spec is now v3.

| CR | Scenario | Observation in code | Decision | Effect on this plan |
|---|---|---|---|---|
| CR-001 | EXP-001 (also EXP-003.AC5) | `Đã xuất <tên tệp>` exists only in an sr-only `role=status` live region (`ExportPanel.tsx:272,334`), never visibly | **rejected**: spec kept | the step asserts a visible message; expected red, app-bug candidate |
| CR-002 | EXP-003 | AC1 sentence not rendered; AC2 badge is `Chưa duyệt` | accepted (v2) | AC1 `Còn N tầng chưa duyệt: <floorName>.`; AC2 `Chưa duyệt` badge |
| CR-003 | UPL-001 | attached label is `Đã có bản vẽ` | accepted (v2) | AC2 `Đã có bản vẽ` |
| CR-004 | QLT-001 | no checkbox; first press navigates; heading `Cần chú ý` | accepted (v2) | 2 ACs: `Cần chú ý` + `Kém`; press = consent → `/pipeline` |
| CR-005 | PRC-001 | runtime `Đã xử lý xong N/N tầng` | accepted (v2) | runtime wording |
| CR-006 | MAIN-001 | as CR-005; `.glb` name uses the floor slug | accepted (v2) | runtime wording; slug of the floor name |
| CR-007 | MAIN-002 | as CR-005 | accepted (v2) | runtime wording |
| CR-008 | EXP-002 | `.glb` name = `<project-slug>_<floor-slug>_<time>.glb` | accepted (v2) | floor `Tầng e2e <uuid6>`, expected slug `tang-e2e-<uuid6>` |
| CR-009 | RUL-002 | re-run is `Kiểm tra lại` | accepted (v2) | AC3 on `Kiểm tra lại` |
| CR-010 | RUL-001 | same label | accepted (v2) | action `Kiểm tra lại` |
| CR-011 | FLR-003 | objects review says "không sửa được đối tượng nào", not the role | accepted (v2) | AC1: walls/rooms state the role, objects states no edit |
| CR-012 | M3D-001 | `Khung nhìn mô hình` only in the unrouted ViewerShell; `/3d` is the Pascal page | **rejected**: spec kept | AC1 expected red, app-bug candidate |
| CR-013 | M3D-003 | no area table or inspector area on the routed `/3d` | **rejected**: spec kept | AC1 expected red, app-bug candidate |
| CR-014 | M3D-006 | `Độ tách` / real-elevation measure not routed; no per-floor elevation display | **rejected**: spec kept | AC2 and AC6 expected red, app-bug candidates |
| CR-015 | M3D-007 | `Toàn nhà` area table only in the unrouted RoomAreaPanel | **rejected**: spec kept | AC1, AC2, AC4 expected red, app-bug candidates |
| CR-016 | FLR-005 | the floor list never renders a scale basis; mock project-1 has no floor that is both processed and scale-screen capable | accepted (v3) | basis asserted on the scale screen. Moved to fullstack profile B with an owner-provided `E2E_ESTIMATE_PNG` and an N16 guard (section 3). AC2 checks every wall length and every room area |
| CR-017 | M3D-003 | the export carries `areaM2` (centreline, 16) and `clearAreaM2` (clear, 13.93); the UI shows 13,93 m² | accepted (v3) | AC2 compares `clearAreaM2` with the room-review number at UI precision |
| CR-018 | UPL-001 | one unplaceable file is auto-attached to the first empty floor (U28); only two or more reach the tray | accepted (v3) | AC1 hint on the first empty card; move with `Gán cho tầng khác`; AC3 tray empty; new AC4 with two distinct, hint-free files |
| CR-019 | QLT-001 | warning-state button is `Vẫn xử lý` | accepted (v3) | AC2 presses `Vẫn xử lý` once → `/pipeline` |
| CR-020 | PRC-001 | control is `Sang Duyệt tầng`; it opens Scale first when the scale is unchecked | accepted (v3) | AC2: `Sang Duyệt tầng`; expected step from N16 `readiness` (`scale` vs `layers/walls`) |
| CR-021 | PRC-002 | only file failures are reachable on the real stack; U48 hides the code; wording `Bước … không hoàn tất được.` + cause; recovery `Chọn tệp khác hoặc tải bản vẽ rõ hơn` | accepted (v3) | FILE_CORRUPT seed kept; AC1 alert without `Sao chép mã lỗi`; AC2 ordered title + cause; AC3 new label. The model-step failure variant is deferred until a fake-ML fault stack exists |
| CR-022 | QLT-002 | pass-state button is `Bắt đầu xử lý` | accepted (v3) | AC2 presses `Bắt đầu xử lý` → `/pipeline` |

**Risks, not filed as CRs** (confirm at implementation; file a CR if they hold):
- **EXP-005.AC1:** `Không xuất được tệp lần này.` is the fallback only when `describeError` returns no description (`useExportPanel.ts:643`). A 500 may show a generic server sentence instead.
- **PRC-002.AC2 (resolved by CR-021):** v3 asserts the alert's own runtime sentences (`pipelineFailureText.ts:211-212`, `pipelineErrorText.ts:69`).
- **SET-002.AC1:** plan figures whose storey the machine did not guess show `Chưa chọn tầng`.
- **EXP-012:** plan G3 (non-member falls back to the global role) may let a global engineer export; that would be a real app defect, found by the test.
- **QLT-002:** uses `render_plan(7)` upscaled ×2, which read all `Tốt` in the 2026-12-01 run (CR-022). The precondition step still fails loudly if any metric is not `Tốt`.
- **FLR-005 (v3, new risk):** the precondition "(fullstack track)" **can** be met, but only on profile B (onnx) with a drawing whose walls are detected and whose dimension figures are not read (section 3, with file:line evidence). It **cannot** be met on profile A (fake ML), because every synthetic page carries dimension strings. Nothing in the repo provides such a drawing today, so the owner must supply `E2E_ESTIMATE_PNG`. Until then the test skips with an explicit reason and is reported **not verified**. Second-order risks: (a) real-ML drift (a newer model may read a figure, so the basis becomes `chain`); the N16 guard turns that into "precondition not met". (b) The owner's compose `api`/`worker` images must include ML-ACC-R9 (`scaleState`) and K4 (`scaleAccepted`). The evidence is from the AppBack working tree at `F:/App/AppBack`, not from the running image. (c) Fallback if no real drawing is available: whiten the dimension-text margins of `E2E_DRAWING_PNG` in a canvas (same pattern as `upscaledPng`) and run it on onnx. This only works if onnx segments walls on the synthetic page (section 10, item 4, still unchecked).
- **UPL-001.AC4:** `rotatedPng` output must pass `validateFile` (a valid PNG, within size limits; 1200×1600 at 90°). If the upload screen ever starts guessing floors from image content, the tray step will tell.
- **PRC-001.AC2:** `Sang Duyệt tầng` with N > 1 processed floors picks one floor (the app's choice). The test accepts any processed floor and checks the step against that floor's own N16 readiness.
- **Drawing-set copy:** the texts are hard-coded in TS, not vi.json. `Xác nhận và dựng`, `Xác nhận và dựng?`, `Đã xác nhận bộ hồ sơ`, `Các hình máy tách được`, `Ngôi nhà`, `Máy đề xuất`, `chưa có người duyệt`, `Đã lưu bản duyệt`, `Thay bản vẽ cũ`, `Đã xem`, the seven type labels, the four roof forms, `Không dựng mái, tôi tự vẽ`, `Duyệt mái`, `Mái do máy dựng — cần duyệt`, `Bạn đã duyệt`, `Mái do máy dựng chưa được duyệt…`, `Sẵn sàng duyệt tầng`, `Đề xuất của máy cho cả nhà`, `Đã nhận …`, `Chưa nhận được …` and `Đã đổi trên màn hình nhưng chưa lưu được lên máy chủ…` all exist in the screens' code. The round-5 critique's concern ("vi.json lacks them") is resolved for these.

## 9. Required separate approvals

| Scope | What exactly | Why |
|---|---|---|
| db-data | Fullstack tests create and delete per-test projects, floors, uploads, drawing sets and layers in the **local** compose DB, and create one reusable pool engineer via invitation + Mailpit | preconditions need real records; nothing outside localhost |
| app-code (1) | Expose the verified state of `Badge` accessibly (e.g. `data-variant="verified"` or sr-only "Đã xác minh") in `src/components/ui/Badge.tsx` | SET-002.AC2 negative ("no green verified mark") has no robust locator; only a CSS class exists |
| app-code (2), optional | An accessible handle for 3D objects (furniture/roof list, or select-by-name) | tests select canvas objects through the `?probe=1` hook (existing convention); acceptable, but not user-facing |
| test-infra (no special scope, listed for visibility) | new `e2e/contract/**`, `e2e/fullstack/contract/**`, `e2e/fullstack/contract.config.ts`, `sets.json`; add `e2e/fullstack/.auth/` and `test-results/fullstack-contract` to `.gitignore` if any state file is written | contract tests |
| visual baseline | Owner reviews and approves the first `M3D-006-side-ortho-chromium-win32.png` before M3D-006.AC5 counts | the AC says "approved visual baseline"; snapshots are win32-only and GPU-dependent |
| environment (owner action) | Compose profile A (fake ML + Mailpit) and profile B (`DRAWING_SET_ENABLED=true`, `ML_BACKEND=onnx`, GPU passthrough); fixture set files `E2E_SET_HOUSE`, `E2E_SET_CONFLICT`, `E2E_SET_NOROOF`; **v3:** `E2E_ESTIMATE_PNG`, one plan image with walls (ideally ≥ 1 room and some doors) and no readable dimension figures, outside the repo | profile B is a stack configuration, not test code; FLR-005 cannot run without the estimate drawing |
| dependencies | **none**: Playwright 1.45.2 (`page.clock` available), Chrome channel, zod and the qa support modules are already present | — |
| ci | **none requested**: the project policy keeps e2e local (ci.yml note); fullstack is outside CI by design. Optional later: add `e2e/contract/*.spec.ts` (3 mock tests) to `e2e-smoke` | — |

## 10. Risks and open questions

1. **Run time of profile B.** Each drawing-set test reads its own set: up to 15 min on CPU, less on GPU. `confirmedHouse` adds per-floor pipelines and one roof-assembly cycle (60 s schedule). 17 tests at 1 worker may take hours. Mitigation: small fixture sets (≤ 4 pages), GPU ML. There is no sharing between tests, by design.
2. **Real-ML drift.** STK-002, ROOF-002, SET-002 and the STK-001 untouched floor depend on what the machine outputs for the fixture set. They need a recorded `sets.json` and a stable model version; drift fails the precondition, not the AC.
3. **Fixture sets do not exist yet** (the README has one free-form `E2E_SET_FILES`). Who provides `E2E_SET_CONFLICT` (a set that reliably yields a source disagreement) and `E2E_SET_NOROOF`, with rights to use them for testing?
4. **Profile A vs B.** Should J-INTAKE/J-FLOOR/J-3D/J-EDIT/J-RULES/J-EXPORT also run on the onnx stack, so one bring-up suffices? This needs a check that onnx yields walls for `render_plan(7)`.
5. **M3D-006.AC5 baseline stability:** GPU and driver differences, realism flags, camera settle. Mitigations: `Phẳng` render, `waitCameraStill`, a canvas clip, a 1 % tolerance. The baseline is win32 only.
6. **SAV-001** relies on `page.clock` freezing the autosave debounce. If the app's flush-on-unload also uses timers, the run is invalid. The validity check from the action catches it.
7. **Pool user lifecycle:** `poolUser` persists the pool in `F:/App/qa-results/user-pool-phase03.json` and creates users once. Confirm the contract suite may share that pool or should use its own file.
8. **Rejected CRs: expected red until the app is fixed (app-bug candidates, not test defects).** The owner kept the spec for CR-001 (a visible export confirmation: EXP-001.AC2 and EXP-003.AC5) and CR-012…CR-015. On the routed Pascal 3D page, these are missing: the name `Khung nhìn mô hình` (M3D-001.AC1), the area table / `Toàn nhà` and the inspector area (M3D-003.AC1, M3D-007.AC1/AC2/AC4), `Độ tách` / the real-elevation measure screen (M3D-006.AC6) and a per-floor elevation display (M3D-006.AC2). These steps assert the frozen text or behaviour. Expect about 9 red steps across 5 scenarios on the first run; the investigator classifies them as app-bug candidates and must not loosen them.
9. **Product questions still open that touch planned ACs:** Q-003 (download mechanism), Q-014 (JSON minimum content: M3D-007.AC3, EXP-018.AC3; M3D-003.AC2 settled on `clearAreaM2` by CR-017), Q-032 (where `Duyệt trước` goes), Q-040 (rule buckets), Q-049 (roof in export), Q-051 (roof prompt wording).
10. **FLR-005 fixture (owner, v3).** Who supplies `E2E_ESTIMATE_PNG`: a plan image whose walls onnx detects and whose dimension figures it does not read, with rights to use it for testing? The alternative is to approve the synthetic fallback in section 8, which is only viable if item 4 shows that onnx yields walls on `render_plan(7)`. Without either, FLR-005 stays **not verified**. The mock is not an honest substitute: no mock floor is both processed and scale-screen capable (CR-016), and giving it one needs an app-code dev hook.
11. **PRC-002 model-step failure** (`Sao chép mã lỗi`, retry from the original) is out of v3 scope (CR-021). It needs a stack that can make a model step fail on demand (a fake-ML fault switch in AppBack), which would be a separate AppBack change, not part of this plan.

**Recommendation for a lower layer (v3):** the U28 placement rules behind UPL-001 (1 file → first free floor with the hint; 2+ files → tray; exactly one free floor → attach; same-content twin → tray) should get a vitest test on `useFloorUploadScreen` `acceptFiles`. The E2E test covers only the two user-visible outcomes in the spec.

**Recommendations for lower layers:**
- EXP-015 and UPL-003 → component tests.
- Export option texts per format, roof slope units, house-block range validation (`setBuildingDecisions`), the confirm-summary sentence builder (`confirmSummaryText`) and floor-proposal cascade text (`useFloorProposals`) → vitest unit tests next to their viewmodels.
- Double `Xác nhận và dựng` (BR-051) → integration test on the drawing-set client.

## 11. Coverage matrix

Generated: `.e2e/plan/coverage-matrix.md` (`e2e-cli matrix`). Until tests exist it lists every planned AC as uncovered.
