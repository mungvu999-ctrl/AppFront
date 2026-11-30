/** @vitest-environment node */
import { describe, expect, it, vi } from 'vitest';

import { createSampleBuilding, sampleLevelId } from '@/domain/spatial/__fixtures__/sampleBuilding';
import type { SpatialGraph } from '@/domain/spatial/types';
import { FLOOR_TRANSFORM_KEY } from '@/lib/pascal/floorAlignment';
import { toPascalId } from '@/lib/pascal/ids';
import type { SceneConcept } from '@/lib/pascal/sceneConcept';
import type { PascalScene } from '@/lib/pascal/types';

import { mountMobileViewerPascal } from './mobileViewerPascal';

let mounted: PascalScene | null = null;
vi.mock('@/screens/viewer/PascalViewer/usePascalViewer', () => ({
  defaultLoadMount: () =>
    Promise.resolve({
      mount: (_el: unknown, o: { scene: PascalScene }) => {
        mounted = o.scene;
        return { dispose: () => undefined };
      },
    }),
}));
const stack = vi.hoisted(() => ({ load: vi.fn() }));
vi.mock('@/pascal-page/bridge/stackShifts', () => ({ loadStackShifts: stack.load }));

const noop = () => undefined;
const NO_CONCEPT = { additions: [], furnish: 'on', source: 'none', notice: null } as unknown as SceneConcept;

const floorTransformOf = async (graph: SpatialGraph, projectId?: string) => {
  mounted = null;
  mountMobileViewerPascal({} as HTMLElement, {
    graph,
    measure: false,
    onPick: noop,
    onMeasure: noop,
    onReady: noop,
    onFailure: noop,
    loadConcept: () => Promise.resolve(NO_CONCEPT),
    ...(projectId === undefined ? {} : { projectId }),
  });
  await vi.waitFor(() => expect(mounted).not.toBeNull(), { timeout: 5000 });
  const level = (mounted as unknown as PascalScene).nodes[toPascalId('level', sampleLevelId(1))] as unknown as {
    metadata?: { appfront?: Record<string, unknown> };
  };
  return level.metadata?.appfront?.[FLOOR_TRANSFORM_KEY];
};

describe('trình xem di động — độ dời chồng tầng (NO-680)', () => {
  it('áp độ dời tin được lên tầng trên như trang 3D, đọc một lần mỗi đồ thị; không có dự án thì không căn', async () => {
    stack.load.mockResolvedValue(new Map([[sampleLevelId(1), { lowerId: sampleLevelId(0), shiftMm: { x: 120, y: -40 } }]]));
    const graph = createSampleBuilding();

    expect(await floorTransformOf(graph)).toBeUndefined();
    expect(stack.load).not.toHaveBeenCalled();
    expect(await floorTransformOf(graph, 'p1')).toEqual({ rotationDeg: 0, tx: 0.12, tz: -0.04 });
    // Bật/tắt đo dựng lại cảnh trên cùng đồ thị: không đọc lại bộ hồ sơ.
    expect(await floorTransformOf(graph, 'p1')).toEqual({ rotationDeg: 0, tx: 0.12, tz: -0.04 });
    expect(stack.load).toHaveBeenCalledTimes(1);
    expect(stack.load).toHaveBeenCalledWith('p1');
  });
});
