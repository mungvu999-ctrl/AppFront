'use client'

import { type BuildingNode, sceneRegistry, useLiveNodeOverrides, useScene } from '@pascal-app/core'
import { useViewer } from '@pascal-app/viewer'
import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useCallback, useRef } from 'react'
import * as THREE from 'three'
import { sfxEmitter } from '../../lib/sfx-bus'
import useEditor from '../../store/use-editor'
import { NodeActionMenu } from './node-action-menu'

// Scratch objects reused every frame (no per-frame allocation).
const _box = new THREE.Box3()
const _center = new THREE.Vector3()

export function FloatingBuildingActionMenu() {
  const buildingId = useViewer((s) => s.selection.buildingId)
  const levelId = useViewer((s) => s.selection.levelId)
  const setMovingNode = useEditor((s) => s.setMovingNode)
  const setSelection = useViewer((s) => s.setSelection)

  const groupRef = useRef<THREE.Group>(null)
  // What the menu position was last computed from. `Box3.setFromObject` walks the
  // whole building subtree, so doing it every frame costs more the bigger the plan;
  // it is redone only when the selection, the scene document or the building's
  // transform changed, or while geometry is still being rebuilt (dirty nodes) or
  // previewed (live overrides) — plus one frame after that settles.
  // shortcut: a mesh that appears with no scene change (a late GLB load) moves the
  // menu only at the next scene edit; recompute per frame again if that ever shows.
  const lastRef = useRef({
    id: null as string | null,
    group: null as THREE.Group | null,
    nodes: null as unknown,
    busy: true,
    matrix: new THREE.Matrix4(),
  })

  useFrame(() => {
    const group = groupRef.current
    if (!(buildingId && !levelId && group)) return

    const obj = sceneRegistry.nodes.get(buildingId)
    if (!obj) return

    const { nodes, dirtyNodes } = useScene.getState()
    const busy = dirtyNodes.size > 0 || useLiveNodeOverrides.getState().overrides.size > 0
    const last = lastRef.current
    if (
      !(busy || last.busy) &&
      last.id === buildingId &&
      last.group === group &&
      last.nodes === nodes &&
      last.matrix.equals(obj.matrixWorld)
    ) {
      return
    }

    _box.setFromObject(obj)
    if (_box.isEmpty()) return
    _box.getCenter(_center)
    group.position.set(_center.x, 1.5, _center.z)
    Object.assign(last, { id: buildingId, group, nodes, busy })
    last.matrix.copy(obj.matrixWorld)
  })

  const handleMove = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation()
      if (!buildingId) return
      // Read lazily at click time — no need to subscribe to nodes for a
      // one-shot action.
      const node = useScene.getState().nodes[buildingId]
      if (node?.type !== 'building') return
      sfxEmitter.emit('sfx:item-pick')
      setMovingNode(node as BuildingNode)
      setSelection({ buildingId: null })
    },
    [buildingId, setMovingNode, setSelection],
  )

  // Only show when a building is selected without a level
  if (!buildingId || levelId) return null

  return (
    <group ref={groupRef}>
      <Html
        center
        style={{
          pointerEvents: 'auto',
          touchAction: 'none',
        }}
        zIndexRange={[25, 0]}
      >
        <NodeActionMenu
          onMove={handleMove}
          onPointerDown={(e) => e.stopPropagation()}
          onPointerUp={(e) => e.stopPropagation()}
        />
      </Html>
    </group>
  )
}
