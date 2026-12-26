import { z } from 'zod';

import { FURNITURE_KINDS } from '@/domain/spatial/types';

import { isoInstantSchema } from './common';

/**
 * #28–#29 — mẫu thuộc tính: một bộ giá trị đặt sẵn, áp được lên nhiều đối tượng
 * cùng loại.
 *
 * ## `discriminatedUnion` chứ không phải một object có `fields` lỏng
 *
 * Bốn loại đối tượng có bốn bộ trường hoàn toàn khác nhau: một bức tường có độ
 * dày, một ô mở có chiều cao bệ, một phòng chỉ có công năng. Khai `fields` là
 * một object chung với mười trường tuỳ chọn thì `{objectKind: 'room',
 * fields: {thicknessMm: 220}}` là hợp lệ — và nó vô nghĩa.
 *
 * `z.discriminatedUnion('objectKind', …)` biến `objectKind` thành cái khoá mở
 * đúng một nhánh. `zod` đọc khoá ấy trước, chọn nhánh, rồi mới kiểm — nên thông
 * báo lỗi cũng nói về đúng loại người dùng đang làm việc, thay vì bốn lời than
 * phiền song song.
 *
 * ## `.transform()` đặt **sau** union, không phải trong từng nhánh
 *
 * Đặt trong nhánh thì mỗi nhánh thành `ZodEffects`, và `discriminatedUnion` chỉ
 * nhận `ZodObject` — nó cần đọc được `shape` để biết giá trị nào mở nhánh nào.
 * Đặt sau union thì bốn nhánh vẫn là object, và phép dựng lại object chạy một
 * lần cho nhánh nào trúng.
 *
 * Phép dựng lại ấy là `{ ...template }` chứ không phải bảy dòng gán tay: trải
 * một union thì TypeScript phân phối qua từng nhánh, nên kiểu trả về vẫn là
 * union bốn nhánh — liệt kê tay sẽ làm nó sập thành một object có `objectKind`
 * và `fields` rời nhau, đúng cái lỏng mà union tồn tại để chặn.
 *
 * ## Mọi trường trong `fields` đều tuỳ chọn, và đó là ý nghĩa của "mẫu"
 *
 * Một mẫu nói "áp những gì tôi có", không "áp tất cả". Mẫu "tường ngăn 100" chỉ
 * đặt `kind` và `thicknessMm`, để chiều cao của mỗi bức tường giữ nguyên.
 */

/** Dài nhất một tên mẫu: đủ cho "tường ngăn 100 có cách âm", ngắn hơn một câu. */
const MAX_TEMPLATE_NAME_LENGTH = 120;

/** Năm trường mọi nhánh đều có. Trải vào từng `z.object()` để `.strict()` thấy đủ khoá. */
const templateBaseShape = {
  createdAt: isoInstantSchema,
  id: z.string().regex(/^tpl_[0-9A-HJKMNP-TV-Z]{26}$/),
  name: z.string().min(1).max(MAX_TEMPLATE_NAME_LENGTH),
  projectId: z.string().regex(/^prj_[0-9A-HJKMNP-TV-Z]{26}$/),
  /**
   * Một mẫu thuộc về **dự án** nó sinh ra trong đó.
   *
   * Chỉ một giá trị, nhưng là một trường chứ không phải một điều ngầm hiểu:
   * `'user'` hay `'organization'` về sau sẽ là một **giá trị mới** ở đây, không
   * phải một lượt migrate dữ liệu (`../client.ts:362-374`).
   */
  scope: z.literal('project'),
} as const;

const wallTemplateSchema = z
  .object({
    ...templateBaseShape,
    fields: z
      .object({
        heightMm: z.number().int().positive().optional(),
        kind: z.enum(['loadBearing', 'partition', 'envelope']).optional(),
        thicknessMm: z.number().int().positive().optional(),
      })
      .strict(),
    objectKind: z.literal('wall'),
  })
  .strict();

const openingTemplateSchema = z
  .object({
    ...templateBaseShape,
    fields: z
      .object({
        heightMm: z.number().int().positive().optional(),
        sillHeightMm: z.number().int().nonnegative().optional(),
        swing: z.enum(['left', 'right', 'double', 'sliding', 'fixed']).optional(),
        widthMm: z.number().int().positive().optional(),
      })
      .strict(),
    objectKind: z.literal('opening'),
  })
  .strict();

const roomTemplateSchema = z
  .object({
    ...templateBaseShape,
    /** Không có `name`: mỗi phòng cần tên riêng, nên tên không phải thứ áp hàng loạt. */
    fields: z
      .object({
        usage: z
          .enum([
            'livingRoom',
            'bedroom',
            'kitchen',
            'bathroom',
            'corridor',
            'stairwell',
            'utility',
            'loggia',
            'other',
          ])
          .optional(),
      })
      .strict(),
    objectKind: z.literal('room'),
  })
  .strict();

const furnitureTemplateSchema = z
  .object({
    ...templateBaseShape,
    /** Không có `boundingBox`: hộp bao gắn với một chỗ đặt cụ thể, không với một mẫu. */
    fields: z
      .object({
        kind: z.enum(FURNITURE_KINDS).optional(),
        rotationDeg: z.number().min(0).lt(360).optional(),
      })
      .strict(),
    objectKind: z.literal('furniture'),
  })
  .strict();

/** Một mẫu đã lưu, như `GET` trả về. */
export const PropertyTemplateSchema = z
  .discriminatedUnion('objectKind', [
    wallTemplateSchema,
    openingTemplateSchema,
    roomTemplateSchema,
    furnitureTemplateSchema,
  ])
  .transform((wireTemplate) => ({ ...wireTemplate }));

export type PropertyTemplateBody = z.infer<typeof PropertyTemplateSchema>;

/* -------------------------------------------------------------------------- */
/* Bốn loại đối tượng — suy ra từ chính union.                                 */
/* -------------------------------------------------------------------------- */

/**
 * Bốn loại đối tượng có mẫu, **đọc ra từ union** chứ không khai song song với nó.
 *
 * Bản đầu của file này khai hằng ở đầu file bằng một mảng `as const` riêng, và
 * bốn nhánh dưới kia khai `z.literal('wall')`… của chúng. Hai danh sách ấy
 * không có gì buộc vào nhau: thêm nhánh thứ năm, hoặc sửa một chữ trong hằng,
 * thì trình biên dịch im lặng và hai bên trôi khỏi nhau — hằng thành thứ mà H1
 * đối chiếu **sai**, mà không cổng nào đỏ.
 *
 * Ba lời khai dưới đây buộc chúng lại, **hai chiều**, và không thêm một phép
 * kiểm lúc chạy nào:
 *
 * - `PropertyTemplateObjectKind` đọc thẳng từ `z.infer` của union, nên nó
 *   **là** tập các `objectKind` mà union nhận, theo định nghĩa.
 * - `z.ZodEnum<T>` phơi ra `options: T` và `enum: { [k in T[number]]: k }`. Lời
 *   khai kiểu trên {@link objectKindListSchema} vì thế đòi cả hai chiều cùng
 *   lúc: `options` bắt mọi chuỗi trong danh sách phải là một `objectKind` có
 *   thật (chiều **thừa**), còn `enum` bắt phải có đủ **khoá** cho từng nhánh
 *   của union (chiều **thiếu**). Bỏ một nhánh khỏi danh sách thì đỏ ngay dòng
 *   ấy, với câu "Property 'room' is missing" gọi đúng tên loại bị bỏ quên.
 * - Hằng export là `options` của chính schema ấy, nên lời khai kia được **dùng**
 *   chứ không nằm đó làm cảnh — một hằng canh gác không ai đọc thì chính nó là
 *   thứ bị xoá ở lượt dọn dẹp sau.
 *
 * Cái giá: hằng ra kiểu `readonly PropertyTemplateObjectKind[]` thay vì một
 * tuple bốn literal. Đổi lại nó nói đúng thứ nó là — tập loại mà union nhận —
 * và không nơi nào trong repo cần độ dài hay thứ tự của nó ở mức kiểu.
 *
 * Danh sách trải ra một bản sao mới: `options` trả về chính mảng `zod` đang
 * giữ, và một hằng export trỏ thẳng vào ruột của schema là một đường sửa schema
 * mà không ai ngờ tới.
 */
type PropertyTemplateObjectKind = z.infer<typeof PropertyTemplateSchema>['objectKind'];

const objectKindListSchema: z.ZodEnum<
  [PropertyTemplateObjectKind, ...PropertyTemplateObjectKind[]]
> = z.enum(['wall', 'opening', 'room', 'furniture']);

export const PROPERTY_TEMPLATE_OBJECT_KINDS: readonly PropertyTemplateObjectKind[] = [
  ...objectKindListSchema.options,
];

/**
 * Thứ `POST` gửi lên: ba trường, không năm.
 *
 * `id`, `projectId` và `createdAt` do máy chủ đặt, nên gửi chúng lên là gửi một
 * ý kiến về thứ mình không sở hữu. Bốn nhánh dựng bằng `.pick()` trên chính bốn
 * nhánh ở trên chứ không khai lại, nên thêm một trường vào `fields` của tường
 * chỉ phải sửa một chỗ.
 */
export const PropertyTemplateDraftSchema = z.discriminatedUnion('objectKind', [
  wallTemplateSchema.pick({ fields: true, name: true, objectKind: true }),
  openingTemplateSchema.pick({ fields: true, name: true, objectKind: true }),
  roomTemplateSchema.pick({ fields: true, name: true, objectKind: true }),
  furnitureTemplateSchema.pick({ fields: true, name: true, objectKind: true }),
]);

export type PropertyTemplateDraftBody = z.infer<typeof PropertyTemplateDraftSchema>;
