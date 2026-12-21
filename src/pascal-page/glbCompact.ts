/**
 * K19: thu gọn tệp GLB đầy đủ trước khi tải về (luật `scripts/realism/k19-glb-export.mjs` gọi trong `export-manager`).
 *
 * Đo trên căn 4 (21/12): 150,9 MB, trình xem three.js thuần sập. Gốc không phải mái (`merged-roof` 2 MB thật — 206
 * primitive dùng chung 4 accessor, cộng theo primitive mới ra con số lớn) mà là:
 * - 81 MB dữ liệu đỉnh trùng byte: cùng một mẫu đồ (sofa, đèn…) đặt nhiều lần, mỗi lần một hình học riêng → `dedup`;
 * - đồ Sketchfab không có chỉ số đỉnh → `weld` (gộp đỉnh trùng hệt, không mất gì);
 * - normal/tangent float → 8 bit (`KHR_mesh_quantization`, three.js đọc sẵn). Vị trí không lượng tử: đổi biến đổi node
 *   sẽ lệch các node có hoạt ảnh cửa.
 * Còn 39,8 MB (cùng tệp). Lỗi thì trả nguyên tệp gốc kèm cảnh báo — không làm hỏng lượt xuất.
 * Trước khi thu gọn: nướng màu sàn có hệ số vượt 1 vào ảnh vân (`./glbFloorBake`); hỏng thì sàn giữ màu đã cắt.
 * Thư viện nạp muộn (chunk riêng), chỉ khi xuất.
 */
import { bakeFloorTints, browserCodec, type ImageCodec } from './glbFloorBake';

const NORMAL_BITS = 8;

export const COMPACT_FAILED = 'Không thu gọn được tệp GLB; tải về bản chưa thu gọn.';
export const FLOOR_BAKE_FAILED = 'Không nhuộm được ảnh vân sàn; sàn trong tệp có thể tối hơn bản xem.';

export async function compactGlb(
  buffer: ArrayBuffer,
  onWarning?: (warning: string) => void,
  codec: ImageCodec = browserCodec,
): Promise<ArrayBuffer> {
  try {
    const [{ Logger, WebIO }, { ALL_EXTENSIONS, EXTTextureWebP }, { dedup, prune, quantize, weld }] = await Promise.all([
      import('@gltf-transform/core'),
      import('@gltf-transform/extensions'),
      import('@gltf-transform/functions'),
    ]);
    const io = new WebIO().registerExtensions(ALL_EXTENSIONS);
    const doc = await io.readBinary(new Uint8Array(buffer));
    doc.setLogger(new Logger(Logger.Verbosity.ERROR));
    await bakeFloorTints(doc, codec).catch((error: unknown) => {
      console.warn('[glb] nhuộm vân sàn hỏng, sàn giữ màu đã cắt:', error);
      onWarning?.(FLOOR_BAKE_FAILED);
    });
    const root = doc.getRoot();
    const hasWebp = root.listExtensionsUsed().some((extension) => extension.extensionName === EXTTextureWebP.EXTENSION_NAME);
    if (!hasWebp && root.listTextures().some((texture) => texture.getMimeType() === 'image/webp')) doc.createExtension(EXTTextureWebP);
    await doc.transform(
      dedup({ keepUniqueNames: true }),
      weld(),
      quantize({ pattern: /^(NORMAL|TANGENT)$/u, quantizeNormal: NORMAL_BITS }),
      // Chỉ dọn accessor/ảnh mồ côi sau dedup; node rỗng (gốc cửa, nhãn định danh) và thuộc tính đỉnh giữ nguyên.
      prune({ keepLeaves: true, keepAttributes: true, keepExtras: true }),
    );
    const out = await io.writeBinary(doc);
    return out.buffer.slice(out.byteOffset, out.byteOffset + out.byteLength) as ArrayBuffer;
  } catch (error) {
    console.warn('[glb] thu gọn hỏng, tải bản chưa thu gọn:', error);
    onWarning?.(`${COMPACT_FAILED} Lý do: ${error instanceof Error ? error.message : String(error)}`);
    return buffer;
  }
}
