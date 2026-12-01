/**
 * Lượt đọc bản vẽ của tầng cho màn Hiệu chỉnh tỷ lệ (R-64): một khoá đệm, sáu lượt đọc phụ chạy
 * song song. Đang tải / lỗi đọc thuộc về tầng query, nên hook này trả thẳng `useQuery`.
 * Tách từ `useScaleCalibration.ts` (NHA-45).
 */

import { useRef } from 'react';
import { useQuery, type UseQueryResult } from '@tanstack/react-query';

import type { Pixels } from '@/domain/units/scale';
import { queryKeys } from '@/lib/query/queryKeys';

import {
  createAppScaleCalibrationGateway,
  type ScaleCalibrationGateway,
  type ScaleDimensionChip,
  type ScaleDrawingSnapshot,
  type ScaleRawDimensionString,
  type ScaleRawSnapTarget,
  type ScaleRoomBoxPx,
} from './scaleCalibrationGateway';
import { EMPTY_ROWS } from './scaleGeometry';

export const EMPTY_CHIPS: readonly ScaleDimensionChip[] = [];
export const EMPTY_SNAP_TARGETS: readonly ScaleRawSnapTarget[] = [];

export interface ScaleCalibrationRecord {
  readonly drawing: ScaleDrawingSnapshot;
  readonly dimensionStrings: readonly ScaleRawDimensionString[];
  readonly referenceWallWidthPx: Pixels | null;
  readonly typicalDoorWidthPx: Pixels | null;
  readonly largestRoomBoxPx: ScaleRoomBoxPx | null;
  readonly snapTargets: readonly ScaleRawSnapTarget[];
  readonly dimensionChips: readonly ScaleDimensionChip[];
}

/** Cổng đã tiêm, hoặc bản thật dựng đúng một lần và chỉ khi cần. */
export function useResolvedGateway(injected?: ScaleCalibrationGateway): ScaleCalibrationGateway {
  const fallbackRef = useRef<ScaleCalibrationGateway | null>(null);

  if (injected !== undefined) {
    return injected;
  }

  fallbackRef.current ??= createAppScaleCalibrationGateway();
  return fallbackRef.current;
}

/** Hậu tố khoá đệm bản ghi hiệu chỉnh — xem ghi chú ở `useQuery` của hook. */
const SCALE_CALIBRATION_QUERY_SCOPE = 'scaleCalibration';

/** Bản ghi hiệu chỉnh của tầng — bản vẽ cùng mọi số đo máy dò mà màn cần. */
export function useScaleCalibrationRecord(
  gateway: ScaleCalibrationGateway,
  floorId: string,
  projectId: string,
): UseQueryResult<ScaleCalibrationRecord> {
  /*
   * Hậu tố riêng (G25): các màn QC giữ ẢNH NỀN dưới đúng `drawing.byFloor(floorId)`
   * với hình khác; vào bằng SPA trong `staleTime` thì màn này đọc nhầm hình ấy và canvas
   * trắng. Nối hậu tố như `CAD_INSPECTION_QUERY_SCOPE` — vẫn mất hiệu lực theo tiền tố.
   */
  return useQuery({
    queryKey: [...queryKeys.drawing.byFloor(floorId), SCALE_CALIBRATION_QUERY_SCOPE],
    queryFn: async (): Promise<ScaleCalibrationRecord> => {
      const drawing = await gateway.readFloorDrawing({ floorId, projectId });

      if (!drawing.ok) {
        throw drawing.error;
      }

      const [strings, wallWidth, doorWidth, roomBox, targets, chips] = await Promise.all([
        gateway.readDimensionStrings({ floorId, projectId }),
        gateway.readReferenceWallWidth({ floorId, projectId }),
        gateway.readTypicalDoorWidth({ floorId, projectId }),
        gateway.readLargestRoomBox({ floorId, projectId }),
        gateway.readSnapTargets({ floorId, projectId }),
        gateway.readDimensionChips?.({ floorId, projectId }) ?? EMPTY_CHIPS,
      ]);

      return {
        drawing: drawing.data,
        dimensionStrings: strings.supported ? strings.value : EMPTY_ROWS,
        referenceWallWidthPx: wallWidth.supported ? wallWidth.value : null,
        typicalDoorWidthPx: doorWidth.supported ? doorWidth.value : null,
        largestRoomBoxPx: roomBox.supported ? roomBox.value : null,
        snapTargets: targets.supported ? targets.value : EMPTY_SNAP_TARGETS,
        dimensionChips: chips,
      };
    },
  });
}
