/**
 * AppFront (09/11): whether a level is on screen under the viewer's level mode. One rule for everything that draws a
 * level: `scripts/realism/u70-hidden-level-no-shadow.mjs` (meshes + shadows, `level-utils.ts`) and
 * `scripts/realism/u40-room-labels.mjs` (room labels, a drei `<Html>` that layers/`visible` cannot hide).
 *
 * "Tầng: từng tầng" (`solo`) shows only the selected level. A hidden level draws nothing, shadow included: Pascal kept
 * the levels above as shadow casters, which put the silhouette of an unseen floor on the ground and the floor below.
 */
export type LevelMode = 'stacked' | 'exploded' | 'solo' | 'manual';

export interface LevelShownInput {
  levelMode: LevelMode;
  hasSelectedLevel: boolean;
  isSelected: boolean;
  /** The author's own eye toggle on the level (`LevelNode.visible`). */
  nodeVisible?: boolean;
}

export function isLevelShown({ levelMode, hasSelectedLevel, isSelected, nodeVisible = true }: LevelShownInput): boolean {
  if (!nodeVisible) return false;
  return levelMode !== 'solo' || !hasSelectedLevel || isSelected;
}

/**
 * BUG-55: room labels are DOM drawn over the canvas, so in "Tầng: chồng" the labels of every floor land on the same
 * spot and cover each other. Stacked mode labels only the selected floor (nothing selected: every floor, as before).
 */
export function isRoomLabelShown(input: LevelShownInput): boolean {
  return isLevelShown(input) && (input.levelMode !== 'stacked' || !input.hasSelectedLevel || input.isSelected);
}

/**
 * "Tầng đã dựng": a level node the author has not hidden that holds something. A section row (PATCH #34 `isSection`),
 * a floor whose pipeline produced no geometry, or one the bridge emptied (`appfrontNotBuilt`/`appfrontUndrawn`) is an
 * empty level: nothing to stack or split. True once two built levels are seen (stops counting there).
 */
export function hasStackableLevels(nodes: Record<string, unknown>): boolean {
  let count = 0;
  for (const id in nodes) {
    const node = nodes[id] as { type?: unknown; visible?: unknown; children?: unknown } | undefined;
    const built = node?.type === 'level' && node.visible !== false && Array.isArray(node.children) && node.children.length > 0;
    if (built && ++count > 1) return true;
  }
  return false;
}

/** A floor whose base sits this far (m) below ±0,00 is below grade. */
const BELOW_GRADE_M = 0.1;

export interface BelowGradeInput {
  levelMode: LevelMode;
  /** Presentation base height (m) of the selected level, when one is selected. */
  selectedBaseY?: number | undefined;
  /** Lowest presentation base height (m) of any level. */
  lowestBaseY: number;
}

/**
 * QA-31: the ground (site fill, horizon disc, studio plinth/disc) sits at ±0,00 and covered a basement viewed alone —
 * "Tầng: từng tầng" on the basement showed only a flat block with its room labels floating on top. The ground steps
 * aside while the floor on screen is below grade: solo on such a floor, or exploded with one. Stacked keeps it
 * (the basement is underground there, as built).
 */
export function isBelowGradeView({ levelMode, selectedBaseY, lowestBaseY }: BelowGradeInput): boolean {
  if (levelMode === 'solo') return selectedBaseY !== undefined && selectedBaseY < -BELOW_GRADE_M;
  return levelMode === 'exploded' && lowestBaseY < -BELOW_GRADE_M;
}
