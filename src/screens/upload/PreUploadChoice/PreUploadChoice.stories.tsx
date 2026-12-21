/** Story của thẻ "Trước khi tải bản vẽ" (K19 L5): thiếu lựa chọn, đã đủ, không có quyền, đọc hỏng. */

import type { Meta, StoryObj } from '@storybook/react';

import { PreUploadChoice } from './PreUploadChoice';
import type { UploadPrerequisitesState } from './types';

const noop = (): void => undefined;

const MODEL: UploadPrerequisitesState = {
  status: 'missing',
  isLocked: true,
  saved: {},
  draft: { sceneStyle: 'dong-duong' },
  canEdit: true,
  isEditing: false,
  isSaving: false,
  notice: null,
  setSceneStyle: noop,
  setHouseType: noop,
  save: noop,
  startEdit: noop,
  cancelEdit: noop,
  retry: noop,
};

const meta = {
  title: 'Upload/PreUploadChoice',
  component: PreUploadChoice,
  args: { model: MODEL },
} satisfies Meta<typeof PreUploadChoice>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Missing: Story = {};

export const Ready: Story = {
  args: { model: { ...MODEL, status: 'ready', isLocked: false, saved: { sceneStyle: 'dong-duong', houseType: 'biet-thu' } } },
};

export const NoPermission: Story = { args: { model: { ...MODEL, canEdit: false } } };

export const LoadError: Story = {
  args: { model: { ...MODEL, status: 'error', notice: 'Chưa đọc được cài đặt dự án nên chưa tải bản vẽ được. Thử lại.' } },
};
