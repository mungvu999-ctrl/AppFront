# E2E run 2026-12-01T13-02-25-869Z

Report: `.e2e/runs/2026-12-01T13-00-00Z/fs-a.json`  
Started: 2026-12-01T13:02:25.869Z · Duration: 156.5s

| Total | Passed | Failed | Flaky | Skipped | Expected-to-fail (test.fail) |
|---|---|---|---|---|---|
| 7 | 4 | 3 | 0 | 0 | 0 |

## By scenario

| Scenario | Executed | Passed | Failed | Flaky | Skipped |
|---|---|---|---|---|---|
| FLR-005 | 1 | 0 | 1 | 0 | 0 |
| M3D-003 | 1 | 0 | 1 | 0 | 0 |
| PRC-001 | 1 | 1 | 0 | 0 | 0 |
| PRC-002 | 1 | 1 | 0 | 0 | 0 |
| QLT-001 | 1 | 1 | 0 | 0 | 0 |
| QLT-002 | 1 | 1 | 0 | 0 | 0 |
| UPL-001 | 1 | 0 | 1 | 0 | 0 |

## Failures and flaky tests (unclassified — run /e2e-engineering:heal)

### FAILED: FLR-005 a machine-estimated scale is never shown as confirmed

- Location: `floor-review.e2e.ts:340` · Project: chromium · Retries: 0
- Scenarios: FLR-005
- Failed step: precondition: N16 reports a machine-estimated scale (estimated, pipeline, unresolved, no source conflict) with walls and rooms
- Error: `Error: precondition not met: N16 scale state {"scaleState":"determined","scaleSource":"pipeline","scaleStatus":"unresolved","scaleReasons":["chain"],"walls":6,"rooms":2}`
- Error location: `F:\App\AppFront\e2e\fullstack\contract\floor-review.e2e.ts:380`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\floor-review.e2e.ts-Floor--2ebcf-is-never-shown-as-confirmed-chromium\test-failed-1.png`

### FAILED: UPL-001 engineer attaches a drawing to a floor

- Location: `intake.e2e.ts:82` · Project: chromium · Retries: 0
- Scenarios: UPL-001
- Failed step: UPL-001.AC4: two files the app cannot place are both listed under 'Tệp chưa gán tầng'
- Error: `Error: Timed out 15000ms waiting for expect(locator).toHaveCount(expected)`
- Error location: `F:\App\AppFront\e2e\fullstack\contract\intake.e2e.ts:160`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\intake.e2e.ts-Intake-uploa-ddb3b-taches-a-drawing-to-a-floor-chromium\test-failed-1.png`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\intake.e2e.ts-Intake-uploa-ddb3b-taches-a-drawing-to-a-floor-chromium\test-failed-2.png`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\intake.e2e.ts-Intake-uploa-ddb3b-taches-a-drawing-to-a-floor-chromium\test-failed-3.png`

### FAILED: M3D-003 a room's area is the same on every screen and in the export

- Location: `model-3d.e2e.ts:297` · Project: chromium · Retries: 0
- Scenarios: M3D-003
- Failed step: M3D-003.AC1: the 3D area table, the 3D inspector and room review show the same area for 'Bếp'
- Error: `Error: Timed out 15000ms waiting for expect(locator).toHaveAccessibleName(expected)`
- Error location: `F:\App\AppFront\e2e\fullstack\contract\model-3d.e2e.ts:345`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\model-3d.e2e.ts-3D-model-J-73ba7-ry-screen-and-in-the-export-chromium\test-failed-1.png`

