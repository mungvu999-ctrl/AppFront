import { describe, expect, it } from 'vitest';

import { MOCK_HOUSE_PROPOSAL } from '@/api/__mocks__/client';
import type { HouseFloorProposal, HouseProposal } from '@/api/schemas/houseProposal';

import {
  confidenceLabelOf,
  HOUSE_ASSUMED_HINT,
  HOUSE_NO_DRAWING_TEXT,
  HOUSE_REVIEWED_TEXT,
  HOUSE_SECTION_TEXT,
  storeyConfidenceLabelOf,
  type HouseProjectFloor,
  storeyTextOf,
  summarise,
  toHouseProposalRows,
} from './houseProposal';
import { questionsOf } from './houseProposalParts';

/** Ba tầng xếp khít: T1 ±0/3.600, T2 +3.600/3.600, T3 +7.200/3.600. */
const floor = (index: number, elevationMm: number, heightMm = 3600): HouseProjectFloor => ({
  id: `F${index}`,
  name: `Tầng ${index}`,
  order: index,
  elevationMm,
  heightMm,
});
const STACK = [floor(1, 0), floor(2, 3600), floor(3, 7200)];

const entry = (floorId: string, patch: Partial<HouseFloorProposal> = {}): HouseFloorProposal => ({
  floorId,
  kind: 'plan',
  kindConfidence: 0.95,
  storeyLabel: 'floor',
  storeyNo: 2,
  storeyConfidence: 0.95,
  elevationConfidence: 0.95,
  heightConfidence: 0.95,
  questions: [],
  ...patch,
});
const proposal = (...floors: HouseFloorProposal[]): HouseProposal => ({ enabled: true, floors, runIds: ['r'] });
const rowsOf = (floors: readonly HouseProjectFloor[], ...entries: HouseFloorProposal[]) =>
  toHouseProposalRows(proposal(...entries), floors);
const rowOf = (id: string, floors: readonly HouseProjectFloor[], ...entries: HouseFloorProposal[]) =>
  rowsOf(floors, ...entries).find((row) => row.floorId === id)!;

describe('chiều cao', () => {
  it('nguồn đọc, khác, trong khoảng, không phải tầng hầm → nhận được, kèm danh sách tầng trên sẽ dời', () => {
    const row = rowOf('F1', STACK, entry('F1', { storeyNo: 1, heightMm: 3300, heightSource: 'dims', heightConfidence: 0.8 }));

    expect(row.height).toMatchObject({ acceptable: true, proposedText: '3,30 m', currentText: '3,60 m', deltaText: '−300 mm' });
    expect(row.cascade.map((c) => [c.floorName, c.shiftMm])).toEqual([['Tầng 2', -300], ['Tầng 3', -300]]);
    expect(row.height.effectText).toBe('Nhận sẽ dời cao độ Tầng 2, Tầng 3 (−300 mm).');
  });

  it('tầng "Ghi đè" phía trên giữ cao độ: không dời nó, cũng không dời tầng đặt trên nó', () => {
    // T3 ghi đè ở +8.000 (đỉnh T2 là +7.200); T4 đặt trên T3.
    const floors = [floor(1, 0), floor(2, 3600), floor(3, 8000), floor(4, 11600)];
    const row = rowOf('F1', floors, entry('F1', { storeyNo: 1, heightMm: 3300, heightSource: 'plan' }));

    expect(row.cascade.map((c) => c.floorName)).toEqual(['Tầng 2']);
    // Tăng chiều cao T2 đẩy T3 lên khi chạm: T3 chỉ dời phần bị đẩy, T4 theo T3.
    const pushed = rowOf('F2', floors, entry('F2', { heightMm: 5000, heightSource: 'plan' }));
    expect(pushed.cascade.map((c) => [c.floorName, c.shiftMm])).toEqual([['Tầng 3', 600], ['Tầng 4', 600]]);
    expect(pushed.height.effectText).toBe('Nhận sẽ dời cao độ Tầng 3, Tầng 4 (+600 mm).');
  });

  it('giá trị thường gặp (convention/default) không bao giờ nhận được, hiện gợi ý', () => {
    for (const heightSource of ['convention', 'default']) {
      const row = rowOf('F1', STACK, entry('F1', { storeyNo: 1, heightMm: 3300, heightSource, heightConfidence: 0.99 }));
      expect(row.height).toMatchObject({ acceptable: false, hint: HOUSE_ASSUMED_HINT, sourceKind: 'assumed' });
      expect(row.height.blockedReason).toContain('gõ vào bảng tầng');
      expect(row.cascade).toEqual([]);
    }
  });

  it('nguồn lạ hoặc thiếu → nguồn chưa rõ, không nhận được', () => {
    for (const heightSource of ['laser', undefined]) {
      const row = rowOf('F1', STACK, entry('F1', { storeyNo: 1, heightMm: 3300, ...(heightSource ? { heightSource } : {}) }));
      expect(row.height).toMatchObject({ acceptable: false, sourceKind: 'unknown', sourceText: 'nguồn chưa rõ' });
    }
  });

  it('tầng hầm (nhãn, số tầng < 1, hoặc cao độ âm) không nhận chiều cao', () => {
    const floors = [floor(0, -3000, 3000), floor(1, 0)];
    for (const patch of [{ storeyLabel: 'basement' }, { storeyNo: 0 }, {}]) {
      const row = rowOf('F0', floors, entry('F0', { heightMm: 3300, heightSource: 'plan', ...patch }));
      expect(row.height.acceptable).toBe(false);
      expect(row.height.blockedReason).toContain('Tầng hầm');
    }
  });

  it('bằng giá trị hiện tại → không khác, không nút', () => {
    const row = rowOf('F1', STACK, entry('F1', { storeyNo: 1, heightMm: 3600, heightSource: 'plan' }));
    expect(row.height).toMatchObject({ differs: false, acceptable: false, deltaText: null, blockedReason: null });
  });
});

describe('cao độ', () => {
  it('tầng thấp nhất: nguồn đọc, khác, không chạm tầng trên → nhận được; hạ xuống thì báo tầng trên thành Ghi đè', () => {
    const row = rowOf('F1', STACK, entry('F1', { storeyNo: 1, elevationMm: -300, elevationSource: 'section' }));
    expect(row.elevation).toMatchObject({ acceptable: true, proposedText: '−0,30 m', deltaText: '−0,30 m' });
    expect(row.elevation.effectText).toBe('Nhận sẽ để hở 300 mm dưới Tầng 2; tầng đó thành "Ghi đè".');
    expect(row.elevationCheck).toBeNull();
  });

  it('tầng thấp nhất nâng lên chạm tầng trên → không nhận được (lệnh đổi cao độ sẽ từ chối)', () => {
    const row = rowOf('F1', STACK, entry('F1', { storeyNo: 1, elevationMm: 500, elevationSource: 'plan' }));
    expect(row.elevation.acceptable).toBe(false);
    expect(row.elevation.blockedReason).toContain('chạm lên Tầng 2');
  });

  it('tầng khác: không bao giờ nhận được; đối chiếu với cộng dồn sau khi nhận chiều cao bên dưới', () => {
    const t1 = entry('F1', { storeyNo: 1, heightMm: 3300, heightSource: 'plan' });
    const agree = rowOf('F2', STACK, t1, entry('F2', { elevationMm: 3320, elevationSource: 'plan' }));
    expect(agree.elevation).toMatchObject({ acceptable: false, blockedReason: null, differs: true });
    expect(agree.elevationCheck).toMatchObject({ stackedMm: 3300, stackedText: '+3,30 m', agrees: true, differenceMm: 20 });
    expect(agree.elevationCheck?.text).toBe('Khớp với cộng dồn chiều cao nếu nhận chiều cao đề xuất của các tầng dưới.');

    const differ = rowOf('F2', STACK, t1, entry('F2', { elevationMm: 3600, elevationSource: 'plan' }));
    expect(differ.elevationCheck).toMatchObject({ agrees: false, differenceMm: 300 });
    expect(differ.elevationCheck?.text).toBe(
      'Lệch 300 mm so với cộng dồn chiều cao nếu nhận chiều cao đề xuất của các tầng dưới. Xem cốt trên bản vẽ.',
    );
    expect(differ.needsLook).toBe(true);
  });

  it('không có chiều cao đề xuất bên dưới → câu nói rõ là cộng dồn chiều cao hiện tại', () => {
    const row = rowOf('F2', STACK, entry('F2', { elevationMm: 3600, elevationSource: 'plan' }));
    expect(row.elevationCheck?.text).toBe('Khớp với cộng dồn chiều cao hiện tại của các tầng dưới.');
  });

  it('cao độ là giá trị thường gặp hoặc chưa chắc → không có câu "khớp"', () => {
    for (const patch of [
      { elevationSource: 'convention' },
      { elevationSource: 'plan', elevationConfidence: 0.5 },
      { elevationSource: 'plan', elevationConfidence: undefined },
    ]) {
      expect(rowOf('F2', STACK, entry('F2', { elevationMm: 3600, ...patch })).elevationCheck).toBeNull();
    }
    // Lệch thì vẫn báo, kể cả khi cao độ chưa chắc.
    const differ = rowOf('F2', STACK, entry('F2', { elevationMm: 4200, elevationSource: 'plan', elevationConfidence: 0.5 }));
    expect(differ.elevationCheck).toMatchObject({ agrees: false });
  });
});

describe('độ chắc và loại bản vẽ', () => {
  const height = (patch: Partial<HouseFloorProposal>) =>
    rowOf('F1', STACK, entry('F1', { storeyNo: 1, heightMm: 3300, heightSource: 'plan', ...patch })).height;

  it('độ chắc dưới ngưỡng thấp hoặc vắng → không nhận được, bảo gõ tay', () => {
    for (const heightConfidence of [0.4, undefined]) {
      const vm = height({ heightConfidence });
      expect(vm).toMatchObject({ acceptable: false, confidenceLabel: 'Chưa chắc' });
      expect(vm.blockedReason).toBe('Máy chưa chắc số này. Nếu biết giá trị đúng, gõ vào bảng tầng.');
    }
    expect(height({ heightConfidence: 0.7 }).acceptable).toBe(true);
  });

  it('bản vẽ không phải mặt bằng → không ô nào nhận được, dòng cần xem', () => {
    for (const kind of ['section', 'elevation']) {
      const row = rowOf('F1', STACK, entry('F1', { kind, storeyNo: 1, elevationMm: -300, elevationSource: 'plan', heightMm: 3300, heightSource: 'plan' }));
      expect([row.elevation.acceptable, row.height.acceptable, row.anyAcceptable, row.needsLook]).toEqual([false, false, false, true]);
      expect(row.height.blockedReason).toBe('Bản vẽ của tầng này không phải mặt bằng. Nếu biết giá trị đúng, gõ vào bảng tầng.');
    }
  });
});

describe('chữ của chip', () => {
  it('lời theo loại nguồn, số chỉ chọn màu', () => {
    expect(confidenceLabelOf(0.9, 'convention')).toBe('Giá trị thường gặp');
    expect(confidenceLabelOf(0.95, 'plan+section')).toBe('Hai nguồn khớp');
    expect(confidenceLabelOf(0.8, 'plan+section')).toBe('Đọc trên hai nguồn');
    expect(confidenceLabelOf(0.95, 'plan')).toBe('Một nguồn');
    expect(confidenceLabelOf(0.5, 'dims')).toBe('Chưa chắc');
    expect(confidenceLabelOf(0.95, 'laser')).toBe('Nguồn chưa rõ');
    expect(confidenceLabelOf(0.95, undefined)).toBe('Nguồn chưa rõ');
  });

  it('mock Tầng 1: cao độ theo quy ước 0,9 không nói "Hai nguồn khớp"', () => {
    const t1 = MOCK_HOUSE_PROPOSAL.floors[1]!;
    const row = rowOf(t1.floorId, [{ ...floor(1, 0), id: t1.floorId }], t1);
    expect(row.elevation.confidenceLabel).toBe('Giá trị thường gặp');
    expect(row.storeyConfidenceLabel).toBe('Máy khá chắc');
  });

  it('ô tầng không bao giờ nói "hai nguồn"; tầng chưa rõ không bao giờ "khá chắc"', () => {
    expect(storeyConfidenceLabelOf(0.95, 'Tầng 2')).toBe('Máy khá chắc');
    expect(storeyConfidenceLabelOf(0.8, 'Tầng 2')).toBe('Chưa chắc');
    expect(storeyConfidenceLabelOf(0.99, 'Chưa rõ tầng')).toBe('Chưa chắc');
  });
});

describe('câu hỏi theo ô', () => {
  it('mỗi mã vào đúng ô; mã lạ bị bỏ và đếm', () => {
    const { questionsFor, unknownQuestions } = questionsOf([{ code: 'LEVEL_MISSING' }, { code: 'HEIGHT_ASSUMED' }, { code: 'STOREY_UNSURE' }, { code: 'NEW_CODE' }, { code: 'NEW_CODE' }]);
    expect(questionsFor.elevation).toEqual([expect.stringMatching(/^Cao độ: /)]);
    expect(questionsFor.height).toEqual([expect.stringMatching(/^Chiều cao: .*Xem cốt ở mặt cắt\.$/)]);
    expect(questionsFor.row).toEqual([expect.stringMatching(/^Tầng: /)]);
    expect(unknownQuestions).toBe(1);
    for (const code of ['STOREY_CONFLICT', 'ORDER_TEXT_CONFLICT', 'NOT_A_PLAN', 'NO_TEXT']) {
      expect(questionsOf([{ code }]).questionsFor.row).toHaveLength(1);
    }
  });

  it('tên ghi nhiều tầng và trang máy chưa đọc có câu riêng; lý do vắng hay lạ dùng câu cũ', () => {
    const textOf = (code: string, reason?: string) => questionsOf([{ code, reason }]).questionsFor.row[0];

    expect(textOf('STOREY_UNSURE', 'manyStoreys')).toMatch(/ghi nhiều tầng/u);
    expect(textOf('NO_TEXT', 'notRead')).toMatch(/máy chưa đọc được trang này/u);
    for (const code of ['STOREY_UNSURE', 'NO_TEXT']) {
      expect(textOf(code)).toMatch(/máy chưa chắc|máy không đọc được chữ/u);
      expect(textOf(code, 'lạ')).toBe(textOf(code));
    }
  });

  it('ORDER_TEXT_CONFLICT: câu theo lý do; lý do vắng hoặc lạ như tên không có số', () => {
    const textOf = (question: { code: string; reason?: string; textStoreyNo?: number }) => questionsOf([question]).questionsFor.row[0];
    const titleNo = 'Thứ tự: tên trên bản vẽ ghi tầng 3, khác vị trí của tầng này trong dự án. Máy giữ thứ tự của dự án. Xem lại thứ tự các tầng hoặc bản vẽ đã gắn.';
    const titleBare = 'Thứ tự: tên trên bản vẽ không khớp vị trí của tầng này trong dự án. Máy giữ thứ tự của dự án. Xem lại thứ tự các tầng hoặc bản vẽ đã gắn.';
    const level = 'Thứ tự: cốt ghi trên bản vẽ không khớp vị trí của tầng này trong dự án. Máy giữ thứ tự của dự án. Xem lại thứ tự các tầng hoặc cốt trên bản vẽ.';
    const code = 'ORDER_TEXT_CONFLICT';
    expect(textOf({ code, reason: 'title', textStoreyNo: 3 })).toBe(titleNo);
    expect(textOf({ code, reason: 'title' })).toBe(titleBare);
    expect(textOf({ code, reason: 'level', textStoreyNo: 3 })).toBe(level);
    expect(textOf({ code })).toBe(titleBare);
    expect(textOf({ code, reason: 'lạ', textStoreyNo: 3 })).toBe(titleBare);
  });

  it('câu hỏi của chiều cao chỉ chặn chiều cao; câu hỏi cả dòng chặn mọi ô', () => {
    const base = { storeyNo: 1, elevationMm: -300, elevationSource: 'plan', heightMm: 3300, heightSource: 'plan' };
    const heightOnly = rowOf('F1', STACK, entry('F1', { ...base, questions: [{ code: 'HEIGHT_ASSUMED' }] }));
    expect([heightOnly.elevation.acceptable, heightOnly.height.acceptable]).toEqual([true, false]);

    const elevationOnly = rowOf('F1', STACK, entry('F1', { ...base, questions: [{ code: 'LEVEL_MISSING' }] }));
    expect([elevationOnly.elevation.acceptable, elevationOnly.height.acceptable]).toEqual([false, true]);

    const whole = rowOf('F1', STACK, entry('F1', { ...base, questions: [{ code: 'ORDER_TEXT_CONFLICT', reason: 'level' }] }));
    expect([whole.elevation.acceptable, whole.height.acceptable, whole.anyAcceptable]).toEqual([false, false, false]);
    expect(whole.needsLook).toBe(true);
  });

  it('mã lạ không chặn ô nào, chỉ được đếm', () => {
    const row = rowOf('F1', STACK, entry('F1', { storeyNo: 1, heightMm: 3300, heightSource: 'plan', questions: [{ code: 'X' }] }));
    expect(row).toMatchObject({ unknownQuestions: 1, anyAcceptable: true, needsLook: false });
  });
});

describe('chữ và tóm tắt', () => {
  it('nhãn lạ → "Chưa rõ tầng"', () => {
    expect(storeyTextOf('loft', undefined)).toBe('Chưa rõ tầng');
    expect(storeyTextOf(undefined, 2)).toBe('Chưa rõ tầng');
    expect(storeyTextOf('floor', 2)).toBe('Tầng 2');
    expect(storeyTextOf('basement', undefined)).toBe('Tầng hầm');
    expect(storeyTextOf('attic', undefined)).toBe('Tầng áp mái');
    expect(storeyTextOf('tum', undefined)).toBe('Tầng tum');
  });

  it('tầng dự án không có đề xuất giữ dòng trống; thứ tự theo dự án', () => {
    const rows = rowsOf([STACK[2]!, STACK[0]!, STACK[1]!], entry('F2', {}));
    expect(rows.map((row) => row.floorId)).toEqual(['F1', 'F2', 'F3']);
    expect(rows[0]).toMatchObject({ hasProposal: false, anyAcceptable: false, cascade: [] });
  });

  it('ví dụ mock: hai tầng nhận được chiều cao, đếm tầng cần xem, không có trường "nhận tất cả"', () => {
    const floors = [floor(0, -3000, 3000), floor(1, 0, 3900), floor(2, 3900), floor(3, 7500)].map((f, i) => ({
      ...f,
      id: MOCK_HOUSE_PROPOSAL.floors[i]!.floorId,
    }));
    const rows = toHouseProposalRows(MOCK_HOUSE_PROPOSAL, floors);
    const summary = summarise(rows);

    expect(rows.map((row) => row.height.acceptable)).toEqual([false, true, true, false]);
    expect(rows.every((row) => !row.elevation.acceptable)).toBe(true);
    expect(rows[2]!.elevationCheck?.agrees).toBe(true);
    expect(summary).toMatchObject({ acceptableCount: 2, needsLookCount: 2 });
    expect(summary.headline).toBe('2 tầng có giá trị nhận được, 2 tầng cần xem.');
    expect(summary).not.toHaveProperty('oneClickCount');
  });

  it('[QA-13] tầng đã duyệt xong: không đề xuất, không đếm "cần xem"', () => {
    const asked = entry('F1', { storeyNo: 1, heightMm: 3300, heightSource: 'dims', heightConfidence: 0.5 });
    const rows = rowsOf([{ ...STACK[0]!, reviewed: true }, STACK[1]!, STACK[2]!], asked);

    expect(rows[0]).toMatchObject({ hasProposal: false, needsLook: false, noProposalText: HOUSE_REVIEWED_TEXT });
    expect(summarise(rows)).toMatchObject({ needsLookCount: 0, isEmpty: true });
    expect(summarise(rowsOf(STACK, asked)).needsLookCount).toBe(1);
  });

  it('không có gì khác và không có gì cần xem → rỗng', () => {
    const rows = rowsOf(STACK, entry('F1', { storeyNo: 1, heightMm: 3600, heightSource: 'plan' }));
    expect(summarise(rows)).toMatchObject({ isEmpty: true, headline: 'Máy không đề xuất thay đổi nào.' });
  });
});

describe('dòng đã đánh dấu mặt cắt', () => {
  const section = (questions: HouseFloorProposal['questions'] = []) =>
    entry('F3', { kind: 'section', kindConfidence: 1, storeyLabel: undefined, storeyNo: undefined, questions, isSection: true });

  it('hiện là mặt cắt, không số để nhận, không tính vào tóm tắt', () => {
    const rows = rowsOf(STACK, entry('F1', { storeyNo: 1, heightMm: 3300, heightSource: 'dims' }), section());
    const row = rows.find((item) => item.floorId === 'F3')!;

    expect(row).toMatchObject({ isSection: true, hasProposal: false, anyAcceptable: false, noProposalText: HOUSE_SECTION_TEXT });
    expect(row.questionsFor.row).toEqual([]);
    expect(summarise(rows).proposedCount).toBe(1);
  });

  it('NO_TEXT: giữ câu sẵn có của NO_TEXT', () => {
    const row = rowOf('F3', STACK, section([{ code: 'NO_TEXT' }]));
    expect(row.questionsFor.row).toEqual([questionsOf([{ code: 'NO_TEXT' }]).questionsFor.row[0]]);
  });

  it('nằm giữa thứ tự tầng: không vào cộng dồn và danh sách dời', () => {
    const plain = [floor(1, 0), floor(2, 3600), floor(3, 7200)];
    const withSection = [floor(1, 0), { ...floor(9, 3600), order: 1.5 }, { ...floor(2, 3600), order: 2 }, { ...floor(3, 7200), order: 3 }];
    const entries = [
      entry('F1', { storeyNo: 1, heightMm: 3300, heightSource: 'dims' }),
      entry('F2', { storeyNo: 2, elevationMm: 3000, elevationSource: 'plan' }),
      entry('F3', { storeyNo: 3, elevationMm: 6600, elevationSource: 'plan' }),
    ];
    const sectionEntry = entry('F9', { kind: 'section', storeyLabel: undefined, storeyNo: undefined, isSection: true });
    const pick = (rows: ReturnType<typeof rowsOf>) =>
      ['F1', 'F2', 'F3'].map((id) => {
        const row = rows.find((item) => item.floorId === id)!;
        return { cascade: row.cascade, elevationCheck: row.elevationCheck };
      });

    expect(pick(rowsOf(withSection, ...entries, sectionEntry))).toEqual(pick(rowsOf(plain, ...entries)));
    expect(rowOf('F1', plain, ...entries).cascade.map((item) => item.floorName)).toEqual(['Tầng 2', 'Tầng 3']);
  });

  it('dòng máy nghi không phải mặt bằng: maybeSection', () => {
    expect(rowOf('F2', STACK, entry('F2', { kind: 'section', questions: [{ code: 'NOT_A_PLAN' }] })).maybeSection).toBe(true);
    expect(rowOf('F2', STACK, entry('F2')).maybeSection).toBe(false);
  });
});

describe('tầng chưa có bản vẽ (BUG-05)', () => {
  it('nói "Chưa có bản vẽ", bỏ câu NO_TEXT, không số để nhận, không tính vào tóm tắt', () => {
    const floors = [floor(1, 0), { ...floor(2, 3600), hasDrawing: false }, floor(3, 7200)];
    const rows = rowsOf(
      floors,
      entry('F1', { storeyNo: 1, heightMm: 3300, heightSource: 'dims' }),
      entry('F2', { storeyConfidence: 0.2, questions: [{ code: 'NO_TEXT' }] }),
    );
    const row = rows.find((item) => item.floorId === 'F2')!;

    expect(row).toMatchObject({ needsDrawing: true, hasProposal: false, anyAcceptable: false, needsLook: false, maybeSection: false, noProposalText: HOUSE_NO_DRAWING_TEXT });
    expect(row.questionsFor.row).toEqual([]);
    expect(summarise(rows).proposedCount).toBe(1);
    expect(rows.find((item) => item.floorId === 'F1')!.needsDrawing).toBe(false);
  });
});
