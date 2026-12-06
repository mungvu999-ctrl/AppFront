# E2E run 2026-12-01T06-27-34-143Z

Report: `.e2e/runs/2026-12-01T06-20-00Z/fs-b.json`  
Started: 2026-12-01T06:27:34.143Z · Duration: 33.0s

| Total | Passed | Failed | Flaky | Skipped | Expected-to-fail (test.fail) |
|---|---|---|---|---|---|
| 18 | 0 | 2 | 0 | 16 | 0 |

## By scenario

| Scenario | Executed | Passed | Failed | Flaky | Skipped |
|---|---|---|---|---|---|
| EXP-018 | 0 | 0 | 0 | 0 | 1 |
| M3D-006 | 0 | 0 | 0 | 0 | 1 |
| M3D-007 | 0 | 0 | 0 | 0 | 1 |
| MAIN-002 | 0 | 0 | 0 | 0 | 1 |
| ROOF-001 | 0 | 0 | 0 | 0 | 1 |
| ROOF-002 | 1 | 0 | 1 | 0 | 0 |
| ROOF-003 | 1 | 0 | 1 | 0 | 0 |
| SET-001 | 0 | 0 | 0 | 0 | 1 |
| SET-002 | 0 | 0 | 0 | 0 | 1 |
| SET-003 | 0 | 0 | 0 | 0 | 1 |
| SET-004 | 0 | 0 | 0 | 0 | 1 |
| SET-005 | 0 | 0 | 0 | 0 | 1 |
| SET-007 | 0 | 0 | 0 | 0 | 1 |
| SET-008 | 0 | 0 | 0 | 0 | 1 |
| STK-001 | 0 | 0 | 0 | 0 | 1 |
| STK-002 | 0 | 0 | 0 | 0 | 1 |
| STK-003 | 0 | 0 | 0 | 0 | 1 |
| STK-004 | 0 | 0 | 0 | 0 | 1 |

## Failures and flaky tests (unclassified — run /e2e-engineering:heal)

### FAILED: ROOF-002 an unreadable roof plan asks the user to choose a roof shape

- Location: `drawing-set.e2e.ts:713` · Project: chromium · Retries: 0
- Scenarios: ROOF-002
- Error: `Error: signedInApi: POST /api/auth/login → 429 (expected 204)`
- Error location: `F:\App\AppFront\qa\tests\support\api.ts:36`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\drawing-set.e2e.ts-Drawing-f4bd3-user-to-choose-a-roof-shape-chromium\test-failed-1.png`

### FAILED: ROOF-003 "Không dựng mái, tôi tự vẽ" builds no roof

- Location: `drawing-set.e2e.ts:758` · Project: chromium · Retries: 0
- Scenarios: ROOF-003
- Error: `Error: setup: POST /api/auth/login (admin)`
- Error location: `F:\App\AppFront\e2e\fullstack\contract\fixtures.ts:71`
- Screenshot: `F:\App\AppFront\test-results\fullstack-contract\drawing-set.e2e.ts-Drawing-8e319-ái-tôi-tự-vẽ-builds-no-roof-chromium\test-failed-1.png`

