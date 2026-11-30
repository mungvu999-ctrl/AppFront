# 03 — Hành trình người dùng

Dựng từ `routes.md` và chữ trên giao diện. URL lấy nguyên văn từ `inputs/routes.md`.

## Luồng A — Truy cập, tài khoản, vai trò, quản trị người dùng

### Đăng nhập và quay lại đúng trang đang xem — Người dùng đã có tài khoản

1. Khách lần đầu mở trang chủ được đưa tới trang giới thiệu; mở một đường dẫn sâu khi chưa đăng nhập thì được đưa tới trang đăng nhập kèm câu “Hãy đăng nhập để tiếp tục.” — `/welcome` — `commit 2e46ff97 (AppFront)`, `inputs/ui-strings.jsonl:781`, `inputs/routes.md:55`
2. Nhập “Thư điện tử”, “Mật khẩu”; ô “Ghi nhớ máy này” mặc định bật — `/login` — `inputs/routes.md:23`, `inputs/ui-strings.jsonl:712`, `inputs/ui-strings.jsonl:713`, `inputs/ui-strings.jsonl:716`, `commit 2e46ff97 (AppFront)`
3. Bấm “Đăng nhập”; nếu sai thấy “Sai thư điện tử hoặc mật khẩu” và nội dung đã nhập vẫn còn — `/login` — `inputs/ui-strings.jsonl:724`, `inputs/ui-strings.jsonl:743`, `inputs/ui-strings.jsonl:744`
4. Đăng nhập thành công: “Đã đăng nhập. Đang mở lại trang bạn đang xem.” rồi về đúng trang đã mở trước đó — `/login` — `inputs/ui-strings.jsonl:785`, `inputs/ui-strings.jsonl:5937`
5. Người chưa có tài khoản được chỉ dẫn chờ thư mời của quản trị viên, không có nút tự đăng ký — `/login` — `inputs/ui-strings.jsonl:5942`

### Quên và đặt lại mật khẩu — Người dùng quên mật khẩu

1. Bấm “Quên mật khẩu” ở trang đăng nhập — `/login/forgot` — `inputs/routes.md:20`, `inputs/ui-strings.jsonl:729`, `inputs/ui-strings.jsonl:755`
2. Nhập thư điện tử, bấm “Gửi thư đặt lại mật khẩu”; luôn thấy “Nếu địa chỉ này có tài khoản, thư đặt lại mật khẩu sẽ tới trong vài phút.” — `/login/forgot` — `inputs/ui-strings.jsonl:756`, `inputs/ui-strings.jsonl:722`, `inputs/ui-strings.jsonl:757`
3. Nhận thư “Yêu cầu đặt lại mật khẩu …” có liên kết và hạn dùng tính theo giờ Việt Nam — `inputs/ui-strings.jsonl:10613`, `inputs/ui-strings.jsonl:10615`, `inputs/ui-strings.jsonl:10620`, `inputs/ui-strings.jsonl:10605`
4. Mở liên kết, nhập “Mật khẩu mới” và “Nhập lại mật khẩu”, bấm “Đổi mật khẩu” — `/login/reset-password` — `inputs/routes.md:28`, `inputs/ui-strings.jsonl:771`, `inputs/ui-strings.jsonl:772`, `inputs/ui-strings.jsonl:715`, `inputs/ui-strings.jsonl:711`, `inputs/ui-strings.jsonl:723`
5. Thấy “Đã đổi mật khẩu. Đang chuyển tới trang đăng nhập.” rồi đăng nhập bằng mật khẩu mới — `/login` — `inputs/ui-strings.jsonl:777`, `inputs/ui-strings.jsonl:779`

### Nhận lời mời và tạo tài khoản — Người được mời

1. Nhận thư “Lời mời tham gia …” nêu người mời và vai được giao — `inputs/ui-strings.jsonl:10609`, `inputs/ui-strings.jsonl:10617`, `inputs/ui-strings.jsonl:10619`, `inputs/ui-strings.jsonl:10610`
2. Mở liên kết: thấy “Đang kiểm tra lời mời…” rồi phần xem trước gồm “Tài khoản”, “Vai”, “Người mời”, “Hết hạn” — `/login/invitation` — `inputs/routes.md:21`, `inputs/ui-strings.jsonl:5960`, `inputs/ui-strings.jsonl:5961`, `inputs/ui-strings.jsonl:5962`, `inputs/ui-strings.jsonl:5963`, `inputs/ui-strings.jsonl:5964`
3. Nhập “Họ và tên” và mật khẩu, bấm “Nhận lời mời” — `/login/invitation` — `inputs/ui-strings.jsonl:762`, `inputs/ui-strings.jsonl:714`, `inputs/ui-strings.jsonl:717`
4. Thấy “Đã tạo tài khoản. Chào mừng bạn!” và được đưa vào ứng dụng — `/` — `inputs/ui-strings.jsonl:5965`, `inputs/ui-strings.jsonl:770`

### Mời và quản lý người dùng toàn hệ thống — Quản trị viên

1. Vào Quản trị › Người dùng — `/admin/users` — `inputs/routes.md:12`, `inputs/ui-strings.jsonl:134`, `inputs/ui-strings.jsonl:5749`
2. Bấm “Mời người dùng”, nhập một hoặc nhiều thư điện tử (ngăn bằng dấu phẩy hoặc xuống dòng), chọn “Vai cho lời mời” (mặc định Kỹ sư), bấm “Gửi lời mời” — `/admin/users` — `inputs/ui-strings.jsonl:5755`, `inputs/ui-strings.jsonl:5820`, `inputs/ui-strings.jsonl:5805`, `inputs/ui-strings.jsonl:5807`, `commit 9f725b12 (AppFront)`
3. Thấy “Đã gửi lời mời”; hàng mới ở trạng thái “Chờ chấp nhận” được tô nền, nhãn “Vừa mời” — `/admin/users` — `inputs/ui-strings.jsonl:5835`, `inputs/ui-strings.jsonl:5880`, `inputs/ui-strings.jsonl:5795`, `commit 690556f4 (AppFront)`
4. Hàng có “Lời mời đã hết hạn” thì bấm “Gửi lại” — `/admin/users` — `inputs/ui-strings.jsonl:5793`, `inputs/ui-strings.jsonl:5794`, `inputs/ui-strings.jsonl:5839`
5. Đổi vai một người qua ô vai, xác nhận sau khi đọc những việc vai mới không còn làm được — `/admin/users` — `inputs/ui-strings.jsonl:5743`, `inputs/ui-strings.jsonl:5746`, `inputs/ui-strings.jsonl:5830`, `inputs/ui-strings.jsonl:5828`
6. “Vô hiệu hoá” / “Bật lại” tài khoản; “Xoá hẳn” sau khi gõ đúng địa chỉ thư của người đó — `/admin/users` — `inputs/ui-strings.jsonl:5796`, `inputs/ui-strings.jsonl:5797`, `inputs/ui-strings.jsonl:5826`, `inputs/ui-strings.jsonl:5780`

### Thêm, gỡ thành viên dự án và đặt quyền — Người sửa được cài đặt dự án (Quản trị viên / Kỹ sư thành viên dự án)

1. Mở Cài đặt dự án, mục “Thành viên” (có lối tắt “Thành viên” ở đầu trang dự án) — `/projects/:projectId/settings` — `inputs/routes.md:47`, `inputs/ui-strings.jsonl:863`, `inputs/ui-strings.jsonl:159`, `commit 583f61fe (AppFront)`
2. Nhập “Email người cần thêm”, chọn “Quyền trong dự án”, bấm “Thêm thành viên” — `/projects/:projectId/settings` — `inputs/ui-strings.jsonl:7406`, `inputs/ui-strings.jsonl:7407`, `inputs/ui-strings.jsonl:7408`
3. Thấy “Đã thêm … vào dự án.” kèm Hoàn tác — `/projects/:projectId/settings` — `inputs/ui-strings.jsonl:7527`, `inputs/ui-strings.jsonl:891`
4. Bấm “Gỡ”, xác nhận “Gỡ … khỏi dự án?”, thấy “Đã gỡ … khỏi dự án.” — `/projects/:projectId/settings` — `inputs/ui-strings.jsonl:7532`, `inputs/ui-strings.jsonl:7535`, `inputs/ui-strings.jsonl:7529`

### Hết phiên giữa chừng và đăng nhập lại — Người dùng đang làm việc

1. Phiên hết hạn: thấy “Phiên đăng nhập đã kết thúc. Hãy đăng nhập lại.” — `/login` — `inputs/ui-strings.jsonl:780`, `inputs/ui-strings.jsonl:661`
2. Nếu còn thay đổi chưa gửi: thấy “Đăng nhập lại để lưu … thay đổi chờ đồng bộ.” và nút “Đăng nhập lại” — `inputs/ui-strings.jsonl:3498`, `inputs/ui-strings.jsonl:3499`, `inputs/ui-strings.jsonl:3505`
3. Đăng nhập xong được đưa lại đúng trang vừa mở — `/login` — `inputs/ui-strings.jsonl:9412`, `inputs/ui-strings.jsonl:785`

### Gặp trang không có quyền hoặc không tồn tại — Người dùng đã đăng nhập

1. Mở đường dẫn bị giới hạn: thấy “Bạn chưa có quyền truy cập”, lý do và địa chỉ thư đang đăng nhập — `/khong-co-quyen` — `inputs/routes.md:7`, `inputs/ui-strings.jsonl:9172`, `inputs/ui-strings.jsonl:9173`, `inputs/ui-strings.jsonl:9175`
2. Chọn “Đăng nhập bằng tài khoản khác”, “Về danh sách dự án” hoặc “Yêu cầu quyền truy cập” kèm lý do không bắt buộc — `/khong-co-quyen` — `inputs/ui-strings.jsonl:9177`, `inputs/ui-strings.jsonl:9178`, `inputs/ui-strings.jsonl:3320`, `inputs/ui-strings.jsonl:9162`
3. Mở đường dẫn không tồn tại: thấy “Không tìm thấy trang này” và danh sách “Có thể bạn đang tìm” — `*` — `inputs/routes.md:25`, `inputs/ui-strings.jsonl:9408`, `inputs/ui-strings.jsonl:9411`, `inputs/ui-strings.jsonl:9403`

### Quản lý tài khoản cá nhân — Người dùng đã đăng nhập

1. Mở “Tài khoản của bạn” từ đầu trang — `/tai-khoan` — `inputs/routes.md:8`, `inputs/ui-strings.jsonl:160`, `inputs/ui-strings.jsonl:5295`
2. Sửa “Hồ sơ” (họ tên, chức danh, điện thoại, ngôn ngữ, ảnh) — tự lưu khi sửa — `/tai-khoan` — `inputs/ui-strings.jsonl:5296`, `inputs/ui-strings.jsonl:5366`, `inputs/ui-strings.jsonl:5368`, `inputs/ui-strings.jsonl:5372`, `inputs/ui-strings.jsonl:5374`, `inputs/ui-strings.jsonl:5424`
3. Đổi “Giao diện” (chủ đề, nền tối 3D, giảm chuyển động, lưới 100 mm, mật độ) — áp dụng ngay cho mọi màn — `/tai-khoan` — `inputs/ui-strings.jsonl:5302`, `inputs/ui-strings.jsonl:5319`, `inputs/ui-strings.jsonl:5324`, `inputs/ui-strings.jsonl:5330`
4. Đổi mật khẩu bằng ba ô và nút “Đổi mật khẩu” riêng — `/tai-khoan` — `inputs/ui-strings.jsonl:5300`, `inputs/ui-strings.jsonl:5359`, `inputs/ui-strings.jsonl:5360`, `inputs/ui-strings.jsonl:5361`, `inputs/ui-strings.jsonl:5364`
5. Đăng xuất từ đầu trang, xác nhận “Đăng xuất?” — `inputs/ui-strings.jsonl:161`, `inputs/ui-strings.jsonl:139`, `inputs/ui-strings.jsonl:140`, `inputs/ui-strings.jsonl:142`

### Xem và xử lý thông báo — Người dùng đã đăng nhập

1. Mở “Thông báo”, lọc theo “Tất cả”, “Nhắc đến tôi”, “Chưa đọc” — `/thong-bao` — `inputs/routes.md:26`, `inputs/ui-strings.jsonl:9444`, `inputs/ui-strings.jsonl:9445`, `inputs/ui-strings.jsonl:9446`
2. “Đánh dấu đã đọc” từng dòng hoặc “Đánh dấu đã đọc hết” — `/thong-bao` — `inputs/ui-strings.jsonl:9437`, `inputs/ui-strings.jsonl:9415`, `inputs/ui-strings.jsonl:9453`, `inputs/ui-strings.jsonl:9454`
3. Bấm “Chấp nhận” trên thông báo được mời vào dự án — `/thong-bao` — `inputs/ui-strings.jsonl:9442`, `inputs/ui-strings.jsonl:9456`
4. Bấm “Mở cài đặt thông báo” để tới thẻ Thông báo của trang tài khoản — `/tai-khoan` — `inputs/ui-strings.jsonl:9420`, `inputs/dev-notes.jsonl:684`

## Luồng B — Dự án, giới thiệu sản phẩm, chia sẻ, cộng tác

### Khách lần đầu tìm hiểu sản phẩm qua trang giới thiệu — Khách chưa đăng nhập

1. Mở trang chủ trên máy chưa từng đăng nhập thì được đưa sang trang giới thiệu — `/welcome` — `commit 2e46ff97 (AppFront)`, `inputs/routes.md:55`
2. Xem sáu bước của sản phẩm: "Tải lên" → "Nhận diện" → "Chỉnh sửa" → "Dựng 3D" → "Kiểm tra tự động" → "Xuất" — `/welcome` — `inputs/ui-strings.jsonl:6564`, `inputs/ui-strings.jsonl:6580`, `inputs/ui-strings.jsonl:6582`, `inputs/ui-strings.jsonl:6584`, `inputs/ui-strings.jsonl:6586`, `inputs/ui-strings.jsonl:6588`, `inputs/ui-strings.jsonl:6590`
3. Thấy ghi chú "Dữ liệu trên trang là minh hoạ." — `/welcome` — `inputs/ui-strings.jsonl:6622`
4. Bấm "Bắt đầu dự án" / "Đăng nhập để tạo dự án" để sang đăng nhập — `/login` — `inputs/ui-strings.jsonl:6570`, `inputs/ui-strings.jsonl:6623`, `inputs/routes.md:23`

### Người dùng mới làm quen qua màn chào ba bước — Kỹ sư / Quản trị viên mới đăng nhập

1. Thấy lời chào "Chào …, bắt đầu trong ba bước" và giới thiệu ứng dụng — `/onboarding` — `inputs/routes.md:27`, `inputs/ui-strings.jsonl:6646`, `inputs/ui-strings.jsonl:6647`, `inputs/ui-strings.jsonl:6649`
2. Bước 1 "Tạo dự án": khai báo tên công trình và danh sách tầng — `/onboarding` — `inputs/ui-strings.jsonl:6650`, `inputs/ui-strings.jsonl:6651`
3. Bước 2 "Tải bản vẽ theo từng tầng" bị khoá với lý do "Cần tạo dự án trước." cho tới khi có dự án — `/onboarding` — `inputs/ui-strings.jsonl:6653`, `inputs/ui-strings.jsonl:6656`
4. Bước 3 "Duyệt kết quả và dựng 3D" bị khoá với lý do "Cần tải bản vẽ trước." — `/onboarding` — `inputs/ui-strings.jsonl:6657`, `inputs/ui-strings.jsonl:6660`
5. Bấm "Bỏ qua" hoặc "Vào danh sách dự án" để tới danh sách dự án — `/` — `inputs/ui-strings.jsonl:6664`, `inputs/ui-strings.jsonl:6665`, `inputs/ui-strings.jsonl:6666`

### Tạo dự án mới qua trình hướng dẫn ba bước — Kỹ sư / Quản trị viên

1. Ở danh sách "Dự án của tôi" bấm "Tạo dự án" — `/` — `inputs/routes.md:14`, `inputs/ui-strings.jsonl:5966`, `inputs/ui-strings.jsonl:5968`
2. Bước 1 "Thông tin công trình": nhập "Tên dự án", "Mã dự án" (tự tạo từ tên, sửa được), "Loại công trình", địa chỉ/ghi chú không bắt buộc — `/` — `inputs/ui-strings.jsonl:7328`, `inputs/ui-strings.jsonl:7298`, `inputs/ui-strings.jsonl:7300`, `inputs/ui-strings.jsonl:7301`, `inputs/ui-strings.jsonl:7302`, `inputs/ui-strings.jsonl:7304`
3. Bước 2 "Tầng": khai báo tầng, chiều cao sàn–sàn, có thể thêm tầng hầm và "Áp cho mọi tầng" — `/` — `inputs/ui-strings.jsonl:7286`, `inputs/ui-strings.jsonl:7287`, `inputs/ui-strings.jsonl:7280`, `inputs/ui-strings.jsonl:7297`
4. Bước 3 "Xem lại": kiểm tra lần cuối rồi bấm "Tạo dự án" — `/` — `inputs/ui-strings.jsonl:7330`, `inputs/ui-strings.jsonl:7355`, `inputs/ui-strings.jsonl:7356`
5. Nhận thông báo "Đã tạo dự án …" và được đưa thẳng tới màn tải bản vẽ của dự án — `/projects/:projectId/upload` — `inputs/ui-strings.jsonl:7400`, `commit 787f6369 (AppFront)`, `inputs/routes.md:49`

### Đi qua các bước của một dự án — Kỹ sư / Quản trị viên

1. "Tải bản vẽ" — `/projects/:projectId/upload` — `inputs/ui-strings.jsonl:5174`, `inputs/routes.md:49`
2. "Xử lý" (chờ AI đọc bản vẽ) — `/projects/:projectId/pipeline` — `inputs/ui-strings.jsonl:5175`, `inputs/routes.md:40`, `inputs/ui-strings.jsonl:147`
3. "Duyệt tầng" (tường, cửa và nội thất, phòng, kích thước, trục, độ dày tường) — `/projects/:projectId/floors` — `inputs/ui-strings.jsonl:5176`, `inputs/routes.md:35`
4. "Mô hình 3D" — `/projects/:projectId/3d` — `inputs/ui-strings.jsonl:5177`, `inputs/routes.md:51`
5. "Quy chuẩn" — `/projects/:projectId/rules` — `inputs/ui-strings.jsonl:5178`, `inputs/routes.md:44`
6. "Xuất" (và xem "Dữ liệu dự án" chỉ đọc, tải .json) — `/projects/:projectId/export` — `inputs/ui-strings.jsonl:5179`, `inputs/routes.md:33`, `inputs/routes.md:29`, `inputs/ui-strings.jsonl:6307`

### Quản lý cài đặt và thành viên dự án — Quản trị viên dự án

1. Mở "Cài đặt dự án" (từ menu dự án hoặc liên kết "Thành viên" ở thanh trên) — `/projects/:projectId/settings` — `inputs/routes.md:47`, `inputs/ui-strings.jsonl:7454`, `inputs/ui-strings.jsonl:159`
2. Sửa thông tin ở thẻ Chung / "Đơn vị đo"; màn "Tự lưu khi bạn sửa" — `/projects/:projectId/settings` — `inputs/ui-strings.jsonl:7562`, `inputs/ui-strings.jsonl:7457`, `inputs/ui-strings.jsonl:7574`
3. Ở thẻ "Thành viên": nhập "Email người cần thêm", chọn "Quyền trong dự án", bấm "Thêm thành viên"; gỡ hoặc đổi vai thành viên — `/projects/:projectId/settings` — `inputs/ui-strings.jsonl:7406`, `inputs/ui-strings.jsonl:7407`, `inputs/ui-strings.jsonl:7408`, `inputs/ui-strings.jsonl:7441`, `inputs/ui-strings.jsonl:7425`
4. Ở "Vùng nguy hiểm": "Xoá mọi tầng" hoặc "Xoá dự án" sau khi gõ lại tên dự án — `/projects/:projectId/settings` — `inputs/ui-strings.jsonl:7564`, `inputs/ui-strings.jsonl:7569`, `inputs/ui-strings.jsonl:7570`, `inputs/ui-strings.jsonl:7462`

### Chia sẻ dự án bằng liên kết chỉ xem — Kỹ sư / Quản trị viên (người chia sẻ); người nhận không cần đăng nhập

1. Mở hộp "Chia sẻ dự án" từ menu thẻ dự án hoặc màn Xuất — `/` — `inputs/ui-strings.jsonl:6030`, `inputs/ui-strings.jsonl:6238`, `commit 443afdeb (AppFront)`
2. Chọn "Hạn dùng" (Một / Bảy / Ba mươi / Chín mươi ngày) rồi bấm "Tạo liên kết" — `/` — `inputs/ui-strings.jsonl:6251`, `inputs/ui-strings.jsonl:637`, `inputs/ui-strings.jsonl:640`, `inputs/ui-strings.jsonl:6252`
3. Bấm "Sao chép liên kết" và gửi cho người nhận — `/` — `inputs/ui-strings.jsonl:6246`, `inputs/ui-strings.jsonl:645`
4. Người nhận mở liên kết, xem "Mặt bằng 2D" hoặc "Mô hình 3D" chỉ đọc, chọn tầng — `/share/:token` — `inputs/routes.md:34`, `inputs/ui-strings.jsonl:9121`, `inputs/ui-strings.jsonl:9122`, `inputs/ui-strings.jsonl:9125`, `inputs/ui-strings.jsonl:9127`
5. Người chia sẻ bấm "Thu hồi", xác nhận; người nhận mở lại thấy "Liên kết không còn hiệu lực" — `/share/:token` — `inputs/ui-strings.jsonl:6239`, `inputs/ui-strings.jsonl:6242`, `inputs/ui-strings.jsonl:9142`, `inputs/ui-strings.jsonl:9143`

### Xem mô hình trên điện thoại ở công trường — Thành viên dự án dùng điện thoại

1. Mở "Xem mô hình 3D trên điện thoại" — `/m/du-an/:projectId` — `inputs/routes.md:24`, `inputs/ui-strings.jsonl:9329`
2. Dùng thanh dưới: "Tầng", "Chế độ xem", "Đo", "Thông tin" — `/m/du-an/:projectId` — `inputs/ui-strings.jsonl:9331`, `inputs/ui-strings.jsonl:9332`, `inputs/ui-strings.jsonl:9333`, `inputs/ui-strings.jsonl:9334`
3. Muốn sửa thì bấm "Gửi liên kết sang máy tính" — `/m/du-an/:projectId` — `inputs/ui-strings.jsonl:9345`, `inputs/ui-strings.jsonl:9346`, `inputs/ui-strings.jsonl:9378`
4. Bấm "Chia sẻ dự án" để tạo liên kết chỉ xem, liên kết được chép vào bộ nhớ tạm — `/m/du-an/:projectId` — `inputs/ui-strings.jsonl:9330`, `inputs/ui-strings.jsonl:9375`, `inputs/ui-strings.jsonl:9376`

### Nhiều người cùng làm trên một dự án — Hai thành viên có quyền sửa

1. Xem "Ai đang xem" / "Chỉ mình bạn đang xem" — `/projects/:projectId/3d` — `inputs/ui-strings.jsonl:9188`, `inputs/ui-strings.jsonl:9194`
2. Gặp đối tượng "đang bị người khác giữ" thì bấm "Yêu cầu quyền chỉnh sửa" — `/projects/:projectId/3d` — `inputs/ui-strings.jsonl:9235`, `inputs/ui-strings.jsonl:9237`
3. Gặp "Xung đột: hai người cùng sửa một chỗ" thì chọn "Giữ bản của tôi", "Lấy bản của họ", "Nhập thủ công" hoặc "Hoãn lại" — `/projects/:projectId/3d` — `inputs/ui-strings.jsonl:9216`, `inputs/ui-strings.jsonl:9220`, `inputs/ui-strings.jsonl:9221`, `inputs/ui-strings.jsonl:9222`, `inputs/ui-strings.jsonl:9223`
4. Khi tầng vừa được sửa ở nơi khác thì được báo và tải lại bản mới nhất — `/projects/:projectId/floors` — `inputs/ui-strings.jsonl:3516`, `inputs/ui-strings.jsonl:626`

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

## Luồng F — Quy chuẩn, xuất, phiên bản, quản trị mô hình AI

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

### Chọn mô hình AI đang dùng cho chuỗi xử lý — Quản trị viên hệ thống

1. Vào Quản trị › “Mô hình AI” (“Chọn mô hình AI đang dùng”), chọn “Loại mô hình”: “Tách lớp tường”, “Nhận diện cửa và đồ đạc”, “Đọc kích thước” — `/admin/training/models` — `inputs/routes.md:11`, `inputs/ui-strings.jsonl:5499`, `inputs/ui-strings.jsonl:5500`, `inputs/ui-strings.jsonl:5539`, `inputs/ui-strings.jsonl:5540`, `inputs/ui-strings.jsonl:5541`
2. Xem thẻ “Đang dùng” và bảng phiên bản (Nhãn, Định dạng, Đánh giá, Số đo, Nguồn, Ngày tạo); mở “Chi tiết phiên bản” — `/admin/training/models` — `inputs/ui-strings.jsonl:5501`, `inputs/ui-strings.jsonl:5524`, `inputs/ui-strings.jsonl:5525`, `inputs/ui-strings.jsonl:5526`, `inputs/ui-strings.jsonl:5527`, `inputs/ui-strings.jsonl:5528`, `inputs/ui-strings.jsonl:5529`, `inputs/ui-strings.jsonl:5518`
3. Bấm “Kích hoạt”, đọc hộp xác nhận “Kích hoạt … cho …?” rồi đồng ý; thấy “Đã kích hoạt … cho …” kèm “Hoàn tác lượt đổi model” — `/admin/training/models` — `inputs/ui-strings.jsonl:5522`, `inputs/ui-strings.jsonl:5586`, `inputs/ui-strings.jsonl:5574`, `inputs/ui-strings.jsonl:5589`, `inputs/ui-strings.jsonl:5583`
4. Khi mô hình đang dùng hỏng: “Tắt AI, dùng thuật toán cũ” → xác nhận → “Đã quay về đường cổ điển cho …” — `/admin/training/models` — `inputs/ui-strings.jsonl:5503`, `inputs/ui-strings.jsonl:5505`, `inputs/ui-strings.jsonl:5506`, `inputs/ui-strings.jsonl:5587`, `inputs/ui-strings.jsonl:5588`

### Tạo và theo dõi lượt huấn luyện — Quản trị viên hệ thống

1. Vào “Huấn luyện” (“Theo dõi huấn luyện”), tab “Lượt huấn luyện” / “Bộ dữ liệu” — `/admin/training/jobs` — `inputs/routes.md:10`, `inputs/ui-strings.jsonl:5643`, `inputs/ui-strings.jsonl:5645`, `inputs/ui-strings.jsonl:5646`
2. Bấm “Tạo lượt huấn luyện”, chọn Loại mô hình, Bộ dữ liệu, Phiên bản, Model nền, Số vòng; bấm “Bắt đầu huấn luyện” — `/admin/training/jobs` — `inputs/ui-strings.jsonl:5629`, `inputs/ui-strings.jsonl:5630`, `inputs/ui-strings.jsonl:5631`, `inputs/ui-strings.jsonl:5632`, `inputs/ui-strings.jsonl:5633`, `inputs/ui-strings.jsonl:5634`, `inputs/ui-strings.jsonl:5636`
3. Thấy “Đã xếp hàng lượt huấn luyện” — “Lượt mới chạy khi máy huấn luyện rảnh.”; theo dõi trạng thái trong bảng (“số liệu tự cập nhật”) — `/admin/training/jobs` — `inputs/ui-strings.jsonl:5725`, `inputs/ui-strings.jsonl:5726`, `inputs/ui-strings.jsonl:5741`
4. Mở “Chi tiết lượt huấn luyện”: “Số đo”, “Nhật ký”; có thể “Huỷ lượt” — `/admin/training/jobs` — `inputs/ui-strings.jsonl:5652`, `inputs/ui-strings.jsonl:5618`, `inputs/ui-strings.jsonl:5619`, `inputs/ui-strings.jsonl:5614`, `inputs/ui-strings.jsonl:5616`
5. Lượt xong: “Xem model AI đã tạo” / “Sang tab Mô hình AI” — `/admin/training/jobs` — `inputs/ui-strings.jsonl:5732`, `inputs/ui-strings.jsonl:5733`

### Xem thư viện mẫu 3D — Quản trị viên (vai chỉ xem: xem không sửa — xem conflict quyền)

1. Vào “Thư viện mẫu 3D”, tìm “Tìm theo tên mẫu 3D…”, lọc “Danh mục”, đổi “Chế độ xem” Bảng/Lưới — `/admin/models` — `inputs/routes.md:9`, `inputs/ui-strings.jsonl:5440`, `inputs/ui-strings.jsonl:5485`, `inputs/ui-strings.jsonl:5486`, `inputs/ui-strings.jsonl:5487`, `inputs/ui-strings.jsonl:5488`, `inputs/ui-strings.jsonl:5489`
2. Mở “Chi tiết model”: xem trước, “Độ chi tiết (tam giác)” theo “Máy chủ khai” và “Đo lại từ tệp”, cảnh báo “Nặng” — `/admin/models` — `inputs/ui-strings.jsonl:5466`, `inputs/ui-strings.jsonl:5456`, `inputs/ui-strings.jsonl:5459`, `inputs/ui-strings.jsonl:5460`, `inputs/ui-strings.jsonl:5464`
