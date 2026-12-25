/**
 * A2-13/Y-16: câu từ chối người dùng đọc không còn "Pascal", "node" hay tên loại tiếng Anh —
 * tên thường của loại đối tượng; loại lạ thì "Đối tượng này".
 */
const NODE_TYPE_LABELS: Readonly<Record<string, string>> = {
  block: 'Khối',
  cabinet: 'Tủ',
  column: 'Cột',
  'construction-dimension': 'Đường kích thước',
  'curtain-wall': 'Vách kính',
  door: 'Cửa đi',
  elevator: 'Thang máy',
  fence: 'Hàng rào',
  guide: 'Ảnh tham chiếu',
  'imported-mesh': 'Mô hình nhập',
  item: 'Nội thất',
  measurement: 'Số đo',
  scan: 'Bản quét',
  shelf: 'Kệ',
  skylight: 'Cửa sổ mái',
  'solar-panel': 'Tấm pin mặt trời',
  spawn: 'Điểm bắt đầu đi bộ',
  unit: 'Căn hộ',
  window: 'Cửa sổ',
};
export const nodeTypeLabel = (type: string): string => NODE_TYPE_LABELS[type] ?? 'Đối tượng này';
