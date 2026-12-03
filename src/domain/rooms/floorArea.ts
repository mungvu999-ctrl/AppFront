/**
 * The floor area people read — the ONE rule every screen totals rooms with (QA-25).
 *
 * Kept beside `area.ts` rather than in it only because that file is at its length ceiling.
 */

import type { PointMm } from '../units/compare';
import { SQUARE_MILLIMETRES_PER_SQUARE_METRE, type SquareMetres } from '../units/types';

import { roundArea, signedAreaMm2 } from './area';

/** A room as {@link totalFloorArea} reads it: the centreline outline and the server's clear area, if any. */
export interface FloorAreaRoom {
  readonly outline: readonly PointMm[];
  readonly clearAreaM2?: number | undefined;
}

/**
 * A room counts its clear area (`Room.clearAreaM2`, inside the walls) when the server sent one, its
 * centreline outline otherwise — the same headline figure the room review prints. Adds in mm² and rounds
 * once, like `totalArea`.
 */
export function totalFloorArea(rooms: readonly FloorAreaRoom[]): SquareMetres {
  const totalMm2 = rooms.reduce(
    (sum, room) =>
      sum +
      (room.clearAreaM2 === undefined
        ? Math.abs(signedAreaMm2(room.outline))
        : room.clearAreaM2 * SQUARE_MILLIMETRES_PER_SQUARE_METRE),
    0,
  );
  return roundArea(totalMm2 / SQUARE_MILLIMETRES_PER_SQUARE_METRE);
}
