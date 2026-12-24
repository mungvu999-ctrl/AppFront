/**
 * Mặt dưới của mái một tầng thành các mảng phẳng lồi trong hệ tầng (APMAI-01), đúng cách `roof-system.tsx` của Pascal dựng
 * mái: ở mép tường mặt dưới nằm ngang `wallHeight`. Dùng để cắt tường, trần và đặt mái cửa sổ ở tầng áp mái.
 */

import type { PascalNode, PascalNodeId, PascalPoint2, PascalRoofNode, PascalRoofSegmentNode, PascalVec3, PascalWallNode } from './types';

/** Mép thấp của mái nới ra ngoài (m) khi cắt: mặt ngoài tường đứng quá diềm một ít vẫn theo dốc mái. */
const EAVE_REACH_M = 0.3;
/** Đầu hồi nới ra ngoài (m), để hai mái gặp nhau ở góc nhà không chừa sợi tường nào. */
const END_REACH_M = 0.02;
/** Chồng mép giữa hai mảnh cắt kề nhau (m), để phép trừ khối không để lại màng mỏng. */
const LAP_M = 0.002;

/** Mặt mái có đủ số đo (`roof-segment.ts` của Pascal); dữ liệu cũ thiếu trường nào thì theo mặc định của lược đồ. */
export interface RoofSegment extends PascalRoofSegmentNode {
  readonly position: PascalVec3;
  readonly rotation: number;
  readonly roofType: string;
  readonly width: number;
  readonly depth: number;
  readonly wallHeight: number;
  readonly pitch: number;
  readonly wallThickness: number;
  readonly deckThickness: number;
  readonly shingleThickness: number;
  readonly overhang: number;
  readonly trim?: Readonly<Record<string, number>>;
  readonly gambrelLowerWidthRatio?: number;
  readonly gambrelLowerHeightRatio?: number;
  readonly mansardSteepWidthRatio?: number;
  readonly mansardSteepHeightRatio?: number;
}

/** Mặt phẳng `y = a·x + b·z + c`. */
export type Plane = readonly [number, number, number];

/** Một mảng phẳng của mặt dưới mái, đa giác lồi trong hệ tầng. */
export interface RoofPatch {
  readonly segment: RoofSegment;
  /** Mái → tầng: gốc và góc của mặt mái trong hệ tầng. */
  readonly origin: PascalVec3;
  readonly yaw: number;
  readonly plane: Plane;
  readonly outline: readonly PascalPoint2[];
}

export const yOn = ([a, b, c]: Plane, [x, z]: PascalPoint2): number => a * x + b * z + c;

/** Phần của đa giác lồi mà `f ≥ 0` (`f` tuyến tính). */
export const clip = (outline: readonly PascalPoint2[], f: (p: PascalPoint2) => number): PascalPoint2[] =>
  outline.flatMap((p, i) => {
    const q = outline[(i + 1) % outline.length]!;
    const [fp, fq] = [f(p), f(q)];
    const t = fp / (fp - fq);
    const cross: PascalPoint2[] = fp * fq < 0 ? [[p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]] : [];
    return fp >= 0 ? [p, ...cross] : cross;
  });

/** Khoảng cách có dấu (m) vào phía trong của từng cạnh đa giác lồi. */
export const insideOf = (outline: readonly PascalPoint2[]): ((p: PascalPoint2) => number)[] => {
  const turn = Math.sign(outline.reduce((sum, p, i) => sum + p[0] * outline[(i + 1) % outline.length]![1] - outline[(i + 1) % outline.length]![0] * p[1], 0));
  return outline.flatMap((p, i) => {
    const q = outline[(i + 1) % outline.length]!;
    const [dx, dz] = [q[0] - p[0], q[1] - p[1]];
    const length = Math.hypot(dx, dz);
    return length > 1e-6 ? [([x, z]: PascalPoint2) => (turn * (dx * (z - p[1]) - dz * (x - p[0]))) / length] : [];
  });
};

export const contains = (outline: readonly PascalPoint2[], p: PascalPoint2): boolean => insideOf(outline).every((side) => side(p) >= -1e-6);

/**
 * Các mặt phẳng dưới của mặt mái trong hệ của nó: mặt mái là phần thấp nhất của chúng. `null` = kiểu mái chưa cắt được.
 * shortcut: mái `dutch`, `conical` không phải khối lồi/phẳng nên không cắt tường; máy dựng không sinh hai kiểu này.
 */
const planesOf = (s: RoofSegment): Plane[] | null => {
  const [hw, hd, base, tan] = [s.width / 2, s.depth / 2, s.wallHeight, Math.tan((s.pitch * Math.PI) / 180)];
  const along = (slope: number, from: number): Plane[] => [[0, -slope, from + slope * hd], [0, slope, from + slope * hd]];
  const across = (slope: number, from: number): Plane[] => [[-slope, 0, from + slope * hw], [slope, 0, from + slope * hw]];
  /** Dốc trên của mái hai độ dốc, cao `rise`: từ chỗ gãy (cách mép `run`) tới nóc (cách mép `half`). */
  const upper = (run: number, half: number, rise: number): readonly [number, number] => {
    const slope = (rise - tan * run) / (half - run);
    return [slope, base + (tan - slope) * run];
  };

  switch (s.roofType) {
    // Pascal không để tấm mái bằng thấp hơn 5 cm trên đỉnh tường của nó (`getRoofSegmentBrushes`).
    case 'flat':
      return [[0, 0, Math.max(0.05, base)]];
    case 'shed':
      return [[0, -tan, base + tan * hd]];
    case 'gable':
      return along(tan, base);
    case 'hip':
      return [...along(tan, base), ...across(tan, base)];
    case 'gambrel': {
      const steep = s.gambrelLowerWidthRatio ?? 0.5;
      return [...along(tan, base), ...along(...upper(hd * (1 - steep), hd, (tan * hd * steep) / (s.gambrelLowerHeightRatio ?? 0.6)))];
    }
    case 'mansard': {
      const half = Math.min(hw, hd);
      const run = 2 * half * (s.mansardSteepWidthRatio ?? 0.15);
      const top = upper(run, half, (tan * run) / (s.mansardSteepHeightRatio ?? 0.7));
      return [...along(tan, base), ...across(tan, base), ...along(...top), ...across(...top)];
    }
    default:
      return null;
  }
};

/** Mặt mái trên mặt bằng của nó: hình chữ nhật cả diềm, nới ở mép thấp, trừ các góc và cạnh đã xén (`trim`). */
const outlineOf = (s: RoofSegment): PascalPoint2[] => {
  const [hw, hd, trim] = [s.width / 2, s.depth / 2, s.trim ?? {}];
  const deck = s.wallThickness / 2 + s.overhang * Math.cos((s.pitch * Math.PI) / 180);
  const eave = s.roofType === 'flat' ? deck : deck + EAVE_REACH_M;
  const end = ['hip', 'mansard'].includes(s.roofType) ? eave : deck + END_REACH_M;
  const back = s.roofType === 'shed' ? deck : eave;
  const cut = (key: string): number => trim[key] ?? 0;
  const [left, right] = [cut('left') > 0 ? cut('left') - hw : -hw - end, cut('right') > 0 ? hw - cut('right') : hw + end];
  const [top, bottom] = [cut('back') > 0 ? cut('back') - hd : -hd - back, cut('front') > 0 ? hd - cut('front') : hd + eave];
  let outline: PascalPoint2[] = [[left, top], [right, top], [right, bottom], [left, bottom]];

  for (const [sideX, sideZ, key] of [[-1, -1, 'backLeft'], [1, -1, 'backRight'], [-1, 1, 'frontLeft'], [1, 1, 'frontRight']] as const) {
    const [alongX, alongZ] = [cut(`${key}X`) || cut(key), cut(`${key}Z`) || cut(key)];
    if (!(alongX > 0 && alongZ > 0)) continue;
    const [cornerX, cornerZ] = [hw - cut(sideX < 0 ? 'left' : 'right'), hd - cut(sideZ < 0 ? 'back' : 'front')];
    outline = clip(outline, ([x, z]) => (cornerX - x * sideX) / alongX + (cornerZ - z * sideZ) / alongZ - 1);
  }
  return outline;
};

/** Mảng mặt dưới của mọi mái thuộc một tầng, chưa xét mái này che mái kia. */
export const rawPatchesOf = (nodes: Readonly<Record<string, PascalNode>>, levelId: PascalNodeId): RoofPatch[] =>
  Object.values(nodes).flatMap((node) => {
    if (node.type !== 'roof' || node.parentId !== levelId || node.visible === false) return [];
    const roof = node as PascalRoofNode & { readonly position?: PascalVec3; readonly rotation?: number };
    const [rx, ry, rz] = roof.position ?? [0, 0, 0];
    const turn = roof.rotation ?? 0;

    return roof.children.flatMap((id) => {
      const child = nodes[id];
      if (child?.type !== 'roof-segment' || child.visible === false) return [];
      const segment = { position: [0, 0, 0], rotation: 0, wallHeight: 0.5, wallThickness: 0.1, deckThickness: 0.1, shingleThickness: 0.05, overhang: 0.3, pitch: 40, ...child } as unknown as RoofSegment;
      const planes = planesOf(segment);
      if (planes === null || ![segment.width, segment.depth, segment.pitch].every((v) => v > 0)) return [];
      const [px, py, pz] = segment.position;
      const yaw = turn + segment.rotation;
      const origin: PascalVec3 = [rx + px * Math.cos(turn) + pz * Math.sin(turn), ry + py, rz - px * Math.sin(turn) + pz * Math.cos(turn)];
      const [cos, sin] = [Math.cos(yaw), Math.sin(yaw)];
      const area = outlineOf(segment);

      return planes.map((plane, i): RoofPatch => {
        const lowest = planes.reduce((rest, other, j) => (i === j ? rest : clip(rest, (p) => yOn(other, p) - yOn(plane, p) + LAP_M)), area);
        // (a, b) xoay như một véc-tơ mặt bằng; c dời theo gốc.
        const [a, b] = [plane[0] * cos + plane[1] * sin, -plane[0] * sin + plane[1] * cos];
        return {
          segment,
          origin,
          yaw,
          plane: [a, b, plane[2] + origin[1] - a * origin[0] - b * origin[2]],
          outline: lowest.map(([x, z]) => [origin[0] + x * cos + z * sin, origin[2] - x * sin + z * cos]),
        };
      }).filter((patch) => patch.outline.length >= 3);
    });
  });

/** Bỏ khỏi mỗi mảng phần bị mái khác trùm cao hơn: tường chui dưới mái thấp vẫn lên tới mái cao. */
export const highestOf = (patches: readonly RoofPatch[]): RoofPatch[] =>
  patches.flatMap((patch) =>
    patches.reduce<PascalPoint2[][]>((pieces, other) => {
      if (other.segment === patch.segment) return pieces;
      const above = (p: PascalPoint2): number => yOn(other.plane, p) - yOn(patch.plane, p) - 0.01;
      const covers = [...insideOf(other.outline), above];

      return pieces.flatMap((piece) => {
        let rest: PascalPoint2[] = piece;
        const kept: PascalPoint2[][] = [];
        for (const side of covers) {
          kept.push(clip(rest, (p) => LAP_M - side(p)));
          rest = clip(rest, side);
          if (rest.length < 3) return [piece];
        }
        return kept.filter((part) => part.length >= 3);
      });
    }, [[...patch.outline]]).map((outline) => ({ ...patch, outline })),
  );

/** Điểm mặt bằng cách đầu tường `along`, lệch `off` về phía mặt trước (m). */
export const onWall = (wall: PascalWallNode, along: number, off = 0): PascalPoint2 => {
  const [dx, dz] = [wall.end[0] - wall.start[0], wall.end[1] - wall.start[1]];
  const length = Math.hypot(dx, dz);
  return [wall.start[0] + (dx * along - dz * off) / length, wall.start[1] + (dz * along + dx * off) / length];
};

/** Mặt dưới mái ngay trên một điểm, `Infinity` khi điểm ấy không có mái. */
export const undersideAt = (patches: readonly RoofPatch[], p: PascalPoint2): number =>
  Math.min(Infinity, ...patches.filter((patch) => contains(patch.outline, p)).map((patch) => yOn(patch.plane, p)));
