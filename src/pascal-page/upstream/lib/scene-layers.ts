/**
 * AppFront addition (QA-30), not an upstream file. "Nội thất" on/off of the Xem menu: hides every item node in the 3D
 * view without touching the scene (the item's own `visible` flag is saved with the project; this is a view setting).
 * The item renderer reads it through `scripts/realism/u80-hide-items.mjs`. Remembered on this machine, like the
 * other view settings. Room labels already have their flag (`roomLabels` of `useFloorplanAnnotationVisibility`).
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface SceneLayers {
  readonly showItems: boolean;
  readonly setShowItems: (show: boolean) => void;
}

export const useSceneLayers = create<SceneLayers>()(
  persist((set) => ({ showItems: true, setShowItems: (showItems) => set({ showItems }) }), {
    name: 'appfront-3d-layers:v1',
    partialize: ({ showItems }) => ({ showItems }),
  }),
);
