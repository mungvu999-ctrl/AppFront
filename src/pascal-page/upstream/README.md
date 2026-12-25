# Pascal upstream page (verbatim)

Source: `F:\pascal-editor\apps\editor` (MIT), commit `cd14090` — the same commit `vendor/pascal` was copied from.
These files are upstream code; do not restyle or refactor them. They are excluded from AppFront's ESLint
(`.eslintrc.cjs`) and file-length gate (`scripts/check-file-length.mjs`), like `vendor/`.

| File here | Upstream | Edits |
|---|---|---|
| `page.tsx` | `app/page.tsx` | see below |
| `components/build-tab.tsx` | `components/build-tab.tsx` | import paths; P40 (below) |
| `components/viewer-toolbar.tsx` | `components/viewer-toolbar.tsx` | import paths; P40 (below) |
| `components/toolbar-tooltip.tsx` | `components/toolbar-tooltip.tsx` | import paths only |
| `lib/build-palette.ts` | `lib/build-palette.ts` | import paths; P40 (below) |
| `lib/build-tab-state.ts` | `lib/build-tab-state.ts` | P40 (below) |
| `lib/utils.ts` | `lib/utils.ts` | none |

Every file also carries a header comment (source path, commit, edits) after `'use client'`.

`page.tsx` edits, the complete list:

1. Import paths: `@/components/*` -> `./components/*`.
2. WebXR plugin gate removed (`vr` treated as null): no `@webxr/plugin` / `webxr-feature-gate` imports, no
   `WebXRFeatureRuntime`/`WebXRFeatureConsumer` wrappers, no `PascalWebXRButton`, no `immersive` prop,
   `vrButton={null}`.
3. "Blank canvas — saved scenes are under Scenes" banner removed (`/scenes` does not exist), with the now-unused
   `next/link` import and `PROJECT_ID` constant.
4. `Home` takes props `{ projectId, onLoad, onSave, readOnly }` and passes `projectId`/`onLoad`/`onSave` to
   `<Editor>`. The read-only lease (`acquireSceneReadOnlyLease`) is taken by `../main.tsx`.
5. Optional `backCard` prop rendered first in the `viewerToolbarLeft` slot (`../BackToProjectCard.tsx`).

AppFront UX edits (UI review package P40), marked `AppFront edit (P40 …)` in code:

6. Vietnamese user-facing strings: sidebar tab labels (`page.tsx`), top toolbar + Display menu
   (`viewer-toolbar.tsx`, level/wall toggles labelled as state "Tầng: …"/"Tường: …"), Build palette labels
   (`build-palette.ts`), slab/roof option labels (`build-tab-state.ts`), Build sub-panel headings (`build-tab.tsx`).
7. `page.tsx`: after `onLoad` the editor is put in Select, or the Measure tool for `?tool=measure`;
   `?view=exploded` sets the viewer level mode; Esc leaves Preview, then the Delete/Measure tool; a banner
   shows while the Delete tool is armed.
8. `build-tab.tsx`: the first mount of a page load no longer arms the first tool (wall); the grid cells show
   their label under the icon and carry `aria-label`.

FE3D-FIX WP8:

10. `page.tsx` passes `<CanvasHelp banner={<ScaleBanner projectId={projectId} />} />` (the `banner` prop) (`../scaleBanner.tsx`):
    a non-blocking warning when a floor's N16 layer says `scaleStatus: 'unresolved'` or the walls fit in < 3 m.

FE3D-FIX-002:

11. `lib/fit-on-ready.ts` (AppFront file, not upstream): `fitPose` frames the plan at ≈40° elevation with a 40°
    lens (`fov` in the `apply-pose` pose) instead of upstream `handleFitScene`'s ≈30° / 50°, at the distance where
    every corner of the plan box (floor to 3 m) lands inside 80% of the viewport below the 70 px toolbar.

`next/image` / `next/link` resolve to `vendor/pascal/shims/*` (aliases in `vite.pascal.config.ts`, paths in `tsconfig.json`).

pascal-polish T3 (look only, no logic change): `components/viewer-toolbar.tsx` and `components/toolbar-tooltip.tsx` are
restyled with AppFront `--pa-*` tokens (solid float surface, sunken hover, selected+accent "on" state, inset focus ring,
labels collapse to icon-only by the `appbar` container width, tooltip like AppFront Tooltip with an optional `shortcut`
chip prop). Same edit pass: `../{BackToProjectCard,SceneStyleCard,LightingCard,SwapModelCard,scaleBanner}.tsx`.

pascal-polish F2/T4 (look + a11y only): `components/canvas-help.tsx` restyled with `--pa-*` tokens, key table as
`dl/dt/dd`, plus a "Hướng dẫn" button that reopens `../tour/PascalTour.tsx`; `components/build-tab.tsx`
`transition-all` -> `transition-colors`, modular-cabinet button gets `aria-label`; focus rings keep a transparent
outline for forced-colors.

UX-R1 (desktop 1920 review):

12. `page.tsx` `applyStartParams`: the viewer opens in level mode `solo` ("Tầng: từng tầng") after each load, `?view=exploded`
    still wins (K19), and selects the first floor that has walls (missing-scale floors are left empty). `viewer-toolbar.tsx`: the level toggle is lit when not `solo`; rotate / top view / walk always sit in
    the "Góc nhìn" menu so the bar fits 1920 px (K38/K49).
13. `build-tab.tsx`: the grid shows the apartment tools (`lib/apartment-tools.ts`, AppFront file); the rest sit behind a
    "Thêm" tile (K38/K43).
14. `page.tsx`: `ScaleEmptyNotice` (`../scaleBanner.tsx`) sits beside `CanvasHelp`; when no floor has a scale the bridge
    builds an empty scene and this card says why mid-screen, with the "Đặt tỷ lệ" link (Codex P1).
15. Editor3D (01/11, homeowner pass, `F:/App/ui-review/editor3d-20261031/BAO-CAO.md`):
    - `viewer-toolbar.tsx` `BottomDock` (mounted in `page.tsx`, portalled to `<body>` so presses do not reach the scene's
      pointer source): labelled "Hoàn tác / Làm lại" (`runUndo`/`runRedo`, disabled on empty history) left of the vendor
      action menu, and "Phòng ▾ (fitRoom) / Nhìn từ trên / Đi bộ / Xem toàn bộ / …" right of it; edges polled from the
      action menu's classes (fallback: fixed offsets). The camera group left the top bar; "Đi tới phòng" left Hiển thị.
    - "Tầng: …" hidden for one-level scenes; "Xem trước" label from a 1500 px bar; `useWallModeAfterWalk` restores the wall
      mode after the walkthrough; top view fits the canvas minus the bars.
    - `build-tab.tsx` `openBuildTabWithoutArming()`: "Sửa mô hình" opens Dựng in Select (no wall tool armed).
    - `lib/apartment-tools.ts`: Sàn/Trần/Cột moved behind "Thêm"; `../pascal-chrome.css` hides Vùng (Z), Xoá (X),
      Tham chiếu, Tiện ích, Lưu/Nạp bản dựng, Audio and "Xoá hết và làm lại".

SketchUp UX:

16. `page.tsx` mounts `<DraftAssist />` (`../draftAssist/`): while a wall is being drafted, typing a length
    (`3500`, `3,5`, `350cm`) and Enter commits the segment at that exact length along the cursor direction; a chip
    beside the cursor names the snap (Đầu tường / Trung điểm / Giao điểm / Trên tường / Thẳng hàng).
    `components/canvas-help.tsx` shows `ToolHint` (next step of the armed tool) where the Delete banner sits.

GEMINI-01:

17. "Tạo ảnh đẹp" (`BottomDock`, bottom right while walking, the folded "…" menu): vendor capture of the current view, then
    `../ScenePhotoDialog.tsx`; `page.tsx` hands that capture to `../scenePhoto.ts` instead of downloading it.
