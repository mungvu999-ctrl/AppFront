// K19: GLB đầy đủ như bản xem — đế studio vào tệp, đĩa đất/tấm hứng bóng vẫn là phông; sàn mang màu đích.
const { it: test } = globalThis.describe ? globalThis : await import('node:test');
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import process from 'node:process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { transformRealism } from '../pascal-realism.mjs';
import { RENDER_RULES, transformRender } from '../pascal-render.mjs';

const PACKAGES = path.resolve('vendor/pascal/packages');
const patched = (file) => {
  const id = path.join(PACKAGES, file);
  const raw = readFileSync(id, 'utf8');
  const code = RENDER_RULES[file] ? transformRender(raw, id) : raw;
  return (transformRealism(code, id) ?? code).replaceAll('\r\n', '\n');
};
const count = (s, sub) => s.split(sub).length - 1;

/** Đoạn JSX của một mesh, từ điều kiện hiện tới `/>`. */
const meshAt = (src, guard) => {
  const at = src.indexOf(guard);
  assert.ok(at >= 0, guard);
  return src.slice(at, src.indexOf('/>', at));
};

test('site: đế và mặt đất studio vào tệp; đĩa chân trời và tấm hứng bóng vẫn strip; tấm site (sỏi/cỏ) vào tệp', () => {
  const site = patched('nodes/src/site/renderer.tsx');
  const plinthMesh = meshAt(site, '{studioPlinth && studioPlinthMat');
  assert.ok(plinthMesh.includes('name="studio-plinth"'));
  assert.ok(!plinthMesh.includes('pascalExport'));
  const ground = meshAt(site, '{studio && !belowGradeU81 && showSiteSurfaces && groundGeometry && studioGroundMat && (');
  assert.ok(ground.includes('name="studio-ground"'));
  assert.ok(ground.includes('position={[0, STUDIO_GROUND_Y + STUDIO_GROUND_PLATE_LIFT_M, 0]}'));
  assert.ok(!ground.includes('pascalExport'));
  const siteFill = meshAt(site, '{showSiteSurfaces && !belowGradeU81 && groundGeometry && !showTerrain && !studio && (');
  assert.ok(!siteFill.includes('pascalExport'));
  const shadow = site.slice(site.indexOf('{studio && !belowGradeU81 && !immersiveXR && horizonGeometry && studioShadow'));
  assert.ok(shadow.slice(0, shadow.indexOf('/>')).includes("pascalExport: 'strip'"));
  const disc = site.slice(site.indexOf('{!belowGradeU81 && !immersiveXR && horizonGeometry && horizonMaterial'));
  assert.ok(disc.slice(0, disc.indexOf('/>')).includes("pascalExport: 'strip'"));
});

test('glb-export: convertMaterial ghi màu đích sàn trước khi xử lý kính', () => {
  const glb = patched('editor/src/lib/glb-export.ts');
  assert.equal(count(glb, "import { applyExportFloorTint } from '@pascal-realism/exportTint'"), 1);
  assert.equal(count(glb, '  applyExportFloorTint(target, material)\n  if (glass) applyPortableGlass('), 1);
  const convert = glb.slice(glb.indexOf('function convertMaterial('));
  assert.ok(convert.indexOf('for (const slot of STANDARD_MAP_SLOTS)') < convert.indexOf('applyExportFloorTint('));
});

test('export-manager: tệp tải về qua compactGlb, lượt không tải (nướng ánh sáng) giữ nguyên', () => {
  const m = patched('editor/src/components/editor/export-manager.tsx');
  assert.equal(count(m, "import { compactGlb } from '@/pascal-page/glbCompact'"), 1);
  assert.equal(count(m, 'options.download === false ? buffer : await compactGlb(buffer, (warning) => warnings.push(warning))'), 1);
  assert.equal(count(m, "new Blob([compacted], { type: 'model/gltf-binary' })"), 1);
});

test('?panel=export: firstOpen gọi modelExport("glb") có tải về (không download:false) → đi qua compactGlb trước khi tải', () => {
  const firstOpen = readFileSync(path.resolve('src/pascal-page/firstOpen.ts'), 'utf8');
  assert.ok(firstOpen.includes("exportGlb: async () => (await useEditor.getState().modelExport?.('glb')) ?? null,"));
  const m = patched('editor/src/components/editor/export-manager.tsx');
  const glbBranch = m.slice(m.indexOf("if (format === 'glb') {"));
  assert.ok(glbBranch.indexOf('await compactGlb(') < glbBranch.indexOf('finishArtifact('));
  assert.ok(glbBranch.indexOf('new Blob([compacted]') < glbBranch.indexOf('finishArtifact('));
});

test('trang 3D: gói ảnh của gltf-transform (new Function lúc nạp, CSP chặn) đi qua ndarrayStub', () => {
  const aliases = readFileSync(path.resolve('vite.pascal.aliases.ts'), 'utf8');
  assert.ok(aliases.includes('find: /^(ndarray|ndarray-pixels|ndarray-lanczos)$/'));
  const config = readFileSync(path.resolve('vite.pascal.config.ts'), 'utf8');
  assert.ok(config.includes('      NDARRAY_STUB_ALIAS,\n'));
});

/**
 * Dựng lại đúng lỗi f14 (21/12): CSP editor3d.html cấm sinh mã từ chuỗi; `ndarray-ops` (gói ảnh của
 * `@gltf-transform/functions`) gọi `new Function` lúc nạp → `compactGlb` ném EvalError, tải bản 151 MB.
 * Dựng `compactGlb` bằng vite (đủ gói, có/không alias `NDARRAY_STUB_ALIAS` của trang 3D) rồi chạy bằng Node với
 * `--disallow-code-generation-from-strings`, chặn y như CSP. Chạy được trên Node 20 của CI (không cần nạp .ts).
 */
const CSP_PROBE = `
import { Document, WebIO } from '@gltf-transform/core';
import { compactGlb } from '/src/pascal-page/glbCompact.ts';
// Không top-level await: chunk nạp động của compactGlb nhập lại tệp này, chờ TLA thì kẹt.
void (async () => {
const doc = new Document(); doc.createBuffer();
const position = doc.createAccessor().setType('VEC3').setArray(new Float32Array([0,0,0, 1,0,0, 0,1,0]));
doc.createScene().addChild(doc.createNode('n').setMesh(doc.createMesh().addPrimitive(doc.createPrimitive().setAttribute('POSITION', position))));
const glb = await new WebIO().writeBinary(doc);
const warnings = [];
const origWarn = console.warn; console.warn = () => {};
const out = await compactGlb(glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.byteLength), (w) => warnings.push(w));
console.warn = origWarn;
const json = JSON.parse(new TextDecoder().decode(new Uint8Array(out, 20, new DataView(out).getUint32(12, true))));
console.log(JSON.stringify({ generator: json.asset.generator, warnings }));
})();
`;
const PROBE_ID = 'virtual:k19-csp-probe';
/** Bản trình duyệt của ndarray-pixels (trang 3D dùng bản này, có ndarray-ops); bản node dùng sharp. */
const pixelsNode = createRequire(createRequire(import.meta.url).resolve('@gltf-transform/functions')).resolve('ndarray-pixels');
const NDARRAY_PIXELS_BROWSER = { find: /^ndarray-pixels$/, replacement: path.join(path.dirname(pixelsNode), 'ndarray-pixels-browser.js') };

async function probe(withStub) {
  const { build } = await import('vite');
  const { NDARRAY_STUB_ALIAS } = await import('../../vite.pascal.aliases.ts');
  const outDir = mkdtempSync(path.join(tmpdir(), 'k19-csp-'));
  try {
    await build({
      configFile: false,
      logLevel: 'silent',
      root: process.cwd(),
      publicDir: false,
      resolve: { alias: [withStub ? NDARRAY_STUB_ALIAS : NDARRAY_PIXELS_BROWSER] },
      plugins: [{ name: 'k19-csp-probe', enforce: 'pre', resolveId: (id) => (id === PROBE_ID ? `\0${PROBE_ID}` : null), load: (id) => (id === `\0${PROBE_ID}` ? CSP_PROBE : null) }],
      ssr: { noExternal: true },
      build: { ssr: true, outDir, minify: false, target: 'node20', rollupOptions: { input: PROBE_ID, output: { entryFileNames: 'probe.mjs' } } },
    });
    const run = spawnSync(process.execPath, ['--disallow-code-generation-from-strings', path.join(outDir, 'probe.mjs')], {
      env: { ...process.env, NODE_OPTIONS: '' },
      encoding: 'utf8',
    });
    const line = run.stdout.trim().split('\n').pop() ?? '';
    assert.ok(line.startsWith('{'), run.stderr.slice(0, 400));
    return JSON.parse(line);
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
}

test('CSP không cho eval: không stub thì thu gọn rơi về bản gốc kèm lý do; có stub thì thu gọn chạy', async () => {
  const blocked = await probe(false);
  assert.match(blocked.generator, /THREE|glTF-Transform/);
  assert.equal(blocked.warnings.length, 1);
  assert.match(blocked.warnings[0], /Không thu gọn được tệp GLB.*Lý do: .*(EvalError|Code generation)/);
  const ok = await probe(true);
  assert.match(ok.generator, /^glTF-Transform/);
  assert.deepEqual(ok.warnings, []);
}, 120_000);
