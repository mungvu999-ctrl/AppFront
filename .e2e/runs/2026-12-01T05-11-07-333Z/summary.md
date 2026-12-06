# E2E run 2026-12-01T05-11-07-333Z

Report: `.e2e/runs/2026-12-01T05-00-00Z/fs-b.json`  
Started: 2026-12-01T05:11:07.333Z · Duration: 96.7s

| Total | Passed | Failed | Flaky | Skipped | Expected-to-fail (test.fail) |
|---|---|---|---|---|---|
| 18 | 0 | 18 | 0 | 0 | 0 |

## By scenario

| Scenario | Executed | Passed | Failed | Flaky | Skipped |
|---|---|---|---|---|---|
| EXP-018 | 1 | 0 | 1 | 0 | 0 |
| M3D-006 | 1 | 0 | 1 | 0 | 0 |
| M3D-007 | 1 | 0 | 1 | 0 | 0 |
| MAIN-002 | 1 | 0 | 1 | 0 | 0 |
| ROOF-001 | 1 | 0 | 1 | 0 | 0 |
| ROOF-002 | 1 | 0 | 1 | 0 | 0 |
| ROOF-003 | 1 | 0 | 1 | 0 | 0 |
| SET-001 | 1 | 0 | 1 | 0 | 0 |
| SET-002 | 1 | 0 | 1 | 0 | 0 |
| SET-003 | 1 | 0 | 1 | 0 | 0 |
| SET-004 | 1 | 0 | 1 | 0 | 0 |
| SET-005 | 1 | 0 | 1 | 0 | 0 |
| SET-007 | 1 | 0 | 1 | 0 | 0 |
| SET-008 | 1 | 0 | 1 | 0 | 0 |
| STK-001 | 1 | 0 | 1 | 0 | 0 |
| STK-002 | 1 | 0 | 1 | 0 | 0 |
| STK-003 | 1 | 0 | 1 | 0 | 0 |
| STK-004 | 1 | 0 | 1 | 0 | 0 |

## Failures and flaky tests (unclassified — run /e2e-engineering:heal)

### FAILED: SET-001 nothing is built until confirm, then exactly the new floors exist

- Location: `drawing-set.e2e.ts:220` · Project: chromium · Retries: 0
- Scenarios: SET-001
- Error: `Error: browserContext.newPage: Executable doesn't exist at C:\Users\mxuan\AppData\Local\ms-playwright\ffmpeg-1009\ffmpeg-win64.exe`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\drawing-set.e2e.ts-Drawing-6b070-xactly-the-new-floors-exist-chromium\test-failed-1.png`

### FAILED: SET-002 every machine guess is shown as a proposal, never as verified

- Location: `drawing-set.e2e.ts:294` · Project: chromium · Retries: 0
- Scenarios: SET-002
- Error: `Error: browserContext.newPage: Executable doesn't exist at C:\Users\mxuan\AppData\Local\ms-playwright\ffmpeg-1009\ffmpeg-win64.exe`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\drawing-set.e2e.ts-Drawing-0e9d7--proposal-never-as-verified-chromium\test-failed-1.png`

### FAILED: SET-003 the corrected type and floor are what gets built

- Location: `drawing-set.e2e.ts:336` · Project: chromium · Retries: 0
- Scenarios: SET-003
- Error: `Error: browserContext.newPage: Executable doesn't exist at C:\Users\mxuan\AppData\Local\ms-playwright\ffmpeg-1009\ffmpeg-win64.exe`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\drawing-set.e2e.ts-Drawing-fc51b-d-floor-are-what-gets-built-chromium\test-failed-1.png`

### FAILED: SET-004 two plans on the same floor block confirmation

- Location: `drawing-set.e2e.ts:398` · Project: chromium · Retries: 0
- Scenarios: SET-004
- Error: `Error: browserContext.newPage: Executable doesn't exist at C:\Users\mxuan\AppData\Local\ms-playwright\ffmpeg-1009\ffmpeg-win64.exe`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\drawing-set.e2e.ts-Drawing-a27cc-me-floor-block-confirmation-chromium\test-failed-1.png`

### FAILED: SET-005 a set with no plan figure cannot build floors

- Location: `drawing-set.e2e.ts:433` · Project: chromium · Retries: 0
- Scenarios: SET-005
- Error: `Error: browserContext.newPage: Executable doesn't exist at C:\Users\mxuan\AppData\Local\ms-playwright\ffmpeg-1009\ffmpeg-win64.exe`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\drawing-set.e2e.ts-Drawing-4619e--figure-cannot-build-floors-chromium\test-failed-1.png`

### FAILED: SET-007 a set never silently replaces a reviewed drawing

- Location: `drawing-set.e2e.ts:464` · Project: chromium · Retries: 0
- Scenarios: SET-007
- Error: `Error: browserContext.newPage: Executable doesn't exist at C:\Users\mxuan\AppData\Local\ms-playwright\ffmpeg-1009\ffmpeg-win64.exe`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\drawing-set.e2e.ts-Drawing-004b6-replaces-a-reviewed-drawing-chromium\test-failed-1.png`

### FAILED: SET-008 set review corrections survive reload

- Location: `drawing-set.e2e.ts:530` · Project: chromium · Retries: 0
- Scenarios: SET-008
- Error: `Error: browserContext.newPage: Executable doesn't exist at C:\Users\mxuan\AppData\Local\ms-playwright\ffmpeg-1009\ffmpeg-win64.exe`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\drawing-set.e2e.ts-Drawing-9e0de--corrections-survive-reload-chromium\test-failed-1.png`

### FAILED: STK-001 edited floor values are used, untouched floors take the machine value

- Location: `drawing-set.e2e.ts:592` · Project: chromium · Retries: 0
- Scenarios: STK-001
- Error: `Error: browserContext.newPage: Executable doesn't exist at C:\Users\mxuan\AppData\Local\ms-playwright\ffmpeg-1009\ffmpeg-win64.exe`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\drawing-set.e2e.ts-Drawing-74209-oors-take-the-machine-value-chromium\test-failed-1.png`

### FAILED: STK-002 disagreeing sources and unseen warnings block confirmation

- Location: `drawing-set.e2e.ts:652` · Project: chromium · Retries: 0
- Scenarios: STK-002
- Error: `Error: browserContext.newPage: Executable doesn't exist at C:\Users\mxuan\AppData\Local\ms-playwright\ffmpeg-1009\ffmpeg-win64.exe`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\drawing-set.e2e.ts-Drawing-0e9c6-warnings-block-confirmation-chromium\test-failed-1.png`

### FAILED: ROOF-002 an unreadable roof plan asks the user to choose a roof shape

- Location: `drawing-set.e2e.ts:713` · Project: chromium · Retries: 0
- Scenarios: ROOF-002
- Error: `Error: browserContext.newPage: Executable doesn't exist at C:\Users\mxuan\AppData\Local\ms-playwright\ffmpeg-1009\ffmpeg-win64.exe`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\drawing-set.e2e.ts-Drawing-f4bd3-user-to-choose-a-roof-shape-chromium\test-failed-1.png`

### FAILED: ROOF-003 "Không dựng mái, tôi tự vẽ" builds no roof

- Location: `drawing-set.e2e.ts:758` · Project: chromium · Retries: 0
- Scenarios: ROOF-003
- Error: `Error: browserContext.newPage: Executable doesn't exist at C:\Users\mxuan\AppData\Local\ms-playwright\ffmpeg-1009\ffmpeg-win64.exe`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\drawing-set.e2e.ts-Drawing-8e319-ái-tôi-tự-vẽ-builds-no-roof-chromium\test-failed-1.png`

### FAILED: STK-003 accepting a floor-table proposal updates the stack and lists the moved floors

- Location: `house-model.e2e.ts:253` · Project: chromium · Retries: 0
- Scenarios: STK-003
- Error: `Error: browserContext.newPage: Executable doesn't exist at C:\Users\mxuan\AppData\Local\ms-playwright\ffmpeg-1009\ffmpeg-win64.exe`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\house-model.e2e.ts-House-m-1096b--and-lists-the-moved-floors-chromium\test-failed-1.png`

### FAILED: STK-004 a proposal that could not be saved is never reported as accepted

- Location: `house-model.e2e.ts:318` · Project: chromium · Retries: 0
- Scenarios: STK-004
- Error: `Error: browserContext.newPage: Executable doesn't exist at C:\Users\mxuan\AppData\Local\ms-playwright\ffmpeg-1009\ffmpeg-win64.exe`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\house-model.e2e.ts-House-m-859d0--never-reported-as-accepted-chromium\test-failed-1.png`

### FAILED: ROOF-001 the machine roof must be reviewed before the floor is ready, and the review sticks

- Location: `house-model.e2e.ts:361` · Project: chromium · Retries: 0
- Scenarios: ROOF-001
- Error: `Error: browserContext.newPage: Executable doesn't exist at C:\Users\mxuan\AppData\Local\ms-playwright\ffmpeg-1009\ffmpeg-win64.exe`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\house-model.e2e.ts-House-m-6511a-ready-and-the-review-sticks-chromium\test-failed-1.png`

### FAILED: M3D-006 the 3D model shows every floor stacked at its elevation with the roof on top

- Location: `house-model.e2e.ts:397` · Project: chromium · Retries: 0
- Scenarios: M3D-006
- Error: `Error: browserContext.newPage: Executable doesn't exist at C:\Users\mxuan\AppData\Local\ms-playwright\ffmpeg-1009\ffmpeg-win64.exe`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\house-model.e2e.ts-House-m-85451-vation-with-the-roof-on-top-chromium\test-failed-1.png`

### FAILED: M3D-007 floor, room and area numbers agree across floor table, 3D and export for the whole house

- Location: `house-model.e2e.ts:491` · Project: chromium · Retries: 0
- Scenarios: M3D-007
- Error: `Error: browserContext.newPage: Executable doesn't exist at C:\Users\mxuan\AppData\Local\ms-playwright\ffmpeg-1009\ffmpeg-win64.exe`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\house-model.e2e.ts-House-m-03243--export-for-the-whole-house-chromium\test-failed-1.png`

### FAILED: EXP-018 exporting the house includes every floor

- Location: `house-model.e2e.ts:555` · Project: chromium · Retries: 0
- Scenarios: EXP-018
- Error: `Error: browserContext.newPage: Executable doesn't exist at C:\Users\mxuan\AppData\Local\ms-playwright\ffmpeg-1009\ffmpeg-win64.exe`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\house-model.e2e.ts-House-m-0e500--house-includes-every-floor-chromium\test-failed-1.png`

### FAILED: MAIN-002 drawing set → floors → stack → roof → 3D → export

- Location: `main-flow.e2e.ts:209` · Project: chromium · Retries: 0
- Scenarios: MAIN-002
- Error: `Error: browserContext.newPage: Executable doesn't exist at C:\Users\mxuan\AppData\Local\ms-playwright\ffmpeg-1009\ffmpeg-win64.exe`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\main-flow.e2e.ts-End-to-en-f2004--stack-→-roof-→-3D-→-export-chromium\test-failed-1.png`

