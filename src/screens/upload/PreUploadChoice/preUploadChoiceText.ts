/** Câu chữ của thẻ "Trước khi tải bản vẽ" (K19 L5); tách khỏi view để Fast Refresh chỉ thấy component. */

import { PROJECT_HOUSE_TYPES, type ProjectHouseType } from '@/api/schemas/projectSettings';
import { SCENE_STYLES, type SceneStyleId } from '@/lib/pascal/sceneStyles';

export const PRE_UPLOAD_TITLE = 'Trước khi tải bản vẽ';
export const INTRO = 'Chọn phong cách và loại nhà. Mô hình 3D dựng theo phong cách này; đổi lại được ở cài đặt dự án.';
export const STYLE_LEGEND = 'Phong cách';
export const HOUSE_LEGEND = 'Loại nhà';
export const SAVE_LABEL = 'Lưu và tiếp tục';
export const CHANGE_LABEL = 'Đổi';
export const CANCEL_LABEL = 'Huỷ';
export const RETRY_LABEL = 'Thử lại';
export const LOADING_TEXT = 'Đang đọc phong cách và loại nhà của dự án…';
export const PRE_UPLOAD_NO_PERMISSION = 'Chủ dự án cần chọn phong cách và loại nhà trước khi tải bản vẽ.';
export const SWATCH_HINT = 'Ô màu: tường ngoài, mái, gỗ.';

export type { ProjectHouseType };

/** Thứ tự các lựa chọn loại nhà trên thẻ. */
export const HOUSE_TYPE_IDS = PROJECT_HOUSE_TYPES;

/** Nhãn loại nhà (`houseType`); câu chữ chỉ viết hoa chữ đầu. */
export const HOUSE_TYPE_LABELS: Readonly<Record<ProjectHouseType, string>> = {
  'nha-pho': 'Nhà phố',
  'biet-thu': 'Biệt thự',
  'nha-cap-4': 'Nhà cấp 4, nhà vườn',
  'can-ho': 'Căn hộ chung cư',
  khac: 'Khác',
};

/** Câu tóm tắt lựa chọn đã lưu. */
export const choiceSummaryOf = (sceneStyle: SceneStyleId, houseType: ProjectHouseType): string =>
  `Phong cách: ${SCENE_STYLES[sceneStyle].label} · Loại nhà: ${HOUSE_TYPE_LABELS[houseType]}`;
