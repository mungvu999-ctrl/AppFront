// @vitest-environment node
/** COT-01 — nút `column` và mái che suy ra (`roof_DRESS-canopy-…`) AppFront dựng phải qua đúng lược đồ zod của Pascal, không trường nào bị cắt hay đổi. */

import { AnyNode } from '@pascal-app/core';
import { expect, it } from 'vitest';

import { createSampleBuilding } from '@/domain/spatial/__fixtures__/sampleBuilding';
import { toPascalScene } from '@/lib/pascal/toPascal';

it.each([undefined, 'roundColumn'] as const)('nút cột (kiểu %s) đúng lược đồ', (variant) => {
  const graph = createSampleBuilding();
  graph.furniture = graph.furniture.map((f) => ({ ...f, kind: 'column', ...(variant === undefined ? {} : { variant }) }));
  const columns = Object.values(toPascalScene(graph).scene.nodes).filter((node) => node.type === 'column');

  expect(columns).toHaveLength(graph.furniture.length);
  for (const node of columns) expect(AnyNode.parse(node)).toMatchObject(JSON.parse(JSON.stringify(node)) as object);
});

it('nút mái che đúng lược đồ', () => {
  const graph = createSampleBuilding();
  const top = graph.levels.reduce((a, b) => (b.elevationMm > a.elevationMm ? b : a));
  const at = (x: number, y: number) => ({ ...graph.furniture[0]!, id: `F-CANOPY${x}`, levelId: top.id, kind: 'column', centre: { x, y }, boundingBox: { min: { x: x - 100, y: y - 100 }, max: { x: x + 100, y: y + 100 } } });
  const scene = toPascalScene({ ...graph, rooms: [], walls: [], openings: [], furniture: [at(10_000, 0), at(14_000, 3000)] as typeof graph.furniture }).scene;
  const parts = Object.values(scene.nodes).filter((node) => node.id.includes('_DRESS-canopy-'));

  expect(parts.map((node) => node.type)).toEqual(['roof', 'roof-segment']);
  for (const node of parts) expect(AnyNode.parse(node)).toMatchObject(JSON.parse(JSON.stringify(node)) as object);
});
