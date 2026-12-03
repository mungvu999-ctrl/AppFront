/**
 * SHR-02: đổi quyền riêng của một thành viên trong dự án này (`PATCH /projects/{id}/members/{userId}`,
 * AppBack `members_update_member`). Đổi được lại ngay, nên không hỏi trước: toast kèm "Hoàn tác" (A8).
 *
 * Tệp riêng vì `useProjectMembers`/`projectSettingsGateway` đã chạm trần độ dài (R-22). Gọi thẳng
 * `createAppHttpClient` như `shareDialogGateway`, không qua `ApiClient`.
 */
import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { createAppHttpClient } from '@/api/appClient';
import { ENDPOINTS } from '@/api/endpoints';
import type { HttpError, Result } from '@/lib/http/types';
import { applyInvalidation } from '@/lib/query/invalidation';

import { MEMBER_ACCESS_LABELS, MEMBER_ACCESS_OPTIONS, type MemberAccess } from './useProjectMembers';

type WireRole = 'engineer' | 'viewer' | null;
export type SendMemberAccess = (input: {
  readonly projectId: string;
  readonly userId: string;
  readonly role: WireRole;
}) => Promise<Result<unknown, HttpError>>;
export type ChangeMemberAccess = (userId: string, name: string, from: MemberAccess, to: MemberAccess) => void;
interface Toast {
  readonly message: string;
  readonly onUndo?: () => void;
  readonly state?: 'attention' | 'violation';
}

const sendOverHttp: SendMemberAccess = async ({ projectId, userId, role }) =>
  await createAppHttpClient().patch<unknown, { role: WireRole }>(ENDPOINTS.members.update(projectId, userId), {
    body: { role },
  });

/** Nhãn dòng thành viên ("Được sửa"/"Chỉ xem"/vắng) → giá trị của ô chọn. */
export function accessOfLabel(label: string | null | undefined): MemberAccess {
  return label === MEMBER_ACCESS_LABELS.engineer ? 'engineer' : label === MEMBER_ACCESS_LABELS.viewer ? 'viewer' : 'system';
}

const labelOf = (access: MemberAccess): string =>
  MEMBER_ACCESS_OPTIONS.find((option) => option.value === access)?.label ?? access;

export function useMemberAccess(options: {
  readonly projectId: string;
  readonly onToast?: ((toast: Toast) => void) | undefined;
  readonly send?: SendMemberAccess;
}): ChangeMemberAccess {
  const queryClient = useQueryClient();
  const { projectId, onToast } = options;
  const send = options.send ?? sendOverHttp;

  return useCallback<ChangeMemberAccess>(
    (userId, name, from, to) => {
      const apply = async (access: MemberAccess, undo: MemberAccess | null): Promise<void> => {
        const result = await send({ projectId, userId, role: access === 'system' ? null : access });
        applyInvalidation(queryClient, 'removeProjectMember', { projectId });
        if (!result.ok) {
          const message =
            result.error.code === 'MEMBER_LAST_EDITOR'
              ? `Chưa đổi được quyền của ${name}: dự án cần ít nhất một người sửa được.`
              : `Chưa đổi được quyền của ${name}. Hãy thử lại.`;
          onToast?.({ message, state: 'violation' });
          return;
        }
        onToast?.({
          message: `Quyền của ${name} trong dự án: ${labelOf(access)}`,
          ...(undo === null ? {} : { onUndo: () => void apply(undo, null) }),
        });
      };
      if (from !== to) void apply(to, from);
    },
    [projectId, onToast, send, queryClient],
  );
}
