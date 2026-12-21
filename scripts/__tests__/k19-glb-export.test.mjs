// K19: GLB đầy đủ như bản xem — đế studio vào tệp, đĩa đất/tấm hứng bóng vẫn là phông; sàn mang màu đích.
const { it: test } = globalThis.describe ? globalThis : await import('node:test');
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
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
