/**
 * Sổ mọi bộ tự lưu đang gắn — để Ctrl+S có ĐÚNG MỘT hệ để xả. Tách khỏi `useAutosave.ts` vì router nhập nó vào
 * chunk vào: cả bộ lưu lớp tầng chỉ cần khi đã mở dự án, không được đi theo màn hình đầu tiên.
 */
import type { Autosave } from '../lib/autosave/createAutosave';

/**
 * Các engine `createAutosave` đang sống, một mục cho mỗi hook đang gắn.
 *
 * Vỏ ứng dụng (`src/routes/router.tsx`) cần một lối "lưu ngay" cho Ctrl+S, mà
 * vỏ thì không biết dự án nào đang mở hay màn nào đang sửa cái gì. Cách sai là
 * cho vỏ dựng bộ tự lưu THỨ HAI của riêng nó: hai engine cùng theo dõi
 * `state.spatial` sẽ gửi hai lượt ghi cho mỗi thay đổi, đúng thứ lỗ hổng #7
 * ("một hệ tự lưu duy nhất") vừa được dọn. Nên vỏ không sở hữu engine nào —
 * nó xả engine mà màn đang mở đã dựng, qua {@link flushAutosaves}.
 *
 * `Set` chứ không phải một biến đơn: hai màn có thể cùng gắn (panel thanh tra
 * nằm bên trong một màn khác), và cả hai đều đáng được lưu khi người dùng bấm
 * Ctrl+S. Rỗng là chuyện bình thường — một màn không sửa gì thì không có gì
 * để xả, và {@link flushAutosaves} khi đó không làm gì.
 */
export const mountedAutosaves = new Set<Autosave>();

/**
 * Lưu ngay mọi bộ tự lưu đang gắn, thay vì đợi hết cửa sổ 800 ms của A7.
 *
 * An toàn khi không có gì để lưu: `saveNow` của một engine không có thay đổi
 * nào sẽ giải quyết mà không gọi `onSave` lần nào. Trả về một `Promise` đợi
 * ĐỦ mọi lượt lưu, để nơi gọi (và bài kiểm) biết lượt xả đã xong.
 *
 * Đây là thứ Ctrl+S gọi. **Không** có nút Lưu nào được sinh ra kèm theo — A7
 * nói phím tắt là lối tắt của bộ đếm giờ, không phải một nút bấm mới.
 */
export function flushAutosaves(): Promise<void> {
  return Promise.all([...mountedAutosaves].map((autosave) => autosave.saveNow())).then(
    () => undefined,
  );
}
