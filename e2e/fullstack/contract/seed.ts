/**
 * Layer fixtures of the contract suite on top of `qa/tests/support/layerSeed.ts` (`createQcProject` + `writeLayer`,
 * #35 through the FE zod schema). `qcLayer` gives one 8 × 6 m floor: 8 outer load-bearing segments (4 of 4000 mm, 4 of
 * 3000 mm), two 6000 mm partitions, a door on the left outer wall, a window on the right, rooms 'Bếp' and 'PHONG NGU 2',
 * one table. Variants below add exactly what a scenario needs.
 *
 * "Approved floor" = AppBack `level_reviewed`: ≥ 1 wall, every layer entity `reviewed`, scale not provisional. A qc floor
 * has no drawing and, unless `scale: true`, no scale: the FE then reads its scale as missing ('Đặt tỷ lệ trước…'), locks
 * every wall edit and shows '(tỷ lệ tạm)' on export (heal HEAL-004). `scale: true` writes a confirmed scale as the scale
 * screen does (#35 `scaleMillimetresPerPixel`, `scaleEvidence: 'measured'`, plan section 5).
 */
import { randomUUID } from 'node:crypto';

import { expect } from '@playwright/test';

import {
  createQcProject,
  layerPathOf,
  qcLayer,
  writeLayer,
  type LayerApi,
  type SeededFloor,
} from '../../../qa/tests/support/layerSeed';
import type { Projects } from './fixtures';

export type Json = Record<string, unknown>;
type Entity = Json & { id: string };

const KEYS = ['walls', 'openings', 'rooms', 'furniture'] as const;
const sid = (letter: 'W' | 'D' | 'R' | 'F'): string =>
  `${letter}-${randomUUID().replace(/-/gu, '').toUpperCase().slice(0, 20)}`;

/**
 * Every wall / opening / room / furniture item marked reviewed by a person (A5: only `source: 'human'` may be reviewed).
 * A room's `clearAreaM2` is dropped: AppBack adds it on read only and #35 rejects it with 422, as the app's own save
 * knows (`src/lib/autosave/spatialLayerSave.ts` withSendableName) — callers pass an N16 layer read back (HEAL: MAIN-001).
 */
export function approveAll(layer: Json): Json {
  const out: Json = { ...layer };
  for (const key of KEYS) {
    out[key] = ((layer[key] as Entity[] | undefined) ?? []).map(({ clearAreaM2, ...entity }) => {
      void clearAreaM2;
      return { ...entity, reviewed: true, source: 'human', confidence: 1 };
    });
  }
  return out;
}

export const wallsOf = (layer: Json): Entity[] => (layer.walls as Entity[] | undefined) ?? [];

/**
 * Adds `count` doors to the bottom outer wall `walls[0]` (0,0)→(4000,0): a load-bearing outer wall longer than 3 m.
 * Returns the layer and that wall's id.
 */
export function withOuterWallDoors(layer: Json, count: number): { layer: Json; wallId: string } {
  const walls = wallsOf(layer);
  const target = walls[0]!;
  const doors = Array.from({ length: count }, (_, index) => ({
    confidence: 0.9,
    reviewed: false,
    source: 'ai',
    heightMm: 2100,
    id: sid('D'),
    kind: 'door',
    offsetMm: 600 + index * 1500,
    sillHeightMm: 0,
    swing: 'left',
    wallId: target.id,
    widthMm: 900,
  }));
  return {
    wallId: target.id,
    layer: {
      ...layer,
      walls: walls.map((wall) =>
        wall.id === target.id
          ? {
              ...wall,
              openingIds: [...((wall.openingIds as string[]) ?? []), ...doors.map((d) => d.id)],
            }
          : wall,
      ),
      openings: [...((layer.openings as Entity[]) ?? []), ...doors],
    },
  };
}

/** Adds an interior 200 mm partition of 2000 mm (shorter than 3 m, so deleting it asks nothing). Returns its id. */
export function withShortInteriorWall(
  layer: Json,
  levelId: string,
): { layer: Json; wallId: string } {
  const id = sid('W');
  const wall = {
    confidence: 0.9,
    reviewed: false,
    source: 'ai',
    centreline: { start: { x: 4000, y: 2000 }, end: { x: 4000, y: 4000 } },
    heightMm: 3_000,
    id,
    kind: 'partition',
    levelId,
    openingIds: [],
    thicknessMm: 200,
  };
  return { wallId: id, layer: { ...layer, walls: [...wallsOf(layer), wall] } };
}

/**
 * A rule-clean 8 × 6 m floor for "no open rule findings" preconditions (`qcLayer` itself trips five default rules:
 * dangling partitions, open room outlines, a room without entry or window). Same outer rectangle as `qcLayer` (split at
 * the mid-points, kind 'envelope' so its windows face outside), one 200 mm partition along y = 3000 joining the outer
 * split points, rooms 'Bếp' (bottom) and 'PHONG NGU 2' (top), each with a door and a window on an outer wall, one table
 * in the kitchen. Checked offline with `runRules` (src/domain/rules/runner.ts): 0 violations (heal 2026-12-01).
 */
export function cleanLayer(levelId: string): Json {
  const wall = (from: [number, number], to: [number, number], extra: Json = {}): Entity => ({
    confidence: 0.9,
    reviewed: false,
    source: 'ai',
    centreline: { start: { x: from[0], y: from[1] }, end: { x: to[0], y: to[1] } },
    heightMm: 3_000,
    id: sid('W'),
    kind: 'envelope',
    levelId,
    openingIds: [],
    thicknessMm: 220,
    ...extra,
  });
  const opening = (wallId: string, kind: 'door' | 'window', offsetMm: number): Entity => ({
    confidence: 0.9,
    reviewed: false,
    source: 'ai',
    heightMm: kind === 'door' ? 2100 : 1200,
    id: sid('D'),
    kind,
    offsetMm,
    sillHeightMm: kind === 'door' ? 0 : 900,
    swing: kind === 'door' ? 'left' : 'fixed',
    wallId,
    widthMm: kind === 'door' ? 900 : 1200,
  });
  const walls = [
    wall([0, 0], [4000, 0]),
    wall([4000, 0], [8000, 0]),
    wall([0, 6000], [4000, 6000]),
    wall([4000, 6000], [8000, 6000]),
    wall([0, 0], [0, 3000]),
    wall([0, 3000], [0, 6000]),
    wall([8000, 0], [8000, 3000]),
    wall([8000, 3000], [8000, 6000]),
    wall([0, 3000], [8000, 3000], { kind: 'partition', thicknessMm: 200 }),
  ];
  const openings = [
    opening(walls[4]!.id, 'door', 1000),
    opening(walls[6]!.id, 'window', 1000),
    opening(walls[5]!.id, 'door', 1000),
    opening(walls[3]!.id, 'window', 1500),
  ];
  const withOpenings = walls.map((item) => ({
    ...item,
    openingIds: openings.filter((o) => o.wallId === item.id).map((o) => o.id),
  }));
  const room = (name: string, usage: string, y0: number, y1: number): Entity => ({
    confidence: 0.9,
    reviewed: false,
    source: 'ai',
    areaM2: 24,
    id: sid('R'),
    levelId,
    name,
    outline: [
      { x: 0, y: y0 },
      { x: 8000, y: y0 },
      { x: 8000, y: y1 },
      { x: 0, y: y1 },
    ],
    usage,
    wallIds: [],
  });
  const kitchen = room('Bếp', 'kitchen', 0, 3000);
  return {
    walls: withOpenings,
    openings,
    rooms: [kitchen, room('PHONG NGU 2', 'bedroom', 3000, 6000)],
    furniture: [
      {
        confidence: 0.9,
        reviewed: false,
        source: 'ai',
        boundingBox: { min: { x: 1600, y: 700 }, max: { x: 2400, y: 1300 } },
        centre: { x: 2000, y: 1000 },
        id: sid('F'),
        kind: 'table',
        levelId,
        roomId: kitchen.id,
        rotationDeg: 0,
      },
    ],
  };
}

export interface QcProjectOptions {
  /** Floor names (default one floor 'Tầng 1'). */
  readonly floors?: readonly string[];
  /** How many of the first floors carry a layer (default 1). */
  readonly layered?: number;
  /** Rewrites the layer of each layered floor after the qc layer is in (e.g. `approveAll`, a variant above). */
  readonly layer?: (layer: Json, levelId: string, floorIndex: number) => Json;
  /** Layered floors also get a person-confirmed scale (default false: no scale, as the qc helper leaves it). */
  readonly scale?: boolean;
}

/** 1 mm per drawing pixel: the qc geometry is already in mm, so no length changes. */
const SEED_SCALE_MM_PER_PX = 1;

/** Confirms the floor's scale through #35, the write the scale screen sends (`scaleCalibrationGateway`). */
async function confirmScale(layerApi: LayerApi, projectId: string, floorId: string): Promise<void> {
  const path = layerPathOf(projectId, floorId);
  const read = await layerApi.request.get(path, { headers: layerApi.headers });
  expect(read.status(), `setup: GET ${path}`).toBe(200);
  const { revision } = (await read.json()) as { revision: number };
  const put = await layerApi.request.put(path, {
    headers: layerApi.headers,
    data: {
      baseVersion: revision,
      body: { scaleMillimetresPerPixel: SEED_SCALE_MM_PER_PX, scaleEvidence: 'measured' },
    },
  });
  expect(put.status(), `setup: PUT ${path} (scale)`).toBe(200);
}

/**
 * Own project with `qcLayer` on the first `layered` floors, then `layer(...)` written over it when given; tracked for
 * deletion. Returns every floor (`projectId`, `floorId`, `floorName`).
 */
export async function qcProject(
  layerApi: LayerApi,
  projects: Projects,
  slug: string,
  options: QcProjectOptions = {},
): Promise<SeededFloor[]> {
  const floors = await createQcProject(
    layerApi,
    slug,
    options.floors ?? ['Tầng 1'],
    options.layered ?? 1,
  );
  projects.track(floors[0]!.projectId);
  const rewrite = options.layer;
  if (rewrite !== undefined) {
    for (const [index, floor] of floors.slice(0, options.layered ?? 1).entries()) {
      await writeLayer(layerApi, floor.projectId, floor.floorId, (levelId) =>
        rewrite(qcLayer(levelId), levelId, index),
      );
    }
  }
  if (options.scale === true) {
    for (const floor of floors.slice(0, options.layered ?? 1))
      await confirmScale(layerApi, floor.projectId, floor.floorId);
  }
  return floors;
}
