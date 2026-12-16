/**
 * Plugin tự host Draco/Basis: tệp vendor thật sau khi thay không còn trỏ CDN, và luật
 * không khớp module nào thì lượt dựng phải hỏng.
 */
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

import { pascalSelfHost, WORKER_SELF_HOST_RULES } from '../pascal-self-host.mjs';

const PACKAGES = path.resolve('vendor/pascal/packages');
const requireFromNodes = createRequire(path.join(PACKAGES, 'nodes/package.json'));
const DREI_GLTF = path.join(path.dirname(requireFromNodes.resolve('@react-three/drei')), 'core/Gltf.js');

const THREE_LOADERS = ['DRACOLoader.js', 'KTX2Loader.js'].map((name) => requireFromNodes.resolve(`three/examples/jsm/loaders/${name}`));
const THREE_JSM = path.resolve(path.dirname(THREE_LOADERS[0]), '..');

const FILES = [
  path.join(PACKAGES, 'nodes/src/item/renderer.tsx'),
  path.join(PACKAGES, 'viewer/src/lib/ktx2-loader.ts'),
  path.join(PACKAGES, 'editor/src/lib/floorplan/floorplan-pdfkit-document.ts'),
  DREI_GLTF,
  ...THREE_LOADERS,
];

describe('pascal-self-host', () => {
  it('thay hết CDN trong tệp vendor thật, mọi luật đều khớp', () => {
    const plugin = pascalSelfHost();
    const out = FILES.map((f) => plugin.transform(readFileSync(f, 'utf8'), f)?.code ?? '').join('\n');
    expect(out).not.toMatch(/gstatic\.com|jsdelivr\.net/);
    expect(out).toContain("'/draco/'");
    expect(out).toContain("'/basis/'");
    expect(out).toContain("new URL('/pascal/pdf-fonts/LiberationSans-Regular.ttf', self.location.href)");
    expect(() => plugin.buildEnd()).not.toThrow();
  });

  it('bộ giải mặc định của three: không còn `import.meta.url` để Vite nhúng base64, trỏ đúng tệp tự host', () => {
    const plugin = pascalSelfHost();
    const out = THREE_LOADERS.map((f) => plugin.transform(readFileSync(f, 'utf8'), f)?.code ?? '').join('\n');
    expect(out).not.toContain('import.meta.url');
    const urls = [...new Set(out.match(/'\/(draco|basis)\/[\w.]+'/g))].map((url) => url.slice(1, -1)).sort();
    expect(urls).toEqual([
      '/basis/basis_transcoder.js',
      '/basis/basis_transcoder.wasm',
      '/draco/draco_decoder.js',
      '/draco/draco_decoder.wasm',
      '/draco/draco_wasm_wrapper.js',
    ]);
    // Nguồn mà `copy-draco.mjs` / `copy-pascal-assets.mjs` chép sang `public/draco`, `public/basis`.
    const sources = { draco: path.join(THREE_JSM, 'libs/draco/gltf'), basis: path.resolve('vendor/basis') };
    for (const url of urls) {
      const [, dir, name] = url.split('/');
      expect(existsSync(path.join(sources[dir], name)), url).toBe(true);
    }
  });

  it('worker manifold: đường dự phòng jsDelivr thành đường trên chính máy', () => {
    const plugin = pascalSelfHost({ rules: WORKER_SELF_HOST_RULES });
    const file = path.join(PACKAGES, 'editor/src/lib/print-shell-compiler-manifold-core.ts');
    const out = plugin.transform(readFileSync(file, 'utf8'), file)?.code ?? '';
    expect(out).not.toMatch(/jsdelivr\.net/);
    expect(out).toContain('`/manifold-3d@');
    expect(() => plugin.buildEnd()).not.toThrow();
  });

  it('bỏ qua module không chứa chuỗi', () => {
    expect(pascalSelfHost().transform('const a = 1', 'x.ts')).toBeNull();
  });

  it('ném lỗi nêu luật không khớp module nào', () => {
    const plugin = pascalSelfHost();
    expect(() => plugin.buildEnd()).toThrow(/gstatic\.com.*jsdelivr\.net/);
    expect(() => plugin.buildEnd(new Error('khác'))).not.toThrow();
  });
});
