/**
 * Where the combo's photographed sequences come from. The final sets are A → `/landing-lab/combo/a/`, B →
 * `/landing-lab/combo/b/` (`{1920,1280,640}/NNNN.webp`); until they exist the prototypes' own sets stand in
 * (`maquette/f_NNN`, `cinema/b_NNN`). Frame counts are probed, since the final counts are not fixed yet.
 * Also loads A's registration rect when A has published it (copied to `combo/c/`).
 */

import { FrameStore, type LoadBlob } from './frames';

/**
 * A frame sequence that only starts downloading when asked (`start`), so the next chapter's frames can be
 * prefetched one chapter ahead instead of all at once on page load.
 */
export class Seq {
  private store: FrameStore | null = null;
  /** B only: index of the first interior frame (int_0000 / int2_0000 / int3_0000); 0 when unknown (the walk then plays linearly). */
  inside = 0;
  /** Per frame: on-screen motion from the previous frame (% of width, motion.json); empty when unknown. */
  motion: readonly number[] = [];
  private readonly cum = new Map<string, number[]>();
  private speed = 0;

  constructor(
    readonly urlOf: (i: number) => string,
    readonly count: number,
    readonly standIn: boolean,
    /** B only: how many leading frames are the bridge from A's end pose (chapter 5). */
    readonly bridge: number,
    private readonly onFrame: () => void,
    private readonly concurrency: number,
    private readonly load: LoadBlob,
  ) {}

  start(): FrameStore {
    this.store ??= new FrameStore(
      this.urlOf,
      this.count,
      this.onFrame,
      this.load,
      this.concurrency,
    );
    return this.store;
  }

  stop(): void {
    this.store?.stop();
  }

  private primed = false;

  /**
   * Fetches the chapter's opening frames before the reader gets there (once): the background lane holds only key
   * frames, so without this the first second of a chapter drew stand-ins up to 16 frames off.
   */
  prime(frames = 24): void {
    if (this.primed) return;
    this.primed = true;
    this.start().warm(0, frames, 0, 1);
  }

  pause(on: boolean): void {
    this.store?.pause(on);
  }

  private lastK = 0;

  /**
   * What to draw for frame i: the nearest already-decoded bitmap (never decodes on the main thread). Decoding runs
   * ahead in the direction of travel; while it catches up the closest decoded frame stands in.
   */
  frame(i: number): ImageBitmap | null {
    const st = this.start();
    const k = Math.min(this.count - 1, Math.max(0, Math.round(i)));
    const fwd = k >= this.lastK;
    // A flick crosses many frames per draw: decode further ahead the faster it goes (stand-ins jumped up to 23 frames).
    this.speed = Math.max(Math.abs(k - this.lastK), this.speed * 0.9);
    const ahead = Math.min(36, 12 + Math.round(3 * this.speed));
    this.lastK = k;
    st.warm(fwd ? k - 2 : k - ahead, fwd ? k + ahead : k + 2, k, strideAt(this.speed));
    const own = st.bitmap(k, 0);
    this.draws += 1;
    if (own === null) this.misses += 1;
    return own ?? st.bitmap(k, 6) ?? st.nearestBitmap(k);
  }

  private draws = 0;
  private misses = 0;

  /** Dev: how often the frame asked for was not decoded yet and a neighbour stood in. */
  stats(): string {
    return `${String(this.misses)}/${String(this.draws)} drawn with a stand-in`;
  }

  /** Frame i's own bitmap if decoded, else null (the cross-fade partner; never a stand-in). */
  exact(i: number): ImageBitmap | null {
    return this.start().bitmap(Math.round(i), 0);
  }

  /** Decoded frames so far (dev diagnostics). */
  loaded(): string {
    const miss: number[] = [];
    for (let i = 0; i < this.count; i += 1) if (this.store?.has(i) !== true) miss.push(i);
    return `${String(this.count - miss.length)}/${String(this.count)} missing ${miss.slice(0, 12).join(',')}`;
  }

  /**
   * Frame for progress u (0..1) over frames from..to, spaced by the motion table's pacing weights (on-screen motion,
   * never below the frame's old share of scroll): one wheel notch never sweeps the picture across the screen.
   * Linear without a motion table.
   */
  warp(u: number, from: number, to: number): number {
    if (this.motion.length !== this.count || to <= from) return from + u * (to - from);
    const key = `${String(from)},${String(to)}`;
    let c = this.cum.get(key);
    if (c === undefined) {
      c = [0];
      for (let i = from + 1; i <= to; i += 1) c.push((c[c.length - 1] ?? 0) + Math.max(this.motion[i] ?? 0, 1e-3));
      this.cum.set(key, c);
    }
    const x = Math.min(1, Math.max(0, u)) * (c[c.length - 1] ?? 0);
    let k = 0;
    while (k < c.length - 2 && (c[k + 1] ?? 0) < x) k += 1;
    const a = c[k] ?? 0;
    const b = c[k + 1] ?? a;
    return from + k + (b > a ? (x - a) / (b - a) : 0);
  }

  /** Is a decoded frame within ±tol of i? (The readiness gate: nearest-frame drawing is fine that close.) */
  near(i: number, tol = 4): boolean {
    const st = this.start();
    const k = Math.round(i);
    for (let d = 0; d <= tol; d += 1) if (st.has(k - d) || st.has(k + d)) return true;
    return false;
  }
}

/**
 * Knob: download density for a playhead speed (frames per draw). A racing playhead never shows the in-betweens, so
 * only every 2nd/4th frame is fetched; once it slows to about a frame per draw every frame comes (PERF-08).
 */
export const strideAt = (speed: number): number => (speed >= 3 ? 4 : speed >= 1.5 ? 2 : 1);

/** Stand-in bridge length: the first cinema frames (the crane down) play as chapter 5. */
const STANDIN_BRIDGE = 24;

interface Set {
  readonly urlOf: (i: number) => string;
  readonly standIn: boolean;
}

/** Static files are read through a transport handed in by the screen (repo rule: no direct fetch in src/lib). */
export type Http = (url: string, init?: RequestInit) => Promise<Response>;

/** Frame bytes through the screen's transport. */
const blobs =
  (http: Http): LoadBlob =>
  async (url, signal) => {
    const r = await http(url, { signal });
    return r.ok ? r.blob() : null;
  };

/** A webp that really exists (the dev server answers missing files with the SPA's HTML). */
async function exists(http: Http, url: string): Promise<boolean> {
  try {
    const r = await http(url, { method: 'HEAD' });
    return r.ok && (r.headers.get('content-type') ?? '').includes('image');
  } catch {
    return false;
  }
}

/** Number of consecutive frames 0..n-1 that exist (binary search, ≤ 10 requests). */
async function countFrames(http: Http, urlOf: (i: number) => string, max = 1024): Promise<number> {
  if (!(await exists(http, urlOf(0)))) return 0;
  let lo = 0; // exists
  let hi = max; // assumed missing
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (await exists(http, urlOf(mid))) lo = mid;
    else hi = mid;
  }
  return lo + 1;
}

const pad = (i: number, n: number): string => String(i).padStart(n, '0');

/** Frame widths on disk. 640 exists only for the final sets (phones); the stand-ins fall back to 1280. */
export type FrameSize = '640' | '1280' | '1920';

/**
 * Knob: the frame set for a canvas this wide (device px). Each set is upscaled at most ~1.5x; a 390-px phone at 2x
 * (780 px) gets the 640 set, 8–26 KB a frame instead of 30–100 KB at 1280 (PERF-19: ≤ 80 KB a frame on mobile).
 */
export const frameSizeFor = (canvasPx: number): FrameSize => (canvasPx < 1000 ? '640' : canvasPx < 1920 ? '1280' : '1920');

function sets(which: 'a' | 'b', size: FrameSize): Set[] {
  const standSize = size === '640' ? '1280' : size;
  const final: Set = {
    urlOf: (i) => `/landing-lab/combo/${which}/${size}/${pad(i, 4)}.webp`,
    standIn: false,
  };
  const stand: Set =
    which === 'a'
      ? { urlOf: (i) => `/landing-lab/maquette/${standSize}/f_${pad(i, 3)}.webp`, standIn: true }
      : { urlOf: (i) => `/landing-lab/cinema/${standSize}/b_${pad(i, 3)}.webp`, standIn: true };
  return [final, stand];
}

export async function openSeq(
  http: Http,
  which: 'a' | 'b',
  size: FrameSize,
  onFrame: () => void,
): Promise<Seq | null> {
  for (const s of sets(which, size)) {
    const count = await countFrames(http, s.urlOf);
    if (count > 1)
      return new Seq(
        s.urlOf,
        count,
        s.standIn,
        which === 'b' ? STANDIN_BRIDGE : 0,
        onFrame,
        2,
        blobs(http),
      );
  }
  return null;
}

/**
 * B's chapters 5-7 as one list (`b-sequence.json`, copied next to the frames in `combo/b/`): `{ "parts": [...] }`
 * where a part is `{ "prefix": "bridge_", "count"?: n }` (files `<prefix>NNNN.webp` in combo/b; count probed if
 * absent), `{ "cinema": [from, to] }` (the cinema prototype's b_NNN, inclusive) or `{ "files": ["name.webp", ...] }`.
 * Without the json: old cinema frames + `int_NNNN` if those exist, else the plain stand-in.
 */
interface BPart {
  readonly prefix?: string;
  readonly count?: number;
  readonly cinema?: readonly [number, number];
  readonly files?: readonly string[];
}

export async function openB(
  http: Http,
  size: FrameSize,
  onFrame: () => void,
): Promise<{ main: Seq | null; clay: Seq | null }> {
  const dir = `/landing-lab/combo/b/${size}/`;
  const cine = (i: number): string => `/landing-lab/cinema/${size === '640' ? '1280' : size}/b_${pad(i, 3)}.webp`;
  const prefixed =
    (prefix: string) =>
    (i: number): string =>
      `${dir}${prefix}${pad(i, 4)}.webp`;
  const list = await json<{ parts?: readonly BPart[]; clay?: { prefix?: string; count?: number } }>(
    http,
    '/landing-lab/combo/b/b-sequence.json',
  );
  const urls: string[] = [];
  let bridge = 0;
  let inside = 0;
  let realBridge = false;
  const parts = list?.parts ?? [];
  for (const [k, part] of parts.entries()) {
    if (part.files !== undefined)
      urls.push(...part.files.map((f) => (f.startsWith('/') ? f : dir + f)));
    else if (part.cinema !== undefined)
      for (let i = part.cinema[0]; i <= part.cinema[1]; i += 1) urls.push(cine(i));
    else if (part.prefix !== undefined) {
      const at = prefixed(part.prefix);
      // The list's count is trusted (B is fully rendered): probing every part cost ~40 HEAD requests before the
      // first scroll (PERF-19). Without a count, only the frames that are really there.
      const n = part.count ?? (await countFrames(http, at));
      if (part.prefix.startsWith('bridge') && n < (part.count ?? 1)) {
        // Bridge not (fully) rendered yet: the cinema crane before the listed cinema range stands in for it.
        const until = parts[k + 1]?.cinema?.[0] ?? STANDIN_BRIDGE;
        for (let i = 0; i < until; i += 1) urls.push(cine(i));
        bridge = until;
        continue;
      }
      if (part.prefix.startsWith('int')) inside = urls.length; // int_ (87 frames), int2_ (173) or int3_ (389, in-betweens on the fast turns)
      for (let i = 0; i < n; i += 1) urls.push(at(i));
      if (part.prefix.startsWith('bridge')) {
        bridge = n;
        realBridge = true;
      }
    }
  }
  if (list === null) {
    const rooms = await countFrames(http, prefixed('int_'));
    if (rooms > 0) {
      const outside = await countFrames(http, cine);
      for (let i = 0; i < outside; i += 1) urls.push(cine(i));
      inside = urls.length;
      for (let i = 0; i < rooms; i += 1) urls.push(prefixed('int_')(i));
      bridge = STANDIN_BRIDGE;
    }
  }
  if (urls.length < 2) return { main: await openSeq(http, 'b', size, onFrame), clay: null };
  const clayAt = prefixed(list?.clay?.prefix ?? 'bridge_clay_');
  const clayCount = realBridge ? (list?.clay?.count ?? (await countFrames(http, clayAt))) : 0;
  const main = new Seq((i) => urls[i] ?? '', urls.length, false, bridge, onFrame, 2, blobs(http));
  main.inside = inside;
  return {
    main,
    clay:
      realBridge && clayCount >= bridge
        ? new Seq(clayAt, bridge, false, bridge, onFrame, 1, blobs(http))
        : null,
  };
}

/** Fills each sequence's per-frame motion from `combo/motion.json` (keyed by file name; written by video/flow/flow.py). */
export async function loadMotion(http: Http, seqs: readonly (Seq | null)[]): Promise<void> {
  const t = (await json<{ motion?: Record<string, number> }>(http, '/landing-lab/combo/motion.json'))?.motion;
  if (t === undefined) return;
  for (const s of seqs)
    if (s !== null) s.motion = Array.from({ length: s.count }, (_, i) => t[s.urlOf(i).replace(/^.*\//, '')] ?? 0);
}

/** Screen placement (1920x1080 frame px) of print-plan.png in A's intro frame 0. */
export interface Registration {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  /** Rotation of the print on screen, radians, about the rect centre. */
  readonly rot: number;
}

/** Stand-in: where the plan sits in the maquette prototype's frame 0 (eyeballed; replaced by A's file). */
export const REG_STANDIN: Registration = { x: 640, y: 150, w: 1060, h: 795, rot: 0 };

async function json<T>(http: Http, url: string): Promise<T | null> {
  try {
    const r = await http(url);
    if (!r.ok || !(r.headers.get('content-type') ?? '').includes('json')) return null;
    return (await r.json()) as T;
  } catch {
    return null;
  }
}

interface RegFile {
  readonly print_png_rect_px?: {
    readonly x: number;
    readonly y: number;
    readonly w: number;
    readonly h: number;
  };
  readonly print_rotation_deg?: number;
}

export async function loadRegistration(http: Http): Promise<Registration> {
  const f = await json<RegFile>(http, '/landing-lab/combo/c/a-registration.json');
  const r = f?.print_png_rect_px;
  if (r === undefined) return REG_STANDIN;
  return { x: r.x, y: r.y, w: r.w, h: r.h, rot: ((f?.print_rotation_deg ?? 0) * Math.PI) / 180 };
}
