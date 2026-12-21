/**
 * K19 — GLB đầy đủ như bản xem: `convertMaterial` (bộ xuất GLB của editor) đổi NodeMaterial sang
 * MeshStandardMaterial bằng `color` + ảnh, bỏ `colorNode` → sàn đã đổi tông (`tuneFloorFinish`) ra màu ảnh thô.
 * Vật liệu sàn có màu đích mang hệ số màu trong `userData`; `applyExportFloorTint` (`src/pascal-page/realism/exportTint.ts`)
 * ghi nó vào `color` của vật liệu xuất, ảnh vân giữ nguyên. Vật liệu khác không đổi.
 * Tệp tải về (`download` khác false) qua `compactGlb` (`src/pascal-page/glbCompact.ts`): gộp dữ liệu trùng, đánh chỉ số
 * đỉnh, normal 8 bit — căn 4 từ 150,9 MB còn 39,8 MB. Lượt không tải (nướng ánh sáng gửi máy chủ) giữ nguyên tệp.
 */
const GLB = 'editor/src/lib/glb-export.ts';
const MANAGER = 'editor/src/components/editor/export-manager.tsx';

export const RULES = {
  [GLB]: [
    [
      "import { cloneExportUserData } from './export-user-data'\n",
      "import { cloneExportUserData } from './export-user-data'\nimport { applyExportFloorTint } from '@pascal-realism/exportTint'\n",
    ],
    [
      '  if (glass) applyPortableGlass(target as THREE.MeshPhysicalMaterial, material)\n',
      '  applyExportFloorTint(target, material)\n  if (glass) applyPortableGlass(target as THREE.MeshPhysicalMaterial, material)\n',
    ],
  ],
  [MANAGER]: [
    [
      "import { useThree } from '@react-three/fiber'\n",
      "import { useThree } from '@react-three/fiber'\nimport { compactGlb } from '@/pascal-page/glbCompact'\n",
    ],
    [
      "          const blob = new Blob([buffer], { type: 'model/gltf-binary' })\n",
      "          const compacted =\n            options.download === false ? buffer : await compactGlb(buffer, (warning) => warnings.push(warning))\n          const blob = new Blob([compacted], { type: 'model/gltf-binary' })\n",
    ],
  ],
};
