import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  counterLabelOf,
  createId,
  displayCodesOf,
  type EntityKind,
  ID_PREFIX_BY_KIND,
  isIdOfKind,
  isValidId,
  keepDisplayCodes,
  matchesDisplayCode,
  readKindFromId,
  sortByDisplayCode,
} from '../ids';

const ALL_KINDS = Object.keys(ID_PREFIX_BY_KIND) as EntityKind[];

describe('createId', () => {
  it('prefixes every generated id with the letter reserved for its kind', () => {
    expect(createId('wall').startsWith('W-')).toBe(true);
    expect(createId('opening').startsWith('D-')).toBe(true);
    expect(createId('furniture').startsWith('F-')).toBe(true);
    expect(createId('room').startsWith('R-')).toBe(true);
    expect(createId('axis').startsWith('A-')).toBe(true);
    expect(createId('dimension').startsWith('M-')).toBe(true);
    expect(createId('level').startsWith('L-')).toBe(true);
  });

  it('produces 10000 distinct ids for a single kind', () => {
    const ids = new Set<string>();

    for (let index = 0; index < 10_000; index += 1) {
      ids.add(createId('wall'));
    }

    expect(ids.size).toBe(10_000);
  });

  it('produces 10000 distinct ids when kinds are interleaved', () => {
    const ids = new Set<string>();

    for (let index = 0; index < 10_000; index += 1) {
      const kind = ALL_KINDS[index % ALL_KINDS.length];

      if (kind === undefined) {
        throw new Error('kind list must not be empty');
      }

      ids.add(createId(kind));
    }

    expect(ids.size).toBe(10_000);
  });

  it('accepts every generated id as valid for its own kind', () => {
    for (const kind of ALL_KINDS) {
      const id = createId(kind);

      expect(isIdOfKind(kind, id)).toBe(true);
      expect(readKindFromId(id)).toBe(kind);
    }
  });
});

describe('isIdOfKind', () => {
  it('rejects an id whose prefix belongs to another kind', () => {
    const wallId = createId('wall');

    expect(isIdOfKind('room', wallId)).toBe(false);
  });

  it('rejects ids with a missing, misplaced or repeated separator', () => {
    expect(isIdOfKind('wall', 'W000001AB2C')).toBe(false);
    expect(isIdOfKind('wall', 'WW-000001AB2C')).toBe(false);
    expect(isIdOfKind('wall', '-W000001AB2C')).toBe(false);
  });

  it('rejects a body that is too short', () => {
    expect(isIdOfKind('wall', 'W-000001AB')).toBe(false);
    expect(isIdOfKind('wall', 'W-')).toBe(false);
  });

  it('rejects a body containing lowercase letters or punctuation', () => {
    expect(isIdOfKind('wall', 'W-000001ab2c')).toBe(false);
    expect(isIdOfKind('wall', 'W-000001-B2C')).toBe(false);
    expect(isIdOfKind('wall', 'W-000001 B2C')).toBe(false);
  });

  it('narrows the id type when it returns true', () => {
    const candidate: string = createId('wall');

    if (isIdOfKind('wall', candidate)) {
      const narrowed: `W-${string}` = candidate;

      expect(narrowed).toBe(candidate);
    } else {
      throw new Error('a generated wall id must pass its own validator');
    }
  });
});

describe('readKindFromId', () => {
  it('maps each prefix back to its kind', () => {
    expect(readKindFromId('W-000001AB2C')).toBe('wall');
    expect(readKindFromId('D-000001AB2C')).toBe('opening');
    expect(readKindFromId('F-000001AB2C')).toBe('furniture');
    expect(readKindFromId('R-000001AB2C')).toBe('room');
    expect(readKindFromId('A-000001AB2C')).toBe('axis');
    expect(readKindFromId('M-000001AB2C')).toBe('dimension');
    expect(readKindFromId('L-000001AB2C')).toBe('level');
  });

  it('returns null for an unknown prefix or a malformed body', () => {
    expect(readKindFromId('X-000001AB2C')).toBeNull();
    expect(readKindFromId('W-0001')).toBeNull();
    expect(readKindFromId('')).toBeNull();
  });
});

describe('isValidId', () => {
  it('accepts ids of every kind and rejects foreign identifiers', () => {
    for (const kind of ALL_KINDS) {
      expect(isValidId(createId(kind))).toBe(true);
    }

    expect(isValidId('wall-1')).toBe(false);
    expect(isValidId('W_000001AB2C')).toBe(false);
  });
});

describe('id body', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    vi.resetModules();
  });

  it('is 16 characters of [0-9A-Z]', () => {
    for (const kind of ALL_KINDS) {
      const id = createId(kind);

      expect(id.slice(id.indexOf('-') + 1)).toMatch(/^[0-9A-Z]{16}$/);
    }
  });

  it('draws randomness from crypto.getRandomValues', () => {
    const spy = vi.spyOn(globalThis.crypto, 'getRandomValues');

    createId('level');

    expect(spy).toHaveBeenCalled();
  });

  it('skips bytes >= 252 and maps the rest modulo 36', () => {
    vi.stubGlobal('crypto', {
      getRandomValues: (bytes: Uint8Array) => {
        bytes.fill(255);
        bytes[0] = 35;
        bytes[1] = 36;
        bytes[2] = 251;
        bytes[19] = 0;
        return bytes;
      },
    });

    // 35->Z, 36->0, 251->(251%36=35)->Z; the rest of the first batch is rejected.
    expect(createId('level').slice(8, 11)).toBe('Z0Z');
  });

  it('falls back to Math.random when crypto is absent', () => {
    vi.stubGlobal('crypto', undefined);
    const spy = vi.spyOn(Math, 'random');
    const id = createId('wall');

    expect(spy).toHaveBeenCalled();
    expect(id.slice(2)).toMatch(/^[0-9A-Z]{16}$/);
    expect(isIdOfKind('wall', id)).toBe(true);
  });

  it('still accepts legacy ids with a 10-character body', () => {
    expect(isIdOfKind('wall', 'W-000001AB2C')).toBe(true);
    expect(isValidId('L-0000010000')).toBe(true);
  });

  it('never repeats across one load and three module reloads', async () => {
    const ids = new Set<string>();

    for (let index = 0; index < 10_000; index += 1) {
      ids.add(createId('level'));
    }

    for (let reload = 0; reload < 3; reload += 1) {
      vi.resetModules();
      const fresh = await import('../ids');

      for (let index = 0; index < 100; index += 1) {
        ids.add(fresh.createId('level'));
      }
    }

    expect(ids.size).toBe(10_300);
  });
});

describe('displayCodesOf', () => {
  it('keeps counter-derived codes for createId-style and fixture ids', () => {
    const codes = displayCodesOf(['W-000014WALL', 'W-000001WALL', 'W-00000ZABCDEFGHIJ']);

    expect(codes.get('W-000014WALL')).toBe('W-014');
    expect(codes.get('W-000001WALL')).toBe('W-001');
    expect(codes.get('W-00000ZABCDEFGHIJ')).toBe('W-00Z');
  });

  it('does not shift codes when an entity is removed (counter branch)', () => {
    const after = displayCodesOf(['W-000001WALL', 'W-000003WALL']);

    expect(after.get('W-000003WALL')).toBe('W-003');
  });

  it('numbers BE ULID-style ids by ordinal when the first 6 chars collide', () => {
    const timestamp = '01JABCDEF';
    const ids = ['C', 'A', 'B', 'D'].map((tail) => `W-${timestamp}${tail.repeat(16)}`);
    const codes = displayCodesOf(ids);

    expect(new Set(codes.values()).size).toBe(4);
    expect(codes.get(ids[1] as string)).toBe('W-001');
    expect(codes.get(ids[2] as string)).toBe('W-002');
    expect(codes.get(ids[0] as string)).toBe('W-003');
    expect(codes.get(ids[3] as string)).toBe('W-004');
  });

  it('gives A14 sample ids distinct codes', () => {
    const ids = ['M-DIMN0000010', 'M-DIMN0000020', 'M-DIMN0000050'];
    const codes = displayCodesOf(ids);

    expect(new Set(codes.values()).size).toBe(3);
    expect(codes.get('M-DIMN0000010')).toBe('M-001');
    expect(codes.get('M-DIMN0000050')).toBe('M-003');
  });

  it('falls back to ordinals for mixed shapes and ignores repeated ids', () => {
    const codes = displayCodesOf(['W-000014WALL', 'W-000014ZZZZ', 'W-000014WALL']);

    expect(codes.size).toBe(2);
    expect(codes.get('W-000014WALL')).toBe('W-001');
    expect(codes.get('W-000014ZZZZ')).toBe('W-002');
  });

  it('returns an empty map for an empty list', () => {
    expect(displayCodesOf([]).size).toBe(0);
  });

  it('puts client-minted ids after BE ids, so a new wall never renumbers BE walls (U07)', () => {
    const be = (n: number): string => `W-03H${String(n).padStart(22, '0')}`;
    const before = displayCodesOf([be(1), be(2), be(3), be(4)]);
    const after = displayCodesOf([be(1), be(2), be(3), be(4), 'W-000001ABCDEFGHIJ', 'W-000002ABCDEFGHIJ']);

    for (const n of [1, 2, 3, 4]) {
      expect(after.get(be(n))).toBe(before.get(be(n)));
    }
    expect(after.get('W-000001ABCDEFGHIJ')).toBe('W-005');
    expect(after.get('W-000002ABCDEFGHIJ')).toBe('W-006');
  });

  it('numbers a lone BE id or a lone A14 axis by ordinal, never by its first six chars (B-V7-42)', () => {
    expect(displayCodesOf([`W-03${'A'.repeat(23)}`]).get(`W-03${'A'.repeat(23)}`)).toBe('W-001');
    expect(displayCodesOf(['A-AXIS0000000']).get('A-AXIS0000000')).toBe('A-001');
  });
});

describe('counterLabelOf', () => {
  it('reads the counter of a counter-led id, up to the 16-char body edge', () => {
    expect(counterLabelOf('W-000014WALL')).toBe('W-014');
    expect(counterLabelOf('W-00000ZABCDEFGHIJ')).toBe('W-00Z');
    expect(counterLabelOf('W-0403FIXTURE0')).toBe('W-403FI');
  });

  it('gives any other id back verbatim rather than a cut-up code (B-V7-42)', () => {
    for (const id of ['W-MISSING1AA', `W-03${'A'.repeat(23)}`, 'M-DIMN0000010', `W-0${'A'.repeat(16)}`]) {
      expect(counterLabelOf(id)).toBe(id);
    }
  });
});

describe('keepDisplayCodes / sortByDisplayCode (BUG-592)', () => {
  /* Mã kiểu BE: mốc thời gian đứng đầu, nên displayCodesOf đánh số theo thứ tự. */
  const be = (n: number): string => `W-0${String(n).padStart(24, '0')}`;

  it('xoá một tường không làm nhãn các tường sau nó lùi một', () => {
    const ids = [1, 2, 3, 4, 5].map(be);
    const shown = keepDisplayCodes(new Map(), displayCodesOf(ids));

    expect(shown.get(be(4))).toBe('W-004');

    const afterDelete = keepDisplayCodes(shown, displayCodesOf(ids.filter((id) => id !== be(2))));

    expect(afterDelete.get(be(4))).toBe('W-004');
    expect(afterDelete.get(be(5))).toBe('W-005');
  });

  it('thực thể mới không lấy lại nhãn đã dùng: số kế tiếp sau số lớn nhất', () => {
    const ids = [1, 2, 3].map(be);
    const shown = keepDisplayCodes(new Map(), displayCodesOf(ids));
    const withNew = keepDisplayCodes(shown, displayCodesOf([be(1), be(3), be(9)]));

    expect(withNew.get(be(9))).toBe('W-004');
    expect(new Set(withNew.values()).size).toBe(withNew.size);
  });

  it('xếp theo nhãn, số theo giá trị (W-002 trước W-010)', () => {
    const codes = new Map([
      ['a', 'W-010'],
      ['b', 'W-002'],
      ['c', 'W-001'],
    ]);

    expect(sortByDisplayCode([{ id: 'a' }, { id: 'b' }, { id: 'c' }], codes).map((item) => item.id)).toEqual([
      'c',
      'b',
      'a',
    ]);
  });
});

describe('matchesDisplayCode (QA-19)', () => {
  it('khớp mã gõ theo nhiều cách, ô trống khớp hết', () => {
    for (const query of ['', 'W-012', '#w-012', 'w12', '12', '012', ' W 012 ']) {
      expect(matchesDisplayCode('W-012', query)).toBe(true);
    }
  });

  it('không khớp mã khác', () => {
    expect(matchesDisplayCode('W-012', 'W-013')).toBe(false);
    expect(matchesDisplayCode('W-012', 'D-012')).toBe(false);
  });
});
