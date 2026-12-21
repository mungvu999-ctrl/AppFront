/**
 * QA-31 (3D-12, XS-02): xem riêng tầng hầm thì mặt đất (tấm site, địa hình, đĩa chân trời, đĩa + đế studio) ở cao độ
 * ±0,00 che kín nó — chỉ thấy một khối phẳng, nhãn phòng hầm nổi trên mặt. Mặt đất nhường chỗ khi tầng đang xem nằm dưới
 * cốt 0 (`useBelowGradeView`, luật ở `src/pascal-page/upstream/lib/level-shown.ts`). Chạy SAU r10-studio (tên tệp):
 * neo tấm site và đế studio là chuỗi r10 đã viết lại.
 */
const SITE = 'nodes/src/site/renderer.tsx';

export const RULES = {
  [SITE]: [
    [
      "import { HORIZON_PLANE_Y, terrainFootprint } from './terrain-geometry'",
      "import { HORIZON_PLANE_Y, terrainFootprint } from './terrain-geometry'\n" +
        "import { useBelowGradeView } from '@/pascal-page/upstream/lib/use-below-grade-view'",
    ],
    ['  const terrainKey = terrainGridKey(terrainGrid)\n', '  const terrainKey = terrainGridKey(terrainGrid)\n  const belowGradeU81 = useBelowGradeView()\n'],
    ['{showSiteSurfaces && showTerrain && <TerrainRenderer', '{showSiteSurfaces && !belowGradeU81 && showTerrain && <TerrainRenderer'],
    ['{showSiteSurfaces && groundGeometry && !showTerrain && !studio && (', '{showSiteSurfaces && !belowGradeU81 && groundGeometry && !showTerrain && !studio && ('],
    ['{!immersiveXR && horizonGeometry && horizonMaterial && fadeBounds && (', '{!belowGradeU81 && !immersiveXR && horizonGeometry && horizonMaterial && fadeBounds && ('],
    ['{studio && !immersiveXR && horizonGeometry && studioShadow && fadeBounds && (', '{studio && !belowGradeU81 && !immersiveXR && horizonGeometry && studioShadow && fadeBounds && ('],
    ['{studioPlinth && studioPlinthMat && (', '{studioPlinth && studioPlinthMat && !belowGradeU81 && ('],
    ['{studio && showSiteSurfaces && groundGeometry && studioGroundMat && (', '{studio && !belowGradeU81 && showSiteSurfaces && groundGeometry && studioGroundMat && ('],
  ],
};
