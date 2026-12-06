# E2E run 2026-12-01T06-13-34-722Z

Report: `.e2e/runs/2026-12-01T06-20-00Z/fs-a.json`  
Started: 2026-12-01T06:13:34.722Z · Duration: 837.1s

| Total | Passed | Failed | Flaky | Skipped | Expected-to-fail (test.fail) |
|---|---|---|---|---|---|
| 31 | 8 | 23 | 0 | 0 | 0 |

## By scenario

| Scenario | Executed | Passed | Failed | Flaky | Skipped |
|---|---|---|---|---|---|
| EXP-001 | 1 | 0 | 1 | 0 | 0 |
| EXP-002 | 1 | 1 | 0 | 0 | 0 |
| EXP-003 | 1 | 0 | 1 | 0 | 0 |
| EXP-005 | 1 | 0 | 1 | 0 | 0 |
| EXP-009 | 1 | 1 | 0 | 0 | 0 |
| EXP-011 | 1 | 1 | 0 | 0 | 0 |
| EXP-012 | 1 | 0 | 1 | 0 | 0 |
| FLR-001 | 1 | 0 | 1 | 0 | 0 |
| FLR-002 | 1 | 0 | 1 | 0 | 0 |
| FLR-004 | 1 | 0 | 1 | 0 | 0 |
| FLR-006 | 1 | 1 | 0 | 0 | 0 |
| FLR-007 | 1 | 1 | 0 | 0 | 0 |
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
| RUL-001 | 1 | 1 | 0 | 0 | 0 |
| RUL-002 | 1 | 1 | 0 | 0 | 0 |
| RUL-003 | 1 | 1 | 0 | 0 | 0 |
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
- Failed step: change the wall's thickness and reload before the autosave timer can fire
- Error: `TimeoutError: locator.selectOption: Timeout 30000ms exceeded.`
- Error location: `F:\App\AppFront\e2e\fullstack\contract\edit-safety.e2e.ts:75`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\edit-safety.e2e.ts-Edit-sa-eb048-ight-after-an-edit-keeps-it-chromium\test-failed-1.png`

### FAILED: SAV-002 a change made elsewhere is not overwritten

- Location: `edit-safety.e2e.ts:96` · Project: chromium · Retries: 0
- Scenarios: SAV-002
- Failed step: open the same floor in tabs A and B; B goes offline and changes wall W (unsent)
- Error: `TimeoutError: locator.selectOption: Timeout 30000ms exceeded.`
- Error location: `F:\App\AppFront\e2e\fullstack\contract\edit-safety.e2e.ts:124`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\edit-safety.e2e.ts-Edit-sa-16c4a-lsewhere-is-not-overwritten-chromium\test-failed-1.png`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\edit-safety.e2e.ts-Edit-sa-16c4a-lsewhere-is-not-overwritten-chromium\test-failed-2.png`

### FAILED: SAV-003 undo restores a deleted wall and the restored state is saved

- Location: `edit-safety.e2e.ts:174` · Project: chromium · Retries: 0
- Scenarios: SAV-003
- Failed step: select the 2 m interior wall and delete it
- Error: `TimeoutError: locator.click: Timeout 30000ms exceeded.`
- Error location: `F:\App\AppFront\e2e\fullstack\contract\edit-safety.e2e.ts:197`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\edit-safety.e2e.ts-Edit-sa-3a368-the-restored-state-is-saved-chromium\test-failed-1.png`

### FAILED: SAV-004 a failed save is reported as failed, never as saved

- Location: `edit-safety.e2e.ts:238` · Project: chromium · Retries: 0
- Scenarios: SAV-004
- Failed step: the server rejects saves; change a wall's thickness and wait past the autosave delay
- Error: `TimeoutError: locator.selectOption: Timeout 30000ms exceeded.`
- Error location: `F:\App\AppFront\e2e\fullstack\contract\edit-safety.e2e.ts:255`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\edit-safety.e2e.ts-Edit-sa-16087-ed-as-failed-never-as-saved-chromium\test-failed-1.png`

### FAILED: EXP-001 engineer exports the spatial data as .json and gets the file

- Location: `export.e2e.ts:77` · Project: chromium · Retries: 0
- Scenarios: EXP-001
- Failed step: precondition: export panel of a fully approved project with no open rule findings
- Error: `Error: Timed out 15000ms waiting for expect(locator).toContainText(expected)`
- Error location: `F:\App\AppFront\e2e\fullstack\contract\export.e2e.ts:88`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\export.e2e.ts-Export-J-EXP-5067a-a-as-json-and-gets-the-file-chromium\test-failed-1.png`

### FAILED: EXP-003 unapproved floor: warned, asked to confirm, and still able to export

- Location: `export.e2e.ts:185` · Project: chromium · Retries: 0
- Scenarios: EXP-003
- Failed step: EXP-003.AC5: 'Đã xuất <tên tệp>' is shown and 'Tệp đã xuất' gains exactly one row
- Error: `Error: message visible on screen`
- Error location: `F:\App\AppFront\e2e\fullstack\contract\export.e2e.ts:258`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\export.e2e.ts-Export-J-EXP-fc252-rm-and-still-able-to-export-chromium\test-failed-1.png`

### FAILED: EXP-005 a failed export says so and leaves no file behind

- Location: `export.e2e.ts:265` · Project: chromium · Retries: 0
- Scenarios: EXP-005
- Failed step: precondition: approved project open on export; the export request is made to fail
- Error: `Error: Timed out 15000ms waiting for expect(locator).toBeVisible()`
- Error location: `F:\App\AppFront\e2e\fullstack\contract\export.e2e.ts:277`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\export.e2e.ts-Export-J-EXP-5a4a4-o-and-leaves-no-file-behind-chromium\test-failed-1.png`

### FAILED: EXP-012 a signed-in non-member cannot export

- Location: `export.e2e.ts:387` · Project: chromium · Retries: 0
- Scenarios: EXP-012
- Error: `TypeError: fetch failed`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\export.e2e.ts-Export-acces-115aa-in-non-member-cannot-export-chromium\test-failed-1.png`

### FAILED: FLR-001 approved walls stay approved after reload

- Location: `floor-review.e2e.ts:87` · Project: chromium · Retries: 0
- Scenarios: FLR-001
- Failed step: select the wall and press 'Duyệt đoạn này'
- Error: `TimeoutError: locator.click: Timeout 30000ms exceeded.`
- Error location: `F:\App\AppFront\e2e\fullstack\contract\floor-review.e2e.ts:109`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\floor-review.e2e.ts-Floor--fe914--stay-approved-after-reload-chromium\test-failed-1.png`

### FAILED: FLR-002 deleting an outer or long wall asks first and removes its doors

- Location: `floor-review.e2e.ts:136` · Project: chromium · Retries: 0
- Scenarios: FLR-002
- Failed step: select the 4 m outer wall and delete it
- Error: `TimeoutError: locator.click: Timeout 30000ms exceeded.`
- Error location: `F:\App\AppFront\e2e\fullstack\contract\floor-review.e2e.ts:169`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\floor-review.e2e.ts-Floor--bf726-first-and-removes-its-doors-chromium\test-failed-1.png`

### FAILED: FLR-004 confirming a real dimension sets the scale and every derived size follows

- Location: `floor-review.e2e.ts:207` · Project: chromium · Retries: 0
- Scenarios: FLR-004
- Failed step: precondition: record the current scale and one wall length on wall review
- Error: `Error: setup: #W-001 shows a length`
- Error location: `F:\App\AppFront\e2e\fullstack\contract\floor-review.e2e.ts:235`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\floor-review.e2e.ts-Floor--76841--every-derived-size-follows-chromium\test-failed-1.png`

### FAILED: UPL-001 engineer attaches drawing.png to a floor from the tray

- Location: `intake.e2e.ts:56` · Project: chromium · Retries: 0
- Scenarios: UPL-001
- Failed step: UPL-001.AC1: drawing.png appears under Tệp chưa gán tầng
- Error: `Error: Timed out 15000ms waiting for expect(locator).toContainText(expected)`
- Error location: `F:\App\AppFront\e2e\fullstack\contract\intake.e2e.ts:78`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\intake.e2e.ts-Intake-uploa-3686e-ng-to-a-floor-from-the-tray-chromium\test-failed-1.png`

### FAILED: UPL-004 starting processing with an empty floor names that floor

- Location: `intake.e2e.ts:98` · Project: chromium · Retries: 0
- Scenarios: UPL-004
- Failed step: UPL-004.AC1: a message caused by the press names the empty floor
- Error: `Error: Timed out 15000ms waiting for expect(locator).toBeVisible()`
- Error location: `F:\App\AppFront\e2e\fullstack\contract\intake.e2e.ts:131`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\intake.e2e.ts-Intake-uploa-8c096-mpty-floor-names-that-floor-chromium\test-failed-1.png`

### FAILED: QLT-001 a poor-quality drawing: pressing Tiếp tục xử lý is the consent

- Location: `intake.e2e.ts:157` · Project: chromium · Retries: 0
- Scenarios: QLT-001
- Failed step: QLT-001.AC2: one press of Tiếp tục xử lý opens the pipeline, no acknowledgement checkbox
- Error: `TimeoutError: locator.click: Timeout 30000ms exceeded.`
- Error location: `F:\App\AppFront\e2e\fullstack\contract\intake.e2e.ts:178`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\intake.e2e.ts-Intake-uploa-ee2b8-ếp-tục-xử-lý-is-the-consent-chromium\test-failed-1.png`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\intake.e2e.ts-Intake-uploa-ee2b8-ếp-tục-xử-lý-is-the-consent-chromium\test-failed-2.png`

### FAILED: QLT-002 a good-quality drawing continues without the acknowledgement box

- Location: `intake.e2e.ts:184` · Project: chromium · Retries: 0
- Scenarios: QLT-002
- Failed step: precondition: every quality metric reads 'Tốt' (otherwise the fixture drawing is wrong)
- Error: `Error: Timed out 15000ms waiting for expect(locator).toHaveCount(expected)`
- Error location: `F:\App\AppFront\e2e\fullstack\contract\intake.e2e.ts:204`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\intake.e2e.ts-Intake-uploa-a9ea8-out-the-acknowledgement-box-chromium\test-failed-1.png`

### FAILED: PRC-001 processing finishes for every floor with a drawing

- Location: `intake.e2e.ts:223` · Project: chromium · Retries: 0
- Scenarios: PRC-001
- Failed step: PRC-001.AC2: 'Duyệt lớp tường' opens wall review of a processed floor
- Error: `TimeoutError: locator.click: Timeout 30000ms exceeded.`
- Error location: `F:\App\AppFront\e2e\fullstack\contract\intake.e2e.ts:249`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\intake.e2e.ts-Intake-uploa-ba866--every-floor-with-a-drawing-chromium\test-failed-1.png`

### FAILED: PRC-002 failed processing names the step and offers recovery

- Location: `intake.e2e.ts:257` · Project: chromium · Retries: 0
- Scenarios: PRC-002
- Failed step: PRC-002.AC1: the error offers 'Sao chép mã lỗi'
- Error: `Error: Timed out 15000ms waiting for expect(locator).toBeVisible()`
- Error location: `F:\App\AppFront\e2e\fullstack\contract\intake.e2e.ts:278`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\intake.e2e.ts-Intake-uploa-fd4e4-he-step-and-offers-recovery-chromium\test-failed-1.png`

### FAILED: PRC-005 a re-run never fakes progress or loses approved walls

- Location: `intake.e2e.ts:301` · Project: chromium · Retries: 0
- Scenarios: PRC-005
- Failed step: precondition: wall review shows the N approved walls
- Error: `Error: Timed out 15000ms waiting for expect(locator).toHaveText(expected)`
- Error location: `F:\App\AppFront\e2e\fullstack\contract\intake.e2e.ts:334`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\intake.e2e.ts-Intake-uploa-86bc5-ess-or-loses-approved-walls-chromium\test-failed-1.png`

### FAILED: MAIN-001 one drawing → processing → review → 3D → export

- Location: `main-flow.e2e.ts:292` · Project: chromium · Retries: 0
- Scenarios: MAIN-001
- Failed step: upload drawing.png and assign it to the floor
- Error: `TimeoutError: locator.click: Timeout 30000ms exceeded.`
- Error location: `F:\App\AppFront\e2e\fullstack\contract\main-flow.e2e.ts:310`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\main-flow.e2e.ts-End-to-en-62d39-sing-→-review-→-3D-→-export-chromium\test-failed-1.png`

### FAILED: M3D-001 an edit in the 3D editor survives reload

- Location: `model-3d.e2e.ts:161` · Project: chromium · Retries: 0
- Scenarios: M3D-001
- Failed step: precondition: the 3D scene shows the seeded floor and its furniture item
- Error: `Error: page.waitForFunction: EvalError: Evaluating a string as JavaScript violates the following Content Security Policy directive because 'unsafe-eval' is not an allowed source of script: script-src 'self' 'wasm-unsafe-eval'".`
- Error location: `F:\App\AppFront\eval at evaluate (:226:30), <anonymous>:11`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\model-3d.e2e.ts-3D-model-J-ec3e5-e-3D-editor-survives-reload-chromium\test-failed-1.png`

### FAILED: M3D-002 offline edits in 3D are not reported as saved and sync on reconnect

- Location: `model-3d.e2e.ts:209` · Project: chromium · Retries: 0
- Scenarios: M3D-002
- Failed step: precondition: 3D editor open with the seeded item selected
- Error: `Error: page.waitForFunction: EvalError: Evaluating a string as JavaScript violates the following Content Security Policy directive because 'unsafe-eval' is not an allowed source of script: script-src 'self' 'wasm-unsafe-eval'".`
- Error location: `F:\App\AppFront\eval at evaluate (:226:30), <anonymous>:11`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\model-3d.e2e.ts-3D-model-J-7919f-saved-and-sync-on-reconnect-chromium\test-failed-1.png`

### FAILED: M3D-003 a room's area is the same on every screen and in the export

- Location: `model-3d.e2e.ts:263` · Project: chromium · Retries: 0
- Scenarios: M3D-003
- Failed step: M3D-003.AC2: the exported .json gives the same area for 'Bếp'
- Error: `Error: expect(received).toBe(expected) // Object.is equality`
- Error location: `F:\App\AppFront\e2e\fullstack\contract\model-3d.e2e.ts:291`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\model-3d.e2e.ts-3D-model-J-73ba7-ry-screen-and-in-the-export-chromium\test-failed-1.png`

### FAILED: M3D-005 non-member opening a project's 3D link sees no model

- Location: `model-3d.e2e.ts:313` · Project: chromium · Retries: 0
- Scenarios: M3D-005
- Error: `TypeError: fetch failed`

