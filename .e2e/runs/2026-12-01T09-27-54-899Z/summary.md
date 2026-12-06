# E2E run 2026-12-01T09-27-54-899Z

Report: `.e2e/runs/2026-12-01T09-45-00Z/fs-a.json`  
Started: 2026-12-01T09:27:54.899Z · Duration: 221.7s

| Total | Passed | Failed | Flaky | Skipped | Expected-to-fail (test.fail) |
|---|---|---|---|---|---|
| 10 | 7 | 3 | 0 | 0 | 0 |

## By scenario

| Scenario | Executed | Passed | Failed | Flaky | Skipped |
|---|---|---|---|---|---|
| EXP-011 | 1 | 1 | 0 | 0 | 0 |
| EXP-012 | 1 | 1 | 0 | 0 | 0 |
| M3D-001 | 1 | 0 | 1 | 0 | 0 |
| M3D-002 | 1 | 1 | 0 | 0 | 0 |
| M3D-003 | 1 | 0 | 1 | 0 | 0 |
| M3D-005 | 1 | 1 | 0 | 0 | 0 |
| MAIN-001 | 1 | 1 | 0 | 0 | 0 |
| PRC-005 | 1 | 1 | 0 | 0 | 0 |
| RUL-003 | 1 | 1 | 0 | 0 | 0 |
| UPL-004 | 1 | 0 | 1 | 0 | 0 |

## Failures and flaky tests (unclassified — run /e2e-engineering:heal)

### FAILED: UPL-004 starting processing with an empty floor names that floor

- Location: `intake.e2e.ts:124` · Project: chromium · Retries: 0
- Scenarios: UPL-004
- Failed step: UPL-004.AC1: a message caused by the press names the empty floor
- Error: `Error: Timed out 15000ms waiting for expect(locator).toBeVisible()`
- Error location: `F:\App\AppFront\e2e\fullstack\contract\intake.e2e.ts:166`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\intake.e2e.ts-Intake-uploa-8c096-mpty-floor-names-that-floor-chromium\test-failed-1.png`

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

