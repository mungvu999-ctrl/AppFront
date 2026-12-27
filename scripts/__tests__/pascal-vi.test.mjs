/**
 * Plugin dịch Pascal lúc dựng: mọi chuỗi gốc trong bảng phải còn trong vendor, và
 * chuỗi gốc mất thì lượt dựng phải hỏng (không lặng lẽ để lại tiếng Anh).
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

import { applyTable, pascalVi, PASCAL_VI_TABLES } from '../pascal-vi.mjs';
import { ITEM_NAME_VI, MATERIAL_LABEL_VI } from '../pascal-vi/materials-ui.mjs';
import { RESET_CONFIRM } from '../pascal-vi/editor-extra7.mjs';

const PACKAGES = path.resolve('vendor/pascal/packages');

describe('pascal-vi', () => {
  it.each(Object.entries(PASCAL_VI_TABLES))('mọi chuỗi gốc còn trong %s', (file, pairs) => {
    const code = readFileSync(path.join(PACKAGES, file), 'utf8');
    const out = applyTable(code, file, pairs);
    for (const [, to] of pairs) expect(out.replaceAll('\r\n', '\n')).toContain(to);
  });

  it('ném lỗi khi chuỗi gốc không còn', () => {
    expect(() => applyTable('<b>Levels</b>', 'x.tsx', [['>Floors<', '>Tầng<']])).toThrow(/không thấy chuỗi gốc/);
  });

  it('giữ CRLF', () => {
    expect(applyTable('a\r\n  Levels\r\n', 'x.tsx', [['\n  Levels\n', '\n  Tầng\n']])).toBe('a\r\n  Tầng\r\n');
  });

  it('chỉ đổi tệp có trong bảng và báo tệp không được dựng tới', () => {
    const plugin = pascalVi({ packagesDir: PACKAGES, tables: { 'a/b.tsx': [['Levels', 'Tầng']] } });
    expect(plugin.transform('Levels', path.join(PACKAGES, 'a/c.tsx'))).toBeNull();
    expect(() => plugin.buildEnd()).toThrow(/a\/b\.tsx/);
    expect(plugin.transform('Levels', path.join(PACKAGES, 'a/b.tsx') + '?v=1').code).toBe('Tầng');
    expect(() => plugin.buildEnd()).not.toThrow();
  });
  it('mọi tên vật liệu (129) và mọi tên đồ đạc catalog (111) đều có bản dịch', () => {
    const labels = [...readFileSync(path.join(PACKAGES, 'core/src/material-library.ts'), 'utf8').matchAll(/^ {4}label: '([^']+)',/gm)].map((m) => m[1]);
    expect(labels).toHaveLength(129);
    expect(labels.filter((l) => !(l in MATERIAL_LABEL_VI))).toEqual([]);
    const names = [...readFileSync(path.join(PACKAGES, 'editor/src/components/ui/item-catalog/catalog-items.tsx'), 'utf8').matchAll(/name: '([^']+)'/g)].map((m) => m[1]);
    expect(names).toHaveLength(111);
    expect(names.filter((n) => !(n in ITEM_NAME_VI))).toEqual([]);
  });

  it('tiêu đề mục và nhãn nút tra bảng Việt, chữ lạ vẫn hiện bản gốc', () => {
    const file = 'editor/src/components/ui/controls/panel-section.tsx';
    const out = applyTable(readFileSync(path.join(PACKAGES, file), 'utf8'), file, PASCAL_VI_TABLES[file]);
    expect(out).toContain('{PANEL_TITLE_VI[title] ?? title}');
    expect(out).toMatch(/const PANEL_TITLE_VI: Record<string, string> = \{[^\n]*"Position":"Vị trí"/);
    const picker = 'editor/src/components/ui/controls/material-picker.tsx';
    const pickerOut = applyTable(readFileSync(path.join(PACKAGES, picker), 'utf8'), picker, PASCAL_VI_TABLES[picker]);
    expect(pickerOut).toContain('return CATEGORY_VI[category] ?? ');
    expect(pickerOut).toContain('"fabric":"Vải"');
  });

  it('L11: bấm lại biểu tượng rail đang mở không thu gọn thanh bên', () => {
    const file = 'editor/src/components/editor/editor-layout-v2.tsx';
    const src = readFileSync(path.join(PACKAGES, file), 'utf8');
    const out = applyTable(src, file, PASCAL_VI_TABLES[file]).replaceAll('\r\n', '\n');
    expect(out).toContain('      if (id === activePanel) return\n');
    expect(out).not.toMatch(/id === activePanel\) \{\n\s+setIsCollapsed\(true\)/);
    // Bỏ đúng một lời gọi; các lời gọi khác (kéo thu gọn) giữ nguyên.
    const calls = (s) => s.split('setIsCollapsed(true)').length - 1;
    expect(calls(out)).toBe(calls(src.replaceAll('\r\n', '\n')) - 1);
  });

  it('không thanh trên: cụm trái vào đầu bảng trái (nổi cạnh rail khi thu gọn), canvas chỉ còn cụm phải', () => {
    const file = 'editor/src/components/editor/editor-layout-v2.tsx';
    const out = applyTable(readFileSync(path.join(PACKAGES, file), 'utf8'), file, PASCAL_VI_TABLES[file]);
    expect(out).toContain('header={viewerToolbarLeft}');
    expect(out).toContain('data-appfront-panel-head="docked"');
    expect(out).toContain('data-appfront-panel-head="floating"');
    expect(out).not.toContain('toolbarLeft={isCaptureMode');
  });

  it('U16: bảng Cấu tạo tường và tên mẫu cấu tạo không còn chữ Anh', () => {
    const tr = (file) => applyTable(readFileSync(path.join(PACKAGES, file), 'utf8'), file, PASCAL_VI_TABLES[file]);
    const panel = tr('nodes/src/wall/panel.tsx');
    for (const en of ['None (single layer)', "'Custom'", '`Hide ', '`Show ']) expect(panel).not.toContain(en);
    expect(panel).toContain('Không (một lớp)');
    expect(panel).toMatch(/tracking-wider">\r?\n\s+Trên\r?\n/);
    const presets = [...tr('core/src/systems/wall/wall-assembly.ts').matchAll(/^ {4}label: '([^']+)',/gm)].map((m) => m[1]);
    expect(presets.length).toBeGreaterThan(0);
    expect(presets.filter((l) => /Exterior|Interior|siding|drywall/.test(l))).toEqual([]);
  });

  it('NO-1178: không còn lối thêm, xoá, nhân bản, đổi thứ tự tầng; chỗ của chúng dẫn sang Quản lý tầng', () => {
    const ui = 'editor/src/components/ui/';
    const tr = (file) => applyTable(readFileSync(path.join(PACKAGES, file), 'utf8'), file, PASCAL_VI_TABLES[file]).replaceAll('\r\n', '\n');
    const list = tr(`${ui}floating-level-selector.tsx`);
    const site = tr(`${ui}sidebar/panels/site-panel/index.tsx`);
    const tree = tr(`${ui}sidebar/panels/site-panel/building-tree-node.tsx`);
    const settings = tr(`${ui}sidebar/panels/settings-panel/index.tsx`);
    const commands = tr(`${ui}command-palette/editor-commands.tsx`);

    expect(list).toContain('useSortable({ id: level.id, disabled: true })');
    expect(list).not.toContain('!draggingLevelId && (');
    expect(list.split('{false && (').length - 1).toBe(3);
    for (const out of [site, tree]) expect(out).not.toContain('onClick={handleAddLevel}');
    expect(settings).not.toContain('onClick={addFloor}');
    expect(settings).toContain('hidden\n          onClick={addBasement}');
    expect(settings).toContain('{false && (<SettingsSection\n          description="Xoá mọi phần khỏi cảnh này.');
    expect(commands).not.toMatch(/createNode\(newLevel|editor\.level\.delete/);
    for (const out of [list, site]) expect(out).toMatch(/disabled=\{!canDeleteLevel\}\n\s+hidden\n/);
    for (const out of [list, site, tree, settings, commands]) {
      expect(out).toContain("import { openFloorManager } from '@/pascal-page/openFloorManager'\n");
      expect(out).toContain('Quản lý tầng');
    }
    // Cầu thang đặt ở tầng trên cùng không tự tạo tầng mới (lượt ấy sẽ bị từ chối cả cầu thang).
    expect(tr('editor/src/components/tools/stair/stair-tool.tsx')).not.toContain('createMissing: true');
  });

  it('U37: người chỉ xem không đổi tên tầng, không thấy hàng nút tầng trong Cài đặt', () => {
    const file = 'editor/src/components/ui/floating-level-selector.tsx';
    const out = applyTable(readFileSync(path.join(PACKAGES, file), 'utf8'), file, PASCAL_VI_TABLES[file]);
    expect(out).toContain('if (!readOnly) setIsEditing(true)');
    const settings = 'editor/src/components/ui/sidebar/panels/settings-panel/index.tsx';
    const s = applyTable(readFileSync(path.join(PACKAGES, settings), 'utf8'), settings, PASCAL_VI_TABLES[settings]);
    expect(s).toContain("className={readOnly ? 'hidden' : 'grid grid-cols-2 gap-2'}");
  });

  it('wall-review-ux: mục "Bộ sưu tập" của đồ vật bị ẩn (không phải thư viện đồ)', () => {
    const file = 'nodes/src/item/panel.tsx';
    const out = applyTable(readFileSync(path.join(PACKAGES, file), 'utf8'), file, PASCAL_VI_TABLES[file]).replaceAll('\r\n', '\n');
    expect(out).toContain('{false && (\n      <PanelSection title="Bộ sưu tập">');
    expect(out).toContain('</CollectionsPopover>\n        </ActionGroup>\n      </PanelSection>\n      )}\n');
  });

  it('editor-hig C: trợ giúp khi chọn vật hết chữ Anh; "Xoá hết và làm lại" hỏi trước khi xoá', () => {
    const tr = (file) => applyTable(readFileSync(path.join(PACKAGES, file), 'utf8'), file, PASCAL_VI_TABLES[file]);
    const help = tr('editor/src/lib/contextual-help.ts');
    const labels = [...help.matchAll(/label: (?:altPressed \? )?'([^']+)'/g)].map((m) => m[1]);
    expect(labels.length).toBeGreaterThan(10);
    expect(labels.filter((l) => /\b(the|selection|selected|object|Drag|Click|Rotate|Hold)\b/.test(l))).toEqual([]);
    expect(help).not.toContain("'Hold to rotate freely'");
    expect(tr('editor/src/components/editor/floorplan-mode-coordinator.tsx')).not.toMatch(/Switch to Expert|Switched to Default/);
    const s = tr('editor/src/components/ui/sidebar/panels/settings-panel/index.tsx').replaceAll('\r\n', '\n');
    expect(s).toContain(`const handleResetToDefault = () => {\n    ${RESET_CONFIRM}\n    clearScene()`);
    expect(RESET_CONFIRM).toMatch(/không thể hoàn tác/);
    // Vòng 2: nhãn chế độ nối tiếp (bảng gợi ý công cụ Tường hiện "Room (auto-close)") và chip hàng rào
    const cont = tr('editor/src/lib/continuation.ts');
    expect(cont).toContain("room: 'Phòng (tự khép kín)'");
    expect(cont).not.toMatch(/'(Room \(auto-close\)|Single wall|Continuous|Single fence|Curved fence|Place once|Place multiple)'/);
    expect(tr('editor/src/components/ui/helpers/contextual-helper-panel.tsx')).not.toMatch(/'(Straight|Type): |Fence (type|continuation)/);
    expect(tr('editor/src/lib/paint-scope.ts')).not.toMatch(/`Whole |return '(All matching|Room)'|'This surface'/);
    expect(tr('editor/src/components/ui/helpers/contextual-helper-panel.tsx')).not.toMatch(/`Paint(:| scope:)/);
    expect(tr('nodes/src/block/contextual-help.ts')).not.toMatch(/'(Vertex|Edge|Face)'|Exit mesh editing/);
  });

  it('editor-hig A: Page Up/Page Down đổi tầng, bảng phím tắt có 2 dòng mới, nút nổi không co dưới 0,8', () => {
    const tr = (file) => applyTable(readFileSync(path.join(PACKAGES, file), 'utf8'), file, PASCAL_VI_TABLES[file]);
    const kb = tr('editor/src/hooks/use-keyboard.ts');
    expect(kb).toContain("e.key === 'PageUp' || (e.key === 'ArrowUp' && (e.metaKey || e.ctrlKey))");
    expect(kb).toContain("e.key === 'PageDown' || (e.key === 'ArrowDown' && (e.metaKey || e.ctrlKey))");
    const dlg = tr('editor/src/components/ui/sidebar/panels/settings-panel/keyboard-shortcuts-dialog.tsx');
    expect(dlg).toContain("{ keys: ['Page Up'], action: 'Chọn tầng trên của toà nhà đang mở' }");
    expect(dlg).toContain("{ keys: ['Page Down'], action: 'Chọn tầng dưới của toà nhà đang mở' }");
    expect(tr('editor/src/lib/floating-menu-scale.ts')).toContain('const MIN_MENU_SCALE = 0.8');
  });
});
