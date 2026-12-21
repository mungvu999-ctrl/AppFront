/** @vitest-environment node */
/** K19: thu gọn GLB đầy đủ — gộp trùng, đánh chỉ số, normal 8 bit; node, biến đổi và nhãn giữ nguyên. */
import { Accessor, Document, WebIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { describe, expect, it, vi } from 'vitest';

import { COMPACT_FAILED, compactGlb } from '../glbCompact';

const io = () => new WebIO().registerExtensions(ALL_EXTENSIONS);

/** Hai đồ cùng mẫu (hình học riêng, không chỉ số, mỗi tam giác ghi lại đỉnh) + một node rỗng mang nhãn định danh. */
async function sceneGlb(): Promise<ArrayBuffer> {
  const doc = new Document();
  const buffer = doc.createBuffer();
  const scene = doc.createScene();
  // Hai tam giác chung cạnh, ghi không chỉ số → 6 đỉnh, 4 đỉnh khác nhau.
  const quad = [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 0, 1, 1, 0, 0, 1, 0];
  const up = Array.from({ length: 6 }, () => [0, 0, 1]).flat();
  for (const [index, x] of [0, 5].entries()) {
    const prim = doc
      .createPrimitive()
      .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(new Float32Array(quad)).setBuffer(buffer))
      .setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(new Float32Array(up)).setBuffer(buffer));
    scene.addChild(doc.createNode(`item_${index}`).setTranslation([x, 0, 0]).setMesh(doc.createMesh().addPrimitive(prim)));
  }
  scene.addChild(doc.createNode('door_D').setExtras({ pascalNodeId: 'D-1' }));
  const out = await io().writeBinary(doc);
  return out.buffer.slice(out.byteOffset, out.byteOffset + out.byteLength) as ArrayBuffer;
}

describe('compactGlb', () => {
  it('gộp hình học trùng, đánh chỉ số, normal 8 bit; giữ node, vị trí và nhãn', async () => {
    const before = await sceneGlb();
    const doc = await io().readBinary(new Uint8Array(await compactGlb(before)));
    const root = doc.getRoot();

    const nodes = root.listNodes();
    expect(nodes.map((n) => n.getName())).toEqual(['item_0', 'item_1', 'door_D']);
    expect(nodes[1]?.getTranslation()).toEqual([5, 0, 0]);
    expect(nodes[2]?.getExtras()).toEqual({ pascalNodeId: 'D-1' });

    const [a, b] = nodes.map((n) => n.getMesh()?.listPrimitives()[0]);
    expect(a?.getAttribute('POSITION')).toBe(b?.getAttribute('POSITION'));
    expect(a?.getIndices()?.getCount()).toBe(6);
    expect(a?.getAttribute('POSITION')?.getCount()).toBe(4);
    expect(a?.getAttribute('NORMAL')?.getComponentType()).toBe(Accessor.ComponentType.BYTE);
    expect(a?.getAttribute('POSITION')?.getComponentType()).toBe(Accessor.ComponentType.FLOAT);
  });

  it('tệp hỏng: trả nguyên tệp gốc, cảnh báo kèm lý do và console.warn', async () => {
    const onWarning = vi.fn();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const junk = new Uint8Array([1, 2, 3, 4]).buffer;
    expect(await compactGlb(junk, onWarning)).toBe(junk);
    expect(onWarning).toHaveBeenCalledWith(expect.stringMatching(new RegExp(`^${COMPACT_FAILED} Lý do: .+`, 'u')));
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('thu gọn hỏng'), expect.anything());
    warn.mockRestore();
  });
});
