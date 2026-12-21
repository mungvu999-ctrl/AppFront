/** K19: sàn mang hệ số màu sang tệp GLB (bộ xuất bỏ `colorNode`), giữ ảnh vân; màn xem không đổi. */
import { Color, MeshStandardMaterial, Texture } from 'three';
import { MeshStandardNodeMaterial } from 'three/webgpu';
import { afterEach, describe, expect, it } from 'vitest';

import { SCENE_PALETTE } from '@/lib/pascal/scenePalette';

import { applyExportFloorTint, EXPORT_BASE_COLOR, floorTintFactor } from './exportTint';
import { FLOOR_FINISHES, linearMean, tuneFloorFinish } from './floorFinish';
import { DEFAULT_REALISM_FLAGS, useRealism } from './store';

const setMaterials = (materials: boolean) => useRealism.setState({ flags: { ...DEFAULT_REALISM_FLAGS, materials } });

/** Đúng đường của bộ xuất: bản sao vật liệu (`cloneSceneForExport`) rồi `convertMaterial` sang MeshStandardMaterial. */
function exported(source: MeshStandardNodeMaterial): MeshStandardMaterial {
  const clone = source.clone();
  const target = new MeshStandardMaterial();
  target.color.copy(clone.color);
  target.map = clone.map;
  applyExportFloorTint(target, clone);
  return target;
}

const linear = (hex: string): [number, number, number] => new Color(hex).toArray() as [number, number, number];

describe('màu sàn trong GLB', () => {
  afterEach(() => setMaterials(DEFAULT_REALISM_FLAGS.materials));

  it('sàn có màu đích: tệp giữ ảnh vân, màu là hệ số khác trắng; vật liệu trên màn giữ trắng × ảnh', () => {
    setMaterials(true);
    const map = new Texture();
    const mat = new MeshStandardNodeMaterial({ roughness: 0.5, map });
    tuneFloorFinish('library:flooring-woodparquet76', mat);
    expect(mat.color.getHex()).toBe(0xffffff);

    const out = exported(mat);
    expect(out.map).toBe(map);
    expect(out.color.getHex()).not.toBe(0xffffff);
  });

  it('hệ số × độ sáng TB của ảnh = màu đích khi chưa chạm trần 1 (gạch bông)', () => {
    const finish = FLOOR_FINISHES['flooring-tiles4']!;
    const target = linear(SCENE_PALETTE.mosaic);
    const factor = floorTintFactor(target, linearMean(finish));
    factor.forEach((c, i) => expect(c * linearMean(finish)).toBeCloseTo(target[i]!, 6));
  });

  it('vượt trần 1: chia cả ba kênh cho kênh lớn nhất, giữ sắc độ', () => {
    expect(floorTintFactor([0.5, 0.25, 0.1], 0.25)).toEqual([1, 0.5, 0.2]);
  });

  it('sàn không có màu đích, cờ materials tắt, vật liệu thường: không đổi', () => {
    setMaterials(true);
    const raw = new MeshStandardNodeMaterial({ roughness: 0.5 });
    tuneFloorFinish('library:concrete-raw', raw);
    expect(raw.userData[EXPORT_BASE_COLOR]).toBeUndefined();

    setMaterials(false);
    const off = new MeshStandardNodeMaterial({ roughness: 0.5 });
    tuneFloorFinish('library:flooring-woodparquet76', off);
    expect(off.userData[EXPORT_BASE_COLOR]).toBeUndefined();

    const plain = new MeshStandardMaterial({ color: 0x336699 });
    const target = new MeshStandardMaterial({ color: 0x336699 });
    applyExportFloorTint(target, plain);
    expect(target.color.getHex()).toBe(0x336699);
  });
});
