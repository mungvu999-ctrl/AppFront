/**
 * The wizard's floor stack: draft rows in, FloorPlans plus every row's complaint out.
 *
 * Split out of `useCreateProjectModal.ts` (R-22 ratchet); the elevation-stack
 * notes in that file's doc comment describe {@link computeFloorStack}.
 */

import { alignFloors, ceilingElevationMm, type FloorPlan } from '@/domain/axes/alignFloors';
import { PROJECT_LIMITS } from '@/domain/project/limits';
import type { LevelId } from '@/domain/spatial/types';
import { humanTextKey } from '@/domain/text/humanText';
import {
  metres,
  metresToMillimetres,
  millimetres,
  millimetresToMetres,
  roundMeasurement,
  type Millimetres,
} from '@/domain/units/types';
import { formatNumber } from '@/lib/format/number';

/** `L-` — the fixed prefix a row id is turned into a {@link LevelId} with. */
const LEVEL_ID_PREFIX_LENGTH = 2;

export interface DraftFloorRow {
  readonly id: string;
  readonly name: string;
  readonly kind: 'basement' | 'floor';
  readonly clearHeightM: number | null;
  /** Tên do wizard tự sinh, chưa ai gõ lại: chỉ những dòng này được đánh số lại khi xoá tầng (RV4#7). */
  readonly isAutoName?: boolean;
}

function heightProblemFor(clearHeightM: number | null): string | null {
  if (clearHeightM === null) {
    return 'Chưa nhập chiều cao tầng (sàn–sàn).';
  }
  if (
    clearHeightM < PROJECT_LIMITS.storeyHeightMinM ||
    clearHeightM > PROJECT_LIMITS.storeyHeightMaxM
  ) {
    return (
      `Chiều cao tầng (sàn–sàn) áp dụng từ ${formatNumber(PROJECT_LIMITS.storeyHeightMinM)} ` +
      `đến ${formatNumber(PROJECT_LIMITS.storeyHeightMaxM)} mét.`
    );
  }
  return null;
}

function elevationProblemFor(elevationMm: Millimetres): string | null {
  const elevationM = millimetresToMetres(elevationMm);
  if (elevationM < PROJECT_LIMITS.elevationMinM || elevationM > PROJECT_LIMITS.elevationMaxM) {
    return (
      `Cao độ vượt giới hạn cho phép (${formatNumber(PROJECT_LIMITS.elevationMinM)} ` +
      `đến ${formatNumber(PROJECT_LIMITS.elevationMaxM)} mét).`
    );
  }
  return null;
}

function formatElevationLabel(elevationMm: Millimetres): string {
  return `${formatNumber(millimetresToMetres(elevationMm), { fractionDigits: 1 })} m`;
}

export function rowIdFromLevelId(levelId: LevelId): string {
  return levelId.slice(LEVEL_ID_PREFIX_LENGTH);
}

export interface FloorStack {
  readonly plans: readonly FloorPlan[];
  readonly problemById: ReadonlyMap<string, string>;
  readonly elevationLabelById: ReadonlyMap<string, string>;
  readonly collision: string | null;
  readonly collisionRowId: string | null;
  /** Rows whose name another row already uses ({@link humanTextKey}): both are marked (BUG-02). */
  readonly duplicateNameIds: ReadonlySet<string>;
}

/** Every row whose non-blank name, compared as {@link humanTextKey}, is shared with another row. */
function duplicateNameIdsOf(rows: readonly DraftFloorRow[]): ReadonlySet<string> {
  const idsByKey = new Map<string, string[]>();
  for (const row of rows) {
    const key = humanTextKey(row.name);
    if (key !== '') idsByKey.set(key, [...(idsByKey.get(key) ?? []), row.id]);
  }
  return new Set([...idsByKey.values()].filter((ids) => ids.length > 1).flat());
}

const CHAIN_BROKEN_BY_HEIGHT = 'Chưa tính được cao độ vì tầng bên dưới còn thiếu chiều cao hợp lệ.';
const CHAIN_BROKEN_BY_ELEVATION =
  'Chưa tính được cao độ vì một tầng bên dưới đã vượt giới hạn cao độ.';

export function computeFloorStack(rows: readonly DraftFloorRow[]): FloorStack {
  const basement = rows.find((row) => row.kind === 'basement') ?? null;
  const aboveRows = rows.filter((row) => row.kind === 'floor');

  const plans: FloorPlan[] = [];
  const problemById = new Map<string, string>();
  const elevationLabelById = new Map<string, string>();

  let previousCeilingMm: Millimetres | null = null;
  // Why the rows above can no longer be placed — said in their own words, so a
  // row above a floor over the elevation limit never blames a height (BUG-213).
  let chainBroken: string | null = null;

  aboveRows.forEach((row, index) => {
    if (chainBroken !== null) {
      // A row with no height of its own says so; only a row that HAS one is
      // waiting on the floor below (BUG-120).
      problemById.set(
        row.id,
        row.clearHeightM === null ? 'Chưa nhập chiều cao tầng (sàn–sàn).' : chainBroken,
      );
      return;
    }

    const heightProblem = heightProblemFor(row.clearHeightM);
    if (heightProblem !== null || row.clearHeightM === null) {
      problemById.set(row.id, heightProblem ?? 'Chưa nhập chiều cao tầng (sàn–sàn).');
      chainBroken = CHAIN_BROKEN_BY_HEIGHT;
      return;
    }

    let floorElevationMm: Millimetres;
    if (index === 0) {
      floorElevationMm = millimetres(0);
    } else if (previousCeilingMm === null) {
      // Defensive only: `chainBroken` already returns before this point once a
      // row fails, so a later row never reaches here with no ceiling to sit on.
      problemById.set(row.id, CHAIN_BROKEN_BY_HEIGHT);
      chainBroken = CHAIN_BROKEN_BY_HEIGHT;
      return;
    } else {
      floorElevationMm = previousCeilingMm;
    }

    const clearHeightMm = roundMeasurement(metresToMillimetres(metres(row.clearHeightM)));
    const elevationProblem = elevationProblemFor(floorElevationMm);
    if (elevationProblem !== null) {
      problemById.set(row.id, elevationProblem);
      chainBroken = CHAIN_BROKEN_BY_ELEVATION;
      return;
    }

    const plan: FloorPlan = {
      levelId: `L-${row.id}` as LevelId,
      name: row.name,
      floorElevationMm,
      clearHeightMm,
      axes: [],
    };
    plans.push(plan);
    previousCeilingMm = ceilingElevationMm(plan);
    elevationLabelById.set(row.id, formatElevationLabel(floorElevationMm));
  });

  if (basement !== null) {
    const heightProblem = heightProblemFor(basement.clearHeightM);
    if (heightProblem !== null || basement.clearHeightM === null) {
      problemById.set(basement.id, heightProblem ?? 'Chưa nhập chiều cao tầng (sàn–sàn).');
    } else {
      const clearHeightMm = roundMeasurement(metresToMillimetres(metres(basement.clearHeightM)));
      // The ONE downward negation for the basement datum: its ceiling has to
      // land exactly on the ground floor's own floor level (0), so its floor
      // level is the negative of its own clear height. Nowhere else in this
      // module computes an elevation by subtraction.
      const floorElevationMm = millimetres(-clearHeightMm);
      const elevationProblem = elevationProblemFor(floorElevationMm);
      if (elevationProblem !== null) {
        problemById.set(basement.id, elevationProblem);
      } else {
        plans.unshift({
          levelId: `L-${basement.id}` as LevelId,
          name: basement.name,
          floorElevationMm,
          clearHeightMm,
          axes: [],
        });
        elevationLabelById.set(basement.id, formatElevationLabel(floorElevationMm));
      }
    }
  }

  const overlaps =
    plans.length > 0 ? alignFloors(plans).issues.filter((issue) => issue.kind === 'overlap') : [];

  for (const issue of overlaps) {
    const upperId = rowIdFromLevelId(issue.levelId);
    problemById.set(upperId, issue.message);
    if (issue.relatedLevelId !== null) {
      const lowerId = rowIdFromLevelId(issue.relatedLevelId);
      if (!problemById.has(lowerId)) {
        problemById.set(lowerId, issue.message);
      }
    }
  }

  const firstOverlap = overlaps[0] ?? null;

  return {
    plans,
    problemById,
    elevationLabelById,
    collision: firstOverlap?.message ?? null,
    collisionRowId: firstOverlap ? rowIdFromLevelId(firstOverlap.levelId) : null,
    duplicateNameIds: duplicateNameIdsOf(rows),
  };
}
