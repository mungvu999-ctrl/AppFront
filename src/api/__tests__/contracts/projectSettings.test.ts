import { describe, expect, it } from 'vitest';
import type { z } from 'zod';

import {
  PROJECT_BUILDING_TYPES,
  PROJECT_HOUSE_TYPES,
  PROJECT_LENGTH_UNITS,
  PROJECT_SCENE_STYLES,
  ProjectSettingsBodySchema,
  ProjectSettingsSchema,
  settingsForWrite,
  UpdateProjectSettingsSchema,
} from '../../schemas/projectSettings';

/** N5, N6 — cài đặt dự án (HOP-DONG-MOI §2). */

function issuePaths(schema: z.ZodTypeAny, input: unknown): (string | number)[][] {
  const result = schema.safeParse(input);
  return result.success ? [] : result.error.issues.map((issue) => issue.path);
}

/** Bản sao của `source` thiếu đúng một khoá. */
function without(source: object, key: string): Record<string, unknown> {
  return Object.fromEntries(Object.entries(source).filter(([name]) => name !== key));
}

/** Bỏ riêng từng khoá bắt buộc thì hỏng đúng ở khoá đó. */
function itRequiresKeys(schema: z.ZodTypeAny, sample: object, keys: string[]): void {
  it.each(keys)('từ chối thiếu khoá bắt buộc %s', (key) => {
    expect(issuePaths(schema, without(sample, key))).toStrictEqual([[key]]);
  });
}

function accepts(schema: z.ZodTypeAny, input: unknown): boolean {
  return schema.safeParse(input).success;
}

const fullBody = {
  buildingType: 'commercial',
  confidenceThreshold: 0.8,
  defaultScaleMmPerPx: 2.5,
  lengthUnit: 'm',
  notes: 'Khối văn phòng, tầng hầm chưa có bản vẽ.',
  snapToleranceMm: 25,
};

/** Mặc định của FE mà N5 trả khi dự án chưa lưu cài đặt lần nào. */
const defaultBody = {
  buildingType: 'residential',
  confidenceThreshold: 0.75,
  defaultScaleMmPerPx: 1,
  lengthUnit: 'mm',
  snapToleranceMm: 50,
};

const REQUIRED_BODY_KEYS = [
  'buildingType',
  'confidenceThreshold',
  'defaultScaleMmPerPx',
  'lengthUnit',
  'snapToleranceMm',
];

/** Biên của từng trường số và chuỗi, dùng cho cả thân lẫn bản nhận. */
const OUT_OF_RANGE: [string, Record<string, unknown>, string][] = [
  ['buildingType ngoài tập', { buildingType: 'hospital' }, 'buildingType'],
  ['lengthUnit ngoài tập', { lengthUnit: 'cm' }, 'lengthUnit'],
  ['notes rỗng', { notes: '' }, 'notes'],
  ['notes 501 ký tự', { notes: 'a'.repeat(501) }, 'notes'],
  ['snapToleranceMm 0', { snapToleranceMm: 0 }, 'snapToleranceMm'],
  ['snapToleranceMm 121', { snapToleranceMm: 121 }, 'snapToleranceMm'],
  ['snapToleranceMm thập phân', { snapToleranceMm: 12.5 }, 'snapToleranceMm'],
  ['confidenceThreshold âm', { confidenceThreshold: -0.01 }, 'confidenceThreshold'],
  ['confidenceThreshold > 1', { confidenceThreshold: 1.01 }, 'confidenceThreshold'],
  ['defaultScaleMmPerPx 0,009', { defaultScaleMmPerPx: 0.009 }, 'defaultScaleMmPerPx'],
  ['defaultScaleMmPerPx 1000,1', { defaultScaleMmPerPx: 1000.1 }, 'defaultScaleMmPerPx'],
];

describe('hằng — khớp HOP-DONG-MOI §2', () => {
  it('PROJECT_BUILDING_TYPES', () => {
    expect([...PROJECT_BUILDING_TYPES]).toStrictEqual([
      'residential',
      'commercial',
      'industrial',
      'office',
      'mixed',
      'other',
    ]);
  });

  it('PROJECT_LENGTH_UNITS', () => {
    expect([...PROJECT_LENGTH_UNITS]).toStrictEqual(['mm', 'm']);
  });
});

describe('ProjectSettingsBodySchema', () => {
  it('nhận mẫu đầy đủ', () => {
    expect(ProjectSettingsBodySchema.parse(fullBody)).toStrictEqual(fullBody);
  });

  it('nhận mẫu tối thiểu, không có notes', () => {
    expect(ProjectSettingsBodySchema.parse(defaultBody)).toStrictEqual(defaultBody);
  });

  itRequiresKeys(ProjectSettingsBodySchema, fullBody, REQUIRED_BODY_KEYS);

  it.each([
    ['areaUnit', { areaUnit: 'm2' }],
    ['revision', { revision: 0 }],
    ['name', { name: 'Nhà phố' }],
  ])('từ chối khoá lạ %s', (_label, patch) => {
    expect(issuePaths(ProjectSettingsBodySchema, { ...fullBody, ...patch })).toStrictEqual([[]]);
  });

  it('W4a — thân gửi mang sceneStyle; id lạ và null (FE chưa có lối xoá) bị từ chối', () => {
    expect(ProjectSettingsBodySchema.parse({ ...fullBody, sceneStyle: 'go-am' })).toStrictEqual({ ...fullBody, sceneStyle: 'go-am' });
    expect(issuePaths(ProjectSettingsBodySchema, { ...fullBody, sceneStyle: null })).toStrictEqual([['sceneStyle']]);
    expect(issuePaths(ProjectSettingsBodySchema, { ...fullBody, sceneStyle: 'co-dien' })).toStrictEqual([['sceneStyle']]);
  });

  it('K19 L5 — houseType: 5 mã nhận; mã lạ và null (thân gửi) bị từ chối; bản nhận coi null như vắng', () => {
    expect([...PROJECT_HOUSE_TYPES]).toStrictEqual(['nha-pho', 'biet-thu', 'nha-cap-4', 'can-ho', 'khac']);
    for (const houseType of PROJECT_HOUSE_TYPES) {
      expect(ProjectSettingsBodySchema.parse({ ...fullBody, houseType })).toStrictEqual({ ...fullBody, houseType });
      expect(ProjectSettingsSchema.parse({ ...fullBody, revision: 1, houseType })).toStrictEqual({ ...fullBody, revision: 1, houseType });
    }
    expect(issuePaths(ProjectSettingsBodySchema, { ...fullBody, houseType: 'lau-dai' })).toStrictEqual([['houseType']]);
    expect(issuePaths(ProjectSettingsBodySchema, { ...fullBody, houseType: null })).toStrictEqual([['houseType']]);
    expect(ProjectSettingsSchema.parse({ ...fullBody, revision: 1, houseType: null })).toStrictEqual({ ...fullBody, revision: 1 });
  });

  it('từ chối null ở notes', () => {
    expect(issuePaths(ProjectSettingsBodySchema, { ...fullBody, notes: null })).toStrictEqual([
      ['notes'],
    ]);
  });

  it.each(OUT_OF_RANGE)('từ chối %s', (_label, patch, key) => {
    expect(issuePaths(ProjectSettingsBodySchema, { ...fullBody, ...patch })).toStrictEqual([[key]]);
  });

  it.each([
    ['notes 500 ký tự', { notes: 'a'.repeat(500) }],
    ['snapToleranceMm 1', { snapToleranceMm: 1 }],
    ['snapToleranceMm 120', { snapToleranceMm: 120 }],
    ['confidenceThreshold 0', { confidenceThreshold: 0 }],
    ['confidenceThreshold 1', { confidenceThreshold: 1 }],
    ['defaultScaleMmPerPx 0,01', { defaultScaleMmPerPx: 0.01 }],
    ['defaultScaleMmPerPx 1000', { defaultScaleMmPerPx: 1000 }],
  ])('nhận biên %s', (_label, patch) => {
    expect(accepts(ProjectSettingsBodySchema, { ...fullBody, ...patch })).toBe(true);
  });
});

describe('ProjectSettingsSchema', () => {
  const fullSettings = { ...fullBody, revision: 3 };
  const defaultSettings = { ...defaultBody, revision: 0 };

  it('nhận mẫu đầy đủ', () => {
    expect(ProjectSettingsSchema.parse(fullSettings)).toStrictEqual(fullSettings);
  });

  it('nhận mẫu tối thiểu: giá trị mặc định của FE, revision 0', () => {
    expect(ProjectSettingsSchema.parse(defaultSettings)).toStrictEqual(defaultSettings);
  });

  it('bỏ hẳn khoá notes mang undefined khỏi đầu ra', () => {
    expect(ProjectSettingsSchema.parse({ ...defaultSettings, notes: undefined })).toStrictEqual(
      defaultSettings,
    );
  });

  itRequiresKeys(ProjectSettingsSchema, fullSettings, [...REQUIRED_BODY_KEYS, 'revision']);

  it('từ chối khoá lạ', () => {
    expect(issuePaths(ProjectSettingsSchema, { ...fullSettings, areaUnit: 'm2' })).toStrictEqual([
      [],
    ]);
  });

  it('từ chối null ở notes', () => {
    expect(issuePaths(ProjectSettingsSchema, { ...fullSettings, notes: null })).toStrictEqual([
      ['notes'],
    ]);
  });

  it.each([
    ['revision âm', { revision: -1 }, 'revision'],
    ['revision thập phân', { revision: 1.5 }, 'revision'],
    ['sceneStyle lạ', { sceneStyle: 'co-dien' }, 'sceneStyle'],
    ...OUT_OF_RANGE,
  ])('từ chối %s', (_label, patch, key) => {
    expect(issuePaths(ProjectSettingsSchema, { ...fullSettings, ...patch })).toStrictEqual([[key]]);
  });

  it('PROJECT_SCENE_STYLES khớp CONTRACT J-v3', () => {
    expect([...PROJECT_SCENE_STYLES]).toStrictEqual(['am-ap', 'hien-dai-sang', 'go-am', 'toi-gian', 'sang-trong-toi', 'dong-duong']);
  });

  it.each(PROJECT_SCENE_STYLES)('giữ sceneStyle %s', (sceneStyle) => {
    expect(ProjectSettingsSchema.parse({ ...fullSettings, sceneStyle })).toStrictEqual({ ...fullSettings, sceneStyle });
  });

  it('sceneStyle null ra như vắng', () => {
    expect(ProjectSettingsSchema.parse({ ...fullSettings, sceneStyle: null })).toStrictEqual(fullSettings);
  });

  it('QT-FURN-TOGGLE — giữ detectFurniture, vắng thì vẫn vắng, khác boolean thì từ chối', () => {
    expect(ProjectSettingsSchema.parse({ ...fullSettings, detectFurniture: true })).toStrictEqual({ ...fullSettings, detectFurniture: true });
    expect(ProjectSettingsSchema.parse(fullSettings)).not.toHaveProperty('detectFurniture');
    expect(issuePaths(ProjectSettingsBodySchema, { ...fullBody, detectFurniture: 1 })).toStrictEqual([['detectFurniture']]);
  });

  it('K34 — giữ separateUnits, vắng thì vẫn vắng, khác boolean thì từ chối', () => {
    expect(ProjectSettingsSchema.parse({ ...fullSettings, separateUnits: true })).toStrictEqual({ ...fullSettings, separateUnits: true });
    expect(ProjectSettingsSchema.parse(fullSettings)).not.toHaveProperty('separateUnits');
    expect(issuePaths(ProjectSettingsBodySchema, { ...fullBody, separateUnits: 'yes' })).toStrictEqual([['separateUnits']]);
  });
});

describe('MAU-01 — màu nhà đọc từ hồ sơ', () => {
  const documentLook = { source: 'both', wallColor: '#e3c9ac', wallMaterial: 'plaster', woodSlats: true, shutters: false };
  const settings = { ...defaultBody, revision: 3, useDocumentLook: true, documentLook };

  it('đọc đủ; `null` hay vắng như không có; màu sai dạng, khoá lạ thì từ chối', () => {
    expect(ProjectSettingsSchema.parse(settings)).toMatchObject({ useDocumentLook: true, documentLook });
    expect(ProjectSettingsSchema.parse({ ...settings, documentLook: null })).not.toHaveProperty('documentLook');
    expect(issuePaths(ProjectSettingsSchema, { ...settings, documentLook: { ...documentLook, wallColor: 'red' } })).toStrictEqual([['documentLook', 'wallColor']]);
    expect(issuePaths(ProjectSettingsSchema, { ...settings, documentLook: { ...documentLook, glow: 1 } })).toStrictEqual([['documentLook']]);
  });

  it('settingsForWrite bỏ trường chỉ đọc, thân qua được schema gửi', () => {
    const { revision, body } = settingsForWrite(ProjectSettingsSchema.parse(settings));
    expect(revision).toBe(3);
    expect(UpdateProjectSettingsSchema.parse({ baseVersion: revision, body }).body).toStrictEqual({ ...defaultBody, useDocumentLook: true });
  });
});

describe('UpdateProjectSettingsSchema', () => {
  const write = { baseVersion: 3, body: fullBody };

  it('nhận mẫu đầy đủ', () => {
    expect(UpdateProjectSettingsSchema.parse(write)).toStrictEqual(write);
  });

  it('nhận mẫu tối thiểu: baseVersion 0, thân không notes', () => {
    const minimal = { baseVersion: 0, body: defaultBody };
    expect(UpdateProjectSettingsSchema.parse(minimal)).toStrictEqual(minimal);
  });

  itRequiresKeys(UpdateProjectSettingsSchema, write, ['baseVersion', 'body']);

  it('từ chối revision trong thân', () => {
    expect(
      issuePaths(UpdateProjectSettingsSchema, { ...write, body: { ...fullBody, revision: 3 } }),
    ).toStrictEqual([['body']]);
  });

  it('từ chối khoá lạ ở vỏ', () => {
    expect(issuePaths(UpdateProjectSettingsSchema, { ...write, force: true })).toStrictEqual([[]]);
  });

  it('từ chối baseVersion âm', () => {
    expect(issuePaths(UpdateProjectSettingsSchema, { ...write, baseVersion: -1 })).toStrictEqual([
      ['baseVersion'],
    ]);
  });

  it('áp biên của thân, path có tiền tố body', () => {
    expect(
      issuePaths(UpdateProjectSettingsSchema, {
        ...write,
        body: { ...fullBody, snapToleranceMm: 121 },
      }),
    ).toStrictEqual([['body', 'snapToleranceMm']]);
  });
});
