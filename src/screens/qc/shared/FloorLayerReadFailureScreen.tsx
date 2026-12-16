/**
 * Trạng thái lỗi đọc lớp của tầng, thay cả màn QC (BUG-326) — view thuần, cùng khuôn
 * hai nhánh thay màn của `ProjectSpatialGate`. Câu chữ và lối ra đến từ
 * `useFloorLayerReadFailure` (`floorLayerReadFailure.ts`).
 */
import { AlertCircle } from 'lucide-react';
import { EmptyState } from '@/components/feedback/EmptyState';

import type { FloorLayerReadFailure } from './floorLayerReadFailure';

export interface FloorLayerReadFailureScreenProps {
  readonly failure: FloorLayerReadFailure;
  /** Màn gọi đã có `<h1>` riêng (ẩn hay hiện). */
  readonly hasScreenHeading?: boolean;
}

export function FloorLayerReadFailureScreen({ failure, hasScreenHeading = false }: FloorLayerReadFailureScreenProps) {
  return (
    <div className="flex h-full w-full items-center justify-center bg-bg-app p-6" role="alert">
      <EmptyState
        action={{ label: failure.actionLabel, onClick: failure.onAction }}
        description={failure.description}
        headingLevel={hasScreenHeading ? 'h2' : 'h1'}
        icon={<AlertCircle />}
        title={failure.title}
      />
    </div>
  );
}
