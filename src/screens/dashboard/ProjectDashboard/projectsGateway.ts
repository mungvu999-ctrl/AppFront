/**
 * The dashboard's data source: N1 (`GET /api/project-summaries`) read to the
 * last cursor, plus #26 (rename) and #27 (delete).
 *
 * The gateway takes the `ApiClient` (`src/api/client.ts`) so a test hands it a
 * hand-built client and the container hands it the real one. Failures are
 * thrown as the original `HttpError` (or `AppError`) — the hook reads them by
 * `code` with `readWireError`; this file never turns one into a sentence.
 *
 * A row the server sent that does not decode is dropped by the client and
 * counted in `droppedCount` (A11: one bad row never locks every project); this
 * file adds those counts across pages.
 */

import type { ApiClient } from '@/api/client';
import type { ProjectSummary } from '@/api/schemas/projectSummaries';
import { readWireError } from '@/lib/errors/wireError';
import { initialsOf } from '@/lib/format/initials';
import { formatNumber } from '@/lib/format/number';

export type ProjectPipelineStatus = 'processing' | 'qc' | 'done';

const isWallsDone = (project: DashboardProject): boolean =>
  project.wallsTotalCount > 0 && project.wallsReviewedCount >= project.wallsTotalCount;

/**
 * BUG-29: "done" only when every wall AND every other object is reviewed (`unreviewedCount` 0). An older
 * server without the count falls back to walls only, and {@link projectStatusLabelOf} says so.
 */
export function projectStatusOf(project: DashboardProject): ProjectPipelineStatus {
  if (isWallsDone(project) && (project.unreviewedCount ?? 0) === 0) return 'done';
  return project.status === 'processing' && !isWallsDone(project) ? 'processing' : 'qc';
}

/** The card's status chip for {@link projectStatusOf}'s verdict. */
export function projectStatusLabelOf(project: DashboardProject, status: ProjectPipelineStatus): string {
  // Chưa có bản vẽ nào thì chưa có gì để xử lý: không gắn "Đang xử lý" (G1-17, G3-02).
  if (status === 'processing') return project.wallsTotalCount === 0 && project.jobActive !== true ? 'Chưa có bản vẽ' : 'Đang xử lý';
  if (status === 'done') return project.unreviewedCount === undefined ? 'Đã duyệt tường' : 'Hoàn thành';
  const left = project.unreviewedCount ?? 0;
  return left > 0 ? `Còn ${formatNumber(left, { fractionDigits: 0 })} mục chưa duyệt` : 'Cần duyệt';
}

export interface DashboardProjectMember {
  readonly id: string;
  readonly initials: string;
}

export interface DashboardProject {
  readonly id: string;
  readonly name: string;
  readonly floorCount: number;
  readonly areaM2: number;
  /** `false` = tầng chưa có tỷ lệ, diện tích không đáng tin. Vắng = chưa rõ. */
  readonly hasScale?: boolean;
  /** `true` = đang có lượt xử lý chạy. Vắng = chưa rõ. */
  readonly jobActive?: boolean;
  readonly status: ProjectPipelineStatus;
  /** How many walls a person has reviewed, out of `wallsTotalCount`. */
  readonly wallsReviewedCount: number;
  readonly wallsTotalCount: number;
  /** BUG-29: every unreviewed object of the project (N1 `unreviewedCount`). Absent = older server. */
  readonly unreviewedCount?: number;
  /** Epoch milliseconds of the last change. */
  readonly updatedAtMs: number;
  readonly members: readonly DashboardProjectMember[];
  /** Which of the four procedural plan outlines the preview draws. */
  readonly planVariant: 0 | 1 | 2 | 3;
  /** The floor the "cần QC" route opens; absent for a project with no floor yet. */
  readonly defaultFloorId?: string;
}

/** What the dashboard's query holds: every readable project, and how many rows were unreadable. */
export interface DashboardProjectList {
  readonly projects: readonly DashboardProject[];
  readonly droppedCount: number;
}

export interface DashboardProjectsGateway {
  listSummaries(signal?: AbortSignal): Promise<DashboardProjectList>;
  rename(projectId: string, name: string): Promise<void>;
  remove(projectId: string): Promise<void>;
}

/** R4: duplicating has no backend contract, so the menu entry is not drawn. */
export const DASHBOARD_CAPABILITIES = { supportsDuplicate: false } as const;

const PAGE_LIMIT = 500;
const PLAN_VARIANT_COUNT = 4;

/** Deterministic: the same id always draws the same outline. */
export function planVariantOf(id: string): 0 | 1 | 2 | 3 {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  const variant = hash % PLAN_VARIANT_COUNT;
  return variant === 0 ? 0 : variant === 1 ? 1 : variant === 2 ? 2 : 3;
}

function toDashboardProject(summary: ProjectSummary): DashboardProject {
  return {
    id: summary.id,
    name: summary.name,
    floorCount: summary.floorCount,
    areaM2: summary.areaM2,
    ...(summary.hasScale !== undefined ? { hasScale: summary.hasScale } : {}),
    ...(summary.jobActive !== undefined ? { jobActive: summary.jobActive } : {}),
    status: summary.status,
    wallsReviewedCount: summary.wallsReviewedCount,
    wallsTotalCount: summary.wallsTotalCount,
    ...(summary.unreviewedCount !== undefined ? { unreviewedCount: summary.unreviewedCount } : {}),
    updatedAtMs: Date.parse(summary.updatedAt),
    members: summary.members.map((member) => ({ id: member.id, initials: initialsOf(member.name) })),
    planVariant: planVariantOf(summary.id),
    ...(summary.defaultFloorId !== undefined ? { defaultFloorId: summary.defaultFloorId } : {}),
  };
}

export function createProjectsGateway(client: Pick<ApiClient, 'projects' | 'projectSummaries'>): DashboardProjectsGateway {
  const readAllPages = async (signal: AbortSignal | undefined): Promise<DashboardProjectList> => {
    const summaries: ProjectSummary[] = [];
    let droppedCount = 0;
    let cursor: string | undefined;
    do {
      const result = await client.projectSummaries.list({
        limit: PAGE_LIMIT,
        ...(cursor !== undefined ? { cursor } : {}),
        ...(signal !== undefined ? { signal } : {}),
      });
      if (!result.ok) throw result.error;
      summaries.push(...result.data.items);
      droppedCount += result.data.droppedCount;
      cursor = result.data.nextCursor;
    } while (cursor !== undefined);

    const projects = summaries
      .map(toDashboardProject)
      .sort((a, b) => b.updatedAtMs - a.updatedAtMs || a.id.localeCompare(b.id));
    return { projects, droppedCount };
  };

  return {
    listSummaries: async (signal) => {
      try {
        return await readAllPages(signal);
      } catch (error) {
        // The list moved under us mid-read: start over from page one, once.
        if (readWireError(error)?.code !== 'CURSOR_INVALID') throw error;
        return readAllPages(signal);
      }
    },
    rename: async (projectId, name) => {
      const result = await client.projects.update({ projectId, body: { name } });
      if (!result.ok) throw result.error;
    },
    remove: async (projectId) => {
      // `idempotent`: Idempotency-Key header, so a retry after a lost 200 replays instead of 404 (FL-11P-06).
      const result = await client.projects.delete({ projectId, idempotent: true });
      if (!result.ok) throw result.error;
    },
  };
}

/**
 * Four fixed monochrome outlines (room rectangles + partitions), one per
 * `planVariant`, so a card's preview reads as "this project's plan" rather
 * than a photo or noise — the brief's ban on both. Coordinates sit in a
 * 160×96 box; the view supplies the stroke colour and the white fill.
 */
export const PLAN_OUTLINE_SEGMENTS: readonly (readonly [number, number, number, number])[][] = [
  [
    [12, 10, 148, 10], [148, 10, 148, 86], [148, 86, 12, 86], [12, 86, 12, 10],
    [72, 10, 72, 54], [12, 54, 148, 54], [104, 54, 104, 86],
  ],
  [
    [10, 12, 102, 12], [102, 12, 102, 76], [102, 76, 10, 76], [10, 76, 10, 12],
    [102, 12, 148, 12], [148, 12, 148, 76], [148, 76, 102, 76],
    [10, 44, 102, 44], [46, 12, 46, 44],
  ],
  [
    [14, 14, 146, 14], [146, 14, 146, 82], [146, 82, 14, 82], [14, 82, 14, 14],
    [14, 48, 90, 48], [90, 14, 90, 82], [90, 48, 146, 48], [48, 48, 48, 82],
  ],
  [
    [16, 10, 144, 10], [144, 10, 144, 86], [144, 86, 16, 86], [16, 86, 16, 10],
    [62, 10, 62, 50], [62, 50, 144, 50], [16, 62, 100, 62], [100, 50, 100, 86],
  ],
];

type PlanSegment = readonly [number, number, number, number];

/** Small seeded PRNG (mulberry32): the same project always draws the same sketch. */
function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SKETCH_DOOR = 8;

/**
 * A per-project plan sketch in the same 160×96 box as {@link PLAN_OUTLINE_SEGMENTS}: the card thumbnails were four
 * near-identical outlines (A1 P3 #6). The card data has no geometry, only the wall count and the area, so this is a
 * sketch, not the real plan: more walls → more rooms, a larger area → a wider outline, the id seeds the splits.
 * Each partition keeps a door gap. Returns [] without walls (the card shows "Chưa có mặt bằng" then).
 */
// ponytail: procedural from counts; draw the traced walls once the summary endpoint returns a footprint.
export function planSketchOf(id: string, wallsTotalCount: number, areaM2: number): readonly PlanSegment[] {
  if (wallsTotalCount <= 0) return [];
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  const rand = seededRandom(hash ^ Math.imul(wallsTotalCount, 2654435761));
  const widthShare = Math.min(1, 0.7 + Math.log10(Math.max(1, areaM2)) * 0.12);
  const w = Math.round(140 * widthShare);
  const h = Math.round(56 + rand() * 20);
  const x0 = Math.round((160 - w) / 2);
  const y0 = Math.round((96 - h) / 2);
  const out: PlanSegment[] = [
    [x0, y0, x0 + w, y0], [x0 + w, y0, x0 + w, y0 + h], [x0 + w, y0 + h, x0, y0 + h], [x0, y0 + h, x0, y0],
  ];
  const rooms = Math.min(7, Math.max(2, Math.round(wallsTotalCount / 8)));
  const rects: [number, number, number, number][] = [[x0, y0, w, h]];
  for (let k = 1; k < rooms; k += 1) {
    rects.sort((a, b) => b[2] * b[3] - a[2] * a[3]);
    const [rx, ry, rw, rh] = rects.shift() as [number, number, number, number];
    const cut = 0.35 + rand() * 0.3;
    const door = 0.2 + rand() * 0.6;
    if (rw >= rh) {
      const x = Math.round(rx + rw * cut);
      const gy = Math.round(ry + (rh - SKETCH_DOOR) * door);
      out.push([x, ry, x, gy], [x, gy + SKETCH_DOOR, x, ry + rh]);
      rects.push([rx, ry, x - rx, rh], [x, ry, rx + rw - x, rh]);
    } else {
      const y = Math.round(ry + rh * cut);
      const gx = Math.round(rx + (rw - SKETCH_DOOR) * door);
      out.push([rx, y, gx, y], [gx + SKETCH_DOOR, y, rx + rw, y]);
      rects.push([rx, ry, rw, y - ry], [rx, y, rw, ry + rh - y]);
    }
  }
  return out;
}
