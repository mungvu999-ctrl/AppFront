// @vitest-environment node
/** COT-01 — nút `column` AppFront dựng phải qua đúng lược đồ zod của Pascal, không trường nào bị cắt hay đổi. */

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
