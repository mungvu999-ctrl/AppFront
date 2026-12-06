# E2E run 2026-12-01T13-07-17-442Z

Report: `.e2e/runs/2026-12-01T13-20-00Z/fs-a.json`  
Started: 2026-12-01T13:07:17.442Z · Duration: 24.2s

| Total | Passed | Failed | Flaky | Skipped | Expected-to-fail (test.fail) |
|---|---|---|---|---|---|
| 1 | 0 | 1 | 0 | 0 | 0 |

## By scenario

| Scenario | Executed | Passed | Failed | Flaky | Skipped |
|---|---|---|---|---|---|
| UPL-001 | 1 | 0 | 1 | 0 | 0 |

## Failures and flaky tests (unclassified — run /e2e-engineering:heal)

### FAILED: UPL-001 engineer attaches a drawing to a floor

- Location: `intake.e2e.ts:82` · Project: chromium · Retries: 0
- Scenarios: UPL-001
- Failed step: UPL-001.AC4: two files the app cannot place are both listed under 'Tệp chưa gán tầng'
- Error: `Error: Timed out 15000ms waiting for expect(locator).toContainText(expected)`
- Error location: `F:\App\AppFront\e2e\fullstack\contract\intake.e2e.ts:144`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\intake.e2e.ts-Intake-uploa-ddb3b-taches-a-drawing-to-a-floor-chromium\test-failed-1.png`

