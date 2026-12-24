/**
 * APMAI-01 — trần phẳng của phòng áp mái dừng ở chỗ gặp dốc mái, chỉ để hiển thị (trần không có bản ghi riêng). Không cắt
 * thì từ dưới đường nhìn lên thấy mép trần trắng thò ra ngoài mái, và đèn trần treo ngoài trời rọi lên mặt ngói.
 */

import { clip, insideOf, undersideAt, yOn, type RoofPatch } from './roofUnderside';
import { interiorPointOf } from './sceneDressing';
import type { PascalLevelNode, PascalNode, PascalPoint2 } from './types';

/** Trần còn lại nhỏ hơn mức này (m²) thì bỏ hẳn. */
const MIN_CEILING_M2 = 0.3;
/** Phần cắt đi phải nằm gần trọn dưới dốc thấp hơn trần: một mái hiên thấp ở góc nhà không được xén trần cả nhà. */
const COVERED = 0.98;

const areaOf = (outline: readonly PascalPoint2[]): number =>
  Math.abs(outline.reduce((sum, [x, z], i) => sum + x * outline[(i + 1) % outline.length]![1] - outline[(i + 1) % outline.length]![0] * z, 0)) / 2;

/** Cắt trần của một tầng áp mái tại chỗ trên `nodes`; đèn rơi ra ngoài thì về giữa phần trần còn lại. */
export const trimAtticCeilings = (nodes: Record<string, PascalNode>, level: PascalLevelNode, patches: readonly RoofPatch[]): void => {
  const low = patches
    .map(({ plane, outline }) => ({ plane, outline: clip(outline, (p) => level.height - yOn(plane, p)) }))
    .filter(({ outline }) => outline.length >= 3);

  for (const id of level.children) {
    const ceiling = nodes[id];
    if (ceiling?.type !== 'ceiling' || ceiling.visible === false) continue;
    let polygon = ceiling.polygon;

    for (const { plane } of low) {
      const lost = clip(polygon, (p) => level.height - yOn(plane, p));
      if (areaOf(lost) < 1e-4) continue;
      const covered = low.reduce((sum, { outline }) => sum + areaOf(insideOf(outline).reduce<readonly PascalPoint2[]>((rest, side) => clip(rest, side), lost)), 0);
      if (covered >= COVERED * areaOf(lost)) polygon = clip(polygon, (p) => yOn(plane, p) - level.height);
    }
    if (polygon === ceiling.polygon) continue;
    const gone = areaOf(polygon) < MIN_CEILING_M2;
    nodes[id] = gone ? { ...ceiling, visible: false } : { ...ceiling, polygon };

    for (const childId of ceiling.children) {
      const light = nodes[childId];
      if (light?.type !== 'item') continue;
      if (gone) nodes[childId] = { ...light, visible: false };
      else if (undersideAt(patches, [light.position[0], light.position[2]]) < level.height) {
        const [x, z] = interiorPointOf(polygon);
        nodes[childId] = { ...light, position: [x, light.position[1], z] };
      }
    }
  }
};
