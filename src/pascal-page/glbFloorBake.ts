/**
 * K19: nướng màu sàn vào ảnh vân khi hệ số vượt 1 (`baseColorFactor` của glTF chỉ ≤ 1, cắt thì sàn tối hơn bản xem).
 * Chạy trong `compactGlb`, chỉ lúc xuất, chỉ cho vật liệu mang khoá `FLOOR_TINT_EXTRAS` (`./realism/exportTint`):
 * mỗi điểm ảnh sRGB → tuyến tính → × hệ số → cắt 1 → sRGB; ảnh mới thay `baseColorTexture` (sampler, texCoord,
 * `KHR_texture_transform` nằm ở textureInfo nên giữ nguyên), màu vật liệu đặt trắng. Cùng ảnh + cùng hệ số → dùng chung
 * một ảnh nướng. Ảnh gốc không còn ai dùng thì `prune` của `compactGlb` bỏ đi. Ảnh nướng mã WebP 0,9
 * (`EXT_texture_webp`, three.js đọc sẵn): vân sàn 512 px ~30–60 KB thay vì ~300–500 KB PNG; trình duyệt không mã được
 * WebP thì trả PNG.
 */
import type { Document, Texture } from '@gltf-transform/core';

import { FLOOR_TINT_EXTRAS, type Rgb } from './realism/exportTint';

export interface RgbaImage {
  readonly data: Uint8ClampedArray;
  readonly width: number;
  readonly height: number;
}

export interface EncodedImage {
  readonly bytes: Uint8Array;
  readonly mimeType: string;
}

/** Giải/mã ảnh: trình duyệt dùng `createImageBitmap` + `OffscreenCanvas`; test tiêm bản giả. */
export interface ImageCodec {
  decode(bytes: Uint8Array, mimeType: string): Promise<RgbaImage>;
  encode(image: RgbaImage): Promise<EncodedImage>;
}

const WEBP_QUALITY = 0.9;

const decodeGamma = (v: number): number => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const encodeGamma = (v: number): number => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);

/** Bảng 256 mức cho một kênh: sRGB 8 bit → × hệ số trong không gian tuyến tính → sRGB 8 bit (cắt 1). */
function channelTable(factor: number): Uint8ClampedArray {
  const table = new Uint8ClampedArray(256);
  for (let v = 0; v < 256; v++) table[v] = Math.round(encodeGamma(Math.min(1, decodeGamma(v / 255) * factor)) * 255);
  return table;
}

/** Nhân từng điểm ảnh RGBA (sRGB) với hệ số tuyến tính; alpha giữ nguyên. Trả mảng mới. */
export function tintPixels(rgba: Uint8ClampedArray, factor: Rgb): Uint8ClampedArray {
  const tables = factor.map(channelTable);
  const out = new Uint8ClampedArray(rgba.length);
  for (let i = 0; i < rgba.length; i += 4) {
    out[i] = tables[0]![rgba[i]!]!;
    out[i + 1] = tables[1]![rgba[i + 1]!]!;
    out[i + 2] = tables[2]![rgba[i + 2]!]!;
    out[i + 3] = rgba[i + 3]!;
  }
  return out;
}

export const browserCodec: ImageCodec = {
  async decode(bytes, mimeType) {
    const bitmap = await createImageBitmap(new Blob([bytes as BlobPart], { type: mimeType }), {
      premultiplyAlpha: 'none',
      colorSpaceConversion: 'none',
    });
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
    const context = canvas.getContext('2d');
    if (!context) throw new Error('2d context unavailable');
    context.drawImage(bitmap, 0, 0);
    bitmap.close();
    return { data: context.getImageData(0, 0, canvas.width, canvas.height).data, width: canvas.width, height: canvas.height };
  },
  async encode({ data, width, height }) {
    const canvas = new OffscreenCanvas(width, height);
    const context = canvas.getContext('2d');
    if (!context) throw new Error('2d context unavailable');
    context.putImageData(new ImageData(new Uint8ClampedArray(data), width, height), 0, 0);
    // Trình duyệt không mã được WebP thì trả PNG — đọc lại kiểu thật của blob.
    const blob = await canvas.convertToBlob({ type: 'image/webp', quality: WEBP_QUALITY });
    return { bytes: new Uint8Array(await blob.arrayBuffer()), mimeType: blob.type };
  },
};

const tintOf = (extras: Record<string, unknown>): Rgb | null => {
  const value = extras[FLOOR_TINT_EXTRAS];
  return Array.isArray(value) && value.length === 3 ? [Number(value[0]), Number(value[1]), Number(value[2])] : null;
};

/** Nướng mọi sàn mang khoá; trả số ảnh đã nướng. Sàn không có ảnh vân: màu giữ bản đã cắt. */
export async function bakeFloorTints(doc: Document, codec: ImageCodec): Promise<number> {
  const baked = new Map<string, Texture>();
  for (const material of doc.getRoot().listMaterials()) {
    const extras = { ...material.getExtras() };
    const factor = tintOf(extras);
    if (!factor) continue;
    delete extras[FLOOR_TINT_EXTRAS];
    material.setExtras(extras);
    const source = material.getBaseColorTexture();
    const image = source?.getImage();
    if (!source || !image) continue;
    const key = `${doc.getRoot().listTextures().indexOf(source)}:${factor.join(',')}`;
    let texture = baked.get(key);
    if (!texture) {
      const decoded = await codec.decode(image, source.getMimeType());
      const encoded = await codec.encode({ ...decoded, data: tintPixels(decoded.data, factor) });
      texture = doc.createTexture(`${source.getName()}-tint`).setImage(encoded.bytes).setMimeType(encoded.mimeType);
      baked.set(key, texture);
    }
    material.setBaseColorTexture(texture).setBaseColorFactor([1, 1, 1, material.getBaseColorFactor()[3]]);
  }
  return baked.size;
}
