# Requirements — AppFront (main flow, emphasis on drawing sets, multi-floor and roof)

Discovery mode: **black-box**. Round 5, 2026-11-30. Nothing is approved; `status` is `proposed` (active) or `deferred`. The machine contract is `.e2e/scenarios.json`; `journeys.md` is the scenario view.

## Phạm vi (scope)

Owner statements, recorded as stakeholder evidence and relayed verbatim by the coordinator:

1. `stakeholder:owner, 2026-11-30 (scope = main flow only)`: "Tập trung vào luồn chính thôi các luồng phụ không cần quan tâm đâu"
2. `stakeholder:owner, 2026-11-30 (emphasis: drawing-set processing, multi-floor + roof UI and output)`: "Đặc biệt là phần giao diện và output của phần xử lý nhiều loại bản vẽ và mô hình nhiều tầng và mái"

| | Included |
|---|---|
| **Trong phạm vi** | The six-step main flow: Tải bản vẽ → Xử lý → Duyệt tầng → Mô hình 3D → Quy chuẩn → Xuất (BR-239). Edit safety on floor review and 3D. Main-flow export denial (EXP-012) and non-member model access (M3D-005). **Focus (P0):** drawing-set intake and classification (seven figure types), the floor stack from sections and elevations, the roof proposal and review, and the multi-floor + roof output in 3D and export (journeys J-DRAWING-SET and J-HOUSE-MODEL). |
| **Ngoài phạm vi** | Sign-in (a precondition only), project list, versions, user admin, AI registry, share links, export sign-in redirect / admin edge / session expiry. These 19 scenarios keep `statusReason: "Ngoài phạm vi: chủ sản phẩm chỉ chọn luồng chính (2026-11-30)"`. |

**Changed:** J-DRAWING-SET is back in scope as P0, and SET-001 is active again. The earlier "switched off for real users" reason is overridden by the owner's emphasis. The feature flag is now an **environment requirement**: fullstack needs `DRAWING_SET_ENABLED=true` and real ML (`ML_BACKEND=onnx`) with `E2E_SET_FILES`, per the fullstack README houseset section. Q-036 is answered on that basis.

## Sources and classification

- `qa/E2E-TEST-PLAN.md` (code-derived; nothing on drawing sets or roofs)
- `src/i18n/vi.json` (runtime blocks are live text; others may drift). It holds almost no drawing-set or roof text, so those texts come from the pack.
- `src/routes/router.tsx` (`projectDrawingSets` route)
- `CLAUDE.md` (A5: AI output never gets the verified mark)
- `e2e/fullstack/README.md` (houseset: `E2E_SET_FILES`, `DRAWING_SET_ENABLED`)
- the business pack `F:/expectation-workspace/output/business/`: 00 ("Các loại bản vẽ trong bộ hồ sơ", "Hai cách đưa bản vẽ vào", "Nhà nhiều tầng", "Mái"), 04, 05, 06, DECISIONS-NEEDED. It is INFERRED; A/B CONFLICT items are UNKNOWN.
- the two owner statements above

No implementation code, existing tests, or pack `inputs/` / `work/` were read. The app was not running.

Rule: CONFIRMED needs two independent sources, and the pack never upgrades an item alone. The owner statements set scope and priority; they do not confirm behaviour. Result: **53 active scenarios, all INFERRED**. Most drawing-set, stack and roof acceptance criteria rest on the pack alone.

**Accuracy caveat (overview, "Tình trạng thật"):** figure classification was right 22/104 times and floor levels 3/40 on a clean test set; roof shape 9/29. Scenarios assert the UI's labelling and the user's corrections, never that the machine guessed right. Use fixture sets with known expected guesses.

## Requirements in scope

Out-of-scope requirements stay in the contract with the prefix `[Ngoài phạm vi 2026-11-30]`: REQ-001, 024, 035, 041–047, 064–067, 071–074. REQ-075 (drawing set) is back in scope.

Rounds 1–4 (REQ-002 to REQ-080, unchanged except REQ-075) cover export, intake, floor review, 3D, rules and edit safety. See `scenarios.json` for the full statements.

New this round:

| ID | Requirement (user-visible behaviour) | Class | Key evidence |
|---|---|---|---|
| REQ-081 | Everything read from a set is shown as an unreviewed proposal ("Máy đề xuất"), never verified | INFERRED | BR-045; CLAUDE.md A5 |
| REQ-082 | Sheets split into figures (several per sheet); seven types; only plans become floors; a section becomes a hidden section row; the rest build nothing | INFERRED | Overview; BR-058 |
| REQ-083 | Summary and result follow the user's corrected types and floors | INFERRED | BR-048; overview · Q-050 |
| REQ-084 | Confirm rules: ≥1 plan with a floor; one plan per floor; named new floors; violations on the cards | INFERRED | BR-046 |
| REQ-085 | Unreadable or incomplete set: own state, exits, no hang (lower layer) | INFERRED | BR-055 |
| REQ-086 | One unreadable sheet in an otherwise readable set | UNKNOWN | 05 "Bộ hồ sơ" · Q-047 |
| REQ-087 | "Ngôi nhà" block: machine elevations and heights; "Nhận"/edit; new floors take the effective values; existing floors unchanged | INFERRED | Overview; BR-049 |
| REQ-088 | Source disagreement must be resolved and warnings marked "Đã xem" before confirming (screen and server) | INFERRED | Overview; BR-047 |
| REQ-089 | Floor-table proposals: unchanged until "Nhận"; "Đã nhận …" + moved floors; a failure is never "đã nhận" | INFERRED | BR-080 |
| REQ-090 | "Đây là mặt cắt": hidden from 3D, no accept buttons, height excluded | INFERRED | BR-081 · Q-053 |
| REQ-091 | New floor clashing with an existing floor's elevation | UNKNOWN | **BR-050** A/B · Q-048 |
| REQ-092 | Machine roof: "Mái do máy dựng — cần duyệt", floor not ready; "Duyệt mái" → "Bạn đã duyệt", persists | INFERRED | BR-142, BR-023; 05 "Duyệt mái" |
| REQ-093 | Unreadable roof → user chooses a shape or "Không dựng mái, tôi tự vẽ" | INFERRED | Overview; BR-059 · Q-051 |
| REQ-094 | 3D: all floors at their accepted elevations, roof on top, no section rows | INFERRED | BR-048, BR-081; overview |
| REQ-095 | Floor/room/area numbers agree: floor table ↔ 3D (per floor and whole house) ↔ export | INFERRED | BR-076, BR-163, BR-164 |
| REQ-096 | .json export has every floor (matching the data viewer) and its scale status; roof in the export unspecified | INFERRED | BR-221, BR-217 · Q-049 |
| REQ-097 | Double "Xác nhận và dựng" creates no duplicates (lower layer) | INFERRED | BR-051 |
| REQ-098 | Processing re-run is honest (absent / cannot run / warning) and never loses approved walls | INFERRED | BR-028, BR-086; vi.json (line 1341); plan G7 |
| REQ-099 | Work in each main-flow step reaches the next (end to end) | INFERRED | BR-239; fullstack README |
| REQ-100 | Floors physically stacked: no overlap in a side view with no separation; roof on top; measured height between consecutive floors equals the lower floor's height (round 6) | INFERRED | BR-157; overview "Đo … chiều cao" |
| REQ-101 | A floor that already has a drawing takes a set figure only via "Thay bản vẽ cũ"; the summary names replaced floors that need re-review (round 6) | INFERRED | BR-046, BR-048 |
| REQ-102 | Set review corrections autosave ("Đã lưu bản duyệt") and survive reload (round 6) | INFERRED | BR-053 |

Round 6 edits: REQ-094 no longer asserts that section rows are hidden (Q-054). REQ-090 also waits on Q-054. REQ-096's question covers the roof and section rows in the export (Q-049).

## Deferral list

### Ngoài phạm vi (19)

AUTH-001 to AUTH-004, DASH-001 to DASH-003, VER-001 to VER-004, ADM-001, ADM-002, REG-001, SHR-001, EXP-007, EXP-008, EXP-010, EXP-017.

### Chờ câu hỏi (12) — `statusReason: "Hoãn: chờ Q-xxx"`

| Scenario | Waits on |
|---|---|
| **STK-005** Section row leaves the 3D stack (round 6, critique B1) | Q-054 |
| EXP-004 PDF explained before any attempt | Q-001 |
| EXP-006 Viewer cannot export | Q-028 |
| EXP-014 Rule findings counted on export | Q-027 |
| EXP-016 Non-member refusal message | Q-009 |
| UPL-002 CAD .dwg | Q-023 |
| UPL-005 File-less floor: block or skip | Q-025 |
| FLR-008 Floor-delete undo restores contents | Q-038 |
| FLR-010 Viewer approve action | Q-033 |
| **PRC-004** Re-run over approved walls (critique B1) | Q-046 |
| **SET-006** One unreadable sheet not silently dropped | Q-047 |
| **STK-006** New floor clashing with an existing floor (BR-050) | Q-048 |

## Before freeze

**Must do:** the owner approves the freeze set. After round 6 that is the 55 active scenarios, including the owner choices UPL-006, MAIN-001, MAIN-002, SET-007 and SET-008, plus the two deferral lists. No open question blocks an active scenario.

**Round 6 questions:**
- **Q-054 (new):** should hiding a section row or floor from 3D work for real users and survive reload? Plan G7 says `hideFloorFrom3d` is off; BR-048 and BR-081 say the row is hidden. This blocks STK-005 only.
- **Q-049 (extended):** does the export include the roof, and is a section row exported? Roof ACs for EXP-018 and MAIN-002 will be added when it is answered. Until then this is a known gap in the owner-emphasised output.

**Recommended soon for the drawing-set / multi-floor / roof focus:**

| ID | Question | Why |
|---|---|---|
| Q-049 | Does the export include the roof (.json, .glb)? Does .glb hold the whole house or one floor? | Owner emphasis is on output; EXP-018 cannot check the roof until answered |
| Q-047 | One unreadable sheet: listed with a reason, or absent? | Activates SET-006 (owner-listed negative) |
| Q-048 | BR-050: is a new floor clashing with an existing one flagged or stacked? | Activates STK-006; risk of overlapping floors |
| Q-050 | OQ-001: can the "Ngôi nhà" block disagree with the reviewer's floor number? Which screen wins? | SET-003 / STK-001 interpretation |
| Q-051 | Unreadable-roof prompt wording; can a roof be added where none was proposed (OQ-027)? | ROOF-002 text |
| Q-053 | OQ-015/OQ-012: marking a processed floor as section: removed from counts and area, re-processed? | STK-005, M3D-007 |
| Q-031 | Sign off the pack rules used here (BR-045–051, 058, 059, 080, 081, 142, 023, 163, 164, 217, 221) | Would upgrade most new ACs |

Other open questions for in-scope items: Q-001, Q-002, Q-003, Q-004, Q-005, Q-009, Q-010, Q-013, Q-014, Q-015, Q-019, Q-020, Q-021, Q-022, Q-023, Q-024, Q-025, Q-026, Q-027, Q-028, Q-029, Q-030, Q-032, Q-033, Q-037, Q-038, Q-039, Q-040, Q-041, Q-043, Q-046. They are unchanged from round 4; see `scenarios.json`.

Answered: Q-006, Q-008, Q-011, Q-012, Q-016, Q-018, **Q-036** (owner emphasis). Deferred as out of scope: Q-007, Q-017, Q-034, Q-035, Q-042.

## Discrepancies (documentation vs documentation; no UI observed)

New this round:

| Observation | Other source says | Treated as |
|---|---|---|
| Overview "Tình trạng thật": the drawing-set flow switch is off for real users | Owner emphasis: test it now | Tested with the flag on (environment note); result may not reflect production until enabled |
| BR-219: .glb named after **one floor** (abridged) | Owner wants multi-floor + roof output; overview "6. Xuất … .glb" | Q-049 |
| BR-050 A: floors >250 mm off are flagged at review | BR-050 B: no check; new floor overlaps | UNKNOWN, Q-048, STK-006 deferred |
| BR-060 A: house block shows per-floor build results after confirming | BR-060 B: results stay server-side | Not asserted; lower-layer note |
| BR-061 A: a deleted roof is never rebuilt | BR-061 B: a new set on the same floor rebuilds it | Not asserted; later candidate |
| Critique cites `pipeline.rerun.unavailableLine` | The string sits in vi.json line 1341, inside the `pipelineGraph` block (not runtime `pipeline`) | Cited by line |
| Plan G7: pipeline retry off | BR-086 re-run warning | PRC-004 deferred (Q-046); PRC-005 holds either way |
| Plan G7: `hideFloorFrom3d` off, tested as a no-op | BR-048 / BR-081: a section row is hidden from 3D, also after reload | Round 6: removed from M3D-006 and EXP-018; STK-005 deferred (Q-054) |
| `/3d` is now the Pascal page (router.tsx); vi.json `viewerShell.storey.elevation` may belong to the older viewer | M3D-006.AC2 reads elevations in 3D | AC5 (visual baseline) and AC6 (measurement, BR-157) added as the physical check |

Carried from round 4: plan G3 global-role fallback vs BR-211/BR-177; processing trigger (plan vs BR-007); download mechanism (vi.json vs BR-213); file-less floor block vs skip; PDF (plan vs BR-220/218); failed-export text; quality tick (BR-017 vs plan); floor-delete undo contents (F-05 vs BR-074); dimension save (F-08 vs BR-114); scale button and rule labels; tour skip label.

## Later candidates (not added)

- Out of scope: FLR-009 (non-member on wall review), SAV-005 (session expiry while editing), ADM-003 (disabled account).
- Drawing set:
  - double confirm creates no duplicates (BR-051, lower layer)
  - leaving and resuming a set being read (BR-054)
  - discarding a set (BR-056)
  - confirmed set is read-only (BR-052)
  - low slope (<5 %) never becomes a pitched roof (BR-059)
  - editing an approved roof resets its review (05 lifecycle)
  - roof save errors (BR-143)
  - basement order warnings (BR-069)
  - "Các tầng là các căn hộ riêng" (BR-082)
- Pack conflicts with no scenario: BR-060, BR-061, BR-072, BR-085/248, BR-117, BR-118, BR-135, BR-144, BR-161, BR-073/187, BR-209, BR-210.
