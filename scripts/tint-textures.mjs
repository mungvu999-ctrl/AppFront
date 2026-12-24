/**
 * MAU-01 — ảnh vân xám trung tính để nhân với màu đọc từ hồ sơ (`src/lib/pascal/documentLook.ts`): ngói, đá chẻ,
 * tấm bê tông, ván gỗ. Lấy từ ảnh nguồn đã có trong repo, khử màu, đưa trung bình về `TINT_MEAN` và hãm độ tương
 * phản để màu ra trên mô hình đúng bằng màu hồ sơ. `copy-pascal-assets.mjs` gọi lúc chép tài sản.
 */
import { Buffer } from 'node:buffer';
import { existsSync, mkdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';

import sharp from 'sharp';

/** Trung bình sRGB của mọi ảnh ra; phải bằng `TINT_TEXTURE_MEAN` của `documentLook.ts` (có test giữ). */
export const TINT_MEAN = 205;
/** Độ lệch chuẩn: hơn 20 thì điểm sáng cháy trắng (trung bình đã ở 205/255); bê tông trần gần phẳng, 20 là ra loang lổ. */
const tintStdOf = (rel) => (rel.includes('concrete') ? 7 : 20);

const PASCAL = join('vendor', 'pascal', 'assets', 'material');
/** Đường ra (so với `public/pascal/material`) → ảnh nguồn. */
export const TINT_TEXTURES = Object.freeze({
  'tint/roof_512.webp': join(PASCAL, 'roofing', 'roof_tiles_clay', 'roof_tiles_clay_basecolor.webp'),
  'tint/stone_512.webp': join('vendor-extra', 'materials', 'stone-stacked', 'stone-stacked_basecolor_1k.jpg'),
  'tint/concrete_512.webp': join(PASCAL, 'flooring', 'dark_ceramic_grunge', 'dark_ceramic_grunge_basecolor.jpg'),
  'tint/plank_512.webp': join(PASCAL, 'wood', 'woodplank_48', 'woodplank_48_BaseColor.webp'),
});

/** Dựng ảnh vân xám 512 px `rel` từ ảnh nguồn của nó. */
export async function tintTexture(rel) {
  const source = TINT_TEXTURES[rel];
  const grey = await sharp(source).resize(512, 512, { fit: 'fill' }).greyscale().raw().toBuffer();
  const mean = grey.reduce((sum, value) => sum + value, 0) / grey.length;
  const std = Math.sqrt(grey.reduce((sum, value) => sum + (value - mean) ** 2, 0) / grey.length);
  const gain = tintStdOf(rel) / Math.max(std, 1);
  const out = Buffer.from(grey.map((value) => Math.min(255, Math.max(0, Math.round(TINT_MEAN + (value - mean) * gain)))));
  return sharp(out, { raw: { width: 512, height: 512, channels: 1 } }).webp({ quality: 80 }).toBuffer();
}

/** Ghi các ảnh còn thiếu hay cũ hơn nguồn vào `targetDir`; trả số ảnh vừa dựng. */
export async function writeTintTextures(targetDir) {
  let made = 0;
  for (const [rel, source] of Object.entries(TINT_TEXTURES)) {
    const target = join(targetDir, rel);
    if (existsSync(target) && statSync(target).mtimeMs >= statSync(source).mtimeMs) continue;
    mkdirSync(dirname(target), { recursive: true });
    await sharp(await tintTexture(rel)).toFile(target);
    made += 1;
  }
  return made;
}
