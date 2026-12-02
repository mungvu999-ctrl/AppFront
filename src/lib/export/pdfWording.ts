/**
 * Chữ dùng chung của hồ sơ PDF, tách khỏi `exportPdf.ts` (trần độ dài file): tên luật tiếng Việt thay mã,
 * và câu "Tổng vi phạm" nói rõ đơn vị (BUG-61).
 */

import { BUILT_IN_RULES, type Violation } from '@/domain/rules/registry';
import { formatNumber, MISSING_VALUE } from '@/lib/format/number';

/** Free text, or the dash when there is nothing usable to print. */
export function textOrMissing(text: string | null | undefined): string {
  const trimmed = text?.trim() ?? '';

  return trimmed === '' ? MISSING_VALUE : trimmed;
}

const RULE_NAME_BY_CODE: ReadonlyMap<string, string> = new Map(
  BUILT_IN_RULES.map((rule) => [rule.code, `${rule.name.charAt(0).toLocaleUpperCase('vi')}${rule.name.slice(1)}`]),
);

/** Tên luật như màn Quy chuẩn ("Cửa đi đủ rộng…"); luật lạ (máy chủ mới hơn) giữ mã. */
export const ruleNameOf = (code: string): string | undefined => RULE_NAME_BY_CODE.get(code);

/** Màn Quy chuẩn đếm LUẬT, hồ sơ đếm từng chỗ: ghi cả hai để hai số không trông như mâu thuẫn. */
export function violationTotalText(violations: readonly Violation[]): string {
  const count = (value: number): string => formatNumber(value, { fractionDigits: 0 });
  const rules = new Set(violations.map((violation) => violation.ruleCode)).size;

  return violations.length === 0 ? count(0) : `${count(violations.length)} chỗ, thuộc ${count(rules)} luật`;
}
