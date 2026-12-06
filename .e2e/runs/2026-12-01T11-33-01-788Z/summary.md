# E2E run 2026-12-01T11-33-01-788Z

Report: `.e2e/runs/2026-12-01T10-30-00Z/fs-a.json`  
Started: 2026-12-01T11:33:01.788Z · Duration: 832.3s

| Total | Passed | Failed | Flaky | Skipped | Expected-to-fail (test.fail) |
|---|---|---|---|---|---|
| 31 | 16 | 15 | 0 | 0 | 0 |

## By scenario

| Scenario | Executed | Passed | Failed | Flaky | Skipped |
|---|---|---|---|---|---|
| EXP-001 | 1 | 0 | 1 | 0 | 0 |
| EXP-002 | 1 | 1 | 0 | 0 | 0 |
| EXP-003 | 1 | 0 | 1 | 0 | 0 |
| EXP-005 | 1 | 0 | 1 | 0 | 0 |
| EXP-009 | 1 | 1 | 0 | 0 | 0 |
| EXP-011 | 1 | 1 | 0 | 0 | 0 |
| EXP-012 | 1 | 1 | 0 | 0 | 0 |
| FLR-001 | 1 | 1 | 0 | 0 | 0 |
| FLR-002 | 1 | 1 | 0 | 0 | 0 |
| FLR-004 | 1 | 0 | 1 | 0 | 0 |
| FLR-006 | 1 | 1 | 0 | 0 | 0 |
| FLR-007 | 1 | 1 | 0 | 0 | 0 |
| M3D-001 | 1 | 0 | 1 | 0 | 0 |
| M3D-002 | 1 | 1 | 0 | 0 | 0 |
| M3D-003 | 1 | 0 | 1 | 0 | 0 |
| M3D-005 | 1 | 1 | 0 | 0 | 0 |
| MAIN-001 | 1 | 1 | 0 | 0 | 0 |
| PRC-001 | 1 | 0 | 1 | 0 | 0 |
| PRC-002 | 1 | 0 | 1 | 0 | 0 |
| PRC-005 | 1 | 0 | 1 | 0 | 0 |
| QLT-001 | 1 | 0 | 1 | 0 | 0 |
| QLT-002 | 1 | 0 | 1 | 0 | 0 |
| RUL-001 | 1 | 1 | 0 | 0 | 0 |
| RUL-002 | 1 | 1 | 0 | 0 | 0 |
| RUL-003 | 1 | 1 | 0 | 0 | 0 |
| SAV-001 | 1 | 0 | 1 | 0 | 0 |
| SAV-002 | 1 | 1 | 0 | 0 | 0 |
| SAV-003 | 1 | 1 | 0 | 0 | 0 |
| SAV-004 | 1 | 0 | 1 | 0 | 0 |
| UPL-001 | 1 | 0 | 1 | 0 | 0 |
| UPL-004 | 1 | 0 | 1 | 0 | 0 |

## Failures and flaky tests (unclassified — run /e2e-engineering:heal)

### FAILED: SAV-001 reloading right after an edit keeps it

- Location: `edit-safety.e2e.ts:53` · Project: chromium · Retries: 0
- Scenarios: SAV-001
- Failed step: SAV-001.AC1: after the reload the wall shows the new thickness
- Error: `Error: Timed out 15000ms waiting for expect(locator).toHaveValue(expected)`
- Error location: `F:\App\AppFront\e2e\fullstack\contract\edit-safety.e2e.ts:92`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\edit-safety.e2e.ts-Edit-sa-eb048-ight-after-an-edit-keeps-it-chromium\test-failed-1.png`

### FAILED: SAV-004 a failed save is reported as failed, never as saved

- Location: `edit-safety.e2e.ts:241` · Project: chromium · Retries: 0
- Scenarios: SAV-004
- Failed step: SAV-004.AC1: the save indicator or the floor banner shows a not-saved state ('Lưu thất bại…' / 'Chưa lưu…')
- Error: `Error: Timed out 30000ms waiting for expect(locator).toBeVisible()`
- Error location: `F:\App\AppFront\e2e\fullstack\contract\edit-safety.e2e.ts:266`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\edit-safety.e2e.ts-Edit-sa-16087-ed-as-failed-never-as-saved-chromium\test-failed-1.png`

### FAILED: EXP-001 engineer exports the spatial data as .json and gets the file

- Location: `export.e2e.ts:77` · Project: chromium · Retries: 0
- Scenarios: EXP-001
- Failed step: EXP-001.AC2: 'Đã xuất <tên tệp>' is shown and the .json file has that name
- Error: `Error: message visible on screen`
- Error location: `F:\App\AppFront\e2e\fullstack\contract\export.e2e.ts:115`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\export.e2e.ts-Export-J-EXP-5067a-a-as-json-and-gets-the-file-chromium\test-failed-1.png`

### FAILED: EXP-003 unapproved floor: warned, asked to confirm, and still able to export

- Location: `export.e2e.ts:188` · Project: chromium · Retries: 0
- Scenarios: EXP-003
- Failed step: EXP-003.AC5: 'Đã xuất <tên tệp>' is shown and 'Tệp đã xuất' gains exactly one row
- Error: `Error: message visible on screen`
- Error location: `F:\App\AppFront\e2e\fullstack\contract\export.e2e.ts:261`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\export.e2e.ts-Export-J-EXP-fc252-rm-and-still-able-to-export-chromium\test-failed-1.png`

### FAILED: EXP-005 a failed export says so and leaves no file behind

- Location: `export.e2e.ts:268` · Project: chromium · Retries: 0
- Scenarios: EXP-005
- Failed step: EXP-005.AC1: 'Không xuất được tệp lần này.' and 'Xuất chưa thành công'
- Error: `Error: Timed out 15000ms waiting for expect(locator).toBeVisible()`
- Error location: `F:\App\AppFront\e2e\fullstack\contract\export.e2e.ts:294`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\export.e2e.ts-Export-J-EXP-5a4a4-o-and-leaves-no-file-behind-chromium\test-failed-1.png`

### FAILED: FLR-004 confirming a real dimension sets the scale and every derived size follows

- Location: `floor-review.e2e.ts:222` · Project: chromium · Retries: 0
- Scenarios: FLR-004
- Failed step: FLR-004.AC1: 'Đã áp tỷ lệ cho bản vẽ' is shown
- Error: `Error: Timed out 15000ms waiting for expect(locator).toBeVisible()`
- Error location: `F:\App\AppFront\e2e\fullstack\contract\floor-review.e2e.ts:293`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\floor-review.e2e.ts-Floor--76841--every-derived-size-follows-chromium\test-failed-1.png`

### FAILED: UPL-001 engineer attaches drawing.png to a floor from the tray

- Location: `intake.e2e.ts:82` · Project: chromium · Retries: 0
- Scenarios: UPL-001
- Failed step: UPL-001.AC1: drawing.png appears under Tệp chưa gán tầng
- Error: `Error: Timed out 15000ms waiting for expect(locator).toContainText(expected)`
- Error location: `F:\App\AppFront\e2e\fullstack\contract\intake.e2e.ts:104`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\intake.e2e.ts-Intake-uploa-3686e-ng-to-a-floor-from-the-tray-chromium\test-failed-1.png`

### FAILED: UPL-004 starting processing with an empty floor names that floor

- Location: `intake.e2e.ts:124` · Project: chromium · Retries: 0
- Scenarios: UPL-004
- Failed step: UPL-004.AC1: a message caused by the press names the empty floor
- Error: `Error: Timed out 15000ms waiting for expect(locator).toBeVisible()`
- Error location: `F:\App\AppFront\e2e\fullstack\contract\intake.e2e.ts:166`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\intake.e2e.ts-Intake-uploa-8c096-mpty-floor-names-that-floor-chromium\test-failed-1.png`

### FAILED: QLT-001 a poor-quality drawing: pressing Tiếp tục xử lý is the consent

- Location: `intake.e2e.ts:192` · Project: chromium · Retries: 0
- Scenarios: QLT-001
- Failed step: QLT-001.AC2: one press of Tiếp tục xử lý opens the pipeline, no acknowledgement checkbox
- Error: `TimeoutError: locator.click: Timeout 30000ms exceeded.`
- Error location: `F:\App\AppFront\e2e\fullstack\contract\intake.e2e.ts:213`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\intake.e2e.ts-Intake-uploa-ee2b8-ếp-tục-xử-lý-is-the-consent-chromium\test-failed-1.png`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\intake.e2e.ts-Intake-uploa-ee2b8-ếp-tục-xử-lý-is-the-consent-chromium\test-failed-2.png`

### FAILED: QLT-002 a good-quality drawing continues without the acknowledgement box

- Location: `intake.e2e.ts:219` · Project: chromium · Retries: 0
- Scenarios: QLT-002
- Failed step: QLT-002.AC2: Tiếp tục xử lý opens the pipeline
- Error: `TimeoutError: locator.click: Timeout 30000ms exceeded.`
- Error location: `F:\App\AppFront\e2e\fullstack\contract\intake.e2e.ts:254`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\intake.e2e.ts-Intake-uploa-a9ea8-out-the-acknowledgement-box-chromium\test-failed-1.png`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\intake.e2e.ts-Intake-uploa-a9ea8-out-the-acknowledgement-box-chromium\test-failed-2.png`

### FAILED: PRC-001 processing finishes for every floor with a drawing

- Location: `intake.e2e.ts:260` · Project: chromium · Retries: 0
- Scenarios: PRC-001
- Failed step: PRC-001.AC2: 'Duyệt lớp tường' opens wall review of a processed floor
- Error: `TimeoutError: locator.click: Timeout 30000ms exceeded.`
- Error location: `F:\App\AppFront\e2e\fullstack\contract\intake.e2e.ts:286`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\intake.e2e.ts-Intake-uploa-ba866--every-floor-with-a-drawing-chromium\test-failed-1.png`

### FAILED: PRC-002 failed processing names the step and offers recovery

- Location: `intake.e2e.ts:294` · Project: chromium · Retries: 0
- Scenarios: PRC-002
- Failed step: PRC-002.AC1: the error offers 'Sao chép mã lỗi'
- Error: `Error: Timed out 15000ms waiting for expect(locator).toBeVisible()`
- Error location: `F:\App\AppFront\e2e\fullstack\contract\intake.e2e.ts:315`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\intake.e2e.ts-Intake-uploa-fd4e4-he-step-and-offers-recovery-chromium\test-failed-1.png`

### FAILED: PRC-005 a re-run never fakes progress or loses approved walls

- Location: `intake.e2e.ts:338` · Project: chromium · Retries: 0
- Scenarios: PRC-005
- Failed step: on the processing screen look for 'Chạy lại từ bước này' and try it
- Error: `Error: Timed out 15000ms waiting for expect(locator).toBeVisible()`
- Error location: `F:\App\AppFront\e2e\fullstack\contract\intake.e2e.ts:395`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\intake.e2e.ts-Intake-uploa-86bc5-ess-or-loses-approved-walls-chromium\test-failed-1.png`

### FAILED: M3D-001 an edit in the 3D editor survives reload

- Location: `model-3d.e2e.ts:189` · Project: chromium · Retries: 0
- Scenarios: M3D-001
- Failed step: M3D-001.AC1: the 3D view 'Khung nhìn mô hình' renders the building (not blank)
- Error: `Error: Timed out 15000ms waiting for expect(locator).toBeVisible()`
- Error location: `F:\App\AppFront\e2e\fullstack\contract\model-3d.e2e.ts:234`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\model-3d.e2e.ts-3D-model-J-ec3e5-e-3D-editor-survives-reload-chromium\test-failed-1.png`

### FAILED: M3D-003 a room's area is the same on every screen and in the export

- Location: `model-3d.e2e.ts:297` · Project: chromium · Retries: 0
- Scenarios: M3D-003
- Failed step: M3D-003.AC2: the exported .json gives the same area for 'Bếp'
- Error: `Error: expect(received).toBe(expected) // Object.is equality`
- Error location: `F:\App\AppFront\e2e\fullstack\contract\model-3d.e2e.ts:331`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\model-3d.e2e.ts-3D-model-J-73ba7-ry-screen-and-in-the-export-chromium\test-failed-1.png`

