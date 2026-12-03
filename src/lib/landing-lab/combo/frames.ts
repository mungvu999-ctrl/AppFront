/**
 * The combo's frame store (copied from cinema/frames.ts and hardened for ~1000 frames on one page): bytes load in two
 * lanes and decoding is kept to a small window around the playhead (`warm`).
 *
 * - Background lane: only key frames (every KEY_STRIDE-th, plus first and last), so a jump anywhere has a near
 *   stand-in. It used to trickle the whole sequence: a reader who scrolled to the end pulled all ~1100 frames,
 *   54 MB at the 1280 set, whether they stopped to look or not (PERF-08).
 * - Demand lane: the frames inside the warm window, nearest to the playhead first, at the stride the caller asks for
 *   (sparser while the playhead races, every frame once it slows down). It always goes before the background lane.
 *
 * Frames are kept as compressed Blobs and decoded with `createImageBitmap(blob)`, which runs off the main thread;
 * the bitmap stays decoded until `close()`. Drawing therefore never decodes. (The old path drew HTMLImageElements:
 * Chrome evicts their decoded pixels and then decodes synchronously inside drawImage, and `createImageBitmap(img)`
 * decodes on the main thread too: 70–240 ms hitches measured on Intel UHD.)
 */

import { loadOrder } from '../cinema/frames';

/** Knob: how long one frame may take before its worker moves on (ms). */
const LOAD_TIMEOUT_MS = 10000;
/** Knob: a frame that failed or timed out is queued again this many times. */
const RETRIES = 3;
/** Knob: decoded bitmaps kept this far outside the warm window before they are freed (~8 MB each at full HD). */
const KEEP_SLACK = 6;
/**
 * Knob: decodes in flight at once. Starting a whole warm window together (up to 36 on a flick) made the frame on
 * screen wait behind far ones on a busy CPU; the rest queue nearest-to-the-playhead first.
 */
const MAX_DECODES = 3;
/** Knob: background lane spacing. 32 keeps the key frames of all sequences near 1.5 MB at the 1280 set. */
export const KEY_STRIDE = 32;

/** Reads one frame's bytes; null on failure. Handed in by the screen (repo rule: no direct fetch in src/lib). */
export type LoadBlob = (url: string, signal: AbortSignal) => Promise<Blob | null>;

/** Background lane order: frame 0, the last frame, then key frames coarse to fine (never denser than KEY_STRIDE). */
export function keyOrder(n: number): number[] {
  const keys = loadOrder(n).filter((i) => i % KEY_STRIDE === 0 || i === n - 1);
  const last = keys.indexOf(n - 1);
  // The last frame early too: the A → B hand-over draws it before the reader gets there.
  if (last > 1) keys.splice(1, 0, ...keys.splice(last, 1));
  return keys;
}

export class FrameStore {
  private readonly blobs: (Blob | null)[];
  private readonly bitmaps = new Map<number, ImageBitmap>();
  private readonly pending = new Set<number>();
  /** Frames the warm window wants decoded, nearest to the playhead first. */
  private wanted: number[] = [];
  /** Never freed: the first frame and the last one (chapter entries and the A → B hand-over draw them). */
  private readonly pinned: Set<number>;
  private stopped = false;
  private paused = false;

  /** Demand lane: missing frames of the warm window, nearest to the playhead first. */
  private demand: number[] = [];
  private idle: (() => void)[] = [];

  constructor(
    private readonly urlOf: (i: number) => string,
    n: number,
    private readonly onFrame: () => void,
    private readonly load: LoadBlob,
    concurrency = 4,
  ) {
    this.blobs = new Array<Blob | null>(n).fill(null);
    this.pinned = new Set([0, n - 1]);
    const keys = keyOrder(n);
    const tries = new Array<number>(n).fill(0);
    const rest = keys.slice(1);
    const take = async (i: number): Promise<void> => {
      if (this.stopped || this.has(i)) return;
      const ctl = new AbortController();
      // A timeout guards a stuck request; it is a load budget, not a motion duration.
      const timer = setTimeout(() => ctl.abort(), LOAD_TIMEOUT_MS);
      const blob = await this.load(this.urlOf(i), ctl.signal).catch(() => null);
      clearTimeout(timer);
      this.blobs[i] = blob;
      // Busy dev server or a dropped request: try again after the rest of the queue.
      if (blob === null && (tries[i] = (tries[i] ?? 0) + 1) <= RETRIES) rest.push(i);
      if (blob !== null && (this.pinned.has(i) || this.wantsDecode(i))) this.decode(i);
      if (!this.stopped) onFrame();
    };
    const next = (): number | undefined => this.demand.shift() ?? (this.paused ? undefined : rest.shift());
    const first = take(keys[0] ?? 0);
    const worker = async (): Promise<void> => {
      await first;
      while (!this.stopped) {
        const i = next();
        if (i === undefined) await new Promise<void>((r) => this.idle.push(r));
        else await take(i);
      }
    };
    for (let k = 0; k < concurrency; k += 1) void worker();
  }

  /** Is frame i inside the current warm window (its decode was asked for before its bytes were in)? */
  private wantsDecode(i: number): boolean {
    return this.window !== null && i >= this.window[0] && i <= this.window[1];
  }

  private window: readonly [number, number] | null = null;

  private wakeWorkers(): void {
    for (const w of this.idle.splice(0)) w();
  }

  private decode(i: number): void {
    const blob = this.blobs[i];
    if (blob === null || blob === undefined || this.bitmaps.has(i) || this.pending.has(i)) return;
    this.pending.add(i);
    createImageBitmap(blob).then(
      (bmp) => {
        this.pending.delete(i);
        if (this.stopped) {
          bmp.close();
          return;
        }
        this.bitmaps.set(i, bmp);
        this.pump();
        // Repaint: a stand-in may be on screen and the loop sleeps once the scroll has settled.
        this.onFrame();
      },
      () => {
        this.pending.delete(i);
        this.pump();
      },
    );
  }

  /** Starts queued decodes up to MAX_DECODES in flight. */
  private pump(): void {
    while (this.pending.size < MAX_DECODES && this.wanted.length > 0) {
      const i = this.wanted.shift();
      if (i !== undefined && this.blobs[i] && !this.bitmaps.has(i) && !this.pending.has(i)) this.decode(i);
    }
  }

  /**
   * Decodes frames from..to off the main thread, nearest to `at` first, and frees bitmaps far outside that window.
   * Frames of the window whose bytes are not in yet (only every `stride`-th) go to the demand lane.
   */
  warm(from: number, to: number, at = from, stride = 1): void {
    const lo = Math.max(0, Math.round(from));
    const hi = Math.min(this.blobs.length - 1, Math.round(to));
    this.window = [lo, hi];
    for (const [i, bmp] of this.bitmaps) {
      if (!this.pinned.has(i) && (i < lo - KEEP_SLACK || i > hi + KEEP_SLACK)) {
        bmp.close();
        this.bitmaps.delete(i);
      }
    }
    const c = Math.round(at);
    const near = (a: number, b: number): number => Math.abs(a - c) - Math.abs(b - c);
    this.wanted = [];
    const missing: number[] = [];
    for (let i = lo; i <= hi; i += 1) {
      if (this.blobs[i]) {
        if (!this.bitmaps.has(i) && !this.pending.has(i)) this.wanted.push(i);
      } else if (i % stride === 0 || i === c) missing.push(i);
    }
    this.wanted.sort(near);
    this.pump();
    // Replaced, not appended: what the window no longer covers leaves the lane (a flick leaves no backlog behind).
    this.demand = missing.sort(near);
    if (missing.length > 0) this.wakeWorkers();
  }

  /** The decoded bitmap nearest to `i` within ±tol, or null. */
  bitmap(i: number, tol: number): ImageBitmap | null {
    for (let d = 0; d <= tol; d += 1) {
      const b = this.bitmaps.get(i - d) ?? this.bitmaps.get(i + d);
      if (b !== undefined) return b;
    }
    return null;
  }

  /** The decoded bitmap closest to `i` at any distance (a stand-in while the window decodes), or null. */
  nearestBitmap(i: number): ImageBitmap | null {
    let best: ImageBitmap | null = null;
    let dist = Number.POSITIVE_INFINITY;
    for (const [k, b] of this.bitmaps) {
      if (Math.abs(k - i) < dist) {
        dist = Math.abs(k - i);
        best = b;
      }
    }
    return best;
  }

  stop(): void {
    this.stopped = true;
    this.wakeWorkers();
    for (const bmp of this.bitmaps.values()) bmp.close();
    this.bitmaps.clear();
  }

  /** Holds the background lane (the reader is scrolling through drawn chapters) or lets it go on. */
  pause(on: boolean): void {
    this.paused = on;
    if (!on) this.wakeWorkers();
  }

  /** Are frame i's bytes in? */
  has(i: number): boolean {
    return (this.blobs[i] ?? null) !== null;
  }
}
