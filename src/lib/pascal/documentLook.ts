/**
 * MAU-01 — mặt ngoài theo màu và vật liệu đọc từ hồ sơ (N5 `documentLook`: chữ OCR + ảnh phối cảnh tờ bìa).
 *
 * `styleWithDocumentLook` chỉ thay mặt ngoài của phong cách người dùng chọn; sàn, tường trong, đồ nội thất giữ nguyên.
 * Trường hồ sơ không cho biết thì giữ của phong cách. Vật liệu mang ảnh vân xám trung tính (`scripts/tint-textures.mjs`)
 * nhân với màu hồ sơ, nên màu và loại vật liệu độc lập nhau và tệp GLB ra đúng màu ấy (glTF: màu × ảnh).
 */

import type { DocumentLook } from '@/api/schemas/documentLook';

import { WINDOW_SLOTS } from './openingSlots';
import { DOCUMENT_LOOK_PALETTE } from './scenePalette';
import { exteriorOf, type SceneExterior, type SceneStyle } from './sceneStyles';
import type { PascalSceneMaterial } from './types';

/** Độ sáng trung bình (sRGB 0–255) mà `scripts/tint-textures.mjs` đưa mọi ảnh vân về. */
export const TINT_TEXTURE_MEAN = 205;
/**
 * Mái hứng nắng của cảnh "ban ngày" sáng gấp chừng này (tuyến tính) so với màu vật liệu, tường thì gần 1 (đo trên ảnh
 * chụp can01, can04 — MAU-01). Màu hồ sơ là màu dưới nắng nên chia lại, không thì ngói ra bạc màu.
 */
const ROOF_SUN = 1.7;
/** Đầu id vật liệu theo hồ sơ: `roofs.ts` nhận ra ở lượt về để không lưu thành màu người dùng sơn. */
export const DOCUMENT_MATERIAL_PREFIX = 'mat_document_';

type Rgb = readonly [number, number, number];

const channelsOf = (hex: string): Rgb => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)) as unknown as Rgb;
const hexOf = (rgb: Rgb): string =>
  `#${rgb.map((value) => Math.round(Math.min(255, Math.max(0, value))).toString(16).padStart(2, '0')).join('')}`;
const linear = (value: number): number => ((value / 255 + 0.055) / 1.055) ** 2.4;
const encoded = (value: number): number => 255 * (1.055 * Math.max(value, 0) ** (1 / 2.4) - 0.055);

/** Hệ số màu để `hệ số × ảnh vân × sun` có trung bình đúng bằng `hex`; màu sáng hơn ảnh thì cắt ở trắng. */
export const tintOf = (hex: string, sun = 1): string => {
  const mean = linear(TINT_TEXTURE_MEAN) * sun;
  return hexOf(channelsOf(hex).map((value) => encoded(linear(value) / mean)) as unknown as Rgb);
};

/** Màu pha `share` phần trắng: phào, đai tầng sáng hơn mảng tường một bậc. */
export const lighten = (hex: string, share: number): string =>
  hexOf(channelsOf(hex).map((value) => value + (255 - value) * share) as unknown as Rgb);

type Texture = 'roof' | 'stone' | 'concrete' | 'plank';
/** Số lần lặp ảnh trên 1 m: đá chẻ 1,6 m, tấm bê tông 2,4 m (hai tấm), ván 1,4 m mỗi ảnh; mái theo thư viện Pascal. */
const REPEAT: Readonly<Record<Texture, number>> = { roof: 1, stone: 1 / 1.6, concrete: 1 / 2.4, plank: 1 / 1.4 };

const materialOf = (
  id: `mat_document_${string}`,
  name: string,
  color: string,
  { texture, roughness = 0.9 }: { readonly texture?: Texture | undefined; readonly roughness?: number } = {},
): PascalSceneMaterial => ({
  id,
  name,
  material: {
    preset: 'custom',
    properties: {
      color: texture === undefined ? color : tintOf(color, texture === 'roof' ? ROOF_SUN : 1),
      roughness,
      metalness: 0,
      opacity: 1,
      transparent: false,
      side: 'front',
    },
    ...(texture === undefined ? {} : { texture: { url: `/material/tint/${texture}_512.webp`, repeat: [REPEAT[texture], REPEAT[texture]] } }),
  },
});

const WALL_TEXTURE = { plaster: undefined, stone: 'stone', concrete: 'concrete' } as const;
const refOf = (material: PascalSceneMaterial): string => `scene:${material.id}`;

/** Lan can theo loại đọc được; kính = `null` như mặc định, không đọc được thì giữ của phong cách. */
const railingOf = (
  look: Pick<DocumentLook, 'railing'>,
  refs: { readonly trim: string; readonly wood: string; readonly iron: string },
  own: SceneExterior['railing'],
): SceneExterior['railing'] => {
  if (look.railing === undefined) return own;
  return {
    glass: null,
    iron: { ground: refs.trim, upper: refs.iron },
    baluster: { ground: refs.trim, upper: refs.trim },
    wood: { ground: refs.wood, upper: refs.wood },
  }[look.railing];
};

/**
 * Phong cách với mặt ngoài theo hồ sơ, hoặc theo AI phối (`look` của concept, GEMINI-01).
 * Cửa chớp: hồ sơ cửa gỗ (Đông Dương) thì cả cánh là chớp; cửa nhôm kính khung đen thì chớp là tấm gỗ hai bên ô (`facade.ts`), cũng là cách dựng lam gỗ.
 */
export const styleWithDocumentLook = (style: SceneStyle, look: Omit<DocumentLook, 'source'>): SceneStyle => {
  const own = exteriorOf(style);
  const materials: PascalSceneMaterial[] = [];
  const add = (...args: Parameters<typeof materialOf>): string => {
    const material = materialOf(...args);
    materials.push(material);
    return refOf(material);
  };
  const wood = add('mat_document_wood', 'Gỗ theo hồ sơ', look.woodColor ?? DOCUMENT_LOOK_PALETTE.wood, { texture: 'plank', roughness: 0.6 });
  const wall =
    look.wallColor === undefined
      ? style.wall.exterior
      : add('mat_document_wall', 'Tường ngoài theo hồ sơ', look.wallColor, { texture: WALL_TEXTURE[look.wallMaterial ?? 'plaster'] });
  const trim = look.wallColor === undefined ? own.trim : add('mat_document_trim', 'Phào theo hồ sơ', lighten(look.wallColor, 0.45));
  const frame =
    look.frame === undefined
      ? undefined
      : look.frame === 'wood'
        ? wood
        : add('mat_document_frame', 'Khung cửa theo hồ sơ', DOCUMENT_LOOK_PALETTE[look.frame], { roughness: 0.5 });
  const iron = add('mat_document_iron', 'Sắt theo hồ sơ', DOCUMENT_LOOK_PALETTE.dark, { roughness: 0.5 });
  const wholeShutters = look.shutters && look.frame === 'wood';

  return {
    ...style,
    wall: { ...style.wall, exterior: wall },
    exterior: {
      trim,
      roofTop: look.roofColor === undefined ? own.roofTop : add('mat_document_roof', 'Ngói theo hồ sơ', look.roofColor, { texture: 'roof' }),
      windowSlots: frame === undefined ? own.windowSlots : { ...own.windowSlots, frame },
      // Khung trắng mà hồ sơ không nói gỗ: cửa sơn trắng, không bịa ra gỗ.
      doorSlots: { ...own.doorSlots, panel: look.frame === 'white' && look.woodColor === undefined ? (frame ?? wood) : wood, ...(frame === undefined ? {} : { frame }) },
      shutters: wholeShutters || (own.shutters && look.frame === undefined),
      railing: railingOf(look, { trim: trim ?? wall, wood, iron }, own.railing),
      railingRead: look.railing !== undefined,
      arcade: own.arcade || look.style === 'dong-duong',
      ...(look.baseColor === undefined
        ? {}
        : { groundWall: add('mat_document_base', 'Ốp chân nhà theo hồ sơ', look.baseColor, { texture: look.baseMaterial ?? 'stone' }) }),
      // Khung nhôm (đen, trắng) đi với cửa lùa rộng bằng kính; khung gỗ thì cánh vẫn là ván.
      ...(look.frame === 'dark' || look.frame === 'white' ? { wideDoorPanel: WINDOW_SLOTS.glass } : {}),
      ...(look.woodSlats ? { recessWall: wood } : {}),
      ...(look.woodSlats || (look.shutters && !wholeShutters) ? { sidePanels: wood } : {}),
    },
    materials,
  };
};
