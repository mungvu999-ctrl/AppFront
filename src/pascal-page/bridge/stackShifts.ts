import type { DrawingSetClient } from '@/api/drawingSetClient';
import { reportError } from '@/lib/errors';
import { stackShiftsOf, type StackShift } from '@/lib/pascal/floorAlignment';

/** Độ dời chồng tầng tin được theo id tầng trên (NHA-11b). */
export type StackShifts = ReadonlyMap<string, StackShift>;

type Sets = Pick<DrawingSetClient, 'list' | 'read' | 'readBuilding'>;

/** Ngân sách của lượt đọc lúc mở trang: quá hạn → không căn (cảnh đứng yên, không áp muộn). */
export const STACK_READ_BUDGET_MS = 2500;

const isAbort = (error: unknown): boolean =>
  (error as { kind?: unknown } | null)?.kind === 'aborted' ||
  (error instanceof DOMException && error.name === 'AbortError');

/** Báo một lần mỗi chỗ hỏng (dự án, bộ, bước, loại lỗi qua `reportError`); huỷ (rời trang, hết ngân sách) thì im. */
const report = (error: unknown, context: Readonly<Record<string, string>>): void => {
  if (!isAbort(error)) reportError(error, { source: 'stackShifts', ...context });
};

/**
 * Tầng trên một bộ phủ (độ dời hay `null` khi không tin); đọc hỏng → không phủ gì, kèm báo lỗi. `building` đọc TRƯỚC:
 * công tắc `DRAWING_SET_ENABLED` tắt (`enabled: false`) hay bộ chưa chồng tầng thì không đọc N57 (NO-687 d).
 */
async function readSet(
  sets: Sets,
  projectId: string,
  setId: string,
  signal?: AbortSignal,
): Promise<Map<string, StackShift | null>> {
  const building = await sets.readBuilding({ projectId, setId, signal });
  if (!building.ok) {
    report(building.error, { projectId, setId, step: 'building' });
    return new Map();
  }
  if (!building.data.enabled || Object.keys(building.data.stacking ?? {}).length === 0)
    return new Map();
  const set = await sets.read({ projectId, setId, signal });
  if (!set.ok) report(set.error, { projectId, setId, step: 'read' });
  return set.ok ? stackShiftsOf(set.data.views, building.data.stacking) : new Map();
}

/**
 * NHA-11b — độ dời chồng tầng tin được của các bộ hồ sơ đã xác nhận trong dự án, theo id tầng trên, để trang 3D căn
 * tầng trên lúc dựng cảnh (`toPascalScene({ stackShifts })`). Mỗi bộ cần N57 (hình → tầng đích) và route `building`.
 * Bộ mới nhất thắng THEO PHỦ, trước khi lọc tin cậy: tầng mà bộ mới hơn đã phủ (kể cả cặp không tin) thì bộ cũ hơn không
 * được lấp. Mỗi bộ đọc riêng (`allSettled`): một bộ hỏng không làm mất độ dời của bộ khác.
 *
 * shortcut: chỉ trang đầu N58 (20 bộ mới nhất); dự án có hơn 20 bộ thì bộ cũ hơn không được căn — đọc theo cursor khi cần.
 */
export async function readStackShifts(
  sets: Sets,
  projectId: string,
  signal?: AbortSignal,
): Promise<StackShifts> {
  const listed = await sets.list({ projectId, signal });
  if (!listed.ok) {
    report(listed.error, { projectId, step: 'list' });
    return new Map();
  }
  // N58 hứa "mới trước"; sắp lại theo `createdAt` để "bộ mới nhất thắng" không dựa vào thứ tự đó (cùng giờ: giữ thứ tự N58).
  const confirmed = listed.data.items
    .filter((item) => item.status === 'confirmed')
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  const settled = await Promise.allSettled(
    confirmed.map(({ id }) => readSet(sets, projectId, id, signal)),
  );
  const covered = new Map<string, StackShift | null>();

  settled.forEach((result, index) => {
    if (result.status === 'rejected')
      report(result.reason, { projectId, setId: confirmed[index]?.id ?? '', step: 'set' });
    else
      for (const [floorId, shift] of result.value)
        if (!covered.has(floorId)) covered.set(floorId, shift);
  });

  return new Map([...covered].filter((entry): entry is [string, StackShift] => entry[1] !== null));
}

/**
 * Lối của trang 3D: client bộ hồ sơ nạp lười (không vào gói đầu), cắt sau `budgetMs` (huỷ các lượt đọc còn treo),
 * mọi lỗi → rỗng = dựng như trước, không căn. Không bao giờ ném.
 */
export function loadStackShifts(
  projectId: string,
  signal?: AbortSignal,
  budgetMs = STACK_READ_BUDGET_MS,
): Promise<StackShifts> {
  const controller = new AbortController();
  const stop = (): void => controller.abort();
  signal?.addEventListener('abort', stop, { once: true });
  const timer = setTimeout(() => {
    report({ kind: 'timeout' }, { projectId, step: 'budget' });
    stop();
  }, budgetMs);
  const expired = new Promise<StackShifts>((resolve) =>
    controller.signal.addEventListener('abort', () => resolve(new Map()), { once: true }),
  );
  const read = import('@/api/drawingSetClient').then(({ createAppDrawingSetClient }) =>
    readStackShifts(createAppDrawingSetClient(), projectId, controller.signal),
  );

  return Promise.race([read, expired])
    .catch((error: unknown) => {
      report(error, { projectId, step: 'load' });
      return new Map<string, StackShift>();
    })
    .finally(() => {
      clearTimeout(timer);
      signal?.removeEventListener('abort', stop);
    });
}
