/**
 * Props thêm của màn Tải bản vẽ cho QA-04/05, HT-01, BUN-01 — tách khỏi `types.ts` để file ấy giữ
 * dưới trần độ dài (R-22). {@link FloorUploadScreenProps} là toàn bộ props view nhận.
 */

import type { ReactNode } from 'react';

import type { FloorUploadScreenViewProps } from './types';

/** Ô thêm tầng tại chỗ: chữ đang gõ (cao độ tính bằng mét, dấu phẩy) và câu lỗi. */
export interface FloorUploadAddFloorModel {
  readonly name: string;
  readonly elevation: string;
  readonly error: string | null;
  readonly isSaving: boolean;
}

/** Hộp thoại hỏi thay bản vẽ. Mọi chữ đã viết xong. */
export interface FloorUploadReplaceConfirmModel {
  readonly title: string;
  readonly message: string;
  readonly confirmLabel: string;
}

export interface FloorUploadFloorExtras {
  /** Mọi tầng đã duyệt (dự án `approved`): lối chính của dải "đã xử lý" là Mô hình 3D, không phải Duyệt tầng (HT-01). */
  readonly isReviewDone?: boolean;
  /** Ô "Thêm tầng" tại chỗ đang mở (QA-05); vắng/`null` khi đóng. */
  readonly addFloor?: FloorUploadAddFloorModel | null;
  /** Hỏi trước khi thay bản vẽ của tầng đã có (QA-04, A9); vắng/`null` khi không hỏi. */
  readonly replaceConfirm?: FloorUploadReplaceConfirmModel | null;
  /** Khe lối vào "Tải cả bộ hồ sơ" (BUN-01); container dựng khi công tắc bật và có quyền. */
  readonly drawingSetEntry?: ReactNode;
  /** K19 L5 — thẻ "Trước khi tải bản vẽ" (chọn phong cách và loại nhà); container dựng. */
  readonly preUploadChoice?: ReactNode;
  /** K19 L5 — chưa chọn đủ phong cách và loại nhà: ẩn vùng tải, thả tệp không làm gì. */
  readonly isUploadLocked?: boolean;
  /** Gõ vào ô thêm tầng tại chỗ (QA-05). */
  readonly onAddFloorChange?: ((field: 'name' | 'elevation', value: string) => void) | undefined;
  readonly onConfirmAddFloor?: (() => void) | undefined;
  readonly onCancelAddFloor?: (() => void) | undefined;
  /** Đồng ý / thôi thay bản vẽ của tầng đã có (QA-04). */
  readonly onConfirmReplace?: (() => void) | undefined;
  readonly onCancelReplace?: (() => void) | undefined;
  /** Hỏi trước khi gỡ bản vẽ làm mất chỗ sửa tay trên tầng (NO-888, A9); vắng/`null` khi không hỏi. */
  readonly manualEditLossConfirm?: FloorUploadReplaceConfirmModel | null;
  readonly onConfirmManualEditLoss?: (() => void) | undefined;
  readonly onCancelManualEditLoss?: (() => void) | undefined;
}

/** Mọi prop view nhận: mô hình + hành động gốc, cộng phần thêm ở trên. */
export interface FloorUploadScreenProps extends FloorUploadScreenViewProps, FloorUploadFloorExtras {}
