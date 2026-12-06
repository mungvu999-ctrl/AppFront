# E2E run 2026-12-01T09-32-40-920Z

Report: `.e2e/runs/2026-12-01T10-00-00Z/mock.json`  
Started: 2026-12-01T09:32:40.920Z · Duration: 53.8s

| Total | Passed | Failed | Flaky | Skipped | Expected-to-fail (test.fail) |
|---|---|---|---|---|---|
| 4 | 2 | 2 | 0 | 0 | 0 |

## By scenario

| Scenario | Executed | Passed | Failed | Flaky | Skipped |
|---|---|---|---|---|---|
| FLR-003 | 1 | 1 | 0 | 0 | 0 |
| FLR-005 | 1 | 0 | 1 | 0 | 0 |
| M3D-004 | 1 | 0 | 1 | 0 | 0 |
| UPL-006 | 1 | 1 | 0 | 0 | 0 |

## Failures and flaky tests (unclassified — run /e2e-engineering:heal)

### FAILED: FLR-005 a machine-estimated scale is never shown as confirmed

- Location: `contract/floor-review.spec.ts:30` · Project: chromium · Retries: 0
- Scenarios: FLR-005
- Failed step: FLR-005.AC1: not labelled 'Tỷ lệ đã xác nhận'; basis reads the user accepted the machine number
- Error: `Error: Timed out 5000ms waiting for expect(locator).toContainText(expected)`
- Error location: `F:\App\AppFront\e2e\contract\floor-review.spec.ts:85`
- Screenshot: `F:\App\AppFront\test-results\contract-floor-review-Floo-c1ea7-is-never-shown-as-confirmed-chromium\test-failed-1.png`

### FAILED: M3D-004 viewer in 3D can view and measure but not edit

- Location: `contract/viewer-roles.spec.ts:171` · Project: chromium · Retries: 0
- Scenarios: M3D-004
- Failed step: M3D-004.AC3: a point-to-point measurement shows a value
- Error: `Error: expect(received).toBe(expected) // Object.is equality`
- Error location: `F:\App\AppFront\e2e\contract\viewer-roles.spec.ts:279`
- Screenshot: `F:\App\AppFront\test-results\contract-viewer-roles-View-beaaa-ew-and-measure-but-not-edit-chromium\test-failed-1.png`

