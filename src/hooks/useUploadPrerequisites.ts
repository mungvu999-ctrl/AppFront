/**
 * K19 L5 — "Trước khi tải bản vẽ": dự án phải có phong cách (`sceneStyle`) và loại nhà (`houseType`) trong cài đặt
 * (N5/N6) thì mới được tải bản vẽ, một tờ hay cả bộ hồ sơ. Chặn ở màn tải, không ở bước tạo dự án, nên dự án cũ
 * cũng phải chọn. Ghi = PUT đủ thân của bản N5 vừa đọc (`baseVersion` = `revision` của nó) kèm hai trường, cùng khuôn
 * `useDetectFurniture`; 409 thì đọc lại bản mới, giữ lựa chọn đang dở và nói ra để người dùng lưu lại.
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { settingsForWrite, type ProjectHouseType, type ProjectSettingsBody } from '@/api/schemas/projectSettings';
import { toAppError } from '@/lib/errors';
import type { SceneStyleId } from '@/lib/pascal/sceneStyles';
import { queryKeys } from '@/lib/query/queryKeys';

import { loadSeparateUnitsClient, type SeparateUnitsApi } from './useSeparateUnitsFlag';

export const PREREQUISITES_SAVE_ERROR = 'Chưa lưu được phong cách và loại nhà. Thử lại sau.';
export const PREREQUISITES_CONFLICT =
  'Cài đặt dự án vừa được đổi ở nơi khác. Đã tải bản mới nhất, kiểm lại lựa chọn rồi bấm lưu lần nữa.';
export const PREREQUISITES_LOAD_ERROR = 'Chưa đọc được cài đặt dự án nên chưa tải bản vẽ được. Thử lại.';

export const uploadPrerequisitesQueryKey = (projectId: string) =>
  [...queryKeys.project.detail(projectId), 'settings', 'uploadPrerequisites'] as const;

export interface UploadChoice {
  readonly sceneStyle?: SceneStyleId;
  readonly houseType?: ProjectHouseType;
}

export interface UploadPrerequisitesState {
  /** `loading` / `error`: chưa biết, vùng tải khoá. `missing`: thiếu một trong hai. `ready`: đủ. */
  readonly status: 'loading' | 'error' | 'missing' | 'ready';
  /** Vùng tải bị khoá: chưa đủ, hoặc người dùng đang đổi lựa chọn. */
  readonly isLocked: boolean;
  /** Lựa chọn đã lưu ở dự án. */
  readonly saved: UploadChoice;
  /** Lựa chọn đang hiện trên thẻ: bản nháp đè lên bản đã lưu. */
  readonly draft: UploadChoice;
  /** Người dùng sửa được cài đặt dự án; không thì thẻ chỉ báo, không có nút lưu. */
  readonly canEdit: boolean;
  readonly isEditing: boolean;
  readonly isSaving: boolean;
  /** Câu lỗi lưu, câu 409 hay câu đọc hỏng; `null` = không có gì để báo. */
  readonly notice: string | null;
  readonly setSceneStyle: (next: SceneStyleId) => void;
  readonly setHouseType: (next: ProjectHouseType) => void;
  readonly save: () => void;
  readonly startEdit: () => void;
  readonly cancelEdit: () => void;
  readonly retry: () => void;
}

interface Loaded extends UploadChoice {
  readonly revision: number;
  readonly body: ProjectSettingsBody;
}

class ConflictError extends Error {}

export function useUploadPrerequisites(
  projectId: string,
  { canEdit, api }: { readonly canEdit: boolean; readonly api?: SeparateUnitsApi | undefined },
): UploadPrerequisitesState {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<UploadChoice>({});
  const [isEditing, setIsEditing] = useState(false);
  const query = useQuery({
    queryKey: uploadPrerequisitesQueryKey(projectId),
    enabled: projectId !== '',
    retry: false,
    queryFn: async (): Promise<Loaded> => {
      const result = await (await loadSeparateUnitsClient(api)).projectSettings.read({ projectId });
      if (!result.ok) throw new Error('project settings unavailable');
      const { revision, body } = settingsForWrite(result.data);
      return {
        revision,
        body,
        ...(body.sceneStyle !== undefined ? { sceneStyle: body.sceneStyle } : {}),
        ...(body.houseType !== undefined ? { houseType: body.houseType } : {}),
      };
    },
  });
  const mutation = useMutation({
    mutationFn: async ({ base, choice }: { base: Loaded; choice: Required<UploadChoice> }) => {
      const client = await loadSeparateUnitsClient(api);
      const body: ProjectSettingsBody = { ...base.body, ...choice };
      const saved = await client.projectSettings.replace({ projectId, baseVersion: base.revision, body });
      if (!saved.ok) throw toAppError(saved.error).kind === 'conflict' ? new ConflictError() : new Error('not saved');
      return saved.data;
    },
    onSuccess: () => {
      setDraft({});
      setIsEditing(false);
      void queryClient.invalidateQueries({ queryKey: [...queryKeys.project.detail(projectId), 'settings'] });
    },
    onError: (error) => {
      if (error instanceof ConflictError) void query.refetch();
    },
  });

  const data = query.data;
  const saved: UploadChoice = data === undefined ? {} : { ...(data.sceneStyle ? { sceneStyle: data.sceneStyle } : {}), ...(data.houseType ? { houseType: data.houseType } : {}) };
  const status = query.isPending ? 'loading' : query.isError || data === undefined ? 'error' : saved.sceneStyle && saved.houseType ? 'ready' : 'missing';
  const errorNotice = mutation.error instanceof ConflictError ? PREREQUISITES_CONFLICT : mutation.isError ? PREREQUISITES_SAVE_ERROR : null;
  const current: UploadChoice = { ...saved, ...draft };

  return {
    status,
    isLocked: status !== 'ready' || isEditing,
    saved,
    draft: current,
    canEdit,
    isEditing,
    isSaving: mutation.isPending,
    notice: status === 'error' ? PREREQUISITES_LOAD_ERROR : errorNotice,
    setSceneStyle: (sceneStyle) => setDraft((prev) => ({ ...prev, sceneStyle })),
    setHouseType: (houseType) => setDraft((prev) => ({ ...prev, houseType })),
    save: () => {
      const { sceneStyle, houseType } = current;
      if (!canEdit || data === undefined || sceneStyle === undefined || houseType === undefined || mutation.isPending) return;
      mutation.mutate({ base: data, choice: { sceneStyle, houseType } });
    },
    startEdit: () => setIsEditing(true),
    cancelEdit: () => {
      setDraft({});
      setIsEditing(false);
      mutation.reset();
    },
    retry: () => void query.refetch(),
  };
}
