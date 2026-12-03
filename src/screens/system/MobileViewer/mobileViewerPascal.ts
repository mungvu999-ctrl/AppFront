/**
 * Cảnh của màn di động: mount Pascal `view` (F-15 S15).
 *
 * Camera một/hai ngón, chọn và đo hai điểm đều do Pascal lo; file này chỉ nối
 * `MobileViewerSceneOptions` vào gói `pascal-mount.js` qua đúng cửa nạp mà
 * `/3d/pascal` dùng, nên không nhập `three` hay `@pascal-app/*`.
 */

import { defaultLoadMount, type MountModule } from '@/screens/viewer/PascalViewer/usePascalViewer';

import type { SpatialGraph } from '@/domain/spatial/types';
import type { StackShifts } from '@/pascal-page/bridge/stackShifts';

import type { MobileViewerSceneMount, MobileViewerSceneOptions } from './mobileViewerTypes';

/** Phần mở rộng của `mount` mà `MountModule` của màn Pascal chưa khai (S1, S2, S3). */
type ViewMount = (
  element: HTMLElement,
  options: Parameters<MountModule['mount']>[1] & {
    readonly cameraControls: boolean;
    readonly lite: boolean;
    readonly measure: boolean;
    readonly onPick: (nodeId: string | null) => void;
    readonly onMeasure: (result: { readonly distanceM: number }) => void;
  },
) => { readonly dispose: () => void };

/**
 * NHA-11b — độ dời chồng tầng tin được (`loadStackShifts`, như trang 3D), nhớ theo đồ thị: bật/tắt đo dựng lại cảnh nhưng
 * không đọc lại bộ hồ sơ; đồ thị nạp lại (vào lại màn) thì đọc lại. Không có dự án → không căn theo độ dời.
 */
const stackReads = new WeakMap<SpatialGraph, Promise<StackShifts>>();
const stackShiftsFor = (projectId: string | undefined, graph: SpatialGraph): Promise<StackShifts> => {
  if (projectId === undefined) return Promise.resolve(new Map());
  const read = stackReads.get(graph) ?? import('@/pascal-page/bridge/stackShifts').then((module) => module.loadStackShifts(projectId));
  stackReads.set(graph, read);
  return read;
};

export function mountMobileViewerPascal(
  element: HTMLElement,
  options: MobileViewerSceneOptions,
): MobileViewerSceneMount {
  let disposed = false;
  const scene = new AbortController();
  let handle: { readonly dispose: () => void } | null = null;

  /* Thư viện máy chủ + concept AI chốt TRƯỚC khi dựng cảnh — cùng điểm vào với editor (`ensureSceneLibrary`,
     `loadSceneConcept`); `disposed` bỏ kết quả của dự án/lượt dựng cũ. */
  const { projectId } = options;
  Promise.all([
    defaultLoadMount(),
    import('@/lib/pascal/sceneStandard'),
    import('@/lib/pascal/sceneLibrary').then(({ ensureSceneLibraryFor }) => ensureSceneLibraryFor(options.graph.furniture, undefined, scene.signal)),
    import('@/lib/pascal/sceneConcept').then(async ({ conceptSceneOptions, loadSceneConcept }) => {
      // Không dự án = không concept: như `sceneConceptOf`, không tự bày (QA-28).
      if (projectId === undefined) return { sceneOptions: { furnish: 'off' as const }, notice: null };
      const concept = await (options.loadConcept?.() ?? loadSceneConcept(projectId));
      return { sceneOptions: conceptSceneOptions(concept), notice: concept.notice };
    }),
    stackShiftsFor(projectId, options.graph),
  ])
    .then(([module, { standardSceneOf }, library, concept, stackShifts]) => {
      if (disposed) {
        return;
      }

      options.onLibraryNotice?.([library.notice, concept.notice].filter(Boolean).join(' ') || null);
      handle = (module.mount as ViewMount)(element, {
        scene: standardSceneOf(options.graph, { ...concept.sceneOptions, stackShifts }).scene,
        mode: 'view',
        readOnly: true,
        cameraControls: true,
        lite: true,
        measure: options.measure,
        onPick: options.onPick,
        onMeasure: ({ distanceM }) => options.onMeasure(distanceM),
        onReadyChange: (ready) => {
          if (ready && !disposed) {
            options.onReady();
          }
        },
        onFatal: () => {
          if (!disposed) {
            options.onFailure('deviceTooWeak');
          }
        },
        onRendererUnavailable: () => {
          if (!disposed) {
            options.onFailure('webglUnavailable');
          }
        },
      });
    })
    .catch(() => {
      if (!disposed) {
        options.onFailure('deviceTooWeak');
      }
    });

  return {
    ok: true,
    handle: {
      dispose: () => {
        disposed = true;
        scene.abort();
        handle?.dispose();
      },
    },
  };
}
