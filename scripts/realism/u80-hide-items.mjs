/**
 * QA-30: "Nội thất" bật/tắt ở menu Xem (`DisplayMenu`, viewer-toolbar.tsx). Ẩn mọi đồ vật trên khung 3D mà không sửa
 * cảnh: cờ `visible` của node lưu cùng dự án, còn đây là tuỳ chọn xem (`useSceneLayers`, nhớ trên máy).
 * Nhóm gốc của món nhận thêm điều kiện `showItemsU80`; món ẩn thì cũng không bấm trúng (three bỏ qua vật ẩn khi raycast).
 */
const FILE = 'nodes/src/item/renderer.tsx';

export const RULES = {
  [FILE]: [
    [
      "} from 'react'\nimport type { AnimationAction, AnimationClip, Group, Material, Mesh, Object3D } from 'three'\n",
      "} from 'react'\nimport type { AnimationAction, AnimationClip, Group, Material, Mesh, Object3D } from 'three'\n" +
        "import { useSceneLayers } from '@/pascal-page/upstream/lib/scene-layers'\n",
    ],
    [
      '  const content = (\n    <group position={node.position} ref={ref} rotation={node.rotation} visible={node.visible}>',
      '  const showItemsU80 = useSceneLayers((s) => s.showItems)\n' +
        '  const content = (\n    <group position={node.position} ref={ref} rotation={node.rotation} visible={node.visible && showItemsU80}>',
    ],
  ],
};
