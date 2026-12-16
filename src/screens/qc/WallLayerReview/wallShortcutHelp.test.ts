/** @vitest-environment node */
import { describe, expect, it } from 'vitest';

import { WALL_LAYER_TEXT } from './useWallLayerReview';
import { WALL_PAGE_SHORTCUTS } from './wallShortcutHelp';

describe('WALL_PAGE_SHORTCUTS (UX-18)', () => {
  it('mô tả trùng chữ màn tường đang dùng khi đăng ký phím', () => {
    const expected = [
      WALL_LAYER_TEXT.shortcutToolSelect,
      WALL_LAYER_TEXT.shortcutTool,
      WALL_LAYER_TEXT.shortcutToolSplit,
      WALL_LAYER_TEXT.shortcutToolMeasure,
      WALL_LAYER_TEXT.shortcutNext,
      WALL_LAYER_TEXT.shortcutPrevious,
      WALL_LAYER_TEXT.shortcutApproveNext,
      WALL_LAYER_TEXT.shortcutDelete,
    ].map((text) => `${text.replace(/\.$/u, '')} (ở lớp tường)`);
    expect(WALL_PAGE_SHORTCUTS.map((s) => s.description)).toEqual(expected);
    expect(WALL_PAGE_SHORTCUTS.map((s) => s.combo)).toEqual(['V', 'W', 'X', 'M', 'J', 'K', 'A', 'Delete']);
  });
});
