import { describe, expect, it, vi } from 'vitest';

import { reportError } from '@/lib/errors';

import { ReplaceViewsSchema } from '../drawingSet';
import { BuildingDecisionsSchema, SetBuildingSchema } from '../setBuilding';

vi.mock('@/lib/errors', async (importOriginal) => ({ ...(await importOriginal<object>()), reportError: vi.fn() }));

const measured = (value: number | string, source = 'plan', viewIds: string[] = []) => ({
  value,
  confidence: 0.8,
  source,
  viewIds,
});

const PROPOSAL = {
  unitSystem: measured('metric'),
  floors: [
    {
      floorId: 'dwv_1',
      kind: 'plan',
      kindConfidence: 0.9,
      storeyNo: 1,
      storeyConfidence: 0.9,
      elevationMm: 0,
      elevationConfidence: 0.8,
      elevationSource: 'plan',
      heightMm: 3300,
      heightConfidence: 0.4,
      heightSource: 'default',
      questions: [{ code: 'HEIGHT_ASSUMED' }],
    },
  ],
  levels: [
    {
      levelRef: 'dwv_1',
      elevationMm: measured(0, 'plan', ['dwv_1']),
      heightMm: measured(3300, 'default', ['dwv_1']),
    },
  ],
  roofs: [
    {
      levelRef: 'dwv_1',
      form: measured('gable', 'convention'),
      pitchDeg: measured(16.7, 'roofPlan', ['dwv_9']),
      quarterTurns: measured(0, 'convention'),
      eaveElevationMm: measured(3300, 'default', ['dwv_1']),
      overhangMm: measured(300, 'convention'),
    },
  ],
  conflicts: [
    {
      key: 'elevationMm:dwv_1',
      field: 'elevationMm',
      candidates: [measured(3300, 'section'), measured(3900, 'plan', ['dwv_1'])],
    },
  ],
  violations: [
    {
      key: 'M-18|dwv_9|convention',
      code: 'M-18',
      level: 'warning',
      floorRefs: ['dwv_9'],
      values: ['convention'],
    },
  ],
};
const DECISIONS = {
  levels: [{ levelRef: 'dwv_1', heightMm: 3000 }],
  roofs: [{ levelRef: 'dwv_1', skip: false, form: 'hip', pitchDeg: 35 }],
  picks: { 'elevationMm:dwv_1': 'plan' },
  seen: ['M-18|dwv_9|convention'],
};
const STACKING = {
  dwv_2: { lowerRef: 'dwv_1', shiftMm: { x: 0, y: 350 }, confidence: 0.79, trusted: true, hits: ['X-01'], unchecked: ['X-04', 'X-05'] },
  dwv_3: { lowerRef: 'dwv_2', confidence: 0, trusted: false, hits: ['X-06'], unchecked: ['X-01', 'X-02', 'X-03', 'X-04', 'X-05'] },
};
const EDIT = {
  id: 'dwv_1',
  fileId: 'dwf_1',
  pageIndex: 0,
  crop: { xRatio: 0, yRatio: 0, widthRatio: 1, heightRatio: 1 },
  excluded: false,
  kind: 'plan',
};

describe('SetBuildingSchema — route đọc đề xuất ngôi nhà', () => {
  it('nhận phản hồi đầy đủ, công tắc tắt, và bộ chưa có đề xuất', () => {
    const full = { enabled: true, proposal: PROPOSAL, decisions: DECISIONS };

    expect(SetBuildingSchema.parse(full)).toEqual(full);
    expect(SetBuildingSchema.parse({ enabled: false })).toEqual({ enabled: false });
    expect(SetBuildingSchema.parse({ enabled: true })).toEqual({ enabled: true });
  });

  it('từ chối khoá lạ, null ở trường tuỳ chọn, nguồn lạ, vi phạm thiếu khoá, mâu thuẫn một ứng viên', () => {
    const bad = [
      { enabled: true, proposal: PROPOSAL, extra: 1 },
      { enabled: true, proposal: null },
      { enabled: true, proposal: { ...PROPOSAL, unitSystem: measured('metric', 'guess') } },
      {
        enabled: true,
        proposal: {
          ...PROPOSAL,
          violations: [{ code: 'M-18', level: 'warning', floorRefs: [], values: [] }],
        },
      },
      {
        enabled: true,
        proposal: {
          ...PROPOSAL,
          conflicts: [{ key: 'k', field: 'elevationMm', candidates: [measured(1)] }],
        },
      },
      {
        enabled: true,
        proposal: { ...PROPOSAL, roofs: [{ ...PROPOSAL.roofs[0], material: null }] },
      },
      { enabled: true, proposal: { ...PROPOSAL, levels: [{ levelRef: 'dwv_1', surprise: true }] } },
      {
        enabled: true,
        proposal: {
          ...PROPOSAL,
          violations: [{ ...PROPOSAL.violations[0], key: 'k'.repeat(257) }],
        },
      },
      {
        enabled: true,
        proposal: { ...PROPOSAL, violations: [{ ...PROPOSAL.violations[0], values: [''] }] },
      },
    ];

    for (const wire of bad) expect(SetBuildingSchema.safeParse(wire).success).toBe(false);
  });

  it('NHA-11b: nhận `stacking` tuỳ chọn — cặp tin được có độ dời, cặp X-06 vắng `shiftMm`; vắng `stacking` vẫn giải', () => {
    const full = { enabled: true, proposal: PROPOSAL, stacking: STACKING };

    expect(SetBuildingSchema.parse(full)).toEqual(full);
    expect(SetBuildingSchema.parse({ enabled: true, proposal: PROPOSAL })).toEqual({ enabled: true, proposal: PROPOSAL });
    const fractional = { ...STACKING.dwv_2, shiftMm: { x: 0.5, y: -12.25 } };
    expect(SetBuildingSchema.parse({ enabled: true, stacking: { dwv_2: fractional } }).stacking?.dwv_2).toEqual(fractional);
  });

  it('NHA-11b: mục `stacking` lệch hợp đồng bị bỏ kèm báo lỗi, mục lành và phần còn lại vẫn giải', () => {
    const entry = STACKING.dwv_2;
    const bad = [
      { ...entry, shiftMm: null },
      { ...entry, shiftMm: { x: Number.POSITIVE_INFINITY, y: 0 } },
      { ...entry, shiftMm: { x: 0, y: 100_001 } },
      { ...entry, shiftMm: { x: -1e12, y: 0 } },
      { ...entry, shiftMm: { x: 0, y: 0, z: 0 } },
      { ...entry, basis: 'mask' },
      { ...entry, trusted: undefined },
      { ...entry, hits: ['M-18'] },
      { ...entry, confidence: 1.5 },
    ];
    for (const one of bad) {
      vi.mocked(reportError).mockClear();
      const parsed = SetBuildingSchema.parse({ enabled: true, proposal: PROPOSAL, stacking: { dwv_2: one, dwv_3: STACKING.dwv_3 } });

      expect(parsed.stacking).toEqual({ dwv_3: STACKING.dwv_3 });
      expect(parsed.proposal).toEqual(PROPOSAL);
      expect(reportError).toHaveBeenCalledTimes(1);
      expect(vi.mocked(reportError).mock.calls[0]?.[1]).toEqual({ source: 'setBuilding.stacking', levelRef: 'dwv_2' });
    }
    expect(SetBuildingSchema.safeParse({ enabled: true, stacking: 'x' }).success).toBe(false);
  });

  it('NHA-34: nhận `assembly` và `lowerRoofs` tuỳ chọn; mã kết quả lạ vẫn giải; mục lệch hợp đồng bị bỏ kèm báo lỗi', () => {
    const assembly = { dwv_3: { code: 'ROOF_STALE', hits: [] }, dwv_2: { code: 'MA_MOI', hits: ['M-04'] } };
    const lowerRoofs = { dwv_1: { code: 'SHIFT_UNTRUSTED', hits: ['M-14'], upperRef: 'dwv_2' } };
    const full = { enabled: true, proposal: PROPOSAL, assembly, lowerRoofs };

    expect(SetBuildingSchema.parse(full)).toEqual(full);
    const bad = [
      ['assembly', { code: '', hits: [] }],
      ['assembly', { code: 'BUILT', hits: ['X-01'] }],
      ['assembly', { code: 'BUILT', hits: [], fingerprint: 'f' }],
      ['lowerRoofs', { code: 'BUILT', hits: [] }],
      ['lowerRoofs', { code: 'BUILT', hits: [], upperRef: 'dwv_2', shiftMm: null }],
    ] as const;
    for (const [key, one] of bad) {
      vi.mocked(reportError).mockClear();
      const parsed = SetBuildingSchema.parse({ enabled: true, proposal: PROPOSAL, [key]: { dwv_9: one } });

      expect(parsed[key]).toEqual({});
      expect(parsed.proposal).toEqual(PROPOSAL);
      expect(vi.mocked(reportError).mock.calls[0]?.[1]).toEqual({ source: `setBuilding.${key}`, levelRef: 'dwv_9' });
    }
  });

  it('tầng trong đề xuất giải lỏng như bảng N52: mã lạ không làm hỏng cả phản hồi', () => {
    const floors = [{ ...PROPOSAL.floors[0], kind: 'kind-moi', elevationMm: 999_999 }];
    const parsed = SetBuildingSchema.parse({ enabled: true, proposal: { ...PROPOSAL, floors } });

    expect(parsed.proposal?.floors[0]?.kind).toBe('kind-moi');
    expect(parsed.proposal?.floors[0]?.elevationMm).toBeUndefined();
  });
});

describe('BuildingDecisionsSchema — thân `building` của N59', () => {
  it('nhận quyết định hợp lệ và bản rỗng', () => {
    expect(BuildingDecisionsSchema.parse(DECISIONS)).toEqual(DECISIONS);
    expect(
      BuildingDecisionsSchema.safeParse({ levels: [], roofs: [], picks: {}, seen: [] }).success,
    ).toBe(true);
    const edges = {
      levels: [
        { levelRef: 'a', elevationMm: -30_000, heightMm: 2_000 },
        { levelRef: 'b', elevationMm: 300_000, heightMm: 10_000 },
      ],
      roofs: [
        {
          levelRef: 'a',
          skip: true,
          pitchDeg: 84.9,
          quarterTurns: 3,
          overhangMm: 5_000,
          parapetMm: 0,
        },
      ],
      picks: {},
      seen: ['k'.repeat(256)],
    };

    expect(BuildingDecisionsSchema.safeParse(edges).success).toBe(true);
    // NO-995 (AppBack): người duyệt chọn được mái Mansard; dạng lạ vẫn bị từ chối.
    const mansard = { ...DECISIONS, roofs: [{ levelRef: 'dwv_1', skip: false, form: 'mansard', pitchDeg: 72 }] };
    expect(BuildingDecisionsSchema.safeParse(mansard).success).toBe(true);
    const dutch = { ...DECISIONS, roofs: [{ levelRef: 'dwv_1', skip: false, form: 'dutch' }] };
    expect(BuildingDecisionsSchema.safeParse(dutch).success).toBe(false);
  });

  it.each([
    ['cốt ngoài dải', { levels: [{ levelRef: 'v', elevationMm: 400_000 }] }],
    ['chiều cao ngoài dải', { levels: [{ levelRef: 'v', heightMm: 1_000 }] }],
    ['độ dốc từ 85°', { roofs: [{ levelRef: 'v', skip: false, pitchDeg: 85 }] }],
    ['hướng mái ngoài 0..3', { roofs: [{ levelRef: 'v', skip: false, quarterTurns: 4 }] }],
    ['dạng mái lạ', { roofs: [{ levelRef: 'v', skip: false, form: 'dome' }] }],
    ['nguồn lạ', { picks: { 'elevationMm:v': 'guess' } }],
    ['null ở trường tuỳ chọn', { levels: [{ levelRef: 'v', heightMm: null }] }],
    ['khoá lạ', { unknown: 1 }],
    ['mái thiếu `skip`', { roofs: [{ levelRef: 'v' }] }],
    [
      'quá 60 quyết định tầng',
      { levels: Array.from({ length: 61 }, (_, index) => ({ levelRef: `v${String(index)}` })) },
    ],
    [
      'quá 500 cảnh báo đã xem',
      { seen: Array.from({ length: 501 }, (_, index) => `k${String(index)}`) },
    ],
    ['khoá đã xem dài quá 256 ký tự', { seen: ['k'.repeat(257)] }],
    ['khoá mâu thuẫn dài quá 96 ký tự', { picks: { ['k'.repeat(97)]: 'plan' } }],
    [
      'quá 120 lựa chọn nguồn',
      {
        picks: Object.fromEntries(
          Array.from({ length: 121 }, (_, index) => [`k${String(index)}`, 'plan']),
        ),
      },
    ],
    ['`levelRef` dài quá 64 ký tự', { levels: [{ levelRef: 'v'.repeat(65) }] }],
    ['khoá mang ký tự điều khiển', { seen: ['T-07|a\u0000b'] }],
  ])('từ chối %s', (_name, patch) => {
    expect(
      BuildingDecisionsSchema.safeParse({ levels: [], roofs: [], picks: {}, seen: [], ...patch })
        .success,
    ).toBe(false);
  });
});

describe('ReplaceViewsSchema — N59 kèm quyết định', () => {
  it('nhận thân có `building`, thân không có, và từ chối `building` sai hình', () => {
    const body = (extra: object) => ({ baseVersion: 2, body: { views: [EDIT], ...extra } });

    expect(ReplaceViewsSchema.safeParse(body({ building: DECISIONS })).success).toBe(true);
    expect(ReplaceViewsSchema.safeParse(body({})).success).toBe(true);
    expect(ReplaceViewsSchema.safeParse(body({ building: { levels: [] } })).success).toBe(false);
    expect(ReplaceViewsSchema.safeParse(body({ building: null })).success).toBe(false);
  });
});
