import { z } from 'zod';

const ColourSchema = z.string().regex(/^#[0-9a-f]{6}$/);

/**
 * MAU-01 — màu và vật liệu mặt ngoài BE đọc từ hồ sơ (chữ OCR + ảnh phối cảnh tờ bìa), trong N5. Chỉ đọc.
 * Trường vắng = hồ sơ không cho biết. Khớp `DocumentLookOut` của `apps/api/project_settings/schemas.py`.
 */
export const DocumentLookSchema = z
  .object({
    source: z.enum(['image', 'text', 'both']),
    style: z.enum(['am-ap', 'hien-dai-sang', 'go-am', 'toi-gian', 'sang-trong-toi', 'dong-duong']).optional(),
    wallColor: ColourSchema.optional(),
    wallMaterial: z.enum(['plaster', 'stone', 'concrete']).optional(),
    roofColor: ColourSchema.optional(),
    baseColor: ColourSchema.optional(),
    baseMaterial: z.enum(['stone', 'concrete']).optional(),
    woodColor: ColourSchema.optional(),
    woodSlats: z.boolean(),
    shutters: z.boolean(),
    frame: z.enum(['dark', 'white', 'wood']).optional(),
    railing: z.enum(['glass', 'iron', 'baluster', 'wood']).optional(),
  })
  .strict();

export type DocumentLook = z.infer<typeof DocumentLookSchema>;
