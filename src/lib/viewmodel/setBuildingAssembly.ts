/**
 * Kết quả ráp nhà của bộ đã xác nhận (NHA-34): mái máy dựng từng tầng (`assembly`), mái tầng thấp (`lowerRoofs`) và
 * luật chồng tầng (`stacking`) → mỗi tầng vài câu ngắn.
 *
 * Thuần, không React. Đây là đầu ra của máy: chỉ là chữ, không câu nào mang màu "đã xác minh" (A5).
 */

import type { DrawingSetView } from '@/api/schemas/drawingSet';
import type { FloorAssembly, SetBuilding } from '@/api/schemas/setBuilding';

import { ruleSentence, STACK_RULE_NAMES } from './buildingRules';
import { suggestedFloorName } from './drawingSetReview';

const UNKNOWN_LEVEL = 'Tầng chưa rõ';

const MAIN_ROOF: ReadonlyMap<string, string> = new Map([
  ['BUILT', 'Máy đã dựng mái.'],
  ['NO_WALLS', 'Chưa có tường để dựng mái.'],
  ['ROOF_SHAPE_COMPLEX', 'Mái quá phức tạp, hãy vẽ tay.'],
  ['ROOF_KEPT', 'Tầng đã có mái do bạn vẽ, máy không dựng thêm.'],
  ['ROOF_STALE', 'Mái máy dựng đã cũ — mặt bằng đã đổi.'],
  ['USER_REMOVED', 'Bạn đã xoá mái máy dựng, máy không dựng lại.'],
  ['FAILED', 'Máy chưa dựng được mái, sẽ thử lại khi tầng thay đổi.'],
]);

const LOWER_ROOF: ReadonlyMap<string, string> = new Map([
  ['BUILT', 'Máy đã dựng mái tầng thấp.'],
  ['NO_WALLS', 'Chưa có tường để dựng mái tầng thấp.'],
  ['ROOF_SHAPE_COMPLEX', 'Mái tầng thấp quá phức tạp, hãy vẽ tay.'],
  ['ROOF_KEPT', 'Tầng đã có mái do bạn vẽ, máy không dựng mái tầng thấp.'],
  ['ROOF_STALE', 'Mái tầng thấp máy dựng đã cũ — mặt bằng đã đổi.'],
  ['USER_REMOVED', 'Bạn đã xoá mái tầng thấp máy dựng, máy không dựng lại.'],
  ['FAILED', 'Máy chưa dựng được mái tầng thấp, sẽ thử lại khi tầng thay đổi.'],
  ['SHIFT_UNTRUSTED', 'Chưa căn chắc tầng trên nên máy không dựng mái tầng thấp.'],
  ['NO_LOWER_ROOF', 'Tầng trên phủ kín tầng này, không cần mái tầng thấp.'],
  ['MAIN_ROOF_PRESENT', 'Tầng đã có mái khác của máy, không dựng thêm mái tầng thấp.'],
  ['OUT_OF_SCOPE', 'Mái tầng thấp cũ đã được gỡ.'],
]);

export interface AssemblyLine {
  readonly key: string;
  readonly text: string;
}

/** Mã hình → tên tầng của bộ đã xác nhận: tên tầng mới người duyệt đặt, không thì tầng máy đọc. */
export function confirmedLevelNames(views: readonly DrawingSetView[]): ReadonlyMap<string, string> {
  return new Map(
    views.flatMap((view): [string, string][] => {
      const { storeyLabel, storeyNo, target } = view;
      const name = target?.mode === 'newFloor' ? target.name : suggestedFloorName({ storeyLabel, storeyNo });

      return name.length > 0 ? [[view.id, name]] : [];
    }),
  );
}

/** Câu kết quả ráp (mã lạ → câu chung kèm mã) rồi câu của từng luật kiểm lúc ráp (M-04, gợi ý M-14). */
const roofSentences = (entry: FloorAssembly, table: ReadonlyMap<string, string>): string[] => [
  table.get(entry.code) ?? `Máy báo một kết quả dựng mái cần xem lại (mã ${entry.code}).`,
  ...entry.hits.map((code) => ruleSentence({ code, values: [] })),
];

/**
 * Các câu của kết quả ráp, gom theo tầng theo thứ tự hình của bộ (tầng không có tên đứng cuối): mái chính, mái tầng
 * thấp, rồi luật chồng tầng vi phạm và luật chưa kiểm được của tầng trên. Rỗng khi bộ chưa được ráp.
 */
export function assemblyLinesOf(
  building: Pick<SetBuilding, 'assembly' | 'lowerRoofs' | 'stacking'>,
  names: ReadonlyMap<string, string>,
): AssemblyLine[] {
  const { assembly = {}, lowerRoofs = {}, stacking = {} } = building;
  const order = [...names.keys()];
  const rank = (ref: string): number => (order.includes(ref) ? order.indexOf(ref) : order.length);
  const refs = [
    ...new Set([...Object.keys(assembly), ...Object.keys(lowerRoofs), ...Object.keys(stacking)]),
  ].sort((a, b) => rank(a) - rank(b));

  return refs.flatMap((ref) => {
    const main = assembly[ref];
    const lower = lowerRoofs[ref];
    const stack = stacking[ref];
    const unchecked = stack?.unchecked.map((code) => STACK_RULE_NAMES.get(code) ?? code) ?? [];
    const sentences = [
      ...(main === undefined ? [] : roofSentences(main, MAIN_ROOF)),
      ...(lower === undefined ? [] : roofSentences(lower, LOWER_ROOF)),
      ...(stack?.hits.map((code) => ruleSentence({ code, values: [] })) ?? []),
      ...(unchecked.length === 0 ? [] : [`Chưa kiểm được: ${unchecked.join(', ')}.`]),
    ];
    const name = names.get(ref) ?? UNKNOWN_LEVEL;

    return sentences.map((sentence, index) => ({
      key: `${ref}:${String(index)}`,
      text: `${name}: ${sentence}`,
    }));
  });
}
