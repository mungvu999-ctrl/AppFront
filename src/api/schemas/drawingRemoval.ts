/**
 * NO-885 (BE `AppBack#185`) — hai thân mới quanh lệnh gỡ bản vẽ của một tầng. FE gọi ở NO-888.
 *
 * - `GET .../floors/{f}/drawing/removal` (`drawings_read_removal`) → {@link DrawingRemovalPreviewSchema}:
 *   số chỗ NGƯỜI đã tạo/sửa/xoá/duyệt trên tầng kể từ lần gỡ trước — mất hết khi gỡ, không hoàn tác được.
 * - `DELETE .../floors/{f}/drawing?manualEditCount=N` trả 409 khi số đếm thật > N, không đổi gì →
 *   {@link ManualEditsUnconfirmedBodySchema}: `count` là số mới nhất để hỏi lại.
 *
 * `.strict()`: trường lạ là hợp đồng đã đổi — thà hỏng to ở đây còn hơn hiện sai số chỗ sửa sẽ mất.
 */
import { z } from 'zod';

const editCountSchema = z.number().int().nonnegative();

export const DrawingRemovalPreviewSchema = z.object({ manualEditCount: editCountSchema }).strict();
export type DrawingRemovalPreview = z.infer<typeof DrawingRemovalPreviewSchema>;

export const MANUAL_EDITS_UNCONFIRMED = 'MANUAL_EDITS_UNCONFIRMED';

export const ManualEditsUnconfirmedBodySchema = z
  .object({
    code: z.literal(MANUAL_EDITS_UNCONFIRMED),
    requestId: z.string(),
    count: editCountSchema,
  })
  .strict();
export type ManualEditsUnconfirmedBody = z.infer<typeof ManualEditsUnconfirmedBodySchema>;
