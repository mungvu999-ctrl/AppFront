# 00 — Tổng quan sản phẩm

> **Về bộ tài liệu này.** Mọi mục trong `docs/business/` là kỳ vọng **suy ra** (INFERRED), chưa ai xác nhận; mục ghi CONFLICT là chỗ hai nguồn nói khác nhau. Bộ này dựng từ chữ trên giao diện, lịch sử commit và tài liệu của AppFront `a0a279ad` và AppBack `646e6f69` (2026-11-30), không đọc logic code. Các `Source` dạng `inputs/...:<dòng>` trỏ vào gói bằng chứng trích xuất nằm ngoài repo; chữ nguyên văn của từng nguồn xem được trên trang duyệt.

## Sản phẩm là gì

- Ứng dụng biến bản vẽ mặt bằng thành mô hình 3D: lời hứa chính trên trang giới thiệu là "Bản vẽ thành mô hình 3D" và "Từ mặt bằng 2D đến mô hình 3D có thể kiểm tra". — `inputs/ui-strings.jsonl:6579`, `inputs/ui-strings.jsonl:6600`
- Ứng dụng đọc bản vẽ kiến trúc và dò ra trục, tường, phòng, ô mở, rồi đưa người dùng tới mô hình không gian xem được. — `inputs/ui-strings.jsonl:6649`
- Tài liệu nội bộ mô tả hệ thống là ứng dụng dựng bản vẽ mặt bằng từ ảnh/PDF. — `inputs/docs/AppBack/README.md:3`
- Hướng phát triển đang làm: từ một bộ hồ sơ bản vẽ nhiều tờ dựng ra mô hình nhà nhiều tầng có mái. — `inputs/docs/AppBack/docs/thiet-ke-bo-ho-so.md:1`, `inputs/docs/AppBack/docs/thiet-ke-bo-ho-so.md:30`

## Chuỗi giá trị theo lời hứa trên giao diện

- Tải lên: "Ảnh chụp, bản quét hoặc PDF của mặt bằng". — `inputs/ui-strings.jsonl:6580`, `inputs/ui-strings.jsonl:6581`
- Nhận diện: "Tường, phòng, cửa và đồ đạc được nhận ra từ bản vẽ". — `inputs/ui-strings.jsonl:6582`, `inputs/ui-strings.jsonl:6583`
- Chỉnh sửa: "Bạn xem từng tầng và sửa chỗ AI nhận diện chưa đúng" — AI nhận diện, người dùng kiểm tra và quyết định. — `inputs/ui-strings.jsonl:6584`, `inputs/ui-strings.jsonl:6585`, `inputs/ui-strings.jsonl:6603`, `inputs/ui-strings.jsonl:6606`, `inputs/ui-strings.jsonl:6607`
- Dựng 3D: "Một công trình thống nhất về kích thước, có thể khám phá", đo được từng không gian. — `inputs/ui-strings.jsonl:6586`, `inputs/ui-strings.jsonl:6587`, `inputs/ui-strings.jsonl:6612`
- Kiểm tra tự động: "Mô hình tự đối chiếu với các yêu cầu đã cấu hình" — "Không chỉ dựng hình. Còn giúp phát hiện vấn đề." — `inputs/ui-strings.jsonl:6588`, `inputs/ui-strings.jsonl:6589`, `inputs/ui-strings.jsonl:6617`, `inputs/ui-strings.jsonl:6618`
- Xuất: "Tệp .glb, .pdf, .png và .json" (mô hình 3D, hồ sơ in, ảnh mặt bằng, dữ liệu cho phần mềm khác). — `inputs/ui-strings.jsonl:6590`, `inputs/ui-strings.jsonl:6591`, `inputs/ui-strings.jsonl:6629`, `inputs/ui-strings.jsonl:6630`, `inputs/ui-strings.jsonl:6631`, `inputs/ui-strings.jsonl:6632`
- Màn chào mừng rút gọn thành ba bước: Tạo dự án → Tải bản vẽ theo từng tầng → Duyệt kết quả và dựng 3D. — `inputs/ui-strings.jsonl:6648`, `inputs/ui-strings.jsonl:6650`, `inputs/ui-strings.jsonl:6653`, `inputs/ui-strings.jsonl:6657`
- Trong một dự án có sáu bước: "Tải bản vẽ", "Xử lý", "Duyệt tầng", "Mô hình 3D", "Quy chuẩn", "Xuất". — `inputs/routes.md:49`, `inputs/routes.md:40`, `inputs/routes.md:35`, `inputs/routes.md:51`, `inputs/routes.md:44`, `inputs/routes.md:33`, `inputs/ui-strings.jsonl:6564`

## Cho ai

- Người dùng làm việc theo ba vai: "Quản trị viên", "Kỹ sư", "Người xem"; email mời ghi rõ vai được mời. — `inputs/ui-strings.jsonl:10606`, `inputs/ui-strings.jsonl:10607`, `inputs/ui-strings.jsonl:10608`, `inputs/ui-strings.jsonl:10609`
- Vai người xem chỉ duyệt được kết quả, không tạo dự án và không tải bản vẽ. — `inputs/ui-strings.jsonl:6641`
- Có bản xem riêng cho điện thoại theo từng dự án. — `inputs/routes.md:24`

## Giới hạn đã công bố

- Dự án dùng mô hình và dữ liệu có giấy phép hạn chế thương mại — không dùng cho mục đích thương mại. — `inputs/docs/AppBack/README.md:16`, `inputs/docs/AppBack/README.md:21`
- Dữ liệu trên trang giới thiệu là minh hoạ, không phải dự án thật. — `inputs/ui-strings.jsonl:6622`

## Các luồng trong bộ này

- **A — Truy cập, tài khoản, vai trò, quản trị người dùng**: 77 quy tắc, 12 câu hỏi mở
- **B — Dự án, giới thiệu sản phẩm, chia sẻ, cộng tác**: 53 quy tắc, 9 câu hỏi mở
- **C — Tải bản vẽ và xử lý (tải bản vẽ tầng, chất lượng ảnh đầu vào, bộ hồ sơ nhiều tờ, xử lý, xử lý thất bại, sơ đồ xử lý, tỷ lệ bản vẽ, so với bản vẽ)**: 63 quy tắc, 11 câu hỏi mở
- **D — Duyệt tầng (kiểm tra kết quả nhận diện: quản lý tầng, tường, cửa và nội thất, phòng, kích thước, trục, độ dày tường)**: 64 quy tắc, 8 câu hỏi mở
- **E — Mô hình 3D và chỉnh sửa**: 60 quy tắc, 10 câu hỏi mở
- **F — Quy chuẩn, xuất, phiên bản, quản trị mô hình AI**: 65 quy tắc, 11 câu hỏi mở
