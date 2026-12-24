import { z } from 'zod';

import { VersionedWriteSchema } from './common';
import { DocumentLookSchema, type DocumentLook } from './documentLook';

/**
 * N5, N6 — cài đặt dự án (HOP-DONG-MOI §2).
 *
 * Tên, mã, địa chỉ **không** ở đây — chúng vẫn đi #26. F-07 gửi hai request và
 * báo riêng phần hỏng.
 *
 * ## Một thân, hai chiều
 *
 * `ProjectSettingsBodySchema` là thân dùng chung, strict và **không** transform
 * để còn `.extend()` được (HOP-DONG-MOI §0, "Schema hai chiều"). Bản nhận thêm
 * `revision` rồi mới transform; bản gửi bọc thân trong `{baseVersion, body}`.
 *
 * Biên số khớp `PROJECT_SETTINGS_LIMITS` của màn
 * (`screens/project/ProjectSettings/projectSettingsGateway.ts`): bắt điểm 1–120
 * (`SNAP_THRESHOLDS.captureRadiusMm`), tỉ lệ 0,01–1000.
 */

export const PROJECT_BUILDING_TYPES = [
  'residential',
  'commercial',
  'industrial',
  'office', // BUG-58: Văn phòng
  'mixed',
  'other',
] as const;

export const PROJECT_LENGTH_UNITS = ['mm', 'm'] as const;

/** FE3D-B2 — kiểu cảnh 3D của dự án; khớp `SCENE_STYLE_IDS` (`lib/pascal/sceneStyles.ts`). */
export const PROJECT_SCENE_STYLES = ['am-ap', 'hien-dai-sang', 'go-am', 'toi-gian', 'sang-trong-toi', 'dong-duong'] as const;

/**
 * K19 L5 — loại nhà, người dùng chọn trước khi tải bản vẽ. Tách khỏi `buildingType` (loại công trình, dùng cho
 * bộ luật quy chuẩn). Chưa đổi cách dựng 3D, chỉ lưu và hiện ra. Khớp CHECK `project_settings.house_type` của BE.
 */
export const PROJECT_HOUSE_TYPES = ['nha-pho', 'biet-thu', 'nha-cap-4', 'can-ho', 'khac'] as const;

export type ProjectHouseType = (typeof PROJECT_HOUSE_TYPES)[number];

/**
 * `notes` vắng nghĩa là rỗng — F-07 không gửi `''`, nên `.min(1)`.
 * `confidenceThreshold` chỉ để hiển thị; BE không bao giờ dùng nó để đặt
 * `reviewed` (A5).
 */
export const ProjectSettingsBodySchema = z
  .object({
    buildingType: z.enum(PROJECT_BUILDING_TYPES),
    confidenceThreshold: z.number().min(0).max(1),
    defaultScaleMmPerPx: z.number().min(0.01).max(1000),
    lengthUnit: z.enum(PROJECT_LENGTH_UNITS),
    notes: z.string().min(1).max(500).optional(),
    /* FE3D-FIX-003 W4a — kiểu cảnh 3D. PUT vắng = giữ nguyên (BE aed24f10), nên màn Cài đặt
       gửi đủ thân mà không mang trường này vẫn không xoá nó. BE nhận cả `null` = xoá, nhưng FE
       chưa có lối xoá nên thân gửi không nhận `null`. */
    sceneStyle: z.enum(PROJECT_SCENE_STYLES).optional(),
    /* K19 L5 — loại nhà; vắng ở thân gửi = giữ nguyên, như `sceneStyle`. */
    houseType: z.enum(PROJECT_HOUSE_TYPES).optional(),
    /* UX-R2 K34 — "Các tầng là các căn hộ riêng": bật thì các tầng không chồng thành một nhà.
       BE mặc định `false`; vắng ở thân gửi = giữ nguyên (như `sceneStyle`). */
    separateUnits: z.boolean().optional(),
    /* QT-FURN-TOGGLE — dựng đồ nội thất AI ở lượt xử lý sau. BE mặc định `false` và luôn trả trường này;
       vắng ở thân gửi = giữ nguyên (như `sceneStyle`). */
    detectFurniture: z.boolean().optional(),
    /* MAU-01 — mặt ngoài cảnh 3D theo màu đọc từ hồ sơ. BE mặc định `true`; vắng ở thân gửi = giữ nguyên. */
    useDocumentLook: z.boolean().optional(),
    snapToleranceMm: z.number().int().min(1).max(120),
  })
  .strict();

export type ProjectSettingsBody = z.infer<typeof ProjectSettingsBodySchema>;

/**
 * N5. Chưa lưu lần nào → `revision: 0` cùng mặc định của FE.
 *
 * `sceneStyle`, `houseType`: BE bỏ trường khi NULL, nhưng vẫn nhận `null` cho chắc; `null` ra như vắng.
 */
export const ProjectSettingsSchema = ProjectSettingsBodySchema.extend({
  revision: z.number().int().nonnegative(),
  sceneStyle: z.enum(PROJECT_SCENE_STYLES).nullable().optional(),
  houseType: z.enum(PROJECT_HOUSE_TYPES).nullable().optional(),
  /* MAU-01 — chỉ có ở chiều nhận: thân gửi strict không nhận nó. */
  documentLook: DocumentLookSchema.nullable().optional(),
})
  .strict()
  /* Kiểu ra nhận `sceneStyle: undefined` để thân gửi (zod `.optional()`) trải thẳng vào được, như
     mock N6 và `settingsFromBody` vẫn làm; `notes` giữ vắng hẳn như trước. */
  .transform((wireSettings): Omit<ProjectSettingsBody, 'notes'> & { documentLook?: DocumentLook; notes?: string; revision: number } => ({
    buildingType: wireSettings.buildingType,
    confidenceThreshold: wireSettings.confidenceThreshold,
    defaultScaleMmPerPx: wireSettings.defaultScaleMmPerPx,
    ...(wireSettings.detectFurniture !== undefined ? { detectFurniture: wireSettings.detectFurniture } : {}),
    ...(wireSettings.documentLook != null ? { documentLook: wireSettings.documentLook } : {}),
    ...(wireSettings.houseType != null ? { houseType: wireSettings.houseType } : {}),
    lengthUnit: wireSettings.lengthUnit,
    ...(wireSettings.notes !== undefined ? { notes: wireSettings.notes } : {}),
    revision: wireSettings.revision,
    ...(wireSettings.sceneStyle != null ? { sceneStyle: wireSettings.sceneStyle } : {}),
    ...(wireSettings.separateUnits !== undefined ? { separateUnits: wireSettings.separateUnits } : {}),
    snapToleranceMm: wireSettings.snapToleranceMm,
    ...(wireSettings.useDocumentLook !== undefined ? { useDocumentLook: wireSettings.useDocumentLook } : {}),
  }));

export type ProjectSettings = z.infer<typeof ProjectSettingsSchema>;

/**
 * Tách bản N5 thành `revision` và thân gửi lại được ở N6: mọi nơi "đọc rồi ghi đủ thân" đi qua đây, vì trường
 * chỉ đọc (`documentLook`) mà lọt vào thân thì BE từ chối cả lượt ghi (422).
 */
export const settingsForWrite = (settings: ProjectSettings): { revision: number; body: ProjectSettingsBody } => {
  const { documentLook, revision, ...body } = settings;
  void documentLook;

  return { revision, body };
};

/** N6. 409 trả `remoteChanges: []`, xử lý bằng `kind === 'conflict'` (rào C1). */
export const UpdateProjectSettingsSchema = VersionedWriteSchema(ProjectSettingsBodySchema);

export type UpdateProjectSettings = z.infer<typeof UpdateProjectSettingsSchema>;
