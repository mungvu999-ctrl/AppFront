import { describe, expect, it } from 'vitest';

import { BUILDING_RULE_CODES, ruleSentence } from './buildingRules';

const UNKNOWN = ruleSentence({ code: 'X-99', values: [] });

describe('buildingRules — câu tiếng Việt theo mã luật', () => {
  it.each(BUILDING_RULE_CODES)('%s có câu riêng, viết hoa chữ đầu, kết thúc bằng dấu chấm', (code) => {
    const sentence = ruleSentence({ code, values: [] });

    expect(sentence).not.toBe(UNKNOWN);
    expect(sentence).toMatch(/^\p{Lu}.*\.$/u);
  });

  it('mã lạ ra câu chung có kèm mã, không ném lỗi', () => {
    expect(UNKNOWN).toContain('X-99');
  });

  it('số liệu vào câu đúng thứ tự BE gửi', () => {
    expect(ruleSentence({ code: 'T-02', values: [2, 3] })).toBe('Có 2 tầng có mặt bằng nhưng mặt cắt cho thấy 3 tầng.');
    expect(ruleSentence({ code: 'T-03', values: [6000] })).toBe(
      'Chiều cao tầng 6.000 mm nằm ngoài khoảng thường gặp (2.400–4.600 mm).',
    );
    expect(ruleSentence({ code: 'T-01', values: [600] })).toBe('Giữa tầng trên và đỉnh tầng dưới còn hở 600 mm.');
    expect(ruleSentence({ code: 'T-01', values: [-100] })).toBe(
      'Tầng trên thấp hơn đỉnh tầng dưới 100 mm: hai tầng chồng lấn nhau.',
    );
    expect(ruleSentence({ code: 'T-06', values: [12, 7] })).toContain('lẫn cả hệ mét và feet-inch');
    expect(ruleSentence({ code: 'T-06', values: [0, 0] })).toContain('Chưa đủ chữ');
  });

  it('M-06 nói đúng trường hợp: tum, tum có mái dốc, tầng áp mái', () => {
    expect(ruleSentence({ code: 'M-06', values: ['tum'] })).toContain('một tấm mái phủ tầng bên dưới');
    expect(ruleSentence({ code: 'M-06', values: ['tum', 'sloped'] })).toContain('không đề xuất mái');
    expect(ruleSentence({ code: 'M-06', values: ['attic'] })).toContain('tầng áp mái');
    expect(ruleSentence({ code: 'M-06', values: ['attic'] })).not.toContain('tum');
  });

  it('số liệu vào câu theo định dạng tiếng Việt', () => {
    expect(ruleSentence({ code: 'T-05', values: [3300, 3900] })).toMatch(/3\.300 mm.*3\.900 mm/u);
    expect(ruleSentence({ code: 'M-03', values: [30, 33.1] })).toMatch(/30°.*33,1°/u);
    expect(ruleSentence({ code: 'M-09', values: [8.5, 11.8, 'tile'] })).toMatch(/8,5°.*11,8°.*ngói/u);
    expect(ruleSentence({ code: 'M-19', values: ['1:2'] })).toContain('1:2');
  });

  it('T-05 với tầng có sẵn: nói cốt đang lưu, cốt bản vẽ, và chỗ sửa (không bảo chọn nguồn)', () => {
    const sentence = ruleSentence({ code: 'T-05', values: [3300, 3000, 'existingFloor'] });

    expect(sentence).toBe(
      'Tầng có sẵn đang ở cốt 3.000 mm, bản vẽ cho cốt 3.300 mm. Máy không tự đổi cốt tầng có sẵn; nếu cần, hãy sửa ở màn Duyệt tầng.',
    );
    expect(sentence).not.toContain('chọn nguồn');
  });

  it('M-02 không khẳng định số thứ hai là đỉnh tường: tầng chưa có chiều cao thì đó là cốt sàn (NO-804)', () => {
    const sentence = 'Cốt diềm mái 7.000 mm không khớp tầng nó che: máy so với 6.600 mm (đỉnh tường, hoặc cốt sàn nếu tầng chưa có chiều cao).';

    expect(ruleSentence({ code: 'M-02', values: [7000, 6600] })).toBe(sentence);
    expect(ruleSentence({ code: 'M-02', values: [3000, 3300] })).toContain('so với 3.300 mm (đỉnh tường, hoặc cốt sàn');
    expect(sentence).not.toContain('lệch đỉnh tường');
  });

  it('M-20 kể tên các trường mái bị bỏ theo nhãn trên thẻ mái, nhận cả tên trường BE', () => {
    expect(ruleSentence({ code: 'M-20', values: ['form', 'eave_elevation_mm'] })).toBe(
      'Mái không còn được đề xuất cho tầng này nên số mái đã nhập bị bỏ: dạng mái, cốt diềm. Nếu cần, hãy nhập lại trên thẻ mái đang hiện.',
    );
    expect(ruleSentence({ code: 'M-20', values: ['pitch_deg', 'parapet_mm', 'odd_field'] })).toContain(
      'độ dốc, chiều cao tường chắn mái, odd_field.',
    );
  });

  it('M-21 kể từng điều chưa chắc của mái, điều lạ ra nguyên mã', () => {
    expect(ruleSentence({ code: 'M-21', values: ['level', 'pitch'] })).toBe(
      'Mái đọc từ hình mặt bằng mái có chỗ chưa chắc: cao độ của ít nhất một khối mái chưa có số nào khác xác nhận; độ dốc của ít nhất một khối mái chưa có số nào khác xác nhận. Hãy so mái với bản vẽ.',
    );
    expect(ruleSentence({ code: 'M-21', values: ['eave', 'later'] })).toMatch(/cách xa đỉnh tường.*; later\. Hãy so/u);
    expect(ruleSentence({ code: 'M-21', values: ['shape'] })).not.toBe(ruleSentence({ code: 'M-21', values: ['unread'] }));
  });

  it('cùng mã mà số liệu khác thì câu khác', () => {
    const assumed = ['elevationMm', 'heightMm', 'roofForm', 'roofPitchDeg'].map((field) => ruleSentence({ code: 'T-07', values: [field, 'default'] }));

    expect(new Set(assumed).size).toBe(4);
    expect(ruleSentence({ code: 'M-06', values: ['tum', 'sloped'] })).not.toBe(ruleSentence({ code: 'M-06', values: ['tum'] }));
    expect(ruleSentence({ code: 'T-06', values: [12, 7] })).not.toBe(ruleSentence({ code: 'T-06', values: [0, 0] }));
    expect(ruleSentence({ code: 'M-17', values: ['ridgeBelowEave', 'pitchTooHigh'] })).toBe(
      'Thông số mái không hợp lệ: đỉnh mái không cao hơn diềm; độ dốc từ 85° trở lên.',
    );
    expect(ruleSentence({ code: 'M-17', values: ['pitchTooLow'] })).toContain('dưới 5%');
    expect(ruleSentence({ code: 'M-09', values: [8, 9.5, 'shingle'] })).toContain('tấm lợp bitum');
  });
});
