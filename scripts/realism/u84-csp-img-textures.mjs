/**
 * GLB thư viện máy chủ nhúng ảnh vân: GLTFLoader đưa chúng cho ImageBitmapLoader dưới dạng URL `blob:` rồi fetch(),
 * mà CSP của nginx không có `blob:` trong connect-src nên mọi vân hỏng, đồ trắng toát. `<img>` nạp `blob:` theo
 * img-src (được phép) — cùng cách sửa BUG-01 ở `src/lib/landing-lab/live/viewer.ts`. Hằng cấp module: `register` bỏ
 * hàm đã có, mà `configureItemModelLoader` chạy lại mỗi lượt nạp trên cùng một loader.
 */
const FILE = 'nodes/src/item/renderer.tsx';

export const RULES = {
  [FILE]: [
    ["import { MathUtils, Texture } from 'three'\n", "import { MathUtils, Texture, TextureLoader } from 'three'\n"],
    [
      "import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'",
      "import type { GLTF, GLTFParser } from 'three/examples/jsm/loaders/GLTFLoader.js'",
    ],
    [
      'let itemDracoLoader: DRACOLoader | null = null\n',
      'let itemDracoLoader: DRACOLoader | null = null\n\n' +
        'const cspImgTextures = (parser: GLTFParser) => {\n' +
        '  parser.textureLoader = new TextureLoader(parser.options.manager)\n' +
        "  return { name: 'csp_img_textures' }\n" +
        '}\n',
    ],
    [
      '  loader.setMeshoptDecoder(MeshoptDecoder)\n',
      '  loader.setMeshoptDecoder(MeshoptDecoder)\n  loader.register(cspImgTextures)\n',
    ],
  ],
};
