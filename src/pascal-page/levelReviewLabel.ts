/** 3D-03: chữ của nhãn duyệt tầng (`LevelReviewTag.tsx`), tách riêng để test không cần React. */
/** Chữ của nhãn; `undefined` khi chưa có đồ thị hoặc id không phải tầng của AppFront (không đoán). */
export function levelReviewLabel(
  pending: string | null | undefined,
): { text: string; title: string } | undefined {
  if (pending === undefined) return undefined;
  return pending === null
    ? { text: 'Đã duyệt', title: 'Mọi đối tượng của tầng đã được duyệt' }
    : { text: 'Chưa duyệt', title: `Còn chưa duyệt: ${pending}` };
}
