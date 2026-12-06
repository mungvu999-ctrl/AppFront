# Product critique, round 5 (main flow; emphasis on drawing sets, multi-floor and roof), 2026-11-30

Reviewer: product-scenario-critic (independent, read-only, black-box).
Inputs: `requirements.md`, `journeys.md`, `scenarios.json` (53 proposed, 11 deferred on questions, 19 out of scope), round-4 `critique.md`.
Sources I checked:
- pack BR-023, 045–059, 076, 080, 081, 142, 143, 163, 164, 217, 219, 221
- overview sections "Các loại bản vẽ", "Nhà nhiều tầng", "Mái", "Tình trạng thật"
- 06 OQ-001/015/027
- plan G7
- fullstack README
- vi.json (`floorManager`, `viewerShell`, `floorUpload`, `pipelineGraph`, `wallLayerReview`)
- router.tsx

I respected the owner's scope and did not argue for side flows.

## Summary

- **Ready to freeze: no**
- **Blockers:** 1. **Major:** 6. **Minor:** 6.

All round-4 findings are resolved:
- **B1:** PRC-004 is deferred on Q-046, and PRC-005 can be frozen.
- **M1 to M4:** resolved. UPL-004 is now caused by the press, SAV-002 uses the offline tab B, SAV-004 asserts only a not-saved state, and FLR-007 waits at least 2 s.
- **M5 and M6:** UPL-006 and MAIN-001 were added.
- **m1 to m7:** all resolved. I checked EXP-012, FLR-002, RUL-001, M3D-001, M3D-002 and SAV-001.

Drawing-set flag: the overview says "người dùng thật chưa dùng được luồng này". I do **not** treat that as a blocker, unlike PRC-004. Here the owner explicitly put the flow in scope, all slices are merged, and the fullstack README gives a real switch for it. PRC-004 had no data path at all.

The new J-DRAWING-SET and J-HOUSE-MODEL scenarios are honestly INFERRED and sourced from the pack. Their weak point is the one the owner stressed, the **output**:
- Several ACs compare a number against itself, check only a toast, or cannot fail.
- No AC checks that the floors are physically stacked in 3D.
- No AC checks the roof in any export.

## Findings

| # | Ref | Severity | Finding | Evidence | Proposal or question |
|---|---|---|---|---|---|
| B1 | M3D-006.AC1/AC4, STK-005.AC2, EXP-018.AC2 | blocker | These ACs assert that a section row is hidden from 3D and stays hidden after reload. Another allowed source says the capability is off in the real gateways and is tested as a no-op. This is the same pattern as round-4 B1, and here it sits inside a P0. | Plan G7: "off in the real gateways: … FloorManager `persistFloorContents` and **`hideFloorFrom3d`** … tested as 'absent / no-op as designed'". The other side is BR-048 "dòng mặt cắt không hiện trong 3D, kể cả sau khi tải lại trang" and BR-081. | **Edit route (no owner decision needed):**<br>• Remove the section row from the M3D-006 precondition and AC1 ("lists exactly the 3 floors, in elevation order").<br>• Drop "(3, without the section row)" from EXP-018.AC2.<br>• Defer STK-005 with "Hoãn: chờ Q-054".<br>**Owner route:** answer Q-054 and keep all three. |
| M1 | M3D-006.AC2/AC3 | major | The multi-floor output is checked only through labels. AC2 compares the elevation number in 3D with the floor table, but both read the same stored value. Floors drawn on top of one another (the BR-050 side-B failure) would still pass. AC2 is also hard to observe: `/3d` is now `Pascal3dPage` (router.tsx), and the only matching text, vi.json `viewerShell.storey.elevation` "{{name}}, cao độ {{elevation}}", may belong to the older viewer. | BR-050 B "tầng mới chồng lên đó"; overview "Đo: … chiều cao"; CLAUDE.md "pnpm e2e so sánh ảnh chuẩn" | Add a geometric output AC. Either:<br>• "In a side or orthographic view with floor separation off, the 3 floors stand one above another without overlap and the roof sits on the top floor." Use a screenshot baseline, which the project already uses.<br>• Or: "A height measurement from floor k to floor k+1 equals floor k's height." |
| M2 | STK-001.AC2, title | major | The first half of AC2 cannot fail. Under BR-049, an elevation nobody accepted still falls back to the machine value, so pressing "Nhận" makes no visible difference. The title "proposals until accepted" contradicts BR-049. | BR-049 "số người duyệt nhập, nếu không thì nguồn đã chọn, nếu không thì số máy" | Floor A is edited to a value different from the machine value and gets that value. Floor B is left untouched and gets the machine value. Retitle accordingly. Two precondition guards:<br>• No figure's floor is corrected (stays clear of Q-050 / OQ-001 NO-584).<br>• The new floors do not share an elevation with `<existing>` (stays clear of Q-048). |
| M3 | STK-002.AC3 | major | The only outcome after resolving the disagreement is the toast "Đã xác nhận bộ hồ sơ". Nothing checks that the chosen source is what gets built. | BR-049 "nguồn đã chọn" | Add an AC: after confirming, that floor's elevation in the floor table equals the chosen source's value. Pick a source whose value differs from the machine default. |
| M4 | STK-003.AC2/AC3 | major | "Lists the moved floors" and "moved elevations are shown" give no expected set and no expected values, so a wrong re-stack passes. The stacking rule is sourced. | vi.json `floorManager`: "Cao độ tính tự động từ chiều cao các tầng dưới." and "Cao độ từng tầng được dồn lại từ mốc chuẩn…" | AC2: the "Đã nhận …" list is exactly the floors above `<lower>`.<br>AC3: after reload, each of those floors has moved by Δ = new height − old height, and floors at or below `<lower>` are unchanged.<br>Precondition: no floor uses "Ghi đè" (manual elevation). |
| M5 | EXP-018.AC2/AC3 | major | Leaving the section row out of the export is unsourced: BR-048 and BR-081 only speak about 3D. Comparing counts alone proves little. | BR-221 (the counts match) | AC2: every floor name in the floor table appears exactly once in the .json, and the floor count equals the count on `/data`. Add "is a section row exported?" to Q-049. |
| M6 | G-HOUSE-MODEL (roof output) | major | No active scenario checks the roof in any output file. The owner named "output … mái" explicitly. This is waiting on Q-049, so it does not block a scenario, but it is a known hole in the emphasised area. | Owner statement 2; Q-049 | Owner: answer Q-049 now. That adds one AC each to EXP-018 and MAIN-002. Or accept the gap knowingly at freeze. |
| m1 | ROOF-002 | minor | The scenario carries two independent branches ("in a second run"). AC2 "is a two-slope roof" and AC3 "no roof is built" name nothing observable. | Skill: split independent paths | AC2: the roof card shows "Mái hai dốc". Move AC3 to a separate ROOF-003: 3D shows no roof on the top floor, and processing lists no roof to-do. "Marked as needing review" after the user picks the shape is INFERRED from BR-023; keep it, but note that. |
| m2 | STK-005.AC3 | minor | Vacuous. Marking a row as section produces no "moved" list. Moot if STK-005 is deferred (B1). | BR-081 | Either add "press 'Nhận' on a height below `<row>`; `<row>` is not in the moved list", or drop the AC. |
| m3 | SET-001.AC2 | minor | "States how many floors" does not check the number. The hand-off from set to step 2 (BR-048: "Xử lý thấy … lượt xử lý từng mặt bằng") is checked only in MAIN-002, which is fullstack only. | BR-048 | AC2: the summary says N new floors, where N is the fixture's plan count. Add AC4: Xử lý shows one run per new floor. Let the precondition allow a mock equivalent, as SET-002 to SET-005 do. |
| m4 | MAIN-002 actions, AC1 | minor | The actions are not deterministic. Real ML gets 22/104 figure types and 3/40 elevations right, so "correct where needed" and "accept stack values" vary from run to run. AC1 depends on the machine splitting the shared sheet into two figures. | Overview "Tình trạng thật" | Set every figure's type and floor, and enter every elevation, explicitly from fixture values. Choose a fixture whose shared sheet is known to split. |
| m5 | M3D-007.AC2 | minor | AC2 is self-consistent within one table. A whole floor missing from "Toàn nhà" would still pass. | BR-163, BR-076 | Add: the "Toàn nhà" N equals the sum of the per-floor room counts in the floor table. |
| m6 | SET-002.AC3 | minor | Duplicates SET-001.AC1. | — | Drop it, or fold SET-002 into SET-001 as a step. |

## Missing scenarios (proposals; status would be `proposed`)

| Proposed ID | Journey | Type | Why it matters | Source support |
|---|---|---|---|---|
| SET-007 | J-DRAWING-SET | negative / state (P1) | Building a set into a project whose floor already has a reviewed drawing must not silently replace it. Assigning a plan to that floor is refused unless "Thay bản vẽ cũ" is chosen. With that choice, the "Xác nhận và dựng?" summary names the floor as replaced and needing re-review. A data-loss path for reviewed work. | INFERRED: BR-046 "tầng đã có bản vẽ chỉ nhận hình khi chọn 'Thay bản vẽ cũ'", BR-048 "tên các tầng bị thay bản vẽ và phải duyệt lại" |
| SET-008 | J-DRAWING-SET | edge (P1) | Correcting many figures is the main effort of this flow. Steps: correct types, floors and "Ngôi nhà" numbers, then wait for "Đã lưu bản duyệt", then reload. All corrections are still there. Not in the lower-layer list, which covers only BR-054. | INFERRED: BR-053 |

## Questions for the product owner

| ID | Question | Affects |
|---|---|---|
| Q-054 | Should hiding a section row or floor from 3D work, and survive a reload, for real users? Plan G7 lists `hideFloorFrom3d` as off and tested as a no-op. BR-048 and BR-081 say the row is hidden, also after reload. | STK-005, M3D-006.AC1/AC4, EXP-018.AC2. This blocks only if the owner wants them kept as written. The B1 edit route removes the block. |

## Classification corrections (proposals)

| Item | Current | Proposed | Reason |
|---|---|---|---|
| STK-005 | proposed | deferred, "Hoãn: chờ Q-054" | B1 |
| EXP-018.AC2 "(without the section row)" | INFERRED | UNKNOWN, folded into Q-049 | M5 |
| STK-001 title | "proposals until accepted" | "edited value used; untouched floors take the machine value" | M2 (BR-049) |

**Ready to freeze: no.** Blocker:
1. **B1:** a P0 AC (M3D-006) and STK-005 assert section-row hiding that plan G7 says is off in the real gateways. Take the edit route (narrow M3D-006 and EXP-018, defer STK-005), or have the owner answer Q-054.

M1 to M5 are wording edits and need no owner decision. M6, SET-007 and SET-008 are owner choices.

---
What I did not check:
- I observed no UI.
- vi.json has none of the drawing-set or roof strings ("Xác nhận và dựng", "Duyệt mái", "Đây là mặt cắt"). Every SET/STK/ROOF quote comes from the pack alone, so the architect must confirm the exact texts when mapping.
- I spot-checked quotes for the new scenarios and the round-4 fixes, not all 53.

Risk: if M3D-006 is frozen as written, the P0 multi-floor scenario can only pass on a mock gateway that offers a capability G7 says real users lack.
