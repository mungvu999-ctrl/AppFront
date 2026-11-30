# 00 — Tính năng và luồng chính

> **Về bộ tài liệu này.** Mọi mục trong `docs/business/` là kỳ vọng **suy ra** (INFERRED), chưa ai xác nhận; mục ghi CONFLICT là chỗ hai nguồn nói khác nhau. Bộ này dựng từ chữ trên giao diện, lịch sử commit và tài liệu của AppFront `a0a279ad` và AppBack `646e6f69` (2026-11-30), không đọc logic code. Các `Source` dạng `inputs/...:<dòng>` trỏ vào gói bằng chứng trích xuất nằm ngoài repo; chữ nguyên văn của từng nguồn xem được trên trang duyệt.

> **Phạm vi.** Bộ này chỉ nói về luồng chính (từ bản vẽ đến mô hình 3D) và trình sửa 3D. Đã bỏ khỏi bộ: đăng nhập, đăng ký, khôi phục mật khẩu, tài khoản, quản trị người dùng, danh sách dự án, trang giới thiệu, chia sẻ liên kết, quản trị mô hình AI và huấn luyện, thư viện mẫu 3D.

## Sản phẩm làm gì

- Đọc bản vẽ kiến trúc (ảnh chụp, bản quét, PDF), nhận ra trục, tường, phòng, cửa, đồ đạc, rồi dựng thành mô hình 3D của cả ngôi nhà để kiểm tra, sửa và xuất. — `inputs/ui-strings.jsonl:6579`, `inputs/ui-strings.jsonl:6580`, `inputs/ui-strings.jsonl:6649`
- Nguyên tắc: máy (AI) đề xuất, con người kiểm tra và quyết định. Mọi kết quả máy đọc đều có bước duyệt. — `inputs/ui-strings.jsonl:6603`, `inputs/ui-strings.jsonl:6606`
- Hướng đang mở rộng: từ một bộ hồ sơ nhiều tờ (mặt bằng, mặt cắt, mặt đứng, mặt bằng mái) dựng ra nhà nhiều tầng có mái. — `inputs/docs/AppBack/docs/thiet-ke-bo-ho-so.md:1`, `inputs/docs/AppBack/docs/thiet-ke-bo-ho-so.md:17`

## Luồng chính: sáu bước của một dự án

| Bước | Người dùng làm gì | Kết quả | Nguồn |
|---|---|---|---|
| 1. Tải bản vẽ | Tải bản vẽ mặt bằng cho từng tầng, hoặc tải cả bộ hồ sơ nhiều tờ một lần | Bản vẽ được gán vào các tầng | `inputs/ui-strings.jsonl:5174`, `inputs/routes.md:49`, `inputs/routes.md:31`, `inputs/ui-strings.jsonl:9491` |
| 2. Xử lý | Theo dõi AI đọc bản vẽ; đặt tỷ lệ; xử lý khi có bước hỏng | Mỗi tầng có tường, cửa, phòng, đồ đạc do máy nhận ra | `inputs/ui-strings.jsonl:5175`, `inputs/ui-strings.jsonl:6915`, `inputs/ui-strings.jsonl:6968`, `inputs/routes.md:46` |
| 3. Duyệt tầng | Kiểm từng tầng: tường, cửa và nội thất, phòng; phụ: kích thước, trục, độ dày tường | Tầng "đã duyệt xong", sẵn sàng dựng 3D | `inputs/ui-strings.jsonl:5176`, `inputs/routes.md:35`, `inputs/ui-strings.jsonl:8758` |
| 4. Mô hình 3D | Xem và sửa cả ngôi nhà trong trình sửa 3D; duyệt mái do máy dựng | Mô hình 3D thống nhất, đo được | `inputs/ui-strings.jsonl:5177`, `inputs/routes.md:51`, `inputs/ui-strings.jsonl:5023` |
| 5. Quy chuẩn | Chạy kiểm tra luật, sửa từng vi phạm | Danh sách vi phạm và cách sửa | `inputs/ui-strings.jsonl:5178`, `inputs/ui-strings.jsonl:6588`, `inputs/ui-strings.jsonl:6589` |
| 6. Xuất | Chọn định dạng và tầng để xuất | Tệp .glb, .pdf, .png, .json | `inputs/ui-strings.jsonl:5179`, `inputs/ui-strings.jsonl:6590`, `inputs/ui-strings.jsonl:6629`, `inputs/ui-strings.jsonl:6632` |

## Hai cách đưa bản vẽ vào

- Từng tầng: mỗi tầng một bản vẽ mặt bằng. PDF nhiều trang thì chọn trang; một tờ vẽ nhiều tầng thì khoanh vùng từng tầng. — `inputs/routes.md:49`, `inputs/ui-strings.jsonl:9696`, `inputs/ui-strings.jsonl:9616`, `inputs/ui-strings.jsonl:9722`, `inputs/ui-strings.jsonl:9624`
- Cả bộ hồ sơ: một PDF nhiều trang hoặc nhiều ảnh. Máy tự tách các hình trên từng tờ, đoán loại hình và tầng; người dùng sửa lại rồi bấm "Xác nhận và dựng". — `inputs/routes.md:31`, `inputs/ui-strings.jsonl:9491`, `inputs/ui-strings.jsonl:9518`, `inputs/ui-strings.jsonl:9512`, `inputs/ui-strings.jsonl:9494`
- Trước khi xử lý, ảnh đầu vào được chấm chất lượng (Tốt / Cần chú ý / Kém); ảnh chụp lệch có thể tự nắn hoặc chọn bốn góc bằng tay. — `inputs/routes.md:42`, `inputs/ui-strings.jsonl:9785`, `inputs/ui-strings.jsonl:9849`

## Các loại bản vẽ trong bộ hồ sơ

- Máy nhận bảy loại hình. Một tờ có thể chứa nhiều hình. — `inputs/docs/AppBack/docs/thiet-ke-bo-ho-so.md:49`, `inputs/docs/AppBack/docs/thiet-ke-bo-ho-so.md:17`

| Loại hình | Máy dùng để làm gì | Nguồn |
|---|---|---|
| Mặt bằng | Mỗi hình mặt bằng thành một tầng; mỗi tầng chỉ có một mặt bằng | `inputs/ui-strings.jsonl:4668`, `inputs/ui-strings.jsonl:4686` |
| Mặt cắt | Đọc cốt (cao độ) để suy ra cao độ và chiều cao từng tầng, không cần người đánh dấu; không thành tầng | `inputs/ui-strings.jsonl:4669`, `inputs/docs/AppBack/docs/thiet-ke-bo-ho-so.md:553`, `inputs/ui-strings.jsonl:9540` |
| Mặt đứng | Như mặt cắt: góp cốt cho thang cao độ; không thành tầng | `inputs/ui-strings.jsonl:4670`, `inputs/docs/AppBack/docs/thiet-ke-bo-ho-so.md:535`, `inputs/ui-strings.jsonl:9540` |
| Mái (mặt bằng mái) | Đọc dạng mái, độ dốc để đề xuất mái; đọc không ra thì hỏi người dùng chọn dạng mái | `inputs/ui-strings.jsonl:4671`, `inputs/docs/AppBack/docs/thiet-ke-bo-ho-so.md:555`, `inputs/ui-strings.jsonl:4665` |
| Tổng thể, Chi tiết, Khác | Nhận ra loại, không dựng gì từ các hình này | `inputs/ui-strings.jsonl:4672`, `inputs/ui-strings.jsonl:4673`, `inputs/ui-strings.jsonl:4674`, `inputs/ui-strings.jsonl:9540` |

## Nhà nhiều tầng

- Các loại tầng máy nhận và đặt tên: tầng hầm, tầng trệt, tầng lửng, tầng thường, tum, tầng áp mái, sân thượng. — `inputs/ui-strings.jsonl:822`, `inputs/ui-strings.jsonl:4705`, `inputs/ui-strings.jsonl:4707`, `inputs/ui-strings.jsonl:4708`, `inputs/ui-strings.jsonl:4710`, `inputs/ui-strings.jsonl:4661`
- Với bộ hồ sơ, khối "Ngôi nhà" hiện cốt và chiều cao máy đề xuất cho từng tầng; người duyệt bấm Nhận hoặc Sửa. Khi mặt bằng, mặt cắt, mặt đứng cho số lệch nhau, người duyệt phải chọn nguồn; cảnh báo phải bấm "Đã xem" mới xác nhận được. — `inputs/ui-strings.jsonl:9544`, `inputs/ui-strings.jsonl:9548`, `inputs/ui-strings.jsonl:9550`, `inputs/ui-strings.jsonl:9554`, `inputs/ui-strings.jsonl:9556`
- Màn Duyệt tầng quản lý cả chồng tầng: tên, cao độ, chiều cao, thứ tự, nhân bản, ẩn/hiện; có "Đề xuất của máy cho cả nhà" và có thể đánh dấu một dòng là mặt cắt. — `inputs/ui-strings.jsonl:7827`, `inputs/ui-strings.jsonl:7896`, `inputs/ui-strings.jsonl:7841`, `inputs/ui-strings.jsonl:7853`, `inputs/ui-strings.jsonl:7862`
- Các tầng được căn thẳng nhau: theo lưới trục và gốc ±0.000, và theo độ dời tính được từ bộ hồ sơ. — `inputs/routes.md:36`, `inputs/ui-strings.jsonl:7716`, `commit 0abcc48d (AppFront)`
- Trong 3D xem được từng tầng, ẩn/hiện tầng, tách tầng ra để nhìn, đổi tầng bằng PageUp/PageDown. — `inputs/ui-strings.jsonl:10466`, `inputs/ui-strings.jsonl:10468`, `inputs/routes.md:32`, `commit ad17424a (AppFront)`

## Mái

- Dạng mái: mái bằng, mái một dốc, mái hai dốc, mái bốn dốc. — `inputs/ui-strings.jsonl:4804`, `inputs/ui-strings.jsonl:4805`, `inputs/ui-strings.jsonl:4806`, `inputs/ui-strings.jsonl:4807`
- Thẻ mái ghi: dạng mái, độ dốc (nhập theo độ, phần trăm hoặc tỉ lệ như 7:12), hướng mái, cốt diềm, cốt đỉnh, độ đua, vật liệu, chiều cao tường chắn mái. — `inputs/ui-strings.jsonl:4828`, `inputs/ui-strings.jsonl:4829`, `inputs/ui-strings.jsonl:4830`, `inputs/ui-strings.jsonl:4831`, `inputs/ui-strings.jsonl:4832`, `inputs/ui-strings.jsonl:4833`, `inputs/ui-strings.jsonl:4834`, `inputs/ui-strings.jsonl:4835`, `inputs/ui-strings.jsonl:4836`
- Máy tự dựng mái cho tầng trên cùng. Nhà có tum: mái bằng trên tum và một tấm mái phủ tầng bên dưới. Mái sảnh, hiên, gara (phần tầng dưới không bị tầng trên che) được dựng thành mái bằng. — `inputs/ui-strings.jsonl:4661`, `inputs/docs/AppBack/docs/thiet-ke-bo-ho-so.md:597`, `commit d81d317d (AppBack)`
- Người duyệt có thể chọn "Không dựng mái, tôi tự vẽ". — `inputs/ui-strings.jsonl:9572`
- Mọi mái do máy dựng đều phải có người bấm "Duyệt mái" trong 3D thì tầng mới "Sẵn sàng", vì hướng mái luôn là đoán. — `inputs/ui-strings.jsonl:4227`, `inputs/ui-strings.jsonl:5023`, `inputs/docs/AppBack/docs/thiet-ke-bo-ho-so.md:36`
- Luật kiểm mái báo: độ dốc thấp hơn mức tối thiểu của vật liệu, mái bằng không thấy tường chắn hay chỗ thoát nước, độ dốc ghi theo kiểu đọc được hai cách. — `inputs/ui-strings.jsonl:4662`, `inputs/ui-strings.jsonl:4663`, `inputs/ui-strings.jsonl:4666`
- Mái sửa trong trình sửa 3D được lưu cùng mô hình và dựng lại khi mở lại. — `commit 5e65c270 (AppFront)`

## Duyệt tầng: kiểm kết quả máy đọc

- Bốn bước cho mỗi tầng: tỷ lệ → tường → cửa và nội thất → phòng. Xong cả bốn thì màn "Tầng đã duyệt xong" mời dựng mô hình 3D. — `inputs/routes.md:46`, `inputs/ui-strings.jsonl:8628`, `inputs/ui-strings.jsonl:8127`, `inputs/ui-strings.jsonl:8362`, `inputs/ui-strings.jsonl:8758`
- Kiểm phụ: số kích thước máy đọc, lưới trục và gốc toạ độ ±0.000, chuẩn hoá độ dày tường. — `inputs/routes.md:30`, `inputs/routes.md:36`, `inputs/routes.md:48`
- Đối chiếu mô hình với bản vẽ gốc: chồng lớp, trượt hoặc đặt cạnh nhau, rồi xác nhận khớp. — `inputs/routes.md:39`, `inputs/ui-strings.jsonl:10158`

## Trình sửa 3D (editor)

- Xem: xoay, phóng to, chọn tầng, tìm phòng theo tên hoặc mã, xem thuộc tính đối tượng; đổi phong cách, ánh sáng, chất lượng hình. — `inputs/ui-strings.jsonl:5119`, `inputs/ui-strings.jsonl:10466`, `inputs/ui-strings.jsonl:10406`, `inputs/ui-strings.jsonl:5042`
- Mặt phẳng cắt kéo được và khối lập phương chọn hướng nhìn. — `commit 908f2b28 (AppFront)`
- Sửa đồ đạc và cửa: xoay 90°, đổi hướng mở, xoá, đổi kiểu cửa, sửa kích thước; mỗi món ghi nguồn (AI thêm / bạn thêm / theo bản vẽ). — `inputs/ui-strings.jsonl:4939`, `inputs/ui-strings.jsonl:4943`, `inputs/ui-strings.jsonl:4944`
- Sửa hình học tường: di chuyển, thêm, xoá đỉnh; tách, nối tường; đặt lại chiều cao; đóng khe hở. — `inputs/ui-strings.jsonl:10546`, `inputs/ui-strings.jsonl:10547`, `inputs/ui-strings.jsonl:10548`, `inputs/ui-strings.jsonl:10576`
- Thư viện đồ đạc: tìm mẫu, kéo vào cảnh, thay thế tất cả món cùng loại. — `inputs/ui-strings.jsonl:10315`, `inputs/ui-strings.jsonl:9926`, `inputs/ui-strings.jsonl:9930`
- Báo lỗi đặt đồ (đồ chắn lối mở cửa, lấn vào tường) và chỉ tới món cần sửa. — `inputs/ui-strings.jsonl:4225`, `inputs/ui-strings.jsonl:4226`, `inputs/ui-strings.jsonl:4986`
- Đo: điểm đến điểm, vuông góc với bề mặt, chiều cao, diện tích sàn; bảng diện tích phòng theo tầng hoặc cả nhà. — `inputs/routes.md:37`, `inputs/ui-strings.jsonl:10092`, `inputs/ui-strings.jsonl:10086`, `inputs/ui-strings.jsonl:10313`, `inputs/ui-strings.jsonl:10344`
- Tự lưu, hoàn tác và làm lại, lịch sử thao tác lọc được, quay lại một trạng thái cũ. — `inputs/ui-strings.jsonl:4887`, `inputs/ui-strings.jsonl:4888`, `inputs/ui-strings.jsonl:622`, `inputs/ui-strings.jsonl:4066`, `inputs/ui-strings.jsonl:10314`, `inputs/ui-strings.jsonl:9956`
- Nhiều người cùng mở: thấy ai đang xem; hai người sửa cùng chỗ thì phải chọn bản giữ lại. — `inputs/ui-strings.jsonl:9188`, `inputs/ui-strings.jsonl:9194`
- Nướng ánh sáng cho cảnh khi máy chủ hỗ trợ. — `inputs/ui-strings.jsonl:4915`, `inputs/ui-strings.jsonl:4909`
- Người có vai xem chỉ xem và đo, không sửa được. — `inputs/ui-strings.jsonl:4883`, `inputs/ui-strings.jsonl:4884`

## Quy chuẩn và xuất

- Mô hình tự đối chiếu với bộ luật đã cấu hình; mỗi vi phạm có cách sửa và nút mở đúng chỗ cần sửa. — `inputs/ui-strings.jsonl:6588`, `inputs/ui-strings.jsonl:6589`, `inputs/ui-strings.jsonl:6617`, `inputs/ui-strings.jsonl:6618`
- Xuất mô hình 3D (.glb), hồ sơ in (.pdf), ảnh mặt bằng (.png), dữ liệu cho phần mềm khác (.json). — `inputs/ui-strings.jsonl:6590`, `inputs/ui-strings.jsonl:6629`, `inputs/ui-strings.jsonl:6632`

## Tình trạng thật (theo ghi chép nội bộ ngày 30/11/2026)

- Mọi lát của kế hoạch "bộ hồ sơ → nhà nhiều tầng có mái" đã vào nhánh chính. — `inputs/docs/AppBack/docs/thiet-ke-bo-ho-so.md:705`
- Nhưng công tắc của luồng "Tải cả bộ hồ sơ" vẫn tắt: người dùng thật chưa dùng được luồng này. Luồng tải từng tầng vẫn chạy. — `inputs/docs/AppBack/docs/thiet-ke-bo-ho-so.md:714`
- Đoán dạng mái đúng 9/29 bộ, chưa bằng cách luôn đoán "mái bằng" (10/29); nhận ra mái dốc 3/19. Cốt đỉnh mái chưa đọc ra lần nào. Mái tầng thấp chưa được đo. — `inputs/docs/AppBack/docs/thiet-ke-bo-ho-so.md:620`, `inputs/docs/AppBack/docs/thiet-ke-bo-ho-so.md:621`, `inputs/docs/AppBack/docs/thiet-ke-bo-ho-so.md:622`
- Trên tập kiểm tra sạch, phân loại hình đúng 22/104 và cốt tầng đúng 3/40. — `inputs/docs/AppBack/docs/thiet-ke-bo-ho-so.md:618`
- Căn chồng tầng mới thử trên một bộ hồ sơ, chưa đủ để kết luận. — `inputs/docs/AppBack/docs/thiet-ke-bo-ho-so.md:627`
- Chưa đọc: nét bờ mái và khe mái, lỗ thoát nước, ô lấy sáng, ống khói, cửa sổ mái. — `inputs/docs/AppBack/docs/thiet-ke-bo-ho-so.md:162`

## Các luồng trong bộ này

- **C — Tải bản vẽ và xử lý (tải bản vẽ tầng, chất lượng ảnh đầu vào, bộ hồ sơ nhiều tờ, xử lý, xử lý thất bại, sơ đồ xử lý, tỷ lệ bản vẽ, so với bản vẽ)**: 63 quy tắc, 11 câu hỏi mở
- **D — Duyệt tầng (kiểm tra kết quả nhận diện: quản lý tầng, tường, cửa và nội thất, phòng, kích thước, trục, độ dày tường)**: 64 quy tắc, 8 câu hỏi mở
- **E — Mô hình 3D và chỉnh sửa**: 60 quy tắc, 10 câu hỏi mở
- **F — Quy chuẩn, xuất, phiên bản**: 51 quy tắc, 9 câu hỏi mở
- **B — Lưu và cộng tác khi chỉnh sửa**: 10 quy tắc, 0 câu hỏi mở
