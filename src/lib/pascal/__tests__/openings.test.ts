/**
 * Cửa đi, cửa sổ, ô trống sang Pascal (T11): mỗi swing của AppFront ra đúng bộ
 * trường Pascal đọc để dựng cánh — khai đủ, không dựa vào mặc định lược đồ.
 */

import { describe, expect, it } from 'vitest';

import { SpatialGraphDocumentSchema } from '@/api/schemas/spatialGraph';
import { outlineContains } from '@/domain/rooms/area';
import type { Opening, Room, SwingDirection, Wall } from '@/domain/spatial/types';
import { toPointMm } from '@/lib/commands/business/shared';

import { fixtureF2 } from '../__fixtures__';
import { toPascalId } from '../ids';
import { swingDirectionOf } from '../swingDirection';
import { toPascalScene } from '../toPascal';
import { toSpatialGraph } from '../toSpatial';
import type { PascalNode, PascalScene } from '../types';

const graph = SpatialGraphDocumentSchema.parse(fixtureF2().doc).graph;
const { nodes } = toPascalScene(graph).scene;

const pick = (node: unknown, keys: readonly string[]) =>
  Object.fromEntries(keys.map((key) => [key, (node as Record<string, unknown>)[key]]));

// `swingDirection` theo hình học phòng hai bên — xem khối "chiều mở cánh" bên dưới.
const DOOR_KEYS = ['openingKind', 'doorType', 'leafCount', 'hingesSide', 'swingAngle', 'operationState'];
const WINDOW_KEYS = ['openingKind', 'windowType', 'casementStyle', 'hingesSide'];

// Hé 30° (bench-3d r3): cánh chìa vào phòng ≤ nửa bề rộng cửa, không thành tấm đứng chéo giữa phòng khi cắt tường 1 m.
const DOOR_SWING_ANGLE = Math.PI / 6;
const hinged = { openingKind: 'door', doorType: 'hinged', leafCount: 1, hingesSide: 'left', swingAngle: DOOR_SWING_ANGLE, operationState: 0 };
const DOOR: Record<SwingDirection, object> = {
  left: hinged,
  right: { ...hinged, hingesSide: 'right' },
  // Pascal chỉ vẽ hai cánh khi `doorType` là `double`/`french` (`door-system.tsx`).
  double: { ...hinged, doorType: 'double', leafCount: 2 },
  sliding: { ...hinged, doorType: 'sliding', swingAngle: 0, operationState: 0.5 },
  fixed: { ...hinged, openingKind: 'opening', swingAngle: 0 },
};
const fixedWindow = { openingKind: 'window', windowType: 'fixed', casementStyle: 'single', hingesSide: 'left' };
const WINDOW: Record<SwingDirection, object> = {
  left: { ...fixedWindow, windowType: 'casement' },
  right: { ...fixedWindow, windowType: 'casement', hingesSide: 'right' },
  double: { ...fixedWindow, windowType: 'casement', casementStyle: 'french' },
  sliding: { ...fixedWindow, windowType: 'sliding' },
  fixed: fixedWindow,
};

describe('ô mở → Pascal (T11)', () => {
  it('F2 phủ đủ 5 swing cho cả cửa đi và cửa sổ', () => {
    for (const kind of ['door', 'window'] as const) {
      const swings = new Set(graph.openings.filter((o) => o.kind === kind).map((o) => o.swing));
      expect(swings, kind).toEqual(new Set(['left', 'right', 'double', 'sliding', 'fixed']));
    }
  });

  it.each(graph.openings.map((o) => [o.kind, o.swing, o] as const))('%s %s → đúng bộ trường', (kind, swing, opening) => {
    const node = nodes[toPascalId(kind, opening.id)];
    expect(node?.type).toBe(kind);
    expect(pick(node, kind === 'door' ? DOOR_KEYS : WINDOW_KEYS)).toEqual(kind === 'door' ? DOOR[swing] : WINDOW[swing]);
    if (kind === 'window') expect((node as { slots?: unknown }).slots).toEqual({ frame: 'library:preset-white', glass: 'scene:mat_appfront_glass' });
    // Cửa đi: cánh gỗ, khuôn trắng — không để Pascal lấy `preset-softwhite` trùng màu tường.
    if (kind === 'door') expect((node as { slots?: unknown }).slots).toEqual({ panel: 'library:wood-woodfine1', frame: 'library:preset-white', hardware: 'library:metal-brass' });
  });

  it('cánh bản lề chỉ hé: chìa vào phòng ≤ nửa bề rộng cửa, vẫn khác 0 để đọc ra là cửa', () => {
    const doors = graph.openings.filter((o) => o.kind === 'door' && (o.swing === 'left' || o.swing === 'right' || o.swing === 'double'));
    expect(doors.length).toBeGreaterThan(0);
    for (const door of doors) {
      const angle = (nodes[toPascalId('door', door.id)] as { swingAngle?: number }).swingAngle ?? 0;
      expect(angle).toBeGreaterThan(0);
      expect(Math.sin(angle)).toBeLessThanOrEqual(0.5 + 1e-9);
    }
  });
});

describe('chiều mở cánh theo phòng hai bên (V5 D7)', () => {
  // Tường ngang y = 0 từ (0,0) tới (4000,0): pháp tuyến trái (+z cục bộ Pascal) là +y.
  const wall = { id: 'W', levelId: 'L', thicknessMm: 200, centreline: { start: { x: 0, y: 0 }, end: { x: 4000, y: 0 } } } as unknown as Wall;
  const door = { offsetMm: 1500, widthMm: 900 } as unknown as Opening;
  const box = (id: string, y0: number, y1: number, usage: string, areaM2: number) =>
    ({ id, levelId: 'L', usage, areaM2, outline: [{ x: 0, y: y0 }, { x: 4000, y: y0 }, { x: 4000, y: y1 }, { x: 0, y: y1 }] }) as unknown as Room;
  const north = (usage: string, area: number) => box('N', 0, 4000, usage, area); // +y
  const south = (usage: string, area: number) => box('S', -4000, 0, usage, area); // −y

  it('tường bao: mở vào nhà, bên nào có phòng thì bên ấy', () => {
    expect(swingDirectionOf(door, wall, [north('bedroom', 16)])).toBe('inward');
    expect(swingDirectionOf(door, wall, [south('bedroom', 16)])).toBe('outward');
  });

  it('cửa trong: mở vào phòng không phải hành lang', () => {
    expect(swingDirectionOf(door, wall, [north('corridor', 8), south('bedroom', 16)])).toBe('outward');
    expect(swingDirectionOf(door, wall, [north('bedroom', 16), south('corridor', 8)])).toBe('inward');
  });

  it('cửa trong giữa hai phòng thường: mở vào phòng nhỏ hơn', () => {
    expect(swingDirectionOf(door, wall, [north('bedroom', 16), south('bathroom', 4)])).toBe('outward');
    expect(swingDirectionOf(door, wall, [north('bathroom', 4), south('bedroom', 16)])).toBe('inward');
  });

  it('sân decking tính là ngoài nhà: cửa mở vào phòng trong', () => {
    const deck = (r: Room) => ({ ...r, finish: 'decking' }) as Room;
    expect(swingDirectionOf(door, wall, [north('bedroom', 16), deck(south('other', 4))])).toBe('inward');
    expect(swingDirectionOf(door, wall, [deck(north('other', 4)), south('bedroom', 16)])).toBe('outward');
  });

  it('phòng tầng khác hoặc không có phòng → giữ inward', () => {
    expect(swingDirectionOf(door, wall, [])).toBe('inward');
    expect(swingDirectionOf(door, wall, [{ ...south('bedroom', 16), levelId: 'L-2' } as unknown as Room])).toBe('inward');
  });
});

describe('mặt trong/ngoài của tường (cutaway + sơn ngoài đúng mặt)', () => {
  // Đối chiếu bằng hàm chứa-điểm của domain, độc lập với `insideOutline` của toPascal.
  const insideRoom = (wall: Wall, sign: number): boolean => {
    const { start, end } = wall.centreline;
    const len = Math.hypot(end.x - start.x, end.y - start.y);
    const reach = (wall.thicknessMm / 2 + 80) * sign;
    const p = {
      x: (start.x + end.x) / 2 - ((end.y - start.y) / len) * reach,
      y: (start.y + end.y) / 2 + ((end.x - start.x) / len) * reach,
    };
    return graph.rooms.some(
      (r) => r.levelId === wall.levelId && r.finish !== 'decking' && outlineContains(r.outline.map(toPointMm), toPointMm(p)),
    );
  };

  it('tường bao: phía có phòng là interior, phía kia exterior; vách giữa hai phòng để trống', () => {
    let sided = 0;
    for (const wall of graph.walls) {
      const node = nodes[toPascalId('wall', wall.id)] as { frontSide?: string; backSide?: string } | undefined;
      if (node === undefined) continue;
      const front = insideRoom(wall, 1);
      const back = insideRoom(wall, -1);
      if (front === back) {
        expect(node.frontSide, wall.id).toBeUndefined();
        expect(node.backSide, wall.id).toBeUndefined();
        continue;
      }
      sided++;
      expect([node.frontSide, node.backSide], wall.id).toEqual(front ? ['interior', 'exterior'] : ['exterior', 'interior']);
    }
    expect(sided).toBeGreaterThan(0);
  });
});

describe('H4 — kiểu cửa Pascal về Opening (khứ hồi)', () => {
  const scene = toPascalScene(graph).scene;
  const back = (of: PascalScene) => new Map(toSpatialGraph(of).graph.openings.map((o) => [o.id, o]));
  const door = graph.openings.find((o) => o.kind === 'door' && o.swing === 'left') as Opening;
  const win = graph.openings.find((o) => o.kind === 'window' && o.swing === 'fixed') as Opening;
  const edited = (opening: Opening, patch: Record<string, unknown>): Opening | undefined => {
    const id = toPascalId(opening.kind, opening.id);
    const node = { ...scene.nodes[id], ...patch } as PascalNode;

    return back({ ...scene, nodes: { ...scene.nodes, [id]: node } }).get(opening.id);
  };

  it('không sửa gì: mọi ô mở về đúng như bản vẽ (không sinh lệnh từ hư không)', () => {
    const openings = back(scene);

    for (const opening of graph.openings) {
      expect(pick(openings.get(opening.id), ['swing', 'doorStyle', 'reversed'])).toEqual({
        swing: opening.swing,
        doorStyle: undefined,
        reversed: undefined,
      });
    }
  });

  it.each([
    [{ doorType: 'hinged', leafCount: 1, hingesSide: 'right' }, { swing: 'right' }],
    [{ doorType: 'double', leafCount: 2 }, { swing: 'double' }],
    [{ doorType: 'french', leafCount: 2 }, { swing: 'double' }],
    [{ doorType: 'sliding', leafCount: 2 }, { swing: 'sliding' }],
    [{ doorType: 'sliding', slideDirection: 'right' }, { swing: 'sliding', reversed: true }],
    [{ doorType: 'pocket', leafCount: 1 }, { swing: 'sliding', doorStyle: 'pocket' }],
    [{ doorType: 'folding', leafCount: 4 }, { swing: 'sliding', doorStyle: 'folding' }],
    [{ openingKind: 'opening' }, { swing: 'fixed' }],
    [{ doorType: 'garage-rollup' }, { swing: 'left' }],
  ])('cửa đi %j → %j', (patch, expected) => {
    expect(pick(edited(door, patch), ['swing', 'doorStyle', 'reversed'])).toEqual({
      doorStyle: undefined,
      reversed: undefined,
      ...expected,
    });
  });

  it('đổi hướng mở cánh bản lề → reversed; đảo lại → vắng', () => {
    const node = scene.nodes[toPascalId('door', door.id)] as { swingDirection?: string };
    const flipped = node.swingDirection === 'inward' ? 'outward' : 'inward';

    expect(edited(door, { swingDirection: flipped })?.reversed).toBe(true);
    expect(edited(door, { swingDirection: node.swingDirection })).not.toHaveProperty('reversed');
  });

  it('lưu rồi mở lại: lùa âm tường đảo hướng, cánh đôi đảo hướng ra đúng trường Pascal', () => {
    const saved = {
      ...graph,
      openings: graph.openings.map((o) =>
        o.id === door.id ? { ...o, swing: 'sliding' as const, doorStyle: 'pocket' as const, reversed: true } : o,
      ),
    };
    const node = toPascalScene(saved).scene.nodes[toPascalId('door', door.id)];

    expect(pick(node, ['doorType', 'slideDirection'])).toEqual({ doorType: 'pocket', slideDirection: 'right' });
    expect(back(toPascalScene(saved).scene).get(door.id)).toMatchObject({ swing: 'sliding', doorStyle: 'pocket', reversed: true });
  });

  it.each([
    [{ windowType: 'sliding' }, 'sliding'],
    [{ windowType: 'casement', casementStyle: 'single', hingesSide: 'right' }, 'right'],
    [{ windowType: 'casement', casementStyle: 'french' }, 'double'],
    [{ windowType: 'awning' }, 'fixed'],
  ])('cửa sổ %j → swing %s', (patch, swing) => {
    expect(edited(win, patch)?.swing).toBe(swing);
  });
});
