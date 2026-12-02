import { useState, type ReactNode } from 'react';

import { FloorRemoveDialog } from './FloorRemoveDialog';
import type { FloorRowVm } from './floorManagerTypes';

/** Bọc `onRemoveFloor`: tầng có bản vẽ thì mở hộp hỏi, tầng trống xoá ngay. Trả hàm bọc và hộp để dựng. */
export function useFloorRemoveConfirm(
  rows: readonly FloorRowVm[],
  onRemoveFloor: (floorId: string) => void,
): { readonly onRemoveFloor: (floorId: string) => void; readonly dialog: ReactNode } {
  const [pending, setPending] = useState<FloorRowVm | null>(null);
  const request = (floorId: string): void => {
    const row = rows.find((item) => item.id === floorId);
    if (row?.hasDrawing === true) setPending(row);
    else onRemoveFloor(floorId);
  };
  const confirm = (floorId: string): void => {
    setPending(null);
    onRemoveFloor(floorId);
  };

  return { onRemoveFloor: request, dialog: <FloorRemoveDialog onCancel={() => setPending(null)} onConfirm={confirm} row={pending} /> };
}
