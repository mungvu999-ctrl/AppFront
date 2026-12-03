import { act, cleanup, fireEvent, render, renderHook, screen, within } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import viMessages from '@/i18n/vi.json';
import { expectAccessible } from '@/lib/testing/expectAccessible';
import { expectVietnamese } from '@/lib/testing/expectVietnamese';
import { installFakeClock, type FakeClock } from '@/lib/testing/fakeClock';
import { queryKeys } from '@/lib/query/queryKeys';

import { MembersTab, type MembersTabProps } from './MembersTab';
import { createProjectSettingsGateway } from './projectSettingsGateway';
import {
  ADMIN_USER,
  ENGINEER_USER,
  NEWCOMER_USER,
  PROJECT_ID,
  createFakeServer,
  createHookWrapper,
  httpError,
  installMatchMedia,
  networkError,
  type FakeServer,
} from './settingsTestKit';
import { useProjectSettings, type UseProjectSettingsOptions } from './useProjectSettings';

beforeAll(() => {
  installMatchMedia();
});

afterEach(() => {
  cleanup();
});

const noop = (): void => undefined;

const ROLE_OPTIONS = [
  { value: 'admin', label: 'Quản trị' },
  { value: 'engineer', label: 'Kỹ sư' },
  { value: 'viewer', label: 'Người xem' },
] as const;

const OPEN_ROLE_DIALOG = {
  state: 'open',
  memberName: 'Nguyễn Bình',
  fromLabel: 'Kỹ sư',
  toLabel: 'Người xem',
  consequence: 'Nguyễn Bình sẽ không còn sửa được bản vẽ, tầng hay cài đặt ở các dự án đó.',
  projects: [{ id: 'prj_hq', name: 'Toà nhà HQ Renovation' }, { id: 'prj_bn', name: 'Nhà máy Bắc Ninh' }],
  error: null,
  isSubmitting: false,
} as const;

const LAST_EDITOR_SENTENCE =
  'Chưa hạ được vai: Nguyễn Bình là người sửa cuối cùng của ít nhất một dự án. Hãy cho thêm một người có quyền sửa vào dự án đó trước.';

function tabProps(overrides: Partial<MembersTabProps> = {}): MembersTabProps {
  return {
    state: 'success',
    canEdit: true,
    members: [
      { id: 'usr_admin', name: 'Phạm An', email: '', role: 'admin', roleLabel: 'Quản trị', initials: 'PA', removeLabel: 'Gỡ Phạm An', canChangeRole: false, roleOptions: ROLE_OPTIONS },
      { id: 'usr_eng', name: 'Nguyễn Bình', email: '', role: 'engineer', roleLabel: 'Kỹ sư', initials: 'NB', removeLabel: 'Gỡ Nguyễn Bình', canChangeRole: true, roleOptions: ROLE_OPTIONS },
    ],
    roleChangeDialog: { state: 'closed' },
    requestRoleChange: noop,
    confirmRoleChange: noop,
    cancelRoleChange: noop,
    memberCountLabel: '2 thành viên',
    memberEmail: '',
    memberAccess: 'system',
    memberError: null,
    isAddingMember: false,
    isAddMemberLocked: false,
    memberRemoveDialog: null,
    setMemberEmail: noop,
    setMemberAccess: noop,
    addMember: noop,
    requestRemoveMember: noop,
    confirmRemoveMember: noop,
    cancelRemoveMember: noop,
    inviteEmail: null,
    isInvitingMember: false,
    inviteMember: noop,
    ...overrides,
  };
}

const SECOND_ADMIN = { ...ENGINEER_USER, id: 'usr_admin_2', name: 'Admin Hai', email: 'admin2@example.com', role: 'admin' as const };

describe('MembersTab (view)', () => {
  it('không còn câu "chỉ để xem trong bản này"', () => {
    render(<MembersTab {...tabProps()} />);

    expect(screen.queryByText(/chỉ để xem/u)).not.toBeInTheDocument();
    expect(screen.getByText('2 thành viên')).toBeInTheDocument();
  });

  it('canEdit: ô email có nhãn, nút thêm, và mỗi dòng một nút gỡ có tên người trong nhãn', () => {
    render(<MembersTab {...tabProps()} />);

    expect(screen.getByRole('textbox', { name: viMessages.project.settings.members.emailLabel })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: viMessages.project.settings.members.addAction })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Gỡ Phạm An' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Gỡ Nguyễn Bình' })).toBeInTheDocument();
  });

  it('!canEdit: ô, nút thêm và nút gỡ rời khỏi DOM, danh sách vẫn đọc được', () => {
    render(<MembersTab {...tabProps({ canEdit: false })} />);

    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByText('Phạm An')).toBeInTheDocument();
  });

  it('gõ email, bấm thêm và gửi biểu mẫu đều gọi hành động của hook', () => {
    const setMemberEmail = vi.fn();
    const addMember = vi.fn();
    render(<MembersTab {...tabProps({ setMemberEmail, addMember })} />);

    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'a@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: viMessages.project.settings.members.addAction }));

    expect(setMemberEmail).toHaveBeenCalledWith('a@example.com');
    expect(addMember).toHaveBeenCalledTimes(1);
  });

  it('lỗi hiện dưới ô, và nút thêm khoá khi bị giới hạn tần suất', () => {
    render(
      <MembersTab
        {...tabProps({ memberError: viMessages.project.settings.members.rateLimited, isAddMemberLocked: true })}
      />,
    );

    expect(screen.getByText(viMessages.project.settings.members.rateLimited)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: viMessages.project.settings.members.addAction })).toBeDisabled();
  });

  it('nút gỡ báo mã người cần gỡ', () => {
    const requestRemoveMember = vi.fn();
    render(<MembersTab {...tabProps({ requestRemoveMember })} />);

    fireEvent.click(screen.getByRole('button', { name: 'Gỡ Nguyễn Bình' }));

    expect(requestRemoveMember).toHaveBeenCalledWith('usr_eng');
  });

  it('hộp thoại gỡ: có lỗi trong hộp, xác nhận gọi hook, Esc đóng (A12)', () => {
    const confirmRemoveMember = vi.fn();
    const cancelRemoveMember = vi.fn();
    render(
      <MembersTab
        {...tabProps({
          confirmRemoveMember,
          cancelRemoveMember,
          memberRemoveDialog: {
            title: 'Gỡ Phạm An khỏi dự án?',
            message: 'Người này sẽ không còn truy cập được dự án.',
            error: viMessages.project.settings.members.lastEditor,
            confirmLabel: 'Gỡ',
            cancelLabel: 'Để nguyên',
            isRunning: false,
            isBlocked: false,
          },
        })}
      />,
    );

    const dialog = within(screen.getByRole('dialog'));

    expect(dialog.getByText('Gỡ Phạm An khỏi dự án?')).toBeInTheDocument();
    expect(dialog.getByRole('alert')).toHaveTextContent(viMessages.project.settings.members.lastEditor);

    fireEvent.click(dialog.getByRole('button', { name: 'Gỡ' }));
    expect(confirmRemoveMember).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(cancelRemoveMember).toHaveBeenCalledTimes(1);
  });

  it('rỗng thì vẫn có ô thêm người; đang tải thì khung xương', () => {
    const { unmount } = render(<MembersTab {...tabProps({ members: [], memberCountLabel: '0 thành viên' })} />);

    expect(screen.getByText('Chưa có thành viên nào')).toBeInTheDocument();
    expect(screen.getByRole('textbox')).toBeInTheDocument();
    unmount();

    render(<MembersTab {...tabProps({ state: 'loading' })} />);

    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('tiếng Việt có dấu và dùng được bằng bàn phím', () => {
    const { container } = render(<MembersTab {...tabProps()} />);

    expectVietnamese(container);
    expectAccessible(container, { ignoreSelector: '[role="dialog"], button[tabindex="-1"]' });
  });
});

describe('MembersTab · quyền riêng trong dự án (U24)', () => {
  it('ô "Quyền trong dự án" đổi quyền của người sắp thêm', () => {
    const setMemberAccess = vi.fn();
    render(<MembersTab {...tabProps({ setMemberAccess })} />);

    fireEvent.click(screen.getByRole('combobox', { name: 'Quyền trong dự án' }));
    fireEvent.click(screen.getByRole('option', { name: 'Chỉ xem' }));

    expect(setMemberAccess).toHaveBeenCalledWith('viewer');
  });

  it('dòng có quyền riêng hiện nhãn quyền cạnh vai toàn hệ thống', () => {
    const members = tabProps().members.map((member) =>
      member.id === 'usr_eng' ? { ...member, projectAccessLabel: 'Chỉ xem' } : member,
    );
    render(<MembersTab {...tabProps({ members })} />);

    expect(screen.getByText('Chỉ xem')).toHaveAttribute('title', 'Quyền trong riêng dự án này');
  });
});

describe('MembersTab · vai toàn hệ thống (N4-03)', () => {
  it('quản trị viên thấy Select vai; người không có quyền đổi thấy Badge có lời chỉ đường', () => {
    render(<MembersTab {...tabProps()} />);

    expect(screen.getByText('Vai (toàn hệ thống)')).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Vai toàn hệ thống của Nguyễn Bình' })).toBeInTheDocument();
    cleanup();

    const members = tabProps().members.map((member) => ({ ...member, canChangeRole: false }));
    render(<MembersTab {...tabProps({ canEdit: false, members })} />);

    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
    expect(screen.getByText('Kỹ sư')).toHaveAttribute('title', 'Vai toàn hệ thống — nhờ quản trị viên đổi');
  });

  it('dòng của chính mình không có Select', () => {
    render(<MembersTab {...tabProps()} />);

    expect(screen.queryByRole('combobox', { name: 'Vai toàn hệ thống của Phạm An' })).not.toBeInTheDocument();
    expect(screen.getAllByRole('combobox', { name: /^Vai toàn hệ thống/u })).toHaveLength(1);
    expect(screen.getByText('Quản trị')).toHaveAttribute('title', 'Vai toàn hệ thống — nhờ quản trị viên đổi');
  });

  it('chọn vai thì xin đổi (chưa ghi); hộp nêu A → B và các dự án; Đổi vai gọi xác nhận', () => {
    const requestRoleChange = vi.fn();
    const confirmRoleChange = vi.fn();
    const { rerender } = render(<MembersTab {...tabProps({ requestRoleChange, confirmRoleChange })} />);

    fireEvent.click(screen.getByRole('combobox', { name: 'Vai toàn hệ thống của Nguyễn Bình' }));
    fireEvent.click(screen.getByRole('option', { name: 'Người xem' }));
    expect(requestRoleChange).toHaveBeenCalledWith('usr_eng', 'viewer');
    expect(confirmRoleChange).not.toHaveBeenCalled();

    rerender(<MembersTab {...tabProps({ requestRoleChange, confirmRoleChange, roleChangeDialog: OPEN_ROLE_DIALOG })} />);
    const dialog = within(screen.getByRole('dialog'));

    expect(dialog.getByText('Đổi vai Nguyễn Bình: Kỹ sư → Người xem')).toBeInTheDocument();
    expect(dialog.getByText('Toà nhà HQ Renovation')).toBeInTheDocument();
    expect(dialog.getByText('Nhà máy Bắc Ninh')).toBeInTheDocument();

    fireEvent.click(dialog.getByRole('button', { name: 'Đổi vai' }));
    expect(confirmRoleChange).toHaveBeenCalledTimes(1);
  });

  it('vai hiện tại so theo mã vai, không theo nhãn: nhãn dòng khác nhãn tuỳ chọn vẫn không mở hộp khi chọn lại vai cũ (RV4#5)', () => {
    const requestRoleChange = vi.fn();
    const members = tabProps().members.map((member) =>
      member.id === 'usr_eng' ? { ...member, roleLabel: 'Kỹ sư (nhãn cũ)' } : member,
    );
    render(<MembersTab {...tabProps({ members, requestRoleChange })} />);

    fireEvent.click(screen.getByRole('combobox', { name: 'Vai toàn hệ thống của Nguyễn Bình' }));
    fireEvent.click(screen.getByRole('option', { name: 'Kỹ sư' }));
    expect(requestRoleChange).not.toHaveBeenCalled();
  });

  it('hộp đổi vai liệt kê đủ hai dự án trùng tên (khoá theo mã dự án, RV4#4)', () => {
    const projects = [{ id: 'prj_1', name: 'Nhà A' }, { id: 'prj_2', name: 'Nhà A' }];
    render(<MembersTab {...tabProps({ roleChangeDialog: { ...OPEN_ROLE_DIALOG, projects } })} />);

    expect(within(screen.getByRole('dialog')).getAllByText('Nhà A')).toHaveLength(2);
  });

  it('MEMBER_LAST_EDITOR: câu dễ hiểu ngay trong hộp, Select vẫn giữ vai cũ', () => {
    render(
      <MembersTab {...tabProps({ roleChangeDialog: { ...OPEN_ROLE_DIALOG, error: LAST_EDITOR_SENTENCE } })} />,
    );

    expect(within(screen.getByRole('dialog')).getByRole('alert')).toHaveTextContent(LAST_EDITOR_SENTENCE);
    expect(screen.getByRole('combobox', { name: 'Vai toàn hệ thống của Nguyễn Bình' })).toHaveTextContent('Kỹ sư');
  });

  it('câu hậu quả nằm ngay dưới tiêu đề, trước danh sách dự án', () => {
    render(<MembersTab {...tabProps({ roleChangeDialog: OPEN_ROLE_DIALOG })} />);

    const consequence = within(screen.getByRole('dialog')).getByText(OPEN_ROLE_DIALOG.consequence);
    const firstProject = within(screen.getByRole('dialog')).getByText('Toà nhà HQ Renovation');

    expect(consequence.compareDocumentPosition(firstProject) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('Huỷ hoặc Esc chỉ đóng hộp, không xác nhận', () => {
    const cancelRoleChange = vi.fn();
    const confirmRoleChange = vi.fn();
    render(<MembersTab {...tabProps({ cancelRoleChange, confirmRoleChange, roleChangeDialog: OPEN_ROLE_DIALOG })} />);

    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Huỷ' }));
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });

    expect(cancelRoleChange).toHaveBeenCalledTimes(2);
    expect(confirmRoleChange).not.toHaveBeenCalled();
  });
});

describe('thành viên trong useProjectSettings', () => {
  let clock: FakeClock;

  beforeEach(() => {
    clock = installFakeClock();
  });

  afterEach(() => {
    clock.restore();
  });

  async function tick(durationMs: number): Promise<void> {
    await act(async () => {
      await clock.advance(durationMs);
    });
  }

  async function mount(
    server: FakeServer,
    options: Partial<UseProjectSettingsOptions> & { readonly roles?: UseProjectSettingsOptions['roles'] } = {},
  ) {
    const { queryClient, wrapper } = createHookWrapper();
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
    const gateway = createProjectSettingsGateway(server.client);
    const onToast = vi.fn();
    const hook = renderHook(
      () =>
        useProjectSettings({
          gateway,
          projectId: PROJECT_ID,
          roles: ['admin'],
          now: clock.epochMs,
          isOnline: () => true,
          onToast,
          ...options,
        }),
      { wrapper },
    );

    await tick(0);
    invalidate.mockClear();

    return { ...hook, onToast, invalidate };
  }

  const invalidatedKeys = (invalidate: { mock: { calls: readonly (readonly unknown[])[] } }): unknown[] =>
    invalidate.mock.calls.map((call) => (call[0] as { queryKey: unknown }).queryKey);

  async function addEmail(hook: Awaited<ReturnType<typeof mount>>, email: string): Promise<void> {
    act(() => {
      hook.result.current.setMemberEmail(email);
    });
    await act(async () => {
      hook.result.current.addMember();
      await clock.flushMicrotasks();
    });
  }

  it('G2-15: người vừa thêm hiện ngay trong danh sách, không chờ tải lại', async () => {
    const server = await createFakeServer();
    const hook = await mount(server);

    // Chặn lượt tải lại: dòng mới phải đến từ bộ đệm vừa ghi, không từ máy chủ.
    hook.invalidate.mockResolvedValue(undefined);
    await addEmail(hook, 'newcomer@example.com');

    expect(hook.result.current.members.map((member) => member.name)).toContain('Newcomer');
    expect(hook.result.current.memberCountLabel).toBe('3 thành viên');
  });

  it('U24: chọn "Chỉ xem" thì N3 gửi role viewer; mặc định không gửi role', async () => {
    const server = await createFakeServer();
    const hook = await mount(server);

    await addEmail(hook, 'newcomer@example.com');
    expect(server.membersAdd.mock.calls[0]?.[0]).not.toHaveProperty('role');

    act(() => {
      hook.result.current.setMemberAccess('viewer');
    });
    await addEmail(hook, 'other@example.com');

    expect(server.membersAdd.mock.calls[1]?.[0]).toMatchObject({ email: 'other@example.com', role: 'viewer' });
  });

  it('U24: người đọc là người xem trong dự án này thì không sửa được, dù vai hệ thống là kỹ sư', async () => {
    const server = await createFakeServer({ members: [ADMIN_USER, { ...ENGINEER_USER, projectRole: 'viewer' }] });
    const hook = await mount(server, { roles: ['engineer'], currentUserId: ENGINEER_USER.id });

    expect(hook.result.current.canEdit).toBe(false);
    expect(hook.result.current.members.find((member) => member.id === ENGINEER_USER.id)?.projectAccessLabel).toBe(
      'Chỉ xem',
    );
  });

  it('thêm thật: toast nói rõ hậu quả, vô hiệu hoá chi tiết dự án, hoàn tác gọi N4', async () => {
    const server = await createFakeServer();
    const hook = await mount(server);

    await addEmail(hook, ' Newcomer@Example.com ');

    // BUG-510: the click's 429 must come back at once — the add opts out of the client's 429 ladder.
    expect(server.membersAdd.mock.calls[0]?.[0]).toMatchObject({
      email: 'newcomer@example.com',
      failFastOnRateLimit: true,
    });
    expect(hook.onToast).toHaveBeenCalledTimes(1);

    const toast = hook.onToast.mock.calls[0]?.[0] as { message: string; onUndo?: () => void };

    expect(toast.message).toBe('Đã thêm Newcomer vào dự án.');
    expect(invalidatedKeys(hook.invalidate)).toContainEqual(queryKeys.project.detail(PROJECT_ID));
    expect(hook.result.current.memberEmail).toBe('');

    await act(async () => {
      toast.onUndo?.();
      await clock.flushMicrotasks();
    });

    expect(server.membersRemove.mock.calls[0]?.[0]).toMatchObject({ projectId: PROJECT_ID, userId: NEWCOMER_USER.id });
  });

  // BUG-207: the undo that failed is an error toast (red dot), not a plain notice.
  it('hoàn tác thêm người hỏng: toast lỗi mang trạng thái violation (BUG-207)', async () => {
    const server = await createFakeServer();
    const hook = await mount(server);

    await addEmail(hook, 'newcomer@example.com');
    server.membersRemove.mockResolvedValueOnce({ ok: false, error: httpError(500, 'INTERNAL') });
    await act(async () => {
      (hook.onToast.mock.calls[0]?.[0] as { onUndo?: () => void }).onUndo?.();
      await clock.flushMicrotasks();
    });

    expect(hook.onToast.mock.calls.at(-1)?.[0]).toEqual({ message: 'Không gỡ lại được người vừa thêm.', state: 'violation' });
  });

  it('N4-02: quản trị hệ thống mời ngay tại chỗ, mời xong thêm luôn vào dự án', async () => {
    const server = await createFakeServer();
    const hook = await mount(server);

    server.membersAdd.mockResolvedValueOnce({ ok: false, error: httpError(422, 'MEMBER_USER_UNAVAILABLE') });
    await addEmail(hook, 'newcomer@example.com');

    expect(hook.result.current.inviteEmail).toBe('newcomer@example.com');

    await act(async () => {
      hook.result.current.inviteMember();
      await clock.flushMicrotasks();
    });

    expect(server.membersAdd).toHaveBeenCalledTimes(2);
    expect(hook.result.current.inviteEmail).toBeNull();
    expect((hook.onToast.mock.calls.at(-1)?.[0] as { message: string }).message).toBe(
      'Đã mời Newcomer vào dự án (chờ chấp nhận).',
    );
  });

  it('N4-02: kỹ sư không thấy lối mời', async () => {
    const server = await createFakeServer();
    const hook = await mount(server, { roles: ['engineer'] });

    server.membersAdd.mockResolvedValueOnce({ ok: false, error: httpError(422, 'MEMBER_USER_UNAVAILABLE') });
    await addEmail(hook, 'ghost@example.com');

    expect(hook.result.current.inviteEmail).toBeNull();
  });

  it('MEMBER_USER_UNAVAILABLE: câu chỉ đường mời (N4-02), không toast', async () => {
    const server = await createFakeServer();
    const hook = await mount(server);

    server.membersAdd.mockResolvedValueOnce({ ok: false, error: httpError(422, 'MEMBER_USER_UNAVAILABLE') });
    await addEmail(hook, 'ghost@example.com');

    expect(hook.result.current.memberError).toMatch(/^Không thêm được: chưa có tài khoản nào dùng email này\./u);
    expect(hook.result.current.memberError).toContain('Quản trị › Người dùng');
    expect(hook.onToast).not.toHaveBeenCalled();
  });

  it('422 VALIDATION field email: "địa chỉ email chưa đúng"', async () => {
    const server = await createFakeServer();
    const hook = await mount(server);

    server.membersAdd.mockResolvedValueOnce({ ok: false, error: httpError(422, 'VALIDATION', { field: 'email' }) });
    await addEmail(hook, 'x@example.com');

    expect(hook.result.current.memberError).toBe(viMessages.project.settings.members.badEmail);
  });

  it('email thiếu @ thì báo bằng câu tiếng Việt, không gọi mạng (G3-12)', async () => {
    const server = await createFakeServer();
    const hook = await mount(server);

    await addEmail(hook, 'khongphaiemail');

    expect(hook.result.current.memberError).toBe(viMessages.project.settings.members.badEmail);
    expect(server.membersAdd).not.toHaveBeenCalled();
  });

  it('email trống thì báo ngay, không gọi mạng', async () => {
    const server = await createFakeServer();
    const hook = await mount(server);

    await addEmail(hook, '   ');

    expect(hook.result.current.memberError).toBe(viMessages.project.settings.members.emailRequired);
    expect(server.membersAdd).not.toHaveBeenCalled();
  });

  it('email khác hoa thường của thành viên có sẵn: "đã là thành viên", không gửi, không vé', async () => {
    const server = await createFakeServer();
    const hook = await mount(server);

    await addEmail(hook, 'ENGINEER@example.com');

    expect(server.membersAdd).not.toHaveBeenCalled();
    expect(hook.result.current.memberError).toBe(viMessages.project.settings.members.alreadyMember);
    expect(hook.onToast).not.toHaveBeenCalled();
  });

  it('N3 trả người có trong #24 vừa đọc: không vé, không vô hiệu hoá', async () => {
    const server = await createFakeServer();
    const hook = await mount(server);

    server.membersAdd.mockResolvedValueOnce({ ok: true, data: ADMIN_USER });
    await addEmail(hook, 'someone@example.com');

    expect(server.membersAdd).toHaveBeenCalledTimes(1);
    expect(hook.onToast).not.toHaveBeenCalled();
    expect(hook.result.current.memberError).toBe(viMessages.project.settings.members.alreadyMember);
    expect(invalidatedKeys(hook.invalidate)).toEqual([]);
  });

  it('429 retryAfterSeconds 7: câu không chữ số, nút khoá đúng 60 giây', async () => {
    const server = await createFakeServer();
    const hook = await mount(server);

    server.membersAdd.mockResolvedValueOnce({
      ok: false,
      error: httpError(429, 'RATE_LIMITED', {}, { retryAfterSeconds: 7 }),
    });
    await addEmail(hook, 'a@example.com');

    expect(hook.result.current.memberError).toBe(viMessages.project.settings.members.rateLimited);
    expect(hook.result.current.memberError).not.toMatch(/\d/u);
    expect(hook.result.current.isAddMemberLocked).toBe(true);

    await tick(59_000);
    expect(hook.result.current.isAddMemberLocked).toBe(true);

    // Bấm trong lúc khoá không gửi gì.
    await addEmail(hook, 'a@example.com');
    expect(server.membersAdd).toHaveBeenCalledTimes(1);

    await tick(1_000);
    expect(hook.result.current.isAddMemberLocked).toBe(false);
  });

  it('429 với Retry-After lớn hơn 60 thì khoá theo số lớn hơn', async () => {
    const server = await createFakeServer();
    const hook = await mount(server);

    server.membersAdd.mockResolvedValueOnce({
      ok: false,
      error: httpError(429, 'RATE_LIMITED', {}, { retryAfterSeconds: 90 }),
    });
    await addEmail(hook, 'a@example.com');
    await tick(89_000);

    expect(hook.result.current.isAddMemberLocked).toBe(true);

    await tick(1_000);

    expect(hook.result.current.isAddMemberLocked).toBe(false);
  });

  it('lỗi mạng thì câu chung của màn, và gửi lại cùng email giữ khoá', async () => {
    const server = await createFakeServer();
    const hook = await mount(server);

    server.membersAdd.mockResolvedValueOnce({ ok: false, error: networkError() });
    await addEmail(hook, 'a@example.com');

    expect(hook.result.current.memberError).not.toBeNull();

    await addEmail(hook, 'a@example.com');

    expect(server.membersAdd.mock.calls[1]?.[0].idempotencyKey).toBe(server.membersAdd.mock.calls[0]?.[0].idempotencyKey);
  });

  it('gỡ qua hộp thoại A9: không toast hoàn tác, vô hiệu hoá chi tiết dự án', async () => {
    const server = await createFakeServer();
    const hook = await mount(server);

    act(() => {
      hook.result.current.requestRemoveMember(ENGINEER_USER.id);
    });

    expect(hook.result.current.memberRemoveDialog).toMatchObject({
      title: 'Gỡ Engineer khỏi dự án?',
      error: null,
    });
    expect(server.membersRemove).not.toHaveBeenCalled();

    await act(async () => {
      hook.result.current.confirmRemoveMember();
      await clock.flushMicrotasks();
    });

    expect(server.membersRemove.mock.calls[0]?.[0]).toMatchObject({ userId: ENGINEER_USER.id });
    expect(hook.result.current.memberRemoveDialog).toBeNull();
    expect(invalidatedKeys(hook.invalidate)).toContainEqual(queryKeys.project.detail(PROJECT_ID));
    expect(hook.onToast).toHaveBeenCalledTimes(1);
    expect(hook.onToast.mock.calls[0]?.[0]).not.toHaveProperty('onUndo');
  });

  it('huỷ hộp thoại thì không gỡ', async () => {
    const server = await createFakeServer();
    const hook = await mount(server);

    act(() => {
      hook.result.current.requestRemoveMember(ENGINEER_USER.id);
    });
    act(() => {
      hook.result.current.cancelRemoveMember();
    });

    expect(hook.result.current.memberRemoveDialog).toBeNull();
    expect(server.membersRemove).not.toHaveBeenCalled();
  });

  it('gỡ chính mình: hộp thoại nói mất quyền xem, xong thì gọi callback về dashboard', async () => {
    const server = await createFakeServer({ members: [ADMIN_USER, SECOND_ADMIN] });
    const onSelfRemoved = vi.fn();
    const hook = await mount(server, { currentUserId: ADMIN_USER.id, onSelfRemoved });

    act(() => {
      hook.result.current.requestRemoveMember(ADMIN_USER.id);
    });

    expect(hook.result.current.memberRemoveDialog?.message).toContain('mất quyền xem dự án này');

    await act(async () => {
      hook.result.current.confirmRemoveMember();
      await clock.flushMicrotasks();
    });

    expect(onSelfRemoved).toHaveBeenCalledTimes(1);
    expect(invalidatedKeys(hook.invalidate)).toEqual([]);
  });

  it('MEMBER_LAST_EDITOR: lỗi hiện trong hộp thoại, hộp giữ nguyên, không điều hướng', async () => {
    const server = await createFakeServer({ members: [ADMIN_USER, SECOND_ADMIN] });
    const onSelfRemoved = vi.fn();
    const hook = await mount(server, { currentUserId: ADMIN_USER.id, onSelfRemoved });

    server.membersRemove.mockResolvedValueOnce({ ok: false, error: httpError(422, 'MEMBER_LAST_EDITOR') });
    act(() => {
      hook.result.current.requestRemoveMember(ADMIN_USER.id);
    });
    await act(async () => {
      hook.result.current.confirmRemoveMember();
      await clock.flushMicrotasks();
    });

    expect(hook.result.current.memberRemoveDialog?.error).toBe(viMessages.project.settings.members.lastEditor);
    expect(onSelfRemoved).not.toHaveBeenCalled();
  });

  it('BUG-64: chủ dự án là kỹ sư gỡ được admin "Chỉ xem" — admin hệ thống không phải người sửa duy nhất', async () => {
    const server = await createFakeServer({ members: [ENGINEER_USER, { ...ADMIN_USER, projectRole: 'viewer' }] });
    const hook = await mount(server, { currentUserId: ENGINEER_USER.id });

    act(() => {
      hook.result.current.requestRemoveMember(ADMIN_USER.id);
    });
    expect(hook.result.current.memberRemoveDialog?.isBlocked).toBe(false);

    await act(async () => {
      hook.result.current.confirmRemoveMember();
      await clock.flushMicrotasks();
    });
    expect(server.membersRemove).toHaveBeenCalledTimes(1);
  });

  it('G3-13: người sửa duy nhất thì hộp thoại chặn, không có nút Gỡ, không gọi máy chủ', async () => {
    const server = await createFakeServer({ members: [ADMIN_USER, { ...ENGINEER_USER, projectRole: 'viewer' }] });
    const hook = await mount(server, { currentUserId: ADMIN_USER.id });

    act(() => {
      hook.result.current.requestRemoveMember(ADMIN_USER.id);
    });

    expect(hook.result.current.memberRemoveDialog).toMatchObject({ isBlocked: true, cancelLabel: 'Đóng' });
    expect(hook.result.current.memberRemoveDialog?.message).toContain('người duy nhất sửa được dự án');

    await act(async () => {
      hook.result.current.confirmRemoveMember();
      await clock.flushMicrotasks();
    });

    expect(server.membersRemove).not.toHaveBeenCalled();
  });

  it('404 member: coi như đã gỡ', async () => {
    const server = await createFakeServer();
    const hook = await mount(server);

    server.membersRemove.mockResolvedValueOnce({
      ok: false,
      error: httpError(404, 'NOT_FOUND', { resource: 'member' }),
    });
    act(() => {
      hook.result.current.requestRemoveMember(ENGINEER_USER.id);
    });
    await act(async () => {
      hook.result.current.confirmRemoveMember();
      await clock.flushMicrotasks();
    });

    expect(hook.result.current.memberRemoveDialog).toBeNull();
    expect(invalidatedKeys(hook.invalidate)).toContainEqual(queryKeys.project.detail(PROJECT_ID));
  });

  it('lỗi khác 404 mà mang resource member: không coi là đã gỡ, hộp thoại giữ nguyên', async () => {
    const server = await createFakeServer();
    const hook = await mount(server);

    server.membersRemove.mockResolvedValueOnce({
      ok: false,
      error: httpError(422, 'VALIDATION_FAILED', { resource: 'member' }),
    });
    act(() => {
      hook.result.current.requestRemoveMember(ENGINEER_USER.id);
    });
    await act(async () => {
      hook.result.current.confirmRemoveMember();
      await clock.flushMicrotasks();
    });

    expect(hook.result.current.memberRemoveDialog).not.toBeNull();
    expect(hook.result.current.memberRemoveDialog?.error).toBeTruthy();
  });

  it('vai người xem: không thêm, không gỡ được dù gọi thẳng hành động', async () => {
    const server = await createFakeServer();
    const hook = await mount(server, { roles: ['viewer'] });

    await addEmail(hook, 'newcomer@example.com');
    act(() => {
      hook.result.current.requestRemoveMember(ENGINEER_USER.id);
    });

    expect(hook.result.current.canEdit).toBe(false);
    expect(server.membersAdd).not.toHaveBeenCalled();
    expect(hook.result.current.memberRemoveDialog).toBeNull();
  });

  it('nháp gõ dở trong thẻ chung vẫn còn sau khi thêm thành viên làm tải lại dữ liệu', async () => {
    const server = await createFakeServer();
    const hook = await mount(server);

    act(() => {
      hook.result.current.setName('Đang gõ dở');
    });
    await addEmail(hook, 'newcomer@example.com');
    await tick(0);

    expect(hook.result.current.name).toBe('Đang gõ dở');
  });
});
