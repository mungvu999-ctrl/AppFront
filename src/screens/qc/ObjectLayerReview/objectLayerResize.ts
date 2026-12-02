/**
 * Hai ô số của thanh tra thành một lệnh đổi cỡ: nội thất `furniture.resize` (rộng × sâu, làm chẵn mm),
 * lỗ mở `opening.resize` (rộng × cao) — BUG-51: vi phạm "Cửa đi đủ rộng" sửa được ngay trong app.
 */

import type { CommandContext, CommandResult } from '@/lib/commands/business/shared';

import { buildResizeFurnitureCommand, buildResizeOpeningCommand, evenMillimetres } from './objectLayerReviewGateway';
import type { ObjectLayerId } from './objectLayerTypes';

/** Nhãn của hai ô số (`ObjectLayerFootprintField`). */
export interface FootprintLabels {
  readonly field: string;
  readonly first: string;
  readonly second: string;
}

export const OPENING_SIZE_LABELS: FootprintLabels = {
  field: 'Rộng × Cao (mm)',
  first: 'Chiều rộng (mm)',
  second: 'Chiều cao (mm)',
};

export function buildResizeObjectCommand(
  object: { readonly layer: ObjectLayerId; readonly entityId: string },
  size: { readonly widthMm: number; readonly depthMm: number },
  context: CommandContext,
): CommandResult {
  return object.layer === 'furniture'
    ? buildResizeFurnitureCommand(
        { furnitureId: object.entityId as never, widthMm: evenMillimetres(size.widthMm), depthMm: evenMillimetres(size.depthMm) },
        context,
      )
    : buildResizeOpeningCommand({ openingId: object.entityId as never, widthMm: size.widthMm, heightMm: size.depthMm }, context);
}
