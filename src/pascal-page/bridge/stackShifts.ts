import type { DrawingSetClient } from '@/api/drawingSetClient';
import { stackShiftsOf, type StackShift } from '@/lib/pascal/floorAlignment';

/** Độ dời chồng tầng tin được theo id tầng trên (NHA-11b). */
export type StackShifts = ReadonlyMap<string, StackShift>;

/**
 * NHA-11b — độ dời chồng tầng tin được của mọi bộ hồ sơ đã xác nhận trong dự án, theo id tầng trên, để trang 3D căn
 * tầng trên lúc dựng cảnh (`toPascalScene({ stackShifts })`). Mỗi bộ cần N57 (hình → tầng đích) và route `building`
 * (`stacking`). Hai bộ cùng nhắm một tầng: bộ mới nhất thắng (N58 trả mới trước). Đọc hỏng ở đâu thì bỏ phần đó —
 * căn tầng là phần thêm, không được chặn mở trang.
 *
 * shortcut: chỉ trang đầu N58 (20 bộ mới nhất); dự án có hơn 20 bộ thì bộ cũ hơn không được căn — đọc theo cursor khi cần.
 */
export async function readStackShifts(
  sets: Pick<DrawingSetClient, 'list' | 'read' | 'readBuilding'>,
  projectId: string,
  signal?: AbortSignal,
): Promise<StackShifts> {
  const listed = await sets.list({ projectId, signal });
  if (!listed.ok) return new Map();
  const confirmed = listed.data.items.filter((item) => item.status === 'confirmed');
  const found = await Promise.all(
    confirmed.map(async ({ id: setId }) => {
      const [set, building] = await Promise.all([
        sets.read({ projectId, setId, signal }),
        sets.readBuilding({ projectId, setId, signal }),
      ]);
      return set.ok && building.ok
        ? stackShiftsOf(set.data.views, building.data.stacking)
        : new Map<string, StackShift>();
    }),
  );
  const shifts = new Map<string, StackShift>();

  for (const one of found)
    for (const [floorId, shift] of one) if (!shifts.has(floorId)) shifts.set(floorId, shift);

  return shifts;
}

/** Lối của trang 3D: client bộ hồ sơ nạp lười (không vào gói đầu), mọi lỗi → rỗng = dựng như trước, không căn. */
export const loadStackShifts = (projectId: string, signal?: AbortSignal): Promise<StackShifts> =>
  import('@/api/drawingSetClient')
    .then(({ createAppDrawingSetClient }) =>
      readStackShifts(createAppDrawingSetClient(), projectId, signal),
    )
    .catch(() => new Map());
