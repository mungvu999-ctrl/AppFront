/**
 * Vật liệu mặc định của ô mở (khe `slots` của nút cửa/cửa sổ Pascal), dùng ở `toPascal.openingNodeOf`.
 * Tách khỏi `toPascal.ts` vì file ấy đã ở trần độ dài.
 */

/**
 * Khung sáng + kính sáng (`mat_appfront_glass`, `sceneDressing.ts`) để cửa sổ đọc ra là kính, không
 * phải tấm màu (V5 D5). Không dùng `preset-glass`: xanh trời 0,3 nên Pascal phủ fresnel phản chiếu
 * môi trường tối của `night` → ô kính xanh két sẫm.
 */
export const WINDOW_SLOTS = { frame: 'library:preset-white', glass: 'scene:mat_appfront_glass' } as const;

/**
 * Cánh gỗ, khuôn trắng cùng khung cửa sổ, tay nắm đồng. Không khai thì Pascal lấy `preset-softwhite` cho cả
 * cánh lẫn khuôn (`door-system.tsx`), gần trùng màu tường nên cửa đọc ra là một tấm tường hé (can01, 15/12).
 * shortcut: gỗ cố định cho mọi phong cách; cần cửa theo phong cách thì đưa vào `SceneStyle` như sàn.
 */
export const DOOR_SLOTS = {
  panel: 'library:wood-woodfine1',
  frame: 'library:preset-white',
  hardware: 'library:metal-brass',
} as const;
