/**
 * Kiểu Pascal của phần mặt ngoài: phào/nẹp tường và (K19) lan can thanh đứng. Tách khỏi `types.ts` (đã ở
 * trần độ dài); `types.ts` tái xuất nên nơi gọi vẫn nhập từ đó.
 */

import type { PascalNodeCommon, PascalPoint2 } from './types';

export type PascalWallTrimProfile = 'flat' | 'bevel' | 'triangle' | 'cove' | 'bullnose' | 'base-modern' | 'crown-cove';

/** `WallTrimConfig` của Pascal (`core/src/schema/nodes/wall.ts`), mọi trường khai đủ. */
export interface PascalWallTrim {
  readonly enabled: boolean;
  readonly sides: 'interior' | 'exterior' | 'both';
  readonly height: number;
  readonly proud: number;
  /** `WallTrimProfile` của Pascal; mặc định trong nhà: len `base-modern`, phào trần `crown-cove` (vòng 4). */
  readonly profile: PascalWallTrimProfile;
  /** Cỡ riêng mặt ngoài (thêm bởi scripts/realism/r9u-skirt-sides.mjs); thiếu = như mặt trong. */
  readonly exterior?: { readonly height: number; readonly proud: number; readonly profile: PascalWallTrimProfile };
}

/**
 * Lan can thanh đứng (`core/schema/nodes/fence.ts`, kiểu `guard`), K19: lan can lô gia sinh ra theo phong cách
 * (`styleExterior.railingFenceOf`), id `fence_DRESS-…` nên không bao giờ được lưu. Pascal không parse rào lúc
 * nạp nên mọi trường hình học khai đủ.
 */
export interface PascalFenceNode extends PascalNodeCommon {
  readonly type: 'fence';
  readonly start: PascalPoint2;
  readonly end: PascalPoint2;
  readonly height: number;
  readonly thickness: number;
  readonly baseHeight: number;
  readonly postSpacing: number;
  readonly postSize: number;
  readonly topRailHeight: number;
  readonly groundClearance: number;
  readonly edgeInset: number;
  readonly slatGap: number;
  readonly postCap: 'none' | 'flat' | 'pyramid';
  readonly baseStyle: 'floating' | 'grounded' | 'raised';
  readonly showInfill: boolean;
  readonly style: 'guard';
  readonly guardInfill: 'balusters';
  /** Khe `posts`/`infill`/`base`/`rail`. */
  readonly slots: Readonly<Record<string, string>>;
}
