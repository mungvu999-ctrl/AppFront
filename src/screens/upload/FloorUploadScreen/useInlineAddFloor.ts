/**
 * "+ Thêm tầng" ngay trên màn Tải bản vẽ (QA-05, UP-18): mở một ô tên + cao độ tại chỗ, tạo tầng
 * qua #16 rồi đọc lại danh sách tầng — thẻ tầng mới hiện với vùng thả riêng, bộ đếm "n/n tầng có
 * bản vẽ" theo đó. Trước đây nút này chuyển sang Duyệt tầng.
 *
 * Mặc định cùng luật với màn Quản lý tầng (`createAddFloorCommand`): tầng mới ngồi trên đỉnh ngăn
 * xếp, cao bằng tầng trên cùng (chưa có tầng thì `MIN_CLEAR_HEIGHT_MM`), tên "Tầng N" chưa trùng.
 */

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import type { Floor } from '@/api/client';
import { MIN_CLEAR_HEIGHT_MM } from '@/domain/axes/alignFloors';
import { PROJECT_LIMITS } from '@/domain/project/limits';
import { createId } from '@/domain/spatial/ids';
import { metres, metresToMillimetres, millimetres, millimetresToMetres, roundMeasurement } from '@/domain/units/types';
import { formatNumber, parseNumber } from '@/lib/format/number';
import { queryKeys } from '@/lib/query/queryKeys';

import type { FloorUploadGateway } from './floorUploadGateway';
import type { FloorUploadAddFloorModel } from './floorUploadFloorTypes';

const TEXT = {
  nameMissing: 'Nhập tên tầng.',
  nameTaken: (name: string) => `Đã có tầng tên "${name}". Đặt tên khác.`,
  elevationMissing: 'Nhập cao độ, đơn vị mét (ví dụ 3,3).',
  elevationRange: `Cao độ phải từ ${formatNumber(PROJECT_LIMITS.elevationMinM)} đến ${formatNumber(PROJECT_LIMITS.elevationMaxM)} mét.`,
  limit: `Dự án đã đủ ${formatNumber(PROJECT_LIMITS.floorCountMax, { grouping: false })} tầng.`,
  saveFailed: 'Chưa thêm được tầng. Kiểm tra mạng rồi thử lại.',
} as const;

/** Tên, cao độ, chiều cao cho tầng mới đặt lên đỉnh ngăn xếp. */
export function newFloorDefaults(
  floors: readonly Pick<Floor, 'name' | 'elevationMm' | 'heightMm'>[],
): {
  readonly name: string;
  readonly elevationMm: number;
  readonly heightMm: number;
} {
  const taken = new Set(floors.map((floor) => floor.name.trim()));
  // Cùng cách đánh số với `nextNewFloorName` của Quản lý tầng: đếm tầng trên mặt đất, bỏ qua tên đã có.
  let number = Math.max(1, floors.filter((floor) => floor.elevationMm >= 0).length);
  while (taken.has(`Tầng ${String(number)}`)) number += 1;

  const top = floors.reduce<number | null>(
    (max, floor) => Math.max(max ?? -Infinity, floor.elevationMm + floor.heightMm),
    null,
  );
  const last = floors.reduce<(typeof floors)[number] | null>(
    (highest, floor) =>
      highest === null || floor.elevationMm > highest.elevationMm ? floor : highest,
    null,
  );

  return {
    name: `Tầng ${String(number)}`,
    elevationMm: top ?? 0,
    heightMm: last?.heightMm ?? MIN_CLEAR_HEIGHT_MM,
  };
}

/** `null` khi ô hợp lệ; câu lỗi khi không. */
export function addFloorProblem(
  floors: readonly Pick<Floor, 'name'>[],
  name: string,
  elevation: string,
): string | null {
  const trimmed = name.trim();
  if (trimmed === '') return TEXT.nameMissing;
  if (
    floors.some(
      (floor) => floor.name.trim().toLocaleLowerCase('vi') === trimmed.toLocaleLowerCase('vi'),
    )
  )
    return TEXT.nameTaken(trimmed);
  const metres = parseNumber(elevation);
  if (metres === undefined) return TEXT.elevationMissing;
  if (metres < PROJECT_LIMITS.elevationMinM || metres > PROJECT_LIMITS.elevationMaxM)
    return TEXT.elevationRange;
  if (floors.length >= PROJECT_LIMITS.floorCountMax) return TEXT.limit;
  return null;
}

interface Draft {
  readonly name: string;
  readonly elevation: string;
  readonly error: string | null;
  readonly isSaving: boolean;
}

export interface InlineAddFloor {
  readonly model: FloorUploadAddFloorModel | null;
  /** Cổng không tạo được tầng (fake, story): nơi gọi giữ lối sang Quản lý tầng. */
  readonly isAvailable: boolean;
  readonly open: () => void;
  readonly change: (field: 'name' | 'elevation', value: string) => void;
  readonly confirm: () => void;
  readonly cancel: () => void;
}

export function useInlineAddFloor(
  gateway: FloorUploadGateway,
  projectId: string,
  floors: readonly Floor[],
): InlineAddFloor {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<Draft | null>(null);

  const open = (): void => {
    const defaults = newFloorDefaults(floors);
    setDraft({
      name: defaults.name,
      elevation: formatNumber(millimetresToMetres(millimetres(defaults.elevationMm)), {
        grouping: false,
        fractionDigits: 2,
      }),
      error: null,
      isSaving: false,
    });
  };

  const confirm = (): void => {
    const create = gateway.createFloor;
    if (draft === null || draft.isSaving || create === undefined) return;
    const error = addFloorProblem(floors, draft.name, draft.elevation);
    if (error !== null) {
      setDraft({ ...draft, error });
      return;
    }

    setDraft({ ...draft, error: null, isSaving: true });
    const elevationMm = metresToMillimetres(metres(parseNumber(draft.elevation) ?? 0));
    void create({
      projectId,
      body: {
        id: String(createId('level')),
        name: draft.name.trim(),
        order: floors.length,
        elevationMm: roundMeasurement(millimetres(elevationMm)),
        heightMm: roundMeasurement(millimetres(newFloorDefaults(floors).heightMm)),
        drawings: [],
      },
    }).then(async (result) => {
      if (!result.ok) {
        setDraft((current) =>
          current === null ? null : { ...current, isSaving: false, error: TEXT.saveFailed },
        );
        return;
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.floor.list(projectId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.project.detail(projectId) }),
      ]);
      setDraft(null);
    });
  };

  return {
    model: draft,
    isAvailable: gateway.createFloor !== undefined,
    open,
    change: (field, value) =>
      setDraft((current) =>
        current === null ? null : { ...current, [field]: value, error: null },
      ),
    confirm,
    cancel: () => setDraft(null),
  };
}
