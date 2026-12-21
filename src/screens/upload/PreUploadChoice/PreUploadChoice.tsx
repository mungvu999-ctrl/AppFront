/**
 * K19 L5 — thẻ "Trước khi tải bản vẽ": VIEW THUẦN của `useUploadPrerequisites`. Thiếu phong cách hay loại nhà thì
 * hai nhóm chọn bắt buộc + "Lưu và tiếp tục"; đủ rồi thì một dòng tóm tắt + "Đổi". Người không sửa được cài đặt
 * chỉ thấy câu báo. Màn tải gọi `isLocked` của cùng mô hình để khoá vùng kéo thả và các nút thêm tệp.
 */

import { useId } from 'react';

import { InlineAlert } from '@/components/feedback/InlineAlert';
import { Section } from '@/components/shell/Section';
import { Button } from '@/components/ui/Button';
import { Radio } from '@/components/ui/Radio';
import { SCENE_STYLE_IDS, SCENE_STYLES, type SceneStyleId } from '@/lib/pascal/sceneStyles';
import { styleSwatchesOf } from '@/lib/pascal/styleSwatches';

import {
  CANCEL_LABEL,
  CHANGE_LABEL,
  choiceSummaryOf,
  HOUSE_LEGEND,
  HOUSE_TYPE_IDS,
  HOUSE_TYPE_LABELS,
  INTRO,
  LOADING_TEXT,
  PRE_UPLOAD_NO_PERMISSION,
  PRE_UPLOAD_TITLE,
  RETRY_LABEL,
  SAVE_LABEL,
  STYLE_LEGEND,
  SWATCH_HINT,
  type ProjectHouseType,
} from './preUploadChoiceText';
import type { UploadPrerequisitesState } from './types';

function Swatches({ id }: { readonly id: SceneStyleId }) {
  const swatches = styleSwatchesOf(id);

  return (
    <span aria-hidden="true" className="inline-flex gap-0.5 align-middle">
      {[swatches.wall, swatches.roof, swatches.wood].map((colour, index) => (
        <span
          className="h-4 w-4 rounded-sm border border-border-default"
          // Màu đến từ bảng màu cảnh (`scenePalette.ts`), không có token tương ứng.
          key={`${id}-${String(index)}`}
          style={{ backgroundColor: colour }}
        />
      ))}
    </span>
  );
}

export interface PreUploadChoiceProps {
  readonly model: UploadPrerequisitesState;
  /** Tiêu đề thẻ; màn cài đặt dùng "Phong cách và loại nhà". */
  readonly title?: string;
}

export function PreUploadChoice({ model, title = PRE_UPLOAD_TITLE }: PreUploadChoiceProps) {
  const styleLegendId = useId();
  const houseLegendId = useId();
  const { draft, saved } = model;

  if (model.status === 'loading') {
    return (
      <p className="text-body-sm text-text-secondary" role="status">
        {LOADING_TEXT}
      </p>
    );
  }
  if (model.status === 'error') {
    return <InlineAlert action={{ label: RETRY_LABEL, onClick: model.retry }} level="violation" message={model.notice ?? ''} title={title} />;
  }
  if (model.status === 'ready' && !model.isEditing && saved.sceneStyle && saved.houseType) {
    return (
      <section aria-label={title} className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border border-border-default px-4 py-2">
        <Swatches id={saved.sceneStyle} />
        <p className="min-w-0 flex-1 text-[14px] text-text-secondary">{choiceSummaryOf(saved.sceneStyle, saved.houseType)}</p>
        {model.canEdit && (
          <Button onClick={model.startEdit} size="sm" variant="ghost">
            {CHANGE_LABEL}
          </Button>
        )}
      </section>
    );
  }
  if (!model.canEdit) {
    return <InlineAlert level="attention" message={PRE_UPLOAD_NO_PERMISSION} title={title} />;
  }

  return (
    <Section title={title}>
      <div className="flex flex-col gap-5">
        <p className="text-body-sm text-text-secondary">{INTRO}</p>
        <div className="grid gap-6 md:grid-cols-2">
          <div className="flex flex-col gap-2">
            <p className="text-[14px] font-semibold text-text-primary" id={styleLegendId}>
              {STYLE_LEGEND}
            </p>
            <p className="text-[13px] text-text-secondary">{SWATCH_HINT}</p>
            <Radio.Group aria-labelledby={styleLegendId} disabled={model.isSaving} onChange={(value) => model.setSceneStyle(value as SceneStyleId)} value={draft.sceneStyle ?? ''}>
              {SCENE_STYLE_IDS.map((id) => (
                <Radio.Item
                  key={id}
                  label={
                    <span className="inline-flex items-center gap-2">
                      <Swatches id={id} />
                      {SCENE_STYLES[id].label}
                    </span>
                  }
                  value={id}
                />
              ))}
            </Radio.Group>
          </div>
          <div className="flex flex-col gap-2">
            <p className="text-[14px] font-semibold text-text-primary" id={houseLegendId}>
              {HOUSE_LEGEND}
            </p>
            <Radio.Group aria-labelledby={houseLegendId} disabled={model.isSaving} onChange={(value) => model.setHouseType(value as ProjectHouseType)} value={draft.houseType ?? ''}>
              {HOUSE_TYPE_IDS.map((id) => (
                <Radio.Item key={id} label={HOUSE_TYPE_LABELS[id]} value={id} />
              ))}
            </Radio.Group>
          </div>
        </div>
        {model.notice !== null && <InlineAlert level="violation" message={model.notice} />}
        <div className="flex flex-wrap gap-2">
          <Button disabled={draft.sceneStyle === undefined || draft.houseType === undefined} loading={model.isSaving} onClick={model.save}>
            {SAVE_LABEL}
          </Button>
          {model.isEditing && (
            <Button onClick={model.cancelEdit} variant="ghost">
              {CANCEL_LABEL}
            </Button>
          )}
        </div>
      </div>
    </Section>
  );
}
