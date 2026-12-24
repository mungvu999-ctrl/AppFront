/**
 * Dựng shader xen kẽ (`warm.ts` W2) làm lẫn ảnh vân giữa các vật liệu: nút `materialReference` của three là nút dùng
 * chung toàn trang, giá trị gán ở bước `setup`; `buildAsync` nhả luồng rồi mới sinh mã, lúc ấy nút đã mang ảnh của vật
 * liệu khác. Món đồ dùng một ảnh cho cả độ nhám lẫn kim loại xen vào giữa thì hai ô của mái bị coi là cùng một ảnh
 * và gộp lại: mái đọc ảnh kim loại (đen) làm độ nhám, thành gương, nắng soi ra hai quầng lóa (anh29, APMAI-01).
 * Sửa: mỗi lần nút được dựng ở bước sau `setup` thì đọc lại giá trị từ vật liệu của chính bản dựng ấy.
 */
import { MaterialReferenceNode, type NodeBuilder } from 'three/webgpu';

interface Refreshable {
  node: unknown;
  updateReference(state: unknown): unknown;
  updateValue(): void;
  build(builder: NodeBuilder, output?: string | null): unknown;
}

let installed = false;

/** Vá một lần cho cả trang. */
export function installMaterialRefRefresh(): void {
  if (installed) return;
  installed = true;
  const proto = MaterialReferenceNode.prototype as unknown as Refreshable;
  const build = proto.build;
  proto.build = function (this: Refreshable, builder, output) {
    // @types/three thiếu `setup` trong danh sách bước dựng của three 0.186.
    const stage: string = builder.getBuildStage();
    if (this.node !== null && stage !== 'setup') {
      this.updateReference(builder);
      this.updateValue();
    }
    return build.call(this, builder, output);
  };
}
