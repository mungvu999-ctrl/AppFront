/**
 * Vá hành vi nhỏ lúc dựng (FE3D-FIX-004 U2), đi chung đường thay-chuỗi-có-neo của `pascal-vi.mjs`:
 * chuỗi gốc mất thì lượt dựng hỏng, như bảng dịch.
 *
 * L11: bấm lại biểu tượng rail đang mở làm thu gọn cả thanh bên. Giữ bảng mở; thu gọn vẫn có ở nút
 * thu gọn riêng của thanh bên.
 *
 * UX-R3 U37: người chỉ xem (`useScene.readOnly`, do trang bật qua acquireSceneReadOnlyLease) không đổi tên tầng
 * bằng nháy đúp. Core đã chặn ghi; đây chỉ ẩn lối vào.
 *
 * NO-1178: trang 3D không có lượt gọi nào tạo/xoá/đổi thứ tự tầng ở máy chủ, nên mọi nút của việc ấy bị gỡ, chỗ
 * của chúng dẫn sang màn Quản lý tầng (`openFloorManager`). Lượt nào vẫn lọt tới thì `usePascalEdits` từ chối.
 *
 * editor-hig A: Page Up/Page Down đổi tầng như Cmd/Ctrl+↑/↓ (cùng nhánh, cùng preventDefault; ô nhập
 * đã bị bỏ qua từ đầu bộ xử lý). Neo dòng phím tắt là chữ ĐÃ DỊCH: mergeTables chạy EDITOR_EXTRA_VI trước bảng này.
 * Nút nổi trên vật đang chọn không co dưới 0,8 (0,5 còn ~10 px khi thu nhỏ).
 */
const LEVELS = 'editor/src/components/ui/floating-level-selector.tsx';
const SITE_PANEL = 'editor/src/components/ui/sidebar/panels/site-panel/';
/** Chèn dòng nhập `openFloorManager` ngay sau dòng nhập `anchor` của tệp. */
const importFloorManager = (anchor) => [anchor, `${anchor}import { openFloorManager } from '@/pascal-page/openFloorManager'\n`];

/** Thân lệnh 'Add Level' và cả lệnh 'Delete Level' của bảng lệnh (NO-1178), đúng từng byte sau bảng dịch. */
const ADD_LEVEL_RUN = `        execute: () =>
          run(() => {
            const { nodes } = useScene.getState()
            const building = Object.values(nodes).find((n) => n.type === 'building')
            if (!building) return
            const levelCount = building.children.filter(
              (childId) => nodes[childId as keyof typeof nodes]?.type === 'level',
            ).length
            const newLevel = LevelNode.parse({
              level: levelCount,
              height: DEFAULT_LEVEL_HEIGHT,
              children: [],
              parentId: building.id,
            })
            useScene.getState().createNode(newLevel, building.id)
            useViewer.getState().setSelection({ levelId: newLevel.id })
          }),
`;
const DELETE_LEVEL_COMMAND = `      {
        id: 'editor.level.delete',
        label: 'Delete Level',
        group: 'Tầng',
        icon: <Trash2 className="h-4 w-4" />,
        keywords: ['level', 'floor', 'delete', 'remove'],
        when: () => {
          const levelId = useViewer.getState().selection.levelId
          if (!levelId) return false
          const node = useScene.getState().nodes[levelId as AnyNodeId] as LevelNode
          return node?.type === 'level' && node.level !== 0
        },
        execute: () =>
          run(() => {
            const activeLevelId = useViewer.getState().selection.levelId
            if (!activeLevelId) return
            deleteLevelWithFallbackSelection(activeLevelId as AnyNodeId)
          }),
      },
`;

export const BEHAVIOUR_PATCHES = {
  [LEVELS]: [
    // LevelRow: đọc cờ chỉ xem (neo là dòng ngay sau updateNode của LevelRow, không trùng LevelInlineRename).
    [
      '  const updateNode = useScene((s) => s.updateNode)\n  const { isImperial,',
      '  const updateNode = useScene((s) => s.updateNode)\n  const readOnly = useScene((s) => s.readOnly)\n  const { isImperial,',
    ],
    ["              isDragging && 'cursor-grabbing opacity-100',\n", "              isDragging && 'cursor-grabbing opacity-100',\n              'hidden',\n"],
    [
      '              e.stopPropagation()\n              setIsEditing(true)\n',
      '              e.stopPropagation()\n              if (!readOnly) setIsEditing(true)\n',
    ],
    // NO-1178: không kéo đổi thứ tự, không nút + trên/dưới/giữa; menu tầng chỉ còn "Quản lý tầng" và dán.
    ['  } = useSortable({ id: level.id })', '  } = useSortable({ id: level.id, disabled: true })'],
    ['          {!draggingLevelId && (\n', '          {false && (\n'],
    ['{showGapBelow && !draggingLevelId && (', '{false && ('],
    importFloorManager("import { deleteLevelWithFallbackSelection } from '../../lib/level-selection'\n"),
    ['                  e.stopPropagation()\n                  onDuplicate()\n', '                  e.stopPropagation()\n                  openFloorManager()\n'],
    ['  GripVertical,\n', '  GripVertical,\n  Layers,\n'],
    ['<Copy className="h-3 w-3" />\n                Quản lý tầng', '<Layers className="h-3 w-3" />\n                Quản lý tầng'],
    [
      '                onClick={(e) => {\n                  e.stopPropagation()\n                  setDuplicateDialogOpen(true)\n',
      '                hidden\n                onClick={(e) => {\n                  e.stopPropagation()\n                  setDuplicateDialogOpen(true)\n',
    ],
    ['                disabled={!canDeleteLevel}\n', '                disabled={!canDeleteLevel}\n                hidden\n'],
  ],
  // NO-1178: ở lại vị trí hiện tại khi tầng trên cùng chưa có tầng kế — vendor tự tạo tầng mới cho đầu trên cầu thang.
  'editor/src/components/tools/stair/stair-tool.tsx': [['createMissing: true,', 'createMissing: false,']],
  [`${SITE_PANEL}index.tsx`]: [
    importFloorManager("import { deleteLevelWithFallbackSelection } from './../../../../../lib/level-selection'\n"),
    ['onClick={handleAddLevel}', 'onClick={openFloorManager}'],
    ['onClick={() => handleDuplicateLevel()}', 'onClick={openFloorManager}'],
    ['  Plus,\n', '  Layers,\n  Plus,\n'],
    ['<Copy className="h-3.5 w-3.5" />\n              Quản lý tầng', '<Layers className="h-3.5 w-3.5" />\n              Quản lý tầng'],
    [
      '<Plus className="h-3.5 w-3.5" />\n          </div>\n          <span className="truncate">Quản lý tầng',
      '<Layers className="h-3.5 w-3.5" />\n          </div>\n          <span className="truncate">Quản lý tầng',
    ],
    ['              onClick={() => setDuplicateDialogOpen(true)}\n', '              hidden\n              onClick={() => setDuplicateDialogOpen(true)}\n'],
    ['              disabled={!canDeleteLevel}\n', '              disabled={!canDeleteLevel}\n              hidden\n'],
  ],
  [`${SITE_PANEL}building-tree-node.tsx`]: [
    ['import { Building2, Plus } from', 'import { Building2, Layers } from'],
    ['<Plus className="h-3 w-3" />', '<Layers className="h-3 w-3" />'],
    importFloorManager("import { TreeNodeActions } from './tree-node-actions'\n"),
    ['onClick={handleAddLevel}', 'onClick={(e) => {\n                  e.stopPropagation()\n                  openFloorManager()\n                }}'],
  ],
  'editor/src/components/ui/command-palette/editor-commands.tsx': [
    importFloorManager("import { deleteLevelWithFallbackSelection } from '../../../lib/level-selection'\n"),
    [
      "label: 'Quản lý tầng',\n        group: 'Tầng',\n        icon: <Plus ",
      "label: 'Quản lý tầng',\n        group: 'Tầng',\n        icon: <Layers ",
    ],
    [ADD_LEVEL_RUN, '        execute: () => run(openFloorManager),\n'],
    [DELETE_LEVEL_COMMAND, ''],
  ],
  // Mục Tầng trong bảng cài đặt: người chỉ xem không thấy hàng nút (U37); người sửa còn đúng nút "Quản lý tầng".
  'editor/src/components/ui/sidebar/panels/settings-panel/index.tsx': [
    [
      '  const createNode = useScene((state) => state.createNode)\n',
      '  const createNode = useScene((state) => state.createNode)\n  const readOnly = useScene((state) => state.readOnly)\n',
    ],
    ['      <div className="grid grid-cols-2 gap-2">\n', "      <div className={readOnly ? 'hidden' : 'grid grid-cols-2 gap-2'}>\n"],
    importFloorManager("import { deleteLevelWithFallbackSelection } from './../../../../../lib/level-selection'\n"),
    ['onClick={addFloor}', 'onClick={openFloorManager}'],
    ['          <ArrowUp className="size-3.5" />\n', '          <Layers className="size-3.5" />\n'],
    ['          onClick={addBasement}\n', '          hidden\n          onClick={addBasement}\n'],
    ['                  disabled={!canDelete}\n', '                  disabled={!canDelete}\n                  hidden\n'],
    // "Xoá hết và làm lại" xoá mọi tầng: cùng luật. Neo là chữ đã dịch (`editor.mjs` chạy trước).
    [
      '        <SettingsSection\n          description="Xoá mọi phần khỏi cảnh này. Không thể hoàn tác."',
      '        {false && (<SettingsSection\n          description="Xoá mọi phần khỏi cảnh này. Không thể hoàn tác."',
    ],
    [
      '              Xoá hết và làm lại\n            </Button>\n          </div>\n        </SettingsSection>\n',
      '              Xoá hết và làm lại\n            </Button>\n          </div>\n        </SettingsSection>)}\n',
    ],
  ],
  'editor/src/components/editor/editor-layout-v2.tsx': [
    [
      '      if (id === activePanel) {\n        setIsCollapsed(true)\n        return\n      }\n',
      '      if (id === activePanel) return\n',
    ],
    // Không thanh trên (kiểu Figma): cụm trái của thanh trên canvas (về dự án, bước, thu gọn — main.tsx) thành
    // đầu bảng trái; bảng thu gọn thì nổi cạnh rail (vị trí ở pascal-chrome.css: Tailwind không quét scripts/, lớp
    // chỉ có ở đây như left-full/ml-3 không được sinh — đầu bảng từng rơi về x=0, đè rail). Cụm phải giữ chỗ cũ, giờ là bảng Xem (viewer-toolbar.tsx).
    [
      '  sidebarOverlay,\n}: {\n  tabs: SidebarTab[]\n  renderTabContent: (tabId: string) => ReactNode\n  sidebarOverlay?: ReactNode\n}) {',
      '  sidebarOverlay,\n  header,\n}: {\n  tabs: SidebarTab[]\n  renderTabContent: (tabId: string) => ReactNode\n  sidebarOverlay?: ReactNode\n  header?: ReactNode\n}) {',
    ],
    [
      '        tabs={tabs}\n      />\n      {!isCollapsed',
      '        tabs={tabs}\n      />\n      {isCollapsed && header && (\n        <div className="absolute top-3 flex flex-col items-start gap-2" data-appfront-panel-head="floating">{header}</div>\n      )}\n      {!isCollapsed',
    ],
    [
      '          <div className="relative flex flex-1 flex-col overflow-hidden">\n            {renderTabContent(activePanel)}',
      '          {header && (\n            <div className="flex shrink-0 flex-col gap-2 border-b border-[var(--pa-border)] p-3" data-appfront-panel-head="docked">{header}</div>\n          )}\n          <div className="relative flex flex-1 flex-col overflow-hidden">\n            {renderTabContent(activePanel)}',
    ],
    ['            tabs={sidebarTabs}\n          />', '            tabs={sidebarTabs}\n            header={viewerToolbarLeft}\n          />'],
    ['          toolbarLeft={isCaptureMode ? undefined : viewerToolbarLeft}\n', ''],
  ],
  'editor/src/hooks/use-keyboard.ts': [
    [
      "} else if (e.key === 'ArrowUp' && (e.metaKey || e.ctrlKey)) {",
      "} else if (e.key === 'PageUp' || (e.key === 'ArrowUp' && (e.metaKey || e.ctrlKey))) {",
    ],
    [
      "} else if (e.key === 'ArrowDown' && (e.metaKey || e.ctrlKey)) {",
      "} else if (e.key === 'PageDown' || (e.key === 'ArrowDown' && (e.metaKey || e.ctrlKey))) {",
    ],
  ],
  'editor/src/components/ui/sidebar/panels/settings-panel/keyboard-shortcuts-dialog.tsx': [
    [
      "      { keys: ['Cmd/Ctrl', 'B'], action: 'Ẩn/hiện thanh bên' },\n",
      "      { keys: ['Page Up'], action: 'Chọn tầng trên của toà nhà đang mở' },\n      { keys: ['Page Down'], action: 'Chọn tầng dưới của toà nhà đang mở' },\n      { keys: ['Cmd/Ctrl', 'B'], action: 'Ẩn/hiện thanh bên' },\n",
    ],
  ],
  'editor/src/lib/floating-menu-scale.ts': [['const MIN_MENU_SCALE = 0.5\n', 'const MIN_MENU_SCALE = 0.8\n']],
};
