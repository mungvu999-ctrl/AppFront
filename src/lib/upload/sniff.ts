/** What a file really is, read from its first bytes rather than its name. */

import { readBlobBytes } from './chunk';

/**
 * The least a candidate has to be: a name, a size, and sliceable bytes.
 *
 * `File` satisfies it. Naming the shape rather than demanding `File` is what
 * lets a test hand in three bytes without building one.
 */
export interface UploadCandidate {
  readonly name: string;
  readonly size: number;
  slice: (start?: number, end?: number) => Blob;
}

/** A format recognised by its first bytes. */
export type SniffedFormat = 'PNG' | 'JPEG' | 'PDF';

/** First bytes of each format, as the server reads them (it refuses a file whose bytes disagree with its extension). */
const SIGNATURES: readonly (readonly [SniffedFormat, readonly number[]])[] = [
  ['PNG', [0x89, 0x50, 0x4e, 0x47]],
  ['JPEG', [0xff, 0xd8, 0xff]],
  ['PDF', [0x25, 0x50, 0x44, 0x46, 0x2d]],
];

/** The format each extension promises (`.dwg` is refused before this is asked). */
export const FORMAT_BY_EXTENSION = {
  '.jpg': 'JPEG',
  '.jpeg': 'JPEG',
  '.pdf': 'PDF',
  '.png': 'PNG',
} as const satisfies Record<string, SniffedFormat>;

/** The format the first bytes say, or `null` when they match none. */
export async function sniffFormat(file: UploadCandidate): Promise<SniffedFormat | null> {
  const head = await readBlobBytes(file.slice(0, 5));

  return SIGNATURES.find(([, signature]) => signature.every((byte, index) => head[index] === byte))?.[0] ?? null;
}
