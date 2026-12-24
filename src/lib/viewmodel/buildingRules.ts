/**
 * Câu tiếng Việt cho vi phạm luật ghép của đề xuất ngôi nhà (NHA-06c). Thuần, không React.
 *
 * BE chỉ gửi mã (`T-01`…`T-07` cho tầng, `M-02`…`M-21` cho mái, `X-01`…`X-06` chồng tầng) kèm số liệu thô; câu và
 * định dạng số là việc của viewmodel (A15: dấu thập phân là dấu phẩy). Mã chưa có câu ra câu chung kèm mã, không ném lỗi: BE thêm
 * luật trước FE thì màn vẫn hiện được.
 */

import { formatNumber } from '@/lib/format/number';

import { ROOF_FIELD_LABELS } from './setBuildingRoofs';

export const BUILDING_RULE_CODES = [
  'T-01',
  'T-02',
  'T-03',
  'T-04',
  'T-05',
  'T-06',
  'T-07',
  'M-02',
  'M-03',
  'M-04',
  'M-05',
  'M-06',
  'M-07',
  'M-09',
  'M-14',
  'M-17',
  'M-18',
  'M-19',
  'M-20',
  'M-21',
  'X-01',
  'X-02',
  'X-03',
  'X-06',
] as const;
export type BuildingRuleCode = (typeof BUILDING_RULE_CODES)[number];

type Values = readonly (number | string)[];

export interface BuildingRuleInput {
  readonly code: string;
  readonly values: Values;
}

const mm = (value: number | string | undefined): string => `${formatNumber(Number(value), { fractionDigits: 0 })} mm`;
const deg = (value: number | string | undefined): string => `${formatNumber(Number(value), { maxFractionDigits: 1 })}°`;
const count = (value: number | string | undefined): string => formatNumber(Number(value), { fractionDigits: 0 });

/** Khoảng chiều cao tầng luật T-03 coi là thường gặp, và trần độ dốc của luật M-17 (BE `rules.py`). */
const STOREY_HEIGHT_OK_MM = { min: 2400, max: 4600 } as const;
const ROOF_PITCH_MAX_DEG = 85;
/** Phần nhô của tầng trên mà luật X-01 còn nhận (BE `rules.py`). */
const STACK_OVERHANG_MAX_MM = 1500;

/** Dấu cuối của T-05 khi so cốt bản vẽ với tầng có sẵn của dự án: `[cốt bản vẽ, cốt tầng có sẵn, 'existingFloor']` (NHA-32). */
const EXISTING_FLOOR = 'existingFloor';

const ASSUMED_FIELDS: ReadonlyMap<string, string> = new Map([
  ['elevationMm', 'Cốt tầng'],
  ['heightMm', 'Chiều cao tầng'],
  ['roofForm', 'Dạng mái'],
  ['roofPitchDeg', 'Độ dốc mái'],
]);

/** Tên vật liệu lợp, viết thường để đặt giữa câu; khối "Ngôi nhà" dùng lại. */
export const ROOF_MATERIALS: ReadonlyMap<string, string> = new Map([
  ['tile', 'ngói'],
  ['metal', 'tôn'],
  ['shingle', 'tấm lợp bitum'],
]);

const ROOF_FAULTS: ReadonlyMap<string, string> = new Map([
  ['ridgeBelowEave', 'đỉnh mái không cao hơn diềm'],
  ['pitchTooLow', 'mái dốc nhưng độ dốc dưới 5%'],
  ['pitchTooHigh', `độ dốc từ ${deg(ROOF_PITCH_MAX_DEG)} trở lên`],
]);

/** Điều máy chưa chắc ở các khối đọc trên hình mặt bằng mái (luật M-21, BE `rules.py`). */
const ROOF_DOUBTS: ReadonlyMap<string, string> = new Map([
  ['level', 'cao độ của ít nhất một khối mái chưa có số nào khác xác nhận'],
  ['pitch', 'độ dốc của ít nhất một khối mái chưa có số nào khác xác nhận'],
  ['shape', 'khối mái dựng lại không khớp nét vẽ'],
  ['unread', 'bản vẽ ghi mái dốc nhưng máy không dựng được khối mái từ hình này'],
  ['eave', 'mép mái chính cách xa đỉnh tường của mọi tầng'],
]);

/** Tên trường `RoofSpec` của BE (`eave_elevation_mm`) → nhãn trên thẻ mái ("Cốt diềm"), viết thường để đặt giữa câu. */
const roofFieldName = (field: number | string): string => {
  const camel = String(field).replace(/_(\w)/gu, (_, letter: string) => letter.toUpperCase());

  return (ROOF_FIELD_LABELS as Readonly<Record<string, string>>)[camel]?.toLowerCase() ?? String(field);
};

const SENTENCES: Record<BuildingRuleCode, (values: Values) => string> = {
  'T-01': ([gap]) =>
    Number(gap) < 0
      ? `Tầng trên thấp hơn đỉnh tầng dưới ${mm(Math.abs(Number(gap)))}: hai tầng chồng lấn nhau.`
      : `Giữa tầng trên và đỉnh tầng dưới còn hở ${mm(gap)}.`,
  'T-02': ([plans, sections]) => `Có ${count(plans)} tầng có mặt bằng nhưng mặt cắt cho thấy ${count(sections)} tầng.`,
  'T-03': ([height]) =>
    `Chiều cao tầng ${mm(height)} nằm ngoài khoảng thường gặp (${count(STOREY_HEIGHT_OK_MM.min)}–${mm(STOREY_HEIGHT_OK_MM.max)}).`,
  'T-04': () => 'Hai hình mặt bằng cùng được gán cho một tầng.',
  'T-05': (values) =>
    values[2] === EXISTING_FLOOR
      ? `Tầng có sẵn đang ở cốt ${mm(values[1])}, bản vẽ cho cốt ${mm(values[0])}. Máy không tự đổi cốt tầng có sẵn; nếu cần, hãy sửa ở màn Duyệt tầng.`
      : `Cốt của tầng này khác nhau giữa các nguồn: ${values.map(mm).join(' và ')}. Hãy chọn nguồn đúng.`,
  'T-06': ([metric, imperial]) =>
    Number(metric) > 0 && Number(imperial) > 0
      ? 'Bộ hồ sơ lẫn cả hệ mét và feet-inch. Hãy kiểm tra hệ đơn vị.'
      : 'Chưa đủ chữ trên bản vẽ để biết bộ hồ sơ dùng hệ mét hay feet-inch.',
  'T-07': ([field]) => `${ASSUMED_FIELDS.get(String(field)) ?? 'Một giá trị'} là máy giả định, chưa đọc được từ bản vẽ.`,
  // BE gửi [diềm, đỉnh tường], hoặc [diềm, cốt sàn] khi tầng chưa có chiều cao, không kèm dấu phân biệt (NO-804).
  'M-02': ([eave, against]) =>
    `Cốt diềm mái ${mm(eave)} không khớp tầng nó che: máy so với ${mm(against)} (đỉnh tường, hoặc cốt sàn nếu tầng chưa có chiều cao).`,
  'M-03': (values) => `Độ dốc mái khác nhau giữa các nguồn: ${values.map(deg).join(' và ')}. Hãy chọn nguồn đúng.`,
  'M-04': () => 'Cốt đỉnh mái ghi trên bản vẽ lệch cốt đỉnh tính từ độ dốc.',
  'M-05': () => 'Các nguồn không thống nhất mái bằng hay mái dốc.',
  'M-06': ([label, sloped]) => {
    if (sloped === 'sloped') return 'Bản vẽ ghi mái dốc trên nhà có tum nên máy không đề xuất mái. Hãy vẽ mái trong 3D.';

    return label === 'attic'
      ? 'Tầng cao nhất là tầng áp mái. Hãy kiểm tra mái máy đề xuất cho tầng này.'
      : 'Nhà có tum: máy đề xuất mái bằng trên tum và một tấm mái phủ tầng bên dưới. Hãy kiểm tra.';
  },
  'M-07': () => 'Mái bằng nhưng không thấy tường chắn mái hay chỗ thoát nước trên bản vẽ.',
  'M-09': ([pitch, minimum, material]) =>
    `Độ dốc ${deg(pitch)} thấp hơn mức tối thiểu ${deg(minimum)} của mái ${ROOF_MATERIALS.get(String(material)) ?? String(material)}.`,
  'M-14': () => 'Tầng dưới rộng hơn tầng trên mà máy không dựng mái tầng thấp. Hãy vẽ mái này trong 3D.',
  'M-17': (values) =>
    `Thông số mái không hợp lệ: ${values.map((fault) => ROOF_FAULTS.get(String(fault)) ?? String(fault)).join('; ') || 'cần xem lại'}.`,
  'M-18': () => 'Bộ có hình mặt bằng mái nhưng máy chưa đọc được dạng mái. Hãy chọn dạng mái.',
  'M-19': ([text]) => `Độ dốc ghi “${String(text)}” có hai cách đọc. Hãy chọn cách đọc đúng.`,
  'M-20': (values) =>
    `Mái không còn được đề xuất cho tầng này nên số mái đã nhập bị bỏ${values.length > 0 ? `: ${values.map(roofFieldName).join(', ')}` : ''}. Nếu cần, hãy nhập lại trên thẻ mái đang hiện.`,
  'M-21': (values) =>
    `Mái đọc từ hình mặt bằng mái có chỗ chưa chắc: ${values.map((doubt) => ROOF_DOUBTS.get(String(doubt)) ?? String(doubt)).join('; ') || 'cần xem lại'}. Hãy so mái với bản vẽ.`,
  'X-01': () => `Tầng trên nhô ra ngoài tầng dưới hơn ${mm(STACK_OVERHANG_MAX_MM)}.`,
  'X-02': () => 'Tường chịu lực của tầng trên phần lớn không có tường đỡ bên dưới.',
  'X-03': () => 'Ô thang của hai tầng không trùng nhau.',
  'X-06': () => 'Máy chưa căn chắc tầng trên với tầng dưới. Hãy tự căn trong 3D.',
};

/** Tên ngắn của luật chồng tầng, viết thường để đặt giữa câu "chưa kiểm được …" (thiết kế §3 nhóm X). */
export const STACK_RULE_NAMES: ReadonlyMap<string, string> = new Map([
  ['X-01', 'tầng trên nằm trong tầng dưới'],
  ['X-02', 'tường tầng trên có tường đỡ'],
  ['X-03', 'ô thang trùng nhau'],
  ['X-04', 'thang đủ chiều cao tầng'],
  ['X-05', 'ô thông tầng không có sàn bên trên'],
  ['X-06', 'độ dời chồng tầng đủ tin'],
]);

const isRuleCode = (code: string): code is BuildingRuleCode => (BUILDING_RULE_CODES as readonly string[]).includes(code);

/** Câu cho một vi phạm; mã chưa có câu → câu chung kèm mã. */
export function ruleSentence(hit: BuildingRuleInput): string {
  return isRuleCode(hit.code) ? SENTENCES[hit.code](hit.values) : `Máy báo một điểm cần xem lại (mã ${hit.code}).`;
}
