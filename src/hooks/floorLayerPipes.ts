/**
 * Ống nặng nạp lười. `useAutosave.ts` nằm trong chunk vào (router nhập `flushAutosaves`), còn
 * `spatialLayerSave` kéo theo zod và schema — nhập tĩnh là +19 KiB gzip cho chunk vào.
 */
const loadPipes = () =>
  Promise.all([
    import('@/lib/autosave/spatialLayerSave'),
    import('@/store/commit'),
    import('@/lib/query/invalidation'),
  ]).then(([save, commitModule, invalidation]) => ({
    applyInvalidation: invalidation.applyInvalidation,
    changedDimensionLevelIds: save.changedDimensionLevelIds,
    changedLevelIds: save.changedLevelIds,
    classifyLayerSaveError: save.classifyLayerSaveError,
    dimensionsOf: save.dimensionsOf,
    createFloorLayerSaver: save.createFloorLayerSaver,
    applyFloorLayerRead: commitModule.applyFloorLayerRead,
    replaceFloorLayer: commitModule.replaceFloorLayer,
    spatialLayerOf: save.spatialLayerOf,
  }));

export type Pipes = Awaited<ReturnType<typeof loadPipes>>;

export let pipes: Pipes | null = null;
let pipesLoading: Promise<Pipes> | null = null;

export const getPipes = (): Promise<Pipes> =>
  pipes
    ? Promise.resolve(pipes)
    : (pipesLoading ??= loadPipes().then(
        (loaded) => (pipes = loaded),
        (error: unknown) => {
          pipesLoading = null;
          throw error;
        },
      ));
