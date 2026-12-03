import type { ProjectSettingsMember } from './projectSettingsGateway';

/**
 * BUG-64: id của người duy nhất sửa được dự án, hay `null` khi có từ hai người trở lên.
 *
 * Gương của `_is_editor()` ở máy chủ (N4 chặn người sửa cuối, không chặn "admin cuối"): admin hệ
 * thống luôn sửa được, người khác theo quyền dự án nếu có, không thì theo vai; người chưa kích hoạt
 * không tính. Đếm admin hệ thống từng chặn gỡ admin "Chỉ xem" khi chủ dự án là kỹ sư.
 */
export function soleEditorIdOf(members: readonly ProjectSettingsMember[], pendingIds: ReadonlySet<string>): string | null {
  const editors = members.filter(
    (member) => !pendingIds.has(member.id) && (member.role === 'admin' || (member.projectRole ?? member.role) !== 'viewer'),
  );
  return editors.length === 1 ? (editors[0]?.id ?? null) : null;
}
