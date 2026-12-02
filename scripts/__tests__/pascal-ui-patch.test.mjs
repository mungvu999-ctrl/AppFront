/** Plugin vá lớp UI: neo còn trong vendor, mất neo thì dựng hỏng, không đụng tệp khác. */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

import { applyUiPatches, pascalUiPatch, UI_PATCHES } from '../pascal-ui-patch.mjs';

const PACKAGES = path.resolve('vendor/pascal/packages');

describe('pascal-ui-patch', () => {
  it.each(Object.entries(UI_PATCHES))('mọi neo còn đúng số lần trong %s', (file, pairs) => {
    const out = applyUiPatches(readFileSync(path.join(PACKAGES, file), 'utf8'), file, pairs);
    for (const [from, to] of pairs) {
      expect(out).toContain(to);
      // Vá chỉ-thêm-thuộc tính giữ nguyên neo trong kết quả; còn lại neo phải biến mất.
      if (!to.includes(from)) expect(out).not.toContain(from);
    }
  });

  it('nút chèn tầng ra cột riêng bên trái, không còn neo giữa ô (Codex P2)', () => {
    const file = 'editor/src/components/ui/floating-level-selector.tsx';
    const out = applyUiPatches(readFileSync(path.join(PACKAGES, file), 'utf8'), file, UI_PATCHES[file]);
    expect(out).toContain("data-level-gutter={reversedLevels.length > 1 ? '' : undefined}");
    expect(out).toMatch(/data-level-insert="" onClick=\{\(\) => handleInsertBetween\(/);
    // Nút thêm trên/dưới (ở mép ô) không bị dời vào cột.
    expect(out.match(/data-level-insert=""/g)).toHaveLength(1);
  });

  it('UX-R2 K36: tầng chưa dựng có dòng mờ và nhãn "Chưa dựng" trong danh sách tầng', () => {
    const file = 'editor/src/components/ui/floating-level-selector.tsx';
    const out = applyUiPatches(readFileSync(path.join(PACKAGES, file), 'utf8'), file, UI_PATCHES[file]);
    expect(out).toContain('?.appfrontNotBuilt === true');
    expect(out).toContain("data-level-not-built={notBuilt || undrawn ? '' : undefined}");
    expect(out).toMatch(/\{notBuilt && <span data-level-not-built-tag="" [^>]*>Chưa dựng<\/span>\}/);
  });

  it('UX41 U52: tầng chưa có bản vẽ hiện thành dòng tắt "Chưa có bản vẽ" cuối danh sách', () => {
    const file = 'editor/src/components/ui/floating-level-selector.tsx';
    const out = applyUiPatches(readFileSync(path.join(PACKAGES, file), 'utf8'), file, UI_PATCHES[file]);
    expect(out).toContain('__appfrontUndrawnFloors');
    expect(out).toContain('data-level-undrawn=""');
    expect(out).toContain("Chưa có bản vẽ");
  });

  it('BUG-03: tầng có trong cảnh mà chưa có bản vẽ ghi nhãn theo dấu `appfrontUndrawn` (id), không theo tên', () => {
    const file = 'editor/src/components/ui/floating-level-selector.tsx';
    const out = applyUiPatches(readFileSync(path.join(PACKAGES, file), 'utf8'), file, UI_PATCHES[file]);
    expect(out).toContain('?.appfrontUndrawn === true');
    expect(out).toContain('{undrawn && <span data-level-not-built-tag="">Chưa có bản vẽ</span>}');
    expect(out).toContain('key={`undrawn-${index}-${name}`}');
  });

  it('UX41 U21: mặt bằng "Mặc định" luôn vẽ vạch đo trong trình sửa, không chỉ khi đang chọn', () => {
    const file = 'editor/src/lib/floorplan/floorplan-mode.ts';
    const out = applyUiPatches(readFileSync(path.join(PACKAGES, file), 'utf8'), file, UI_PATCHES[file]);
    expect(out).toContain('measurements: interactive,');
    expect(out).toContain("const interactive = context.target === 'editor'");
    // Kích thước tay/ngữ cảnh vẫn chỉ hiện khi chọn.
    expect(out).toContain('manualDimensions: selected,');

    const layer = 'editor/src/components/editor-2d/renderers/floorplan-registry-layer.tsx';
    const label = applyUiPatches(readFileSync(path.join(PACKAGES, layer), 'utf8'), layer, UI_PATCHES[layer]);
    // Chữ trắng viền xám đậm, không viền theo bảng màu (#e2e8f0 ở nền tối).
    expect(label).toContain("stroke={outlined ? '#334155' : undefined}");
  });

  it('H1 C2: bấm ở chế độ Chọn hỏi hook ưu tiên đồ vật trước khi Pascal xử lý', () => {
    const file = 'editor/src/components/editor/selection-manager.tsx';
    const out = applyUiPatches(readFileSync(path.join(PACKAGES, file), 'utf8'), file, UI_PATCHES[file]);
    const hook = out.indexOf('__appfrontPreferItemHit');
    expect(hook).toBeGreaterThan(-1);
    // Trước dispatchSceneAction / chọn nút, sau chặn kéo đầu tường.
    expect(hook).toBeLessThan(out.indexOf('if (dispatchSceneAction(event.node, getEventObject(event)))'));
    expect(hook).toBeGreaterThan(out.indexOf("activeScope.reshape === 'endpoint') return"));
    expect(out).toContain('?.(event) ?? event');
  });

  it('ném lỗi khi thiếu neo hoặc sai số lần', () => {
    expect(() => applyUiPatches('<b/>', 'x.tsx', [['bg-neutral-100', 'bg-background', 1]])).toThrow(/0 lần/);
    expect(() => applyUiPatches('bg-neutral-100 bg-neutral-100', 'x.tsx', [['bg-neutral-100', 'bg-background', 1]])).toThrow(/2 lần/);
  });

  it('chỉ đổi tệp trong bảng và báo tệp không được dựng tới', () => {
    const plugin = pascalUiPatch({ packagesDir: PACKAGES, patches: { 'a/b.tsx': [['x', 'y', 1]] } });
    expect(plugin.transform('x', path.join(PACKAGES, 'a/c.tsx'))).toBeNull();
    expect(() => plugin.buildEnd()).toThrow(/a\/b\.tsx/);
    expect(plugin.transform('x', path.join(PACKAGES, 'a/b.tsx') + '?v=1').code).toBe('y');
    expect(() => plugin.buildEnd()).not.toThrow();
  });
});

describe('đợt 3 D: viền rê chuột theo cùng luật ưu tiên với cú bấm', () => {
  it('hover chế độ Chọn hỏi cùng hook, nghe cả :move', () => {
    const file = 'editor/src/components/editor/selection-manager.tsx';
    const out = applyUiPatches(readFileSync(path.join(PACKAGES, file), 'utf8'), file, UI_PATCHES[file]);
    expect(out).toContain("?.(event, 'hover') ?? event");
    expect(out).toContain("?.(event, 'leave') ?? event");
    expect(out).toContain('emitter.on(`${type}:move` as any, onEnter as any)');
    expect(out).toContain('emitter.off(`${type}:move` as any, onEnter as any)');
  });
});
