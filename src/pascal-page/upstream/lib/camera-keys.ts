/**
 * AppFront addition (3D-28), not an upstream file. Keyboard for the 3D camera, which had mouse controls only
 * (A12: keyboard is a first-class path): ← / → orbit 90°, + / − zoom, Home or 0 frames the whole model.
 * `../page.tsx` installs it; the "?" panel (`../components/canvas-help.tsx`) lists the keys.
 * Keys typed into a field, or moving inside a menu/slider, are left alone.
 */
import type { CameraPose } from '@pascal-app/core';

export type CameraKeyAction = 'orbit-ccw' | 'orbit-cw' | 'zoom-in' | 'zoom-out' | 'fit';

/** One + press brings the camera this much closer to its target (− goes back by the inverse). */
export const ZOOM_STEP = 0.8;

const KEYS: Readonly<Record<string, CameraKeyAction>> = {
  ArrowLeft: 'orbit-ccw',
  ArrowRight: 'orbit-cw',
  '+': 'zoom-in',
  '=': 'zoom-in',
  '-': 'zoom-out',
  _: 'zoom-out',
  Home: 'fit',
  '0': 'fit',
};

/** Where arrows/digits already mean something: text fields, sliders, menus, lists. */
const OWNS_KEYS =
  'input, textarea, select, [contenteditable=""], [contenteditable="true"], [role="slider"], [role="menu"], [role="menubar"], [role="listbox"], [role="tablist"]';

interface KeyLike {
  readonly key: string;
  readonly ctrlKey: boolean;
  readonly metaKey: boolean;
  readonly altKey: boolean;
}

export function cameraKeyAction(
  event: KeyLike,
  target: EventTarget | null,
): CameraKeyAction | null {
  if (event.ctrlKey || event.metaKey || event.altKey) return null;
  const action = KEYS[event.key];
  if (action === undefined) return null;
  const el = target as { closest?: (selector: string) => unknown } | null;
  if (typeof el?.closest === 'function' && el.closest(OWNS_KEYS) !== null) return null;
  return action;
}

/** The pose `factor` times as far from its target (orthographic: the visible width scales the same way). */
export function zoomPose(pose: CameraPose, factor: number): CameraPose {
  const [px, py, pz] = pose.position;
  const [tx, ty, tz] = pose.target;
  return {
    ...pose,
    position: [tx + (px - tx) * factor, ty + (py - ty) * factor, tz + (pz - tz) * factor],
    ...(pose.viewWidth === undefined ? {} : { viewWidth: pose.viewWidth * factor }),
  };
}
