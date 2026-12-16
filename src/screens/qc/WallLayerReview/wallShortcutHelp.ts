import type { ShortcutDefinition } from '@/lib/input/shortcutRegistry';
import { shortcutForTool } from '@/lib/tools/shortcuts';

/**
 * Phím của trình duyệt lớp tường cho bảng phím tắt ở Tài khoản (UX-18). Chỉ để tra cứu, không đăng ký gì; tệp
 * nhẹ để màn Tài khoản không kéo theo cả hook của màn tường. Chữ mô tả trùng `WALL_LAYER_TEXT` — test
 * `wallShortcutHelp.test.ts` giữ hai bên khớp nhau.
 */
const WHERE = ' (ở lớp tường)';

const row = (id: string, combo: string, description: string): Omit<ShortcutDefinition, 'onTrigger'> => ({
  id: `wallLayerReview.help.${id}`,
  combo,
  scope: 'global',
  description: `${description.replace(/\.$/u, '')}${WHERE}`,
});

export const WALL_PAGE_SHORTCUTS: readonly Omit<ShortcutDefinition, 'onTrigger'>[] = [
  row('select', shortcutForTool('select'), 'Công cụ chọn.'),
  row('drawWall', shortcutForTool('drawWall'), 'Vẽ tường.'),
  row('splitWall', shortcutForTool('splitWall'), 'Tách đoạn tường.'),
  row('measure', shortcutForTool('measure'), 'Công cụ đo.'),
  row('next', 'J', 'Xuống tường tiếp theo.'),
  row('previous', 'K', 'Lên tường phía trên.'),
  row('approveNext', 'A', 'Duyệt đoạn đang chọn rồi sang đoạn chưa duyệt kế tiếp.'),
  row('delete', 'Delete', 'Xoá đoạn tường đang chọn.'),
];
