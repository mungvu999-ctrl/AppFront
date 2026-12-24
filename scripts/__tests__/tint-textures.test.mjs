const { it: test } = globalThis.describe ? globalThis : await import('node:test');
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';

import { TINT_MEAN, TINT_TEXTURES, tintTexture, writeTintTextures } from '../tint-textures.mjs';

test('mọi ảnh vân: xám, 512 px, trung bình đúng TINT_MEAN, gần như không cháy trắng', async () => {
  for (const rel of Object.keys(TINT_TEXTURES)) {
    const { data, info } = await sharp(await tintTexture(rel)).toColourspace('srgb').raw().toBuffer({ resolveWithObject: true });
    assert.equal(info.width, 512);
    let sum = 0;
    let white = 0;
    for (let at = 0; at < data.length; at += info.channels) {
      sum += data[at];
      if (data[at] >= 254) white += 1;
      assert.ok(Math.abs(data[at] - data[at + 1]) <= 3, `${rel} không xám`);
    }
    const count = data.length / info.channels;
    assert.ok(Math.abs(sum / count - TINT_MEAN) < 4, `${rel}: trung bình ${String(sum / count)}`);
    assert.ok(white / count < 0.02, `${rel}: cháy trắng ${String(white / count)}`);
  }
});

test('độ sáng trung bình của ảnh vân khớp hệ số màu trong documentLook.ts', () => {
  const source = readFileSync(new URL('../../src/lib/pascal/documentLook.ts', import.meta.url), 'utf8');
  assert.ok(source.includes(`TINT_TEXTURE_MEAN = ${String(TINT_MEAN)};`));
});

test('chỉ dựng ảnh còn thiếu', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'tint-'));
  try {
    assert.equal(await writeTintTextures(dir), Object.keys(TINT_TEXTURES).length);
    assert.equal(await writeTintTextures(dir), 0);
  } finally {
    rmSync(dir, { recursive: true });
  }
});
