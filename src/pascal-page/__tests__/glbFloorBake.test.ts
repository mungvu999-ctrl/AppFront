/** @vitest-environment node */
/** K19: sàn có hệ số vượt 1 được nướng vào ảnh vân (màu trắng, ảnh mới, dùng chung theo ảnh + hệ số). */
import { Document, WebIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { describe, expect, it } from 'vitest';

import { compactGlb } from '../glbCompact';
import { type ImageCodec, tintPixels } from '../glbFloorBake';
import { FLOOR_TINT_EXTRAS } from '../realism/exportTint';

const io = () => new WebIO().registerExtensions(ALL_EXTENSIONS);

/** Ảnh giả: byte ảnh = điểm ảnh RGBA thô của ảnh 2×1. */
const rawCodec: ImageCodec = {
  decode: async (bytes) => ({ data: new Uint8ClampedArray(bytes), width: 2, height: 1 }),
  encode: async ({ data }) => ({ bytes: new Uint8Array(data), mimeType: 'image/png' }),
};

describe('tintPixels', () => {
  it('sRGB → tuyến tính → × hệ số → cắt 1 → sRGB, alpha giữ nguyên', () => {
    const out = tintPixels(new Uint8ClampedArray([128, 200, 128, 77, 0, 255, 64, 255]), [2, 2, 0.5]);
    // 128×2 → 176, 200×2 cắt 255, 128×0,5 → 92; 0 giữ 0, 255×2 cắt 255, 64×0,5 → 44.
    expect([...out]).toEqual([176, 255, 92, 77, 0, 255, 44, 255]);
  });

  it('hệ số 1: ảnh không đổi', () => {
    const pixels = new Uint8ClampedArray([12, 128, 250, 255]);
    expect([...tintPixels(pixels, [1, 1, 1])]).toEqual([...pixels]);
  });
});

describe('compactGlb nướng sàn', () => {
  it('vật liệu chạm trần: màu trắng, ảnh mới đã nhuộm; hai sàn cùng ảnh + hệ số dùng chung một ảnh nướng', async () => {
    const doc = new Document();
    doc.createBuffer();
    const pixels = new Uint8Array([128, 128, 128, 255, 64, 64, 64, 255]);
    const map = doc.createTexture('oak').setImage(pixels).setMimeType('image/png');
    const floor = (name: string) =>
      doc
        .createMaterial(name)
        .setBaseColorTexture(map)
        .setBaseColorFactor([1, 0.5, 0.25, 1])
        .setExtras({ [FLOOR_TINT_EXTRAS]: [2, 1, 0.5] });
    const [a, b] = [floor('floor-a'), floor('floor-b')];
    const wall = doc.createMaterial('wall').setBaseColorTexture(map);
    const scene = doc.createScene();
    for (const material of [a, b, wall]) {
      const position = doc.createAccessor().setType('VEC3').setArray(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]));
      scene.addChild(doc.createNode(material.getName()).setMesh(doc.createMesh().addPrimitive(doc.createPrimitive().setAttribute('POSITION', position).setMaterial(material))));
    }
    const glb = await io().writeBinary(doc);

    const out = await io().readBinary(new Uint8Array(await compactGlb(glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.byteLength) as ArrayBuffer, undefined, rawCodec)));
    const byName = new Map(out.getRoot().listMaterials().map((m) => [m.getName(), m]));
    const get = (name: string) => {
      const material = byName.get(name);
      if (!material) throw new Error(`thiếu ${name}`);
      return material;
    };
    const [fa, fb, fw] = [get('floor-a'), get('floor-b'), get('wall')];

    expect(fa.getBaseColorFactor()).toEqual([1, 1, 1, 1]);
    expect(fa.getExtras()[FLOOR_TINT_EXTRAS]).toBeUndefined();
    expect(fa.getBaseColorTexture()).toBe(fb.getBaseColorTexture());
    expect(fa.getBaseColorTexture()).not.toBe(fw.getBaseColorTexture());
    expect([...fa.getBaseColorTexture()!.getImage()!]).toEqual([...tintPixels(new Uint8ClampedArray(pixels), [2, 1, 0.5])]);
    expect([...fw.getBaseColorTexture()!.getImage()!]).toEqual([...pixels]);
  });

  it('ảnh nướng WebP: tệp khai EXT_texture_webp', async () => {
    const doc = new Document();
    doc.createBuffer();
    const map = doc.createTexture('oak').setImage(new Uint8Array([128, 128, 128, 255, 64, 64, 64, 255])).setMimeType('image/png');
    const material = doc.createMaterial('floor').setBaseColorTexture(map).setExtras({ [FLOOR_TINT_EXTRAS]: [2, 1, 1] });
    const position = doc.createAccessor().setType('VEC3').setArray(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]));
    doc.createScene().addChild(doc.createNode('slab').setMesh(doc.createMesh().addPrimitive(doc.createPrimitive().setAttribute('POSITION', position).setMaterial(material))));
    const glb = await io().writeBinary(doc);
    const webpCodec: ImageCodec = { ...rawCodec, encode: async ({ data }) => ({ bytes: new Uint8Array(data), mimeType: 'image/webp' }) };

    const out = await io().readBinary(new Uint8Array(await compactGlb(glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.byteLength) as ArrayBuffer, undefined, webpCodec)));
    expect(out.getRoot().listExtensionsUsed().map((e) => e.extensionName)).toContain('EXT_texture_webp');
    expect(out.getRoot().listMaterials()[0]!.getBaseColorTexture()!.getMimeType()).toBe('image/webp');
  });
});
