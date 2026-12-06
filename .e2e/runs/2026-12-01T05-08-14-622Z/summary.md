# E2E run 2026-12-01T05-08-14-622Z

Report: `.e2e/runs/2026-12-01T05-00-00Z/fs-a.json`  
Started: 2026-12-01T05:08:14.622Z · Duration: 169.5s

| Total | Passed | Failed | Flaky | Skipped | Expected-to-fail (test.fail) |
|---|---|---|---|---|---|
| 31 | 0 | 31 | 0 | 0 | 0 |

## By scenario

| Scenario | Executed | Passed | Failed | Flaky | Skipped |
|---|---|---|---|---|---|
| EXP-001 | 1 | 0 | 1 | 0 | 0 |
| EXP-002 | 1 | 0 | 1 | 0 | 0 |
| EXP-003 | 1 | 0 | 1 | 0 | 0 |
| EXP-005 | 1 | 0 | 1 | 0 | 0 |
| EXP-009 | 1 | 0 | 1 | 0 | 0 |
| EXP-011 | 1 | 0 | 1 | 0 | 0 |
| EXP-012 | 1 | 0 | 1 | 0 | 0 |
| FLR-001 | 1 | 0 | 1 | 0 | 0 |
| FLR-002 | 1 | 0 | 1 | 0 | 0 |
| FLR-004 | 1 | 0 | 1 | 0 | 0 |
| FLR-006 | 1 | 0 | 1 | 0 | 0 |
| FLR-007 | 1 | 0 | 1 | 0 | 0 |
| M3D-001 | 1 | 0 | 1 | 0 | 0 |
| M3D-002 | 1 | 0 | 1 | 0 | 0 |
| M3D-003 | 1 | 0 | 1 | 0 | 0 |
| M3D-005 | 1 | 0 | 1 | 0 | 0 |
| MAIN-001 | 1 | 0 | 1 | 0 | 0 |
| PRC-001 | 1 | 0 | 1 | 0 | 0 |
| PRC-002 | 1 | 0 | 1 | 0 | 0 |
| PRC-005 | 1 | 0 | 1 | 0 | 0 |
| QLT-001 | 1 | 0 | 1 | 0 | 0 |
| QLT-002 | 1 | 0 | 1 | 0 | 0 |
| RUL-001 | 1 | 0 | 1 | 0 | 0 |
| RUL-002 | 1 | 0 | 1 | 0 | 0 |
| RUL-003 | 1 | 0 | 1 | 0 | 0 |
| SAV-001 | 1 | 0 | 1 | 0 | 0 |
| SAV-002 | 1 | 0 | 1 | 0 | 0 |
| SAV-003 | 1 | 0 | 1 | 0 | 0 |
| SAV-004 | 1 | 0 | 1 | 0 | 0 |
| UPL-001 | 1 | 0 | 1 | 0 | 0 |
| UPL-004 | 1 | 0 | 1 | 0 | 0 |

## Failures and flaky tests (unclassified — run /e2e-engineering:heal)

### FAILED: SAV-001 reloading right after an edit keeps it

- Location: `edit-safety.e2e.ts:53` · Project: chromium · Retries: 0
- Scenarios: SAV-001
- Error: `Error: browserContext.newPage: Executable doesn't exist at C:\Users\mxuan\AppData\Local\ms-playwright\ffmpeg-1009\ffmpeg-win64.exe`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\edit-safety.e2e.ts-Edit-sa-eb048-ight-after-an-edit-keeps-it-chromium\test-failed-1.png`

### FAILED: SAV-002 a change made elsewhere is not overwritten

- Location: `edit-safety.e2e.ts:96` · Project: chromium · Retries: 0
- Scenarios: SAV-002
- Error: `Error: browserContext.newPage: Executable doesn't exist at C:\Users\mxuan\AppData\Local\ms-playwright\ffmpeg-1009\ffmpeg-win64.exe`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\edit-safety.e2e.ts-Edit-sa-16c4a-lsewhere-is-not-overwritten-chromium\test-failed-1.png`

### FAILED: SAV-003 undo restores a deleted wall and the restored state is saved

- Location: `edit-safety.e2e.ts:174` · Project: chromium · Retries: 0
- Scenarios: SAV-003
- Error: `Error: browserContext.newPage: Executable doesn't exist at C:\Users\mxuan\AppData\Local\ms-playwright\ffmpeg-1009\ffmpeg-win64.exe`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\edit-safety.e2e.ts-Edit-sa-3a368-the-restored-state-is-saved-chromium\test-failed-1.png`

### FAILED: SAV-004 a failed save is reported as failed, never as saved

- Location: `edit-safety.e2e.ts:238` · Project: chromium · Retries: 0
- Scenarios: SAV-004
- Error: `Error: browserContext.newPage: Executable doesn't exist at C:\Users\mxuan\AppData\Local\ms-playwright\ffmpeg-1009\ffmpeg-win64.exe`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\edit-safety.e2e.ts-Edit-sa-16087-ed-as-failed-never-as-saved-chromium\test-failed-1.png`

### FAILED: EXP-001 engineer exports the spatial data as .json and gets the file

- Location: `export.e2e.ts:77` · Project: chromium · Retries: 0
- Scenarios: EXP-001
- Error: `Error: browserContext.newPage: Executable doesn't exist at C:\Users\mxuan\AppData\Local\ms-playwright\ffmpeg-1009\ffmpeg-win64.exe`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\export.e2e.ts-Export-J-EXP-5067a-a-as-json-and-gets-the-file-chromium\test-failed-1.png`

### FAILED: EXP-002 engineer exports a floor's 3D model as .glb

- Location: `export.e2e.ts:135` · Project: chromium · Retries: 0
- Scenarios: EXP-002
- Error: `Error: browserContext.newPage: Executable doesn't exist at C:\Users\mxuan\AppData\Local\ms-playwright\ffmpeg-1009\ffmpeg-win64.exe`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\export.e2e.ts-Export-J-EXP-a0631-s-a-floor-s-3D-model-as-glb-chromium\test-failed-1.png`

### FAILED: EXP-003 unapproved floor: warned, asked to confirm, and still able to export

- Location: `export.e2e.ts:185` · Project: chromium · Retries: 0
- Scenarios: EXP-003
- Error: `Error: browserContext.newPage: Executable doesn't exist at C:\Users\mxuan\AppData\Local\ms-playwright\ffmpeg-1009\ffmpeg-win64.exe`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\export.e2e.ts-Export-J-EXP-fc252-rm-and-still-able-to-export-chromium\test-failed-1.png`

### FAILED: EXP-005 a failed export says so and leaves no file behind

- Location: `export.e2e.ts:265` · Project: chromium · Retries: 0
- Scenarios: EXP-005
- Error: `Error: browserContext.newPage: Executable doesn't exist at C:\Users\mxuan\AppData\Local\ms-playwright\ffmpeg-1009\ffmpeg-win64.exe`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\export.e2e.ts-Export-J-EXP-5a4a4-o-and-leaves-no-file-behind-chromium\test-failed-1.png`

### FAILED: EXP-009 export before anything is processed shows 'nothing to export'

- Location: `export.e2e.ts:312` · Project: chromium · Retries: 0
- Scenarios: EXP-009
- Error: `Error: browserContext.newPage: Executable doesn't exist at C:\Users\mxuan\AppData\Local\ms-playwright\ffmpeg-1009\ffmpeg-win64.exe`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\export.e2e.ts-Export-J-EXP-cffd3-ed-shows-nothing-to-export--chromium\test-failed-1.png`

### FAILED: EXP-011 double-clicking 'Xuất' produces one file and one row

- Location: `export.e2e.ts:353` · Project: chromium · Retries: 0
- Scenarios: EXP-011
- Error: `Error: browserContext.newPage: Executable doesn't exist at C:\Users\mxuan\AppData\Local\ms-playwright\ffmpeg-1009\ffmpeg-win64.exe`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\export.e2e.ts-Export-J-EXP-679de-oduces-one-file-and-one-row-chromium\test-failed-1.png`

### FAILED: EXP-012 a signed-in non-member cannot export

- Location: `export.e2e.ts:387` · Project: chromium · Retries: 0
- Scenarios: EXP-012
- Error: `Error: browserContext.newPage: Executable doesn't exist at C:\Users\mxuan\AppData\Local\ms-playwright\ffmpeg-1009\ffmpeg-win64.exe`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\export.e2e.ts-Export-acces-115aa-in-non-member-cannot-export-chromium\test-failed-1.png`

### FAILED: FLR-001 approved walls stay approved after reload

- Location: `floor-review.e2e.ts:87` · Project: chromium · Retries: 0
- Scenarios: FLR-001
- Error: `Error: browserContext.newPage: Executable doesn't exist at C:\Users\mxuan\AppData\Local\ms-playwright\ffmpeg-1009\ffmpeg-win64.exe`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\floor-review.e2e.ts-Floor--fe914--stay-approved-after-reload-chromium\test-failed-1.png`

### FAILED: FLR-002 deleting an outer or long wall asks first and removes its doors

- Location: `floor-review.e2e.ts:136` · Project: chromium · Retries: 0
- Scenarios: FLR-002
- Error: `Error: browserContext.newPage: Executable doesn't exist at C:\Users\mxuan\AppData\Local\ms-playwright\ffmpeg-1009\ffmpeg-win64.exe`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\floor-review.e2e.ts-Floor--bf726-first-and-removes-its-doors-chromium\test-failed-1.png`

### FAILED: FLR-004 confirming a real dimension sets the scale and every derived size follows

- Location: `floor-review.e2e.ts:207` · Project: chromium · Retries: 0
- Scenarios: FLR-004
- Error: `Error: browserContext.newPage: Executable doesn't exist at C:\Users\mxuan\AppData\Local\ms-playwright\ffmpeg-1009\ffmpeg-win64.exe`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\floor-review.e2e.ts-Floor--76841--every-derived-size-follows-chromium\test-failed-1.png`

### FAILED: FLR-006 deleting a floor can be undone within the undo window

- Location: `floor-review.e2e.ts:317` · Project: chromium · Retries: 0
- Scenarios: FLR-006
- Error: `Error: browserContext.newPage: Executable doesn't exist at C:\Users\mxuan\AppData\Local\ms-playwright\ffmpeg-1009\ffmpeg-win64.exe`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\floor-review.e2e.ts-Floor--5042b-done-within-the-undo-window-chromium\test-failed-1.png`

### FAILED: FLR-007 dimension review never claims a save that did not happen

- Location: `floor-review.e2e.ts:354` · Project: chromium · Retries: 0
- Scenarios: FLR-007
- Error: `Error: browserContext.newPage: Executable doesn't exist at C:\Users\mxuan\AppData\Local\ms-playwright\ffmpeg-1009\ffmpeg-win64.exe`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\floor-review.e2e.ts-Floor--05ec0--a-save-that-did-not-happen-chromium\test-failed-1.png`

### FAILED: UPL-001 engineer attaches drawing.png to a floor from the tray

- Location: `intake.e2e.ts:56` · Project: chromium · Retries: 0
- Scenarios: UPL-001
- Error: `Error: browserContext.newPage: Executable doesn't exist at C:\Users\mxuan\AppData\Local\ms-playwright\ffmpeg-1009\ffmpeg-win64.exe`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\intake.e2e.ts-Intake-uploa-3686e-ng-to-a-floor-from-the-tray-chromium\test-failed-1.png`

### FAILED: UPL-004 starting processing with an empty floor names that floor

- Location: `intake.e2e.ts:98` · Project: chromium · Retries: 0
- Scenarios: UPL-004
- Error: `Error: browserContext.newPage: Executable doesn't exist at C:\Users\mxuan\AppData\Local\ms-playwright\ffmpeg-1009\ffmpeg-win64.exe`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\intake.e2e.ts-Intake-uploa-8c096-mpty-floor-names-that-floor-chromium\test-failed-1.png`

### FAILED: QLT-001 a poor-quality drawing: pressing Tiếp tục xử lý is the consent

- Location: `intake.e2e.ts:157` · Project: chromium · Retries: 0
- Scenarios: QLT-001
- Error: `Error: browserContext.newPage: Executable doesn't exist at C:\Users\mxuan\AppData\Local\ms-playwright\ffmpeg-1009\ffmpeg-win64.exe`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\intake.e2e.ts-Intake-uploa-ee2b8-ếp-tục-xử-lý-is-the-consent-chromium\test-failed-1.png`

### FAILED: QLT-002 a good-quality drawing continues without the acknowledgement box

- Location: `intake.e2e.ts:184` · Project: chromium · Retries: 0
- Scenarios: QLT-002
- Error: `Error: browserContext.newPage: Executable doesn't exist at C:\Users\mxuan\AppData\Local\ms-playwright\ffmpeg-1009\ffmpeg-win64.exe`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\intake.e2e.ts-Intake-uploa-a9ea8-out-the-acknowledgement-box-chromium\test-failed-1.png`

### FAILED: PRC-001 processing finishes for every floor with a drawing

- Location: `intake.e2e.ts:223` · Project: chromium · Retries: 0
- Scenarios: PRC-001
- Error: `Error: browserContext.newPage: Executable doesn't exist at C:\Users\mxuan\AppData\Local\ms-playwright\ffmpeg-1009\ffmpeg-win64.exe`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\intake.e2e.ts-Intake-uploa-ba866--every-floor-with-a-drawing-chromium\test-failed-1.png`

### FAILED: PRC-002 failed processing names the step and offers recovery

- Location: `intake.e2e.ts:257` · Project: chromium · Retries: 0
- Scenarios: PRC-002
- Error: `Error: browserContext.newPage: Executable doesn't exist at C:\Users\mxuan\AppData\Local\ms-playwright\ffmpeg-1009\ffmpeg-win64.exe`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\intake.e2e.ts-Intake-uploa-fd4e4-he-step-and-offers-recovery-chromium\test-failed-1.png`

### FAILED: PRC-005 a re-run never fakes progress or loses approved walls

- Location: `intake.e2e.ts:301` · Project: chromium · Retries: 0
- Scenarios: PRC-005
- Error: `Error: browserContext.newPage: Executable doesn't exist at C:\Users\mxuan\AppData\Local\ms-playwright\ffmpeg-1009\ffmpeg-win64.exe`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\intake.e2e.ts-Intake-uploa-86bc5-ess-or-loses-approved-walls-chromium\test-failed-1.png`

### FAILED: MAIN-001 one drawing → processing → review → 3D → export

- Location: `main-flow.e2e.ts:292` · Project: chromium · Retries: 0
- Scenarios: MAIN-001
- Error: `Error: browserContext.newPage: Executable doesn't exist at C:\Users\mxuan\AppData\Local\ms-playwright\ffmpeg-1009\ffmpeg-win64.exe`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\main-flow.e2e.ts-End-to-en-62d39-sing-→-review-→-3D-→-export-chromium\test-failed-1.png`

### FAILED: M3D-001 an edit in the 3D editor survives reload

- Location: `model-3d.e2e.ts:161` · Project: chromium · Retries: 0
- Scenarios: M3D-001
- Error: `Error: browserContext.newPage: Executable doesn't exist at C:\Users\mxuan\AppData\Local\ms-playwright\ffmpeg-1009\ffmpeg-win64.exe`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\model-3d.e2e.ts-3D-model-J-ec3e5-e-3D-editor-survives-reload-chromium\test-failed-1.png`

### FAILED: M3D-002 offline edits in 3D are not reported as saved and sync on reconnect

- Location: `model-3d.e2e.ts:209` · Project: chromium · Retries: 0
- Scenarios: M3D-002
- Error: `Error: browserContext.newPage: Executable doesn't exist at C:\Users\mxuan\AppData\Local\ms-playwright\ffmpeg-1009\ffmpeg-win64.exe`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\model-3d.e2e.ts-3D-model-J-7919f-saved-and-sync-on-reconnect-chromium\test-failed-1.png`

### FAILED: M3D-003 a room's area is the same on every screen and in the export

- Location: `model-3d.e2e.ts:263` · Project: chromium · Retries: 0
- Scenarios: M3D-003
- Error: `Error: browserContext.newPage: Executable doesn't exist at C:\Users\mxuan\AppData\Local\ms-playwright\ffmpeg-1009\ffmpeg-win64.exe`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\model-3d.e2e.ts-3D-model-J-73ba7-ry-screen-and-in-the-export-chromium\test-failed-1.png`

### FAILED: M3D-005 non-member opening a project's 3D link sees no model

- Location: `model-3d.e2e.ts:313` · Project: chromium · Retries: 0
- Scenarios: M3D-005
- Error: `Error: signedInApi: POST /api/auth/login → 503 (expected 204)`
- Error location: `F:\App\AppFront\qa\tests\support\api.ts:36`

### FAILED: RUL-001 running the rule check gives consistent totals

- Location: `rules.e2e.ts:71` · Project: chromium · Retries: 0
- Scenarios: RUL-001
- Error: `Error: browserContext.newPage: Executable doesn't exist at C:\Users\mxuan\AppData\Local\ms-playwright\ffmpeg-1009\ffmpeg-win64.exe`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\rules.e2e.ts-Rule-check-J--ce6cf-eck-gives-consistent-totals-chromium\test-failed-1.png`

### FAILED: RUL-002 no model means no rule result, never a pass

- Location: `rules.e2e.ts:112` · Project: chromium · Retries: 0
- Scenarios: RUL-002
- Error: `Error: browserContext.newPage: Executable doesn't exist at C:\Users\mxuan\AppData\Local\ms-playwright\ffmpeg-1009\ffmpeg-win64.exe`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\rules.e2e.ts-Rule-check-J--5c9e3-no-rule-result-never-a-pass-chromium\test-failed-1.png`

### FAILED: RUL-003 going to export with serious findings asks once

- Location: `rules.e2e.ts:144` · Project: chromium · Retries: 0
- Scenarios: RUL-003
- Error: `Error: browserContext.newPage: Executable doesn't exist at C:\Users\mxuan\AppData\Local\ms-playwright\ffmpeg-1009\ffmpeg-win64.exe`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\rules.e2e.ts-Rule-check-J--0d2b1--serious-findings-asks-once-chromium\test-failed-1.png`

