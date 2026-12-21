/** K19: sàn mang màu đích sang tệp GLB (bộ xuất bỏ `colorNode`), màn xem không đổi. */
import { Color, MeshStandardMaterial, Texture } from 'three';
import { MeshStandardNodeMaterial } from 'three/webgpu';
import { afterEach, describe, expect, it } from 'vitest';

import { SCENE_PALETTE } from '@/lib/pascal/scenePalette';

import { applyExportFloorTint, EXPORT_BASE_COLOR } from './exportTint';
import { tuneFloorFinish } from './floorFinish';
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

describe('màu sàn trong GLB', () => {
  afterEach(() => setMaterials(DEFAULT_REALISM_FLAGS.materials));

  it('sàn có màu đích: tệp GLB mang màu đích, bỏ ảnh màu; vật liệu trên màn giữ màu trắng × ảnh', () => {
    setMaterials(true);
    const map = new Texture();
    const mat = new MeshStandardNodeMaterial({ roughness: 0.5, map });
    tuneFloorFinish('library:flooring-woodparquet76', mat);
    expect(mat.userData[EXPORT_BASE_COLOR]).toBe(SCENE_PALETTE.floorOak);
    expect(mat.color.getHex()).toBe(0xffffff);
    expect(mat.map).toBe(map);

    const out = exported(mat);
    expect(out.color.equals(new Color(SCENE_PALETTE.floorOak))).toBe(true);
    expect(out.map).toBeNull();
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

    const map = new Texture();
    const plain = new MeshStandardMaterial({ color: 0x336699, map });
    const target = new MeshStandardMaterial({ color: 0x336699, map });
    applyExportFloorTint(target, plain);
    expect(target.color.getHex()).toBe(0x336699);
    expect(target.map).toBe(map);
  });
});
