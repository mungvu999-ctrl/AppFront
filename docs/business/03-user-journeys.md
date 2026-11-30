# 03 — Hành trình người dùng

Dựng từ `routes.md` và chữ trên giao diện. URL lấy nguyên văn từ `inputs/routes.md`.

## Luồng C — Tải bản vẽ và xử lý (tải bản vẽ tầng, chất lượng ảnh đầu vào, bộ hồ sơ nhiều tờ, xử lý, xử lý thất bại, sơ đồ xử lý, tỷ lệ bản vẽ, so với bản vẽ)

### Tải bản vẽ mặt bằng cho từng tầng rồi bắt đầu xử lý — Quản trị viên hoặc kỹ sư của dự án

1. Mở màn "Tải bản vẽ mặt bằng cho từng tầng"; nếu dự án chưa có tầng thì được dẫn sang Quản lý tầng — `/projects/:projectId/upload` — `inputs/routes.md:49`, `inputs/ui-strings.jsonl:9649`, `inputs/ui-strings.jsonl:9660`, `inputs/ui-strings.jsonl:9661`
2. Kéo thả hoặc chọn tệp, gán tệp cho tầng (tệp chưa gán nằm ở khay "Tệp chưa gán tầng") — `/projects/:projectId/upload` — `inputs/ui-strings.jsonl:9696`, `inputs/ui-strings.jsonl:9699`, `inputs/ui-strings.jsonl:9666`, `inputs/ui-strings.jsonl:9667`
3. Với PDF nhiều trang: chọn trang bản vẽ; với tờ có nhiều tầng: khoanh vùng từng tầng — `/projects/:projectId/upload` — `inputs/ui-strings.jsonl:9616`, `inputs/ui-strings.jsonl:9722`, `inputs/ui-strings.jsonl:9624`, `inputs/ui-strings.jsonl:9752`
4. Nhập cao độ sàn, chiều cao tầng; xem khối "Điều kiện để xử lý" — `/projects/:projectId/upload` — `inputs/ui-strings.jsonl:9611`, `inputs/ui-strings.jsonl:9612`, `inputs/ui-strings.jsonl:9626`, `inputs/ui-strings.jsonl:9627`, `inputs/ui-strings.jsonl:9628`
5. Bấm "Bắt đầu xử lý" (hoặc "Xử lý lại" khi thay bản vẽ) — `/projects/:projectId/upload` — `inputs/ui-strings.jsonl:9703`, `inputs/ui-strings.jsonl:9704`, `inputs/ui-strings.jsonl:9706`

### Kiểm tra chất lượng ảnh đầu vào — Quản trị viên hoặc kỹ sư của dự án

1. Mở "Chất lượng ảnh đầu vào", xem mức Tốt / Cần chú ý / Kém và các phát hiện trên ảnh — `/projects/:projectId/quality` — `inputs/routes.md:42`, `inputs/ui-strings.jsonl:9785`, `inputs/ui-strings.jsonl:9786`, `inputs/ui-strings.jsonl:9787`, `inputs/ui-strings.jsonl:9771`
2. Sửa ảnh: "Tự động nắn" hoặc "Chọn góc thủ công" rồi "Gửi bốn góc đã chọn", xác nhận hộp thoại không hoàn tác — `/projects/:projectId/quality` — `inputs/ui-strings.jsonl:9849`, `inputs/ui-strings.jsonl:9850`, `inputs/ui-strings.jsonl:9851`, `inputs/ui-strings.jsonl:9841`, `inputs/ui-strings.jsonl:9845`
3. Hoặc đánh dấu "Tôi đã đọc cảnh báo và vẫn muốn xử lý bản vẽ này" rồi "Tiếp tục xử lý", hoặc "Tải bản vẽ khác" — `/projects/:projectId/quality` — `inputs/ui-strings.jsonl:9828`, `inputs/ui-strings.jsonl:9829`, `inputs/ui-strings.jsonl:9830`

### Theo dõi xử lý đến khi sang Duyệt tầng — Quản trị viên hoặc kỹ sư của dự án (người xem chỉ xem)

1. Mở màn "Theo dõi AI đọc bản vẽ": các bước, tiến độ theo tầng, nhật ký, xem trước bản vẽ — `/projects/:projectId/pipeline` — `inputs/routes.md:40`, `inputs/ui-strings.jsonl:6915`, `inputs/ui-strings.jsonl:6886`, `inputs/ui-strings.jsonl:6900`, `inputs/ui-strings.jsonl:6906`
2. Tuỳ chọn: "Huỷ xử lý" (có xác nhận) hoặc "Chạy nền, báo tôi khi xong" — `/projects/:projectId/pipeline` — `inputs/ui-strings.jsonl:6887`, `inputs/ui-strings.jsonl:6889`, `inputs/ui-strings.jsonl:6917`
3. Khi AI xong: khối cổng nói "Còn 1 việc: đặt tỷ lệ", "Còn N việc cần xem lại" hoặc "Sẵn sàng duyệt tầng" kèm nút sang bước kế — `/projects/:projectId/pipeline` — `inputs/ui-strings.jsonl:6968`, `inputs/ui-strings.jsonl:6972`, `inputs/ui-strings.jsonl:6974`, `inputs/ui-strings.jsonl:6935`, `inputs/ui-strings.jsonl:6936`

### Xử lý thất bại và đi tiếp — Quản trị viên hoặc kỹ sư của dự án

1. Xem câu báo bước hỏng ở tầng nào, kết quả đã giữ, mã lỗi và nhật ký có thể sao chép — `/projects/:projectId/pipeline` — `inputs/ui-strings.jsonl:6738`, `inputs/ui-strings.jsonl:6675`, `inputs/ui-strings.jsonl:6689`, `inputs/ui-strings.jsonl:6690`
2. Chọn "Chạy lại từ bản gốc" hoặc "Tải lại bản vẽ" — `/projects/:projectId/pipeline` — `inputs/ui-strings.jsonl:6696`, `inputs/ui-strings.jsonl:6695`, `inputs/ui-strings.jsonl:6747`

### Hiệu chỉnh tỷ lệ bản vẽ của tầng — Người có quyền sửa dự án

1. Mở "Tỷ lệ bản vẽ", xem trạng thái tỷ lệ hiện tại và tỷ lệ máy ước lượng — `/projects/:projectId/floors/:floorId/scale` — `inputs/routes.md:46`, `inputs/ui-strings.jsonl:7035`, `inputs/ui-strings.jsonl:7091`
2. Chọn cách đặt: từ chuỗi kích thước, vẽ đường tham chiếu rồi nhập chiều dài thật, nhập 1:N, nhập rộng × dài hoặc diện tích căn — `/projects/:projectId/floors/:floorId/scale` — `inputs/ui-strings.jsonl:7146`, `inputs/ui-strings.jsonl:7147`, `inputs/ui-strings.jsonl:7064`, `inputs/ui-strings.jsonl:7065`, `inputs/ui-strings.jsonl:7189`, `inputs/ui-strings.jsonl:7093`, `inputs/ui-strings.jsonl:7194`
3. Soát "Kiểm tra con số" / "Kiểm chứng", chọn phạm vi "Tầng này" hoặc "Mọi tầng", bấm "Xác nhận tỷ lệ" — `/projects/:projectId/floors/:floorId/scale` — `inputs/ui-strings.jsonl:7074`, `inputs/ui-strings.jsonl:7078`, `inputs/ui-strings.jsonl:7163`, `inputs/ui-strings.jsonl:7164`, `inputs/ui-strings.jsonl:7081`
4. Thấy "Đã áp tỷ lệ cho bản vẽ" và lối "Xem mô hình 3D →" — `/projects/:projectId/floors/:floorId/scale` — `inputs/ui-strings.jsonl:7043`, `inputs/ui-strings.jsonl:7179`, `inputs/ui-strings.jsonl:7083`

### Đối chiếu mô hình với bản vẽ gốc — Người có quyền sửa dự án (người xem chỉ xem)

1. Mở "So với bản vẽ", chọn tầng, chọn kiểu Chồng lớp / Trượt / Cạnh nhau — `/projects/:projectId/floors/:floorId/overlay` — `inputs/routes.md:39`, `inputs/ui-strings.jsonl:10158`, `inputs/ui-strings.jsonl:10204`, `inputs/ui-strings.jsonl:10258`, `inputs/ui-strings.jsonl:10259`, `inputs/ui-strings.jsonl:10260`
2. Xem danh sách vùng lệch, chọn vùng, bấm sửa ở lớp cần sửa rồi quay lại — `/projects/:projectId/floors/:floorId/overlay` — `inputs/ui-strings.jsonl:10193`, `inputs/ui-strings.jsonl:10190`, `inputs/ui-strings.jsonl:10191`
3. Bấm "Khớp rồi, xác nhận" — `/projects/:projectId/floors/:floorId/overlay` — `inputs/ui-strings.jsonl:10262`, `inputs/ui-strings.jsonl:10263`

### Tải cả bộ hồ sơ nhiều tờ, duyệt và xác nhận dựng tầng — Quản trị viên hoặc kỹ sư của dự án

1. Mở "Tải cả bộ hồ sơ bản vẽ", chọn một PDF nhiều trang hoặc nhiều ảnh, bấm "Tải lên" — `/projects/:projectId/drawing-sets/:setId?` — `inputs/routes.md:31`, `inputs/ui-strings.jsonl:9491`, `inputs/ui-strings.jsonl:9467`, `inputs/ui-strings.jsonl:9462`, `inputs/ui-strings.jsonl:9466`
2. Chờ "Máy đang đọc bộ hồ sơ…" (có thể rời màn, bộ nằm trong danh sách bộ đang dở) — `/projects/:projectId/drawing-sets/:setId?` — `inputs/ui-strings.jsonl:9518`, `inputs/ui-strings.jsonl:9520`
3. Duyệt "Các hình máy tách được": sửa loại hình, chọn tầng hoặc tạo tầng mới, bỏ/dùng lại hình, sửa tên bộ — `/projects/:projectId/drawing-sets/:setId?` — `inputs/ui-strings.jsonl:9512`, `inputs/ui-strings.jsonl:9527`, `inputs/ui-strings.jsonl:9528`, `inputs/ui-strings.jsonl:9530`, `inputs/ui-strings.jsonl:9534`, `inputs/ui-strings.jsonl:9502`
4. Duyệt khối "Ngôi nhà": nhận/sửa cốt và chiều cao từng tầng, sửa thẻ mái, chọn nguồn cho mâu thuẫn, bấm "Đã xem" cho cảnh báo — `/projects/:projectId/drawing-sets/:setId?` — `inputs/ui-strings.jsonl:9544`, `inputs/ui-strings.jsonl:9548`, `inputs/ui-strings.jsonl:9559`, `inputs/ui-strings.jsonl:9560`, `inputs/ui-strings.jsonl:9554`, `inputs/ui-strings.jsonl:9556`
5. Bấm "Xác nhận và dựng", đọc tóm tắt việc máy sẽ làm, xác nhận — `/projects/:projectId/drawing-sets/:setId?` — `inputs/ui-strings.jsonl:9494`, `inputs/ui-strings.jsonl:9505`, `inputs/ui-strings.jsonl:4694`
6. Thấy "Đã xác nhận bộ hồ sơ" với lối "Xem tiến độ xử lý" và "Duyệt tầng" — `/projects/:projectId/drawing-sets/:setId?` — `inputs/ui-strings.jsonl:9523`, `inputs/ui-strings.jsonl:9524`, `inputs/ui-strings.jsonl:9525`, `inputs/ui-strings.jsonl:9526`

### Xem sơ đồ xử lý của hồ sơ — Thành viên dự án; phần chi tiết kỹ thuật chỉ cho vai quản trị

1. Mở "Sơ đồ xử lý" để xem hồ sơ đi nhánh tệp CAD hay nhánh ảnh quét và vì sao — `/projects/:projectId/pipeline/graph` — `inputs/routes.md:41`, `inputs/ui-strings.jsonl:6833`, `inputs/ui-strings.jsonl:6838`
2. Chưa có lượt nào thì màn nói "Chưa có lượt xử lý nào để kể lại" — `/projects/:projectId/pipeline/graph` — `inputs/ui-strings.jsonl:6881`, `inputs/ui-strings.jsonl:6882`

## Luồng D — Duyệt tầng (kiểm tra kết quả nhận diện: quản lý tầng, tường, cửa và nội thất, phòng, kích thước, trục, độ dày tường)

### Quản lý ngăn xếp tầng của dự án — Người có quyền sửa dự án

1. Mở "Duyệt tầng": thấy bảng các tầng (tên, cao độ, chiều cao, tiến độ, điểm luật), lát cắt theo tỷ lệ chiều cao và tóm tắt "N tầng, từ cao độ … đến …, cao tổng … mm". — `/projects/:projectId/floors` — `inputs/routes.md:35`, `inputs/ui-strings.jsonl:7827`, `inputs/ui-strings.jsonl:7896`, `inputs/ui-strings.jsonl:7880`, `inputs/ui-strings.jsonl:8009`, `inputs/ui-strings.jsonl:7975`, `inputs/ui-strings.jsonl:7976`, `inputs/ui-strings.jsonl:7977`, `inputs/ui-strings.jsonl:7978`
2. Xem việc tiếp theo: tầng nào còn thiếu bản vẽ ("X/Y tầng có bản vẽ"), tầng nào thiếu tỷ lệ ("X/Y tầng có tỷ lệ"), rồi tới "Duyệt tường, phòng từng tầng". — `/projects/:projectId/floors` — `inputs/ui-strings.jsonl:7993`, `inputs/ui-strings.jsonl:7994`, `inputs/ui-strings.jsonl:8002`, `inputs/ui-strings.jsonl:8005`, `inputs/ui-strings.jsonl:8006`, `inputs/ui-strings.jsonl:8007`
3. Thêm tầng, đổi tên tầng, sửa chiều cao hoặc cao độ ngay trên dòng; bật/tắt "Tự tính cao độ". — `/projects/:projectId/floors` — `inputs/ui-strings.jsonl:7888`, `inputs/ui-strings.jsonl:7898`, `inputs/ui-strings.jsonl:7895`, `inputs/ui-strings.jsonl:7950`, `inputs/ui-strings.jsonl:7951`, `inputs/ui-strings.jsonl:7952`, `inputs/ui-strings.jsonl:7953`
4. Đổi thứ tự tầng bằng tay nắm kéo hoặc Alt + ↑ ↓. — `/projects/:projectId/floors` — `inputs/ui-strings.jsonl:7897`, `inputs/ui-strings.jsonl:7949`
5. Nhân bản tầng (tuỳ chọn "Sao chép nội thất sang tầng mới"), ẩn/hiện tầng trong mô hình 3D, xoá tầng rồi có thể hoàn tác từ thông báo. — `/projects/:projectId/floors` — `inputs/ui-strings.jsonl:7889`, `inputs/ui-strings.jsonl:7905`, `inputs/ui-strings.jsonl:7900`, `inputs/ui-strings.jsonl:7901`, `inputs/ui-strings.jsonl:7902`, `inputs/ui-strings.jsonl:7947`, `inputs/ui-strings.jsonl:7948`, `inputs/ui-strings.jsonl:8018`
6. Mở "Đề xuất của máy cho cả nhà": so cao độ/chiều cao hiện tại → đề xuất, bấm "Nhận" từng giá trị, hoặc đánh dấu một dòng "Đây là mặt cắt". — `/projects/:projectId/floors` — `inputs/ui-strings.jsonl:7841`, `inputs/ui-strings.jsonl:7842`, `inputs/ui-strings.jsonl:7853`, `inputs/ui-strings.jsonl:7854`, `inputs/ui-strings.jsonl:7861`, `inputs/ui-strings.jsonl:7872`, `inputs/ui-strings.jsonl:8043`, `inputs/ui-strings.jsonl:8048`
7. Khi các bản vẽ là những căn hộ khác nhau, bật "Các tầng là các căn hộ riêng". — `/projects/:projectId/floors` — `inputs/ui-strings.jsonl:7834`, `inputs/ui-strings.jsonl:7835`, `inputs/ui-strings.jsonl:8035`
8. Bấm "Duyệt" ở một dòng tầng để vào các bước duyệt của tầng đó. — `/projects/:projectId/floors` — `inputs/ui-strings.jsonl:7877`, `inputs/ui-strings.jsonl:7879`

### Duyệt một tầng qua bốn bước rồi dựng 3D — Người có quyền sửa dự án

1. Kiểm tỷ lệ: nếu tầng chưa có tỷ lệ đúng, cổng duyệt nhắc "Đặt tỷ lệ trước" trước khi duyệt tiếp. — `/projects/:projectId/floors/:floorId/scale` — `inputs/routes.md:46`, `inputs/ui-strings.jsonl:8803`, `inputs/ui-strings.jsonl:8860`, `inputs/ui-strings.jsonl:8861`
2. Duyệt tường: chọn từng đoạn (phím J tới đoạn cần xem), "Duyệt đoạn này", "Để sau", đổi độ dày, vẽ/tách/nối/xoá đoạn; theo dõi "x/N tường đã duyệt". — `/projects/:projectId/floors/:floorId/layers/walls` — `inputs/routes.md:53`, `inputs/ui-strings.jsonl:8628`, `inputs/ui-strings.jsonl:8581`, `inputs/ui-strings.jsonl:8564`, `inputs/ui-strings.jsonl:8566`, `inputs/ui-strings.jsonl:8567`, `inputs/ui-strings.jsonl:8643`, `inputs/ui-strings.jsonl:8644`, `inputs/ui-strings.jsonl:8645`, `inputs/ui-strings.jsonl:8647`, `inputs/ui-strings.jsonl:8716`
3. Duyệt cửa và nội thất: duyệt từng đối tượng, đổi loại, gắn vào tường gần nhất, nhận/bỏ gợi ý của máy, thêm thủ công; theo dõi "x/y đối tượng đã duyệt". — `/projects/:projectId/floors/:floorId/layers/objects` — `inputs/routes.md:38`, `inputs/ui-strings.jsonl:8127`, `inputs/ui-strings.jsonl:8075`, `inputs/ui-strings.jsonl:8074`, `inputs/ui-strings.jsonl:8080`, `inputs/ui-strings.jsonl:8081`, `inputs/ui-strings.jsonl:8130`, `inputs/ui-strings.jsonl:8187`
4. Duyệt phòng: đặt tên cho từng phòng máy tìm thấy, chuẩn hoá tên, gộp phòng, rồi duyệt; theo dõi "N phòng · sàn …". — `/projects/:projectId/floors/:floorId/layers/rooms` — `inputs/routes.md:43`, `inputs/ui-strings.jsonl:8362`, `inputs/ui-strings.jsonl:8341`, `inputs/ui-strings.jsonl:8325`, `inputs/ui-strings.jsonl:8294`, `inputs/ui-strings.jsonl:8292`, `inputs/ui-strings.jsonl:8371`
5. Khi cả bốn bước xong: màn "Tầng đã duyệt xong" tóm tắt tường, cửa và nội thất, phòng, diện tích sàn và mời "Dựng mô hình 3D"; báo tầng kế còn việc. — `/projects/:projectId/floors/:floorId/layers/rooms` — `inputs/ui-strings.jsonl:8758`, `inputs/ui-strings.jsonl:8754`, `inputs/ui-strings.jsonl:8763`, `inputs/ui-strings.jsonl:8836`, `inputs/ui-strings.jsonl:8838`, `inputs/ui-strings.jsonl:8755`, `inputs/ui-strings.jsonl:8756`, `inputs/ui-strings.jsonl:8764`

### Kiểm tra phụ của một tầng: kích thước, trục và gốc toạ độ, độ dày tường — Người có quyền sửa dự án

1. Kích thước: đối chiếu số máy đọc với ảnh cắt gốc và số đo từ bản vẽ, sửa số sai rồi duyệt từng chuỗi; có chế độ duyệt bàn phím. — `/projects/:projectId/floors/:floorId/layers/dimensions` — `inputs/routes.md:30`, `inputs/ui-strings.jsonl:7817`, `inputs/ui-strings.jsonl:7764`, `inputs/ui-strings.jsonl:7766`, `inputs/ui-strings.jsonl:7771`, `inputs/ui-strings.jsonl:7761`
2. Trục và gốc toạ độ: thêm/sửa/xoá trục ngang và dọc, chọn giao trục neo cho gốc ±0.000, căn tự động các tầng lên tầng gốc. — `/projects/:projectId/floors/:floorId/layers/grids` — `inputs/routes.md:36`, `inputs/ui-strings.jsonl:7620`, `inputs/ui-strings.jsonl:7716`, `inputs/ui-strings.jsonl:7717`, `inputs/ui-strings.jsonl:7644`, `inputs/ui-strings.jsonl:7645`, `inputs/ui-strings.jsonl:7592`, `inputs/ui-strings.jsonl:7698`
3. Độ dày tường: xem phân bố độ dày, tích các nhóm muốn đưa về chuẩn, xem trước rồi đổi một lượt; hoàn tác cả lô một lần. — `/projects/:projectId/floors/:floorId/layers/thickness` — `inputs/routes.md:48`, `inputs/ui-strings.jsonl:8483`, `inputs/ui-strings.jsonl:8485`, `inputs/ui-strings.jsonl:8443`, `inputs/ui-strings.jsonl:8446`, `inputs/ui-strings.jsonl:8447`, `inputs/ui-strings.jsonl:8448`

### Xem kết quả nhận diện với vai người xem — Người xem

1. Mở "Duyệt tầng": chỉ thấy ngăn xếp tầng, mọi thao tác sửa đã ẩn; việc tiếp là "Xem tường, phòng từng tầng". — `/projects/:projectId/floors` — `inputs/ui-strings.jsonl:8013`, `inputs/ui-strings.jsonl:7998`, `inputs/ui-strings.jsonl:7999`, `inputs/ui-strings.jsonl:8000`
2. Mở các lớp tường, cửa và nội thất, phòng, trục, kích thước, độ dày: xem và phóng to bản vẽ được, nhưng không duyệt hay sửa được; mỗi màn nói rõ "Nhờ người có quyền sửa dự án duyệt giúp". — `/projects/:projectId/floors/:floorId/layers/walls` — `inputs/ui-strings.jsonl:8653`, `inputs/ui-strings.jsonl:8540`, `inputs/ui-strings.jsonl:8195`, `inputs/ui-strings.jsonl:8230`, `inputs/ui-strings.jsonl:8425`, `inputs/ui-strings.jsonl:7713`, `inputs/ui-strings.jsonl:7805`, `inputs/ui-strings.jsonl:8530`

## Luồng E — Mô hình 3D và chỉnh sửa

### Mở và xem mô hình 3D của dự án — Thành viên dự án có quyền sửa

1. Từ bước “Mô hình 3D” của dự án, mở màn 3D; màn hiện “Đang mở mô hình 3D…” rồi dựng cảnh — `/projects/:projectId/3d` — `inputs/routes.md:51`, `inputs/ui-strings.jsonl:5086`, `inputs/ui-strings.jsonl:5087`, `inputs/ui-strings.jsonl:5088`, `inputs/ui-strings.jsonl:4`
2. Nếu tầng chưa có tỷ lệ hoặc tỷ lệ chỉ ước lượng, đọc dải cảnh báo tỷ lệ và có thể bấm “Đặt tỷ lệ” — `/projects/:projectId/3d` — `inputs/ui-strings.jsonl:5096`, `inputs/ui-strings.jsonl:5098`, `inputs/ui-strings.jsonl:5099`, `inputs/ui-strings.jsonl:5104`
3. Xoay, phóng to, kéo khung hình; khi dựng xong camera ôm trọn mô hình — `/projects/:projectId/3d` — `inputs/ui-strings.jsonl:5119`, `inputs/ui-strings.jsonl:5129`, `inputs/dev-notes.jsonl:28`
4. Chọn tầng, ẩn/hiện tầng, tìm phòng theo tên hoặc mã, chọn một đối tượng để xem bảng thuộc tính — `/projects/:projectId/3d` — `inputs/ui-strings.jsonl:10466`, `inputs/ui-strings.jsonl:10468`, `inputs/ui-strings.jsonl:10406`, `inputs/ui-strings.jsonl:10490`, `inputs/ui-strings.jsonl:5124`
5. Đổi phong cách, ánh sáng, chất lượng hình qua menu “Xem” — `/projects/:projectId/3d` — `inputs/ui-strings.jsonl:5042`, `inputs/ui-strings.jsonl:5128`
6. Xem tách tầng hoặc mở công cụ đo, đối chiếu bản vẽ từ “Màn 3D khác” — `/projects/:projectId/3d/exploded` — `inputs/routes.md:32`, `inputs/ui-strings.jsonl:10435`, `inputs/ui-strings.jsonl:10436`, `inputs/ui-strings.jsonl:10437`, `inputs/ui-strings.jsonl:5130`
7. Bấm “Sang bước …: Quy chuẩn”; nếu tỷ lệ chưa đặt, hệ thống mời “Đặt tỷ lệ trước khi sang …” — `/projects/:projectId/rules` — `inputs/ui-strings.jsonl:4903`, `inputs/ui-strings.jsonl:4906`, `inputs/ui-strings.jsonl:10311`, `inputs/routes.md:44`

### Sửa mô hình trong 3D với tự động lưu, hoàn tác và lịch sử — Thành viên dự án có quyền sửa

1. Chọn một món đồ/cửa; thẻ thao tác nhanh hiện nguồn (“AI thêm / Bạn thêm / Theo bản vẽ”), “Xoay 90°”, “Đổi hướng mở”, “Xoá”, “Hoàn tác”, kiểu cửa, kích thước (mm) — `/projects/:projectId/3d` — `inputs/ui-strings.jsonl:4939`, `inputs/ui-strings.jsonl:4943`, `inputs/ui-strings.jsonl:4944`, `inputs/ui-strings.jsonl:4945`, `inputs/ui-strings.jsonl:4946`, `inputs/ui-strings.jsonl:4932`, `inputs/ui-strings.jsonl:5079`, `inputs/ui-strings.jsonl:5080`, `inputs/ui-strings.jsonl:5081`
2. Theo dõi chấm trạng thái lưu cạnh nút “Về dự án” (“Đang lưu…”, “Tự động lưu”, “Chưa lưu”, “Mất mạng — chưa gửi được”) — `/projects/:projectId/3d` — `inputs/ui-strings.jsonl:4887`, `inputs/ui-strings.jsonl:4888`, `inputs/ui-strings.jsonl:4889`, `inputs/ui-strings.jsonl:4890`, `inputs/ui-strings.jsonl:5128`
3. Bấm Ctrl+Z / làm lại; nhận thông báo “Đã hoàn tác thay đổi gần nhất” / “Đã làm lại thay đổi vừa hoàn tác” — `/projects/:projectId/3d` — `inputs/ui-strings.jsonl:4066`, `inputs/ui-strings.jsonl:4067`, `inputs/ui-strings.jsonl:10317`, `inputs/ui-strings.jsonl:10319`
4. Mở “Lịch sử thao tác”, lọc theo loại việc/người thực hiện, bấm “Quay lại trạng thái này” — `/projects/:projectId/3d` — `inputs/ui-strings.jsonl:10314`, `inputs/ui-strings.jsonl:9956`, `inputs/ui-strings.jsonl:9957`, `inputs/ui-strings.jsonl:9973`
5. Mở “Thư viện đồ đạc”, tìm/lọc mẫu, kéo mẫu vào cảnh hoặc “Thay thế tất cả” sau khi xem danh sách — `/projects/:projectId/3d` — `inputs/ui-strings.jsonl:10315`, `inputs/ui-strings.jsonl:9926`, `inputs/ui-strings.jsonl:9930`, `inputs/ui-strings.jsonl:9931`
6. Mở chip “lỗi đặt đồ”, bấm một dòng để chọn món đồ rồi kéo để sửa — `/projects/:projectId/3d` — `inputs/ui-strings.jsonl:4986`, `inputs/ui-strings.jsonl:5007`

### Đo đạc trên mô hình 3D — Thành viên dự án (người sửa ghim được phép đo; người xem chỉ đo và đọc số)

1. Mở “Công cụ đo” hoặc nhấn M; chọn chế độ đo (“Điểm đến điểm”, “Vuông góc với bề mặt”, “Chiều cao”, “Diện tích mặt sàn”) — `/projects/:projectId/3d/measure` — `inputs/routes.md:37`, `inputs/ui-strings.jsonl:10092`, `inputs/ui-strings.jsonl:10086`, `inputs/ui-strings.jsonl:10123`, `inputs/ui-strings.jsonl:10124`, `inputs/ui-strings.jsonl:10125`, `inputs/ui-strings.jsonl:10126`
2. Chọn hai điểm (bắt vào “Đỉnh”, “Trung điểm”, “Giao trục”); khi đủ hai điểm, nhấn Enter để ghim hoặc Esc để bỏ — `/projects/:projectId/3d/measure` — `inputs/ui-strings.jsonl:10084`, `inputs/ui-strings.jsonl:10127`, `inputs/ui-strings.jsonl:10128`, `inputs/ui-strings.jsonl:10129`
3. Xem danh sách “Phép đo”, đổi “Đơn vị”, ẩn/hiện hoặc xoá từng phép đo — `/projects/:projectId/3d/measure` — `inputs/ui-strings.jsonl:10069`, `inputs/ui-strings.jsonl:10072`, `inputs/ui-strings.jsonl:10075`, `inputs/ui-strings.jsonl:10077`

### Xem và dùng bảng diện tích phòng — Thành viên dự án có quyền xem bảng diện tích

1. Mở “Diện tích phòng”, chọn tầng hoặc “Toàn nhà”, nhóm “Theo tầng”/“Theo công năng”, sắp xếp — `/projects/:projectId/3d` — `inputs/ui-strings.jsonl:10313`, `inputs/ui-strings.jsonl:10344`, `inputs/ui-strings.jsonl:10345`, `inputs/ui-strings.jsonl:10348`, `inputs/ui-strings.jsonl:10349`, `inputs/ui-strings.jsonl:10350`
2. Đặt tên phòng chưa có tên bằng cách gõ thẳng vào ô tên; bảng tự lưu — `/projects/:projectId/3d` — `inputs/ui-strings.jsonl:10367`
3. Bấm một dòng để “Xem cách tính và khuôn hình vào phòng”; mở bảng toàn trang; “Sao chép bảng” hoặc “Xuất bảng” — `/projects/:projectId/3d` — `inputs/ui-strings.jsonl:10374`, `inputs/ui-strings.jsonl:10346`, `inputs/ui-strings.jsonl:10355`, `inputs/ui-strings.jsonl:10356`

### Sửa hình học tường — Thành viên dự án có quyền sửa, trên màn hình đủ rộng

1. Bấm “Sửa hình học tường”, chọn một tường (hoặc Tab để duyệt qua các tường) — `/projects/:projectId/3d` — `inputs/ui-strings.jsonl:10440`, `inputs/ui-strings.jsonl:10573`
2. Dùng “Di chuyển đỉnh”, “Thêm đỉnh”, “Xoá đỉnh”, “Tách tường”, “Nối tường”, “Đặt lại chiều cao”, hoặc gõ toạ độ trong “Bảng đỉnh” — `/projects/:projectId/3d` — `inputs/ui-strings.jsonl:10546`, `inputs/ui-strings.jsonl:10547`, `inputs/ui-strings.jsonl:10548`, `inputs/ui-strings.jsonl:10549`, `inputs/ui-strings.jsonl:10550`, `inputs/ui-strings.jsonl:10551`, `inputs/ui-strings.jsonl:10555`
3. Khi có khe hở, bấm “Đóng khe hở”; thoát bằng “Thoát chế độ sửa” — `/projects/:projectId/3d` — `inputs/ui-strings.jsonl:10576`, `inputs/ui-strings.jsonl:10577`, `inputs/ui-strings.jsonl:10584`

### Duyệt mái do máy dựng — Thành viên dự án có quyền sửa

1. Bước Xử lý báo mái chưa duyệt và chỉ chỗ duyệt ở màn 3D — `/projects/:projectId/pipeline` — `commit 668f8d7f (AppFront)`
2. Trong 3D chọn mái, thẻ ghi “Mái do máy dựng — cần duyệt”, bấm “Duyệt mái”; thẻ chuyển “Bạn đã duyệt” — `/projects/:projectId/3d` — `inputs/ui-strings.jsonl:4227`, `inputs/ui-strings.jsonl:5023`, `inputs/ui-strings.jsonl:4228`, `commit 17a41caa (AppFront)`

### Nướng ánh sáng — Thành viên dự án có quyền sửa

1. Mở “Nướng ánh sáng — mở bảng nướng” (chỉ có khi máy chủ nướng được), bấm “Nướng ánh sáng” — `/projects/:projectId/3d` — `inputs/ui-strings.jsonl:4915`, `inputs/ui-strings.jsonl:4909`, `commit 5aa9c38a (AppFront)`
2. Theo dõi “Đang chờ nướng…” → “Đang nướng ánh sáng…” → “Đã nướng xong”, rồi “Xem ánh sáng nướng” / “Tắt ánh sáng nướng”; có thể “Nướng lại” — `/projects/:projectId/3d` — `inputs/ui-strings.jsonl:5136`, `inputs/ui-strings.jsonl:5137`, `inputs/ui-strings.jsonl:5138`, `inputs/ui-strings.jsonl:4912`, `inputs/ui-strings.jsonl:4911`, `inputs/ui-strings.jsonl:4910`

### Người xem (chỉ xem) mở mô hình 3D — Thành viên vai người xem

1. Mở màn 3D, thấy nhãn “Chỉ xem” và câu báo không sửa được mô hình 3D — `/projects/:projectId/3d` — `inputs/ui-strings.jsonl:4883`, `inputs/ui-strings.jsonl:4884`, `inputs/ui-strings.jsonl:10426`
2. Đo và đọc số nhưng không ghim được phép đo — `/projects/:projectId/3d/measure` — `inputs/ui-strings.jsonl:10136`, `commit 05e48799 (AppFront)`
3. Xem lịch sử thao tác ở chế độ chỉ xem — `/projects/:projectId/3d` — `inputs/ui-strings.jsonl:9965`, `inputs/ui-strings.jsonl:9966`

## Luồng F — Quy chuẩn, xuất, phiên bản

### Kiểm tra quy chuẩn và xử lý vi phạm — Kỹ sư hoặc Quản trị của dự án

1. Mở bước 5 “Quy chuẩn” của dự án, xem tiêu đề “Kiểm tra quy chuẩn” và các ô tổng: “Luật đã kiểm”, “Luật đạt”, “Luật có gợi ý”, “Luật cảnh báo”, “Luật nghiêm trọng” — `/projects/:projectId/rules` — `inputs/routes.md:44`, `inputs/ui-strings.jsonl:8891`, `inputs/ui-strings.jsonl:8892`, `inputs/ui-strings.jsonl:8930`, `inputs/ui-strings.jsonl:8931`, `inputs/ui-strings.jsonl:8932`, `inputs/ui-strings.jsonl:8933`, `inputs/ui-strings.jsonl:8934`
2. Thu hẹp danh sách bằng “Lọc” theo mức độ, “Nhóm luật”, “Tầng” — `/projects/:projectId/rules` — `inputs/ui-strings.jsonl:8935`, `inputs/ui-strings.jsonl:8937`, `inputs/ui-strings.jsonl:8939`, `inputs/ui-strings.jsonl:8925`
3. Mở một vi phạm để xem tấm “Chi tiết vi phạm”: “Luật”, “Phát hiện”, “Nguyên nhân có thể”, “Lựa chọn xử lý”; đi qua lại bằng “Vi phạm trước” / “Vi phạm kế tiếp” (phím J/K, Esc đóng) — `/projects/:projectId/rules` — `inputs/ui-strings.jsonl:9051`, `inputs/ui-strings.jsonl:9068`, `inputs/ui-strings.jsonl:9069`, `inputs/ui-strings.jsonl:9071`, `inputs/ui-strings.jsonl:9072`, `inputs/ui-strings.jsonl:9041`, `inputs/ui-strings.jsonl:9042`, `inputs/ui-strings.jsonl:9054`, `inputs/ui-strings.jsonl:9056`, `inputs/ui-strings.jsonl:9058`
4. Áp một cách sửa có sẵn (vd. “Thêm cửa đi”, “Nối đầu tường”, “Đặt tên phòng theo công năng”) hoặc “Sửa ở lớp” để sửa tay; hoặc bấm “Xác nhận đã xử lý” — `/projects/:projectId/rules` — `inputs/ui-strings.jsonl:9073`, `inputs/ui-strings.jsonl:9077`, `inputs/ui-strings.jsonl:9110`, `inputs/ui-strings.jsonl:9047`, `inputs/ui-strings.jsonl:2671`
5. Bấm “Kiểm tra lại” và đọc thông báo “Đã kiểm tra lại: …” — `/projects/:projectId/rules` — `inputs/ui-strings.jsonl:8894`, `inputs/ui-strings.jsonl:8948`, `inputs/ui-strings.jsonl:8949`
6. Bấm “Sang Xuất”; nếu còn luật nghiêm trọng thì hộp “Sang Xuất khi còn lỗi nghiêm trọng?” cho chọn “Ở lại sửa” hoặc “Vẫn sang Xuất” — `/projects/:projectId/rules` — `inputs/ui-strings.jsonl:8886`, `inputs/ui-strings.jsonl:8903`, `inputs/ui-strings.jsonl:8904`, `inputs/ui-strings.jsonl:8905`, `inputs/ui-strings.jsonl:8906`

### Cài đặt bộ luật của dự án — Quản trị của dự án

1. Từ màn kiểm tra bấm “Cài đặt bộ luật” để vào “Chọn luật áp dụng” — `/projects/:projectId/rules/settings` — `inputs/routes.md:45`, `inputs/ui-strings.jsonl:8893`, `inputs/ui-strings.jsonl:8962`
2. Chọn một “Bộ luật sẵn” theo loại công trình (“Bấm để áp, hoàn tác được”), thấy số “luật sẽ đổi” — `/projects/:projectId/rules/settings` — `inputs/ui-strings.jsonl:8979`, `inputs/ui-strings.jsonl:8981`, `inputs/ui-strings.jsonl:8978`, `inputs/ui-strings.jsonl:514`, `inputs/ui-strings.jsonl:516`, `inputs/ui-strings.jsonl:518`
3. Bật/tắt từng luật hoặc cả nhóm, đổi mức độ của luật, chỉnh “Ngưỡng chung” và ngưỡng của luật — `/projects/:projectId/rules/settings` — `inputs/ui-strings.jsonl:8990`, `inputs/ui-strings.jsonl:8972`, `inputs/ui-strings.jsonl:8989`, `inputs/ui-strings.jsonl:8973`, `inputs/ui-strings.jsonl:9034`
4. Theo dõi trạng thái lưu (“Đang lưu…”), “Khôi phục mặc định” nếu cần, rồi “← Về kết quả kiểm tra” — `/projects/:projectId/rules/settings` — `inputs/ui-strings.jsonl:9013`, `inputs/ui-strings.jsonl:8971`, `inputs/ui-strings.jsonl:9038`, `inputs/ui-strings.jsonl:8960`

### Xuất mô hình và tải tệp — Kỹ sư hoặc Quản trị của dự án

1. Mở bước 6 “Xuất mô hình”, chọn định dạng: .glb, PDF, ảnh mặt bằng .png hoặc dữ liệu dự án .json — `/projects/:projectId/export` — `inputs/routes.md:33`, `inputs/ui-strings.jsonl:6094`, `inputs/ui-strings.jsonl:6095`, `inputs/ui-strings.jsonl:6107`, `inputs/ui-strings.jsonl:6208`, `inputs/ui-strings.jsonl:6209`, `inputs/ui-strings.jsonl:6210`, `inputs/ui-strings.jsonl:6211`
2. Đặt “Phạm vi và tuỳ chọn”: chọn tầng, “Mức độ chi tiết”, “Gồm đồ nội thất”, “Gồm danh sách vi phạm”… — `/projects/:projectId/export` — `inputs/ui-strings.jsonl:6140`, `inputs/ui-strings.jsonl:6127`, `inputs/ui-strings.jsonl:6129`, `inputs/ui-strings.jsonl:6131`, `inputs/ui-strings.jsonl:6135`
3. Đọc khối “Kiểm tra trước khi xuất” (tầng chưa duyệt, tỷ lệ tạm, số luật còn lại), bấm “Sửa” để quay về chỗ cần sửa nếu muốn — `/projects/:projectId/export` — `inputs/ui-strings.jsonl:6145`, `inputs/ui-strings.jsonl:6175`, `inputs/ui-strings.jsonl:6184`, `inputs/ui-strings.jsonl:6189`, `inputs/ui-strings.jsonl:6147`
4. Bấm “Xuất”; nếu còn tầng chưa duyệt thì hộp hỏi “… Vẫn xuất?” với “Duyệt trước” / “Vẫn xuất” — `/projects/:projectId/export` — `inputs/ui-strings.jsonl:6111`, `inputs/ui-strings.jsonl:6225`, `inputs/ui-strings.jsonl:6109`, `inputs/ui-strings.jsonl:6110`
5. Thấy thông báo “Đã xuất <tên tệp>”, tệp nằm trong bảng “Tệp đã xuất” (Tệp, Thời điểm, Dung lượng) và có thể “Tải về lại” — `/projects/:projectId/export` — `inputs/ui-strings.jsonl:6093`, `inputs/ui-strings.jsonl:6078`, `inputs/ui-strings.jsonl:6080`, `inputs/ui-strings.jsonl:6081`, `inputs/ui-strings.jsonl:6082`, `inputs/ui-strings.jsonl:6083`, `inputs/ui-strings.jsonl:2798`

### Xem trước dữ liệu không gian (.json) — Người có quyền xem dữ liệu dự án

1. Từ màn Xuất bấm “Xem trước nội dung” để mở “Xem trước dữ liệu xuất (.json)” — `/projects/:projectId/export` — `inputs/ui-strings.jsonl:6119`, `inputs/ui-strings.jsonl:6297`
2. Duyệt “Cấu trúc dự án” dạng “Cây” hoặc “JSON và xem trước”, tìm “Tìm theo khoá hoặc giá trị”, nhảy “Kết quả trước”/“Kết quả sau” — `/projects/:projectId/export` — `inputs/ui-strings.jsonl:6308`, `inputs/ui-strings.jsonl:6295`, `inputs/ui-strings.jsonl:6296`, `inputs/ui-strings.jsonl:6312`, `inputs/ui-strings.jsonl:6314`, `inputs/ui-strings.jsonl:6315`
3. “Sao chép nhánh đang chọn”, “Tải xuống .json”, hoặc “← Về Xuất” — `/projects/:projectId/export` — `inputs/ui-strings.jsonl:6304`, `inputs/ui-strings.jsonl:6307`, `inputs/ui-strings.jsonl:6306`

### So sánh, gắn nhãn và phục hồi phiên bản của một tầng — Thành viên dự án có quyền sửa lớp của tầng (xem); Người xem chỉ đọc

1. Mở “Lịch sử phiên bản”, chọn “Tầng”, xem “Danh sách phiên bản” và dòng tóm tắt “N phiên bản, mới nhất lúc … do … tạo.” — `/projects/:projectId/versions` — `inputs/routes.md:50`, `inputs/ui-strings.jsonl:6361`, `inputs/ui-strings.jsonl:6424`, `inputs/ui-strings.jsonl:6400`, `inputs/ui-strings.jsonl:6365`
2. Chọn “Phiên bản gốc” và “Phiên bản đối chiếu”, xem các thẻ “Thay đổi”, JSON, “Trực quan” (mặt bằng 2D / khối 3D) — `/projects/:projectId/versions` — `inputs/ui-strings.jsonl:6336`, `inputs/ui-strings.jsonl:6337`, `inputs/ui-strings.jsonl:2894`, `inputs/ui-strings.jsonl:2895`, `inputs/ui-strings.jsonl:2896`, `inputs/ui-strings.jsonl:6342`, `inputs/ui-strings.jsonl:6343`
3. “Gắn nhãn” cho phiên bản (để trống là gỡ nhãn) — `/projects/:projectId/versions` — `inputs/ui-strings.jsonl:6391`, `inputs/ui-strings.jsonl:6393`, `inputs/ui-strings.jsonl:6395`, `inputs/ui-strings.jsonl:6423`, `inputs/ui-strings.jsonl:6422`
4. Xem “So với hiện tại: thêm …, xoá …, sửa … đối tượng.”, bấm “Phục hồi về …”, xác nhận “Phục hồi phiên bản … của …?” — `/projects/:projectId/versions` — `inputs/ui-strings.jsonl:6386`, `inputs/ui-strings.jsonl:6384`, `inputs/ui-strings.jsonl:6545`, `inputs/ui-strings.jsonl:6546`, `inputs/ui-strings.jsonl:6547`
5. Thấy “Đã phục hồi phiên bản … của …; hoàn tác được trong …”, có thể hoàn tác (“Đã hoàn tác lượt phục hồi”) — `/projects/:projectId/versions` — `inputs/ui-strings.jsonl:6420`, `inputs/ui-strings.jsonl:6485`, `inputs/ui-strings.jsonl:6418`
6. Hoặc “Xuất phiên bản này” — `/projects/:projectId/versions` — `inputs/ui-strings.jsonl:6381`, `inputs/ui-strings.jsonl:6382`

## Luồng B — Lưu và cộng tác khi chỉnh sửa
