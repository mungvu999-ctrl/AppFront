/**
 * QA-31: hook form of `isBelowGradeView` for the site renderer (`scripts/realism/u81-basement-ground.mjs`).
 * `getLevelElevations` is memoised per `nodes` object, so the selector is cheap on unrelated store updates.
 */
import { getLevelElevations, useScene } from '@pascal-app/core'
import { useViewer } from '@pascal-app/viewer'
import { isBelowGradeView } from './level-shown'

export function useBelowGradeView(): boolean {
  const levelMode = useViewer((state) => state.levelMode)
  const levelId = useViewer((state) => state.selection.levelId)
  return useScene((state) => {
    if (levelMode !== 'solo' && levelMode !== 'exploded') return false
    const elevations = getLevelElevations(state.nodes as never)
    let lowestBaseY = 0
    for (const { baseY } of elevations.values()) lowestBaseY = Math.min(lowestBaseY, baseY)
    const selectedBaseY = levelId ? elevations.get(levelId)?.baseY : undefined
    return isBelowGradeView({ levelMode, selectedBaseY, lowestBaseY })
  })
}
