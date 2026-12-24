/** @vitest-environment node */
import { Texture } from 'three';
import { materialReference } from 'three/tsl';
import { expect, it } from 'vitest';

import { installMaterialRefRefresh } from './materialRefs';

interface Ref {
  node: { value: Texture };
  updateReference(state: unknown): unknown;
  updateValue(): void;
  getShared(): unknown;
  build(builder: unknown): unknown;
}

it('dựng xen kẽ: bước sinh mã thấy ảnh của vật liệu mình, không phải của vật liệu dựng chen giữa', () => {
  installMaterialRefRefresh();
  installMaterialRefRefresh();
  const [rough, metal] = ['roughnessMap', 'metalnessMap'].map((name) => {
    const ref = materialReference(name, 'texture') as unknown as Ref;
    // Chặn ngay sau chỗ vá: trả khoá mà three dùng để gộp hai ô ảnh.
    ref.getShared = () => ({ build: () => ref.node.value.uuid });
    return ref;
  }) as [Ref, Ref];
  const setup = (material: object) => {
    for (const ref of [rough, metal]) {
      ref.updateReference({ material });
      ref.updateValue();
    }
  };
  const roof = { roughnessMap: new Texture(), metalnessMap: new Texture() };
  const shared = new Texture();

  setup(roof);
  setup({ roughnessMap: shared, metalnessMap: shared }); // món đồ dựng chen lúc mái nhả luồng

  const builder = { material: roof, getBuildStage: () => 'generate' };
  expect([rough.build(builder), metal.build(builder)]).toEqual([roof.roughnessMap.uuid, roof.metalnessMap.uuid]);
});
