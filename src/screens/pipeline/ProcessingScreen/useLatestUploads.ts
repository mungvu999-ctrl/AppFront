import { useQuery, type UseQueryResult } from '@tanstack/react-query';

import type { LatestFloorUpload } from '@/api/client';
import { queryKeys } from '@/lib/query/queryKeys';

import type { ProcessingGateway } from './processingGateway';

/** Nhịp hỏi lại N7 khi còn tầng chưa có ảnh xem trước, và trần số lượt đọc (~60 s). */
export const SOURCE_IMAGE_POLL_MS = 1500;
export const SOURCE_IMAGE_MAX_READS = 40;

/**
 * N7 — lượt tải mới nhất của từng tầng. Trang đã nắn (`sourceImageUrl`) chỉ có sau bước
 * đầu của lượt chạy, nên còn tầng thiếu ảnh thì hỏi lại; có trần để không hỏi mãi (NHA-43).
 */
export function useLatestUploads(
  projectId: string,
  readLatestUploads: ProcessingGateway['readLatestUploads'],
  enabled: boolean,
): UseQueryResult<readonly LatestFloorUpload[]> {
  return useQuery({
    queryKey: queryKeys.progress.latestUploads(projectId),
    queryFn: async ({ signal }): Promise<readonly LatestFloorUpload[]> => {
      const result = await readLatestUploads({ projectId, signal });

      if (!result.ok) {
        throw result.error;
      }

      return result.data;
    },
    enabled,
    refetchInterval: (query) =>
      query.state.dataUpdateCount < SOURCE_IMAGE_MAX_READS &&
      query.state.data?.some((upload) => upload.sourceImageUrl === undefined) === true
        ? SOURCE_IMAGE_POLL_MS
        : false,
  });
}
