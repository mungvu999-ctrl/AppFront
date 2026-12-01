import React, { useState } from 'react';
import { WallThicknessLegend } from '../components/canvas/WallThicknessLegend';
import { ZoomCluster } from '../components/canvas/ZoomCluster';
import { MiniMap } from '../components/canvas/MiniMap';
import { MeasurementLabel } from '../components/canvas/MeasurementLabel';
import { SelectionHalo } from '../components/canvas/SelectionHalo';
import { useSelectionHalo } from '../hooks/useSelectionHalo';
import { ContextMenu } from '../components/canvas/ContextMenu';
import { useContextMenu } from '../hooks/useContextMenu';
import { Button } from '../components/ui/Button';
import { formatLength } from '../lib/format/measure';

export function CanvasOverlaysDemo() {
  const [is3D, setIs3D] = useState(false);

  // Halo hook — new API: select/hover/deselect + variant
  const { isVisible: haloVisible, variant: haloVariant, hasEntered, select, deselect } =
    useSelectionHalo();

  // Context menu hook — new API: groups
  const { isVisible: ctxVisible, position: ctxPos, groups: ctxGroups, openMenuFlat, closeMenu } =
    useContextMenu();

  /**
   * Placeholder — this demo screen only illustrates the context menu's
   * layout; the menu items below are not wired to real edit/isolate/delete
   * behaviour.
   */
  const demoContextMenuAction = (): void => {};

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    openMenuFlat(e.clientX, e.clientY, [
      { id: 'edit',    label: 'Chỉnh sửa thuộc tính', kbd: '⌘E',  action: demoContextMenuAction },
      { id: 'isolate', label: 'Cô lập',                kbd: 'I',   action: demoContextMenuAction },
      { id: 'delete',  label: 'Xoá phần tử',           kbd: '⌫',  isDestructive: true, action: demoContextMenuAction },
    ]);
  };

  return (
    <div className="flex flex-col h-screen w-full bg-bg-app">
      <div className="flex-none p-4 border-b border-border-default flex items-center justify-between">
        <h1 className="text-xl font-medium">Canvas Overlays Demo</h1>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => setIs3D(!is3D)}>
            Chế độ {is3D ? '2D' : '3D'}
          </Button>
          <Button variant="secondary" onClick={() => (haloVisible ? deselect() : select())}>
            Bật/tắt Selection Halo
          </Button>
        </div>
      </div>

      <div className="flex-1 relative p-8">
        <div
          className="relative w-full h-full rounded-sm shadow-panel overflow-hidden cursor-crosshair select-none"
          style={{
            backgroundColor: is3D ? 'var(--canvas-3d)' : 'var(--canvas-2d)',
          }}
          onContextMenu={handleContextMenu}
        >
          {/* Mock 3D Ground/Horizon */}
          {is3D && (
            <div className="absolute inset-0 pointer-events-none flex flex-col">
              <div className="flex-1" />
              <div className="flex-1 bg-canvas-3d-ground border-t border-canvas-3d-horizon" />
            </div>
          )}

          {/* Overlays */}
          <WallThicknessLegend state="success" />
          <ZoomCluster />
          <MiniMap />

          <MeasurementLabel
            state="committed"
            startPoint={{ x: 100, y: 100 }}
            currentPoint={{ x: 300, y: 200 }}
            midPoint={{ x: 200, y: 150 }}
            distanceFormatted={formatLength(2683, { unit: 'mm' })}
          />

          <SelectionHalo
            isVisible={haloVisible}
            variant={haloVariant}
            hasEntered={hasEntered}
            width={200}
            height={150}
            x={200}
            y={200}
          />

          <ContextMenu
            isVisible={ctxVisible}
            position={ctxPos}
            groups={ctxGroups}
            onClose={closeMenu}
          />
        </div>
      </div>
    </div>
  );
}
