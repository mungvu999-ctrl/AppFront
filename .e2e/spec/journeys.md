# Journeys and scenarios — AppFront (main flow, emphasis on drawing sets, multi-floor and roof)

Machine-readable contract: `.e2e/scenarios.json`. Round 5, 2026-11-30. Scope and emphasis come from the owner (two stakeholder statements, see requirements.md).

The contract has 86 scenarios after round 6 (fix-only): **55 active** (`proposed`, all INFERRED, the proposed freeze set), 12 deferred waiting on a question, and 19 deferred as out of scope.

## Round 6 changes (round-5 critique, all fixes applied at the owner's request)

| ID | Change | Status |
|---|---|---|
| M3D-006 | Section row removed from precondition and AC1 ("lists exactly the 3 floors, in elevation order"). Added AC5: side/orthographic view, no separation, floors without overlap, roof on top (visual baseline). Added AC6: measured height between floors equals the recorded height (BR-157). (B1, M1) | proposed |
| STK-005 | Deferred: plan G7 says hiding from 3D is off (B1) | deferred, Hoãn: chờ Q-054 |
| EXP-018 | AC2: every floor name appears exactly once in the .json and the count equals `/data`. A roof AC will be added when Q-049 is answered (M5, M6) | proposed |
| STK-001 | Retitled "Edited floor values are used; untouched floors take the machine value": A edited to V gets V, B untouched gets M; guards for Q-050/Q-048 (M2) | proposed |
| STK-002 | AC4: after confirming, F's elevation equals the chosen source's value W (M3) | proposed |
| STK-003 | AC2: the "Đã nhận …" list is exactly the floors above `<lower>`. AC3: each moved by Δ = H1 − H0, floors at or below unchanged. No "Ghi đè" (M4) | proposed |
| ROOF-002 | AC2: the roof card shows "Mái hai dốc"; AC3: the 3D roof shows "Mái do máy dựng — cần duyệt" (INFERRED from BR-023) (m1) | proposed |
| **ROOF-003** | New: "Không dựng mái, tôi tự vẽ" → no roof in 3D, no roof to-do (P1 edge) (m1) | proposed |
| SET-001 | AC2: the summary says N new floors (N from the fixture); AC4: Xử lý shows one run per new floor; mock equivalent allowed (m3) | proposed |
| MAIN-002 | Every type, floor, elevation and height set explicitly from the fixture; the shared sheet is known to split; roof AC pending Q-049 (m4, M6) | proposed |
| M3D-007 | AC4: "Toàn nhà" N = sum of the per-floor room counts in the floor table (m5) | proposed |
| SET-002 | AC3 dropped, as a duplicate of SET-001 (m6) | proposed |
| **SET-007** | New: a set never silently replaces a floor's reviewed drawing ("Thay bản vẽ cũ"; BR-046/BR-048), P1 negative | proposed |
| **SET-008** | New: set review corrections survive reload after "Đã lưu bản duyệt" (BR-053), P1 edge | proposed |

| Journey | Main-flow step | Pri | Active | Deferred (question) |
|---|---|---|---|---|
| **J-DRAWING-SET** (back in scope) | 1 Tải bản vẽ (set), 2 Xử lý | **P0** | 12 | 2 (SET-006, STK-006) |
| **J-HOUSE-MODEL** (new) | 3–6 stack, roof, 3D, export | **P0** | 6 | 1 (STK-005) |
| J-INTAKE | 1–2 single drawing | P0 | 10 | 3 (UPL-002, UPL-005, PRC-004) |
| J-FLOOR-REVIEW | 3 Duyệt tầng | P0 | 7 | 2 (FLR-008, FLR-010) |
| J-3D-MODEL | 4 Mô hình 3D | P0 | 5 | 0 |
| J-RULES | 5 Quy chuẩn | P1 | 3 | 0 |
| J-EXPORT | 6 Xuất | P0 | 7 | 2 (EXP-004, EXP-014) |
| J-EXPORT-ACCESS | 6 Xuất, denial only | P1 | 1 | 2 (EXP-006, EXP-016) |
| J-EDIT-SAFETY | edit safety on steps 3–4 | P0 | 4 | 0 |
| J-AUTH, J-PROJECT, J-VERSIONS, J-USER-ADMIN, J-SHARE | — | P3, ngoài phạm vi | 0 | 15 out of scope |

## New and changed this round

| ID | Title | Pri | Type | Conf. | Status |
|---|---|---|---|---|---|
| SET-001 | Nothing built before "Xác nhận và dựng", then the floors exist (**reactivated**) | P0 | state-transition | INFERRED | proposed |
| SET-002 | Every machine guess is a proposal, never verified | P0 | edge | INFERRED | proposed |
| SET-003 | A corrected type or floor is what gets built | P1 | state-transition | INFERRED | proposed |
| SET-004 | Two plans on one floor block confirmation | P1 | negative | INFERRED | proposed |
| SET-005 | A set with no plan figure cannot build floors | P1 | negative | INFERRED | proposed |
| SET-006 | One unreadable sheet is not silently dropped | P1 | negative | UNKNOWN | deferred (Q-047) |
| STK-001 | Machine elevations and heights are proposals until accepted; new floors take the accepted values | P0 | happy | INFERRED | proposed |
| STK-002 | Disagreeing sources and unseen warnings block confirmation | P1 | negative | INFERRED | proposed |
| STK-003 | Accepting a floor-table proposal re-stacks and lists the moved floors | P1 | state-transition | INFERRED | proposed |
| STK-004 | An unsaved proposal is never reported as accepted | P1 | negative | INFERRED | proposed |
| STK-005 | A row marked as section leaves the 3D stack | P2 | edge | INFERRED | proposed |
| STK-006 | New floor clashing with an existing floor's elevation (BR-050) | P1 | negative | UNKNOWN | deferred (Q-048) |
| ROOF-001 | Machine roof must be reviewed before the floor is ready; the review sticks | P0 | happy | INFERRED | proposed |
| ROOF-002 | Unreadable roof plan asks the user to choose a shape | P1 | negative | INFERRED | proposed |
| M3D-006 | 3D shows every floor at its elevation with the roof on top | P0 | happy | INFERRED | proposed |
| M3D-007 | Floor/room/area numbers agree across floor table, 3D and export | P1 | edge | INFERRED | proposed |
| EXP-018 | House export includes every floor and its scale status | P1 | happy | INFERRED | proposed |
| MAIN-002 | End to end: set → floors → stack → roof → 3D → export (fullstack) | P0 | happy | INFERRED | proposed |
| MAIN-001 | End to end: one drawing → processing → review → 3D → export (fullstack; critique M6) | P0 | happy | INFERRED | proposed |
| UPL-006 | Viewer on upload sees only the file list (critique M5) | P1 | permission | INFERRED | proposed |
| PRC-005 | Re-run never fakes progress or loses approved walls (critique B1) | P1 | negative | INFERRED | proposed |
| PRC-004 | Re-run over approved walls warns and can keep them | P1 | negative | INFERRED | **deferred (Q-046)** |
| UPL-004 | ACs rewritten: message caused by the press + no result for the empty floor (M1) | P1 | negative | INFERRED | proposed |
| SAV-002 | Tab B holds an unsent offline edit; BR-084 confirmation quoted (M2) | P1 | negative | INFERRED | proposed |
| SAV-004 | AC1 asserts only a not-saved state (M3) | P1 | negative | INFERRED | proposed |
| FLR-007 | Waits ≥2 s and records the label before reload (M4) | P1 | negative | INFERRED | proposed |
| M3D-001 | Precondition adds "scale set" (m1) | P0 | happy | INFERRED | proposed |
| M3D-002 | AC1 names the sourced offline texts (m2) | P1 | negative | INFERRED | proposed |
| EXP-012 | BR-211 quoted verbatim; G3 moved to notes (m3) | P1 | permission | INFERRED | proposed |
| FLR-002 | Cancel step and AC added (m4) | P1 | negative | INFERRED | proposed |
| RUL-001 | Raised to P1; AC2 sums the buckets shown (m5) | P1 | happy | INFERRED | proposed |
| SAV-001 | Run counts only if "Đã lưu" had not appeared at reload (m6) | P0 | edge | INFERRED | proposed |
| FLR-005 | Note: machine estimate may be mock-track only (m7) | P1 | edge | INFERRED | proposed |

## Active scenarios by journey

- **J-DRAWING-SET (12):** SET-001, SET-002, SET-003, SET-004, SET-005, SET-007, SET-008, STK-001, STK-002, ROOF-002, ROOF-003, MAIN-002
- **J-HOUSE-MODEL (6):** STK-003, STK-004, ROOF-001, M3D-006, M3D-007, EXP-018
- **J-INTAKE (10):** UPL-001, UPL-003 (integration), UPL-004, UPL-006, QLT-001, QLT-002, PRC-001, PRC-002, PRC-005, MAIN-001
- **J-FLOOR-REVIEW (7):** FLR-001 to FLR-007
- **J-3D-MODEL (5):** M3D-001 to M3D-005
- **J-RULES (3):** RUL-001 to RUL-003
- **J-EXPORT (7):** EXP-001, 002, 003, 005, 009, 011, 015 (integration)
- **J-EXPORT-ACCESS (1):** EXP-012
- **J-EDIT-SAFETY (4):** SAV-001 to SAV-004

## Deferred

**Chờ câu hỏi (12):**

| ID | Waits on |
|---|---|
| STK-005 | Q-054 |
| EXP-004 | Q-001 |
| EXP-006 | Q-028 |
| EXP-014 | Q-027 |
| EXP-016 | Q-009 |
| UPL-002 | Q-023 |
| UPL-005 | Q-025 |
| FLR-008 | Q-038 |
| FLR-010 | Q-033 |
| PRC-004 | Q-046 |
| SET-006 | Q-047 |
| STK-006 | Q-048 |

**Ngoài phạm vi (19):** AUTH-001–004, DASH-001–003, VER-001–004, ADM-001–002, REG-001, SHR-001, EXP-007, EXP-008, EXP-010, EXP-017.

## Environment notes (for the architect)

- **Drawing-set flag:** fullstack needs `DRAWING_SET_ENABLED=true` and `ML_BACKEND=onnx`, with the set files in `E2E_SET_FILES` (fullstack README houseset). Do not use `--trace`. This is an environment requirement, not a reason to defer.
- Real ML misclassifies often (overview accuracy figures). Prefer fixture sets with known expected guesses. Assert the labelling and the user's corrections, not the guess itself.
- **Seeds needed:**
  - sets with plan, section, elevation and roof sheets
  - a sheet with two plans
  - an unreadable roof plan
  - a set with no plan
  - disagreeing sources
  - a project with an existing floor (STK-001)
- **Mock faults needed:**
  - floor save failure (STK-004, SAV-004)
  - export failure (EXP-005)
  - processing failure (PRC-002)
- Mock suite roles come from the email (engineer@ / viewer@example.com). Sign-in is a precondition.
- MAIN-001 and MAIN-002 are fullstack and long-running.

## Recommended for lower layers (not E2E)

| Rule | Suggested layer |
|---|---|
| Unreadable or incomplete set states and exits (BR-055), leaving and resuming (BR-054), discarding (BR-056), confirmed set read-only (BR-052) | component |
| Double "Xác nhận và dựng" creates no duplicates (BR-051) | integration |
| Roof card slope units (°, %, x:12) and low slope <5 % not pitched (BR-059) | component |
| Editing an approved roof resets the review (05 "Duyệt mái"); roof save error texts (BR-143) | component |
| Basement / roof order warnings (BR-069); 50-floor limit (BR-070) | component |
| Export options, audience and progress texts (REQ-014, 020, 039); "Tệp đã xuất" retention (BR-214) | component |
| Upload rejection reasons (BR-002); UPL-003 | component |
| Leave-page prompt (BR-244); approximate markers (BR-158); seven screen states (CLAUDE.md A11) | component / integration |
