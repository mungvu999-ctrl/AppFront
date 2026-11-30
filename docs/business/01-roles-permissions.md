# 01 — Vai trò và quyền

Chỉ ghi điều giao diện/tài liệu nói ra. Status mọi dòng: INFERRED. Quy tắc kiểm được tương ứng nằm ở `04-business-rules.md`.

## Quản trị viên (vai toàn hệ thống)

**Được làm**

- [A] Vào khu Quản trị; mời, đổi vai, vô hiệu hoá, bật lại, xoá người dùng; gửi lại lời mời — `inputs/ui-strings.jsonl:7522`, `inputs/ui-strings.jsonl:5436`, `inputs/ui-strings.jsonl:5861`, `inputs/ui-strings.jsonl:5862`, `inputs/ui-strings.jsonl:5863`, `inputs/ui-strings.jsonl:5864`, `inputs/ui-strings.jsonl:5865`, `inputs/ui-strings.jsonl:5866`
- [A] Xem trang Mô hình AI và Huấn luyện — `inputs/ui-strings.jsonl:5517`, `inputs/ui-strings.jsonl:5651`
- [A] Đổi bộ luật của dự án — `inputs/ui-strings.jsonl:9014`, `inputs/ui-strings.jsonl:2746`
- [A] Xoá dự án — `inputs/ui-strings.jsonl:6036`, `commit b044f882 (AppFront)`
- [A] Xuất mô hình/bản vẽ và tạo liên kết chia sẻ ở dự án mình là thành viên — `inputs/ui-strings.jsonl:2799`, `inputs/ui-strings.jsonl:2826`
- [A] Đổi vai toàn hệ thống của thành viên ngay từ mục Thành viên của dự án — `commit 71bde2c6 (AppFront)`, `inputs/ui-strings.jsonl:7432`
- [A] Mở chế độ chi tiết kỹ thuật ở Sơ đồ xử lý — `inputs/ui-strings.jsonl:6884`
- [B] Tạo, đổi tên, xoá dự án ("Xoá (chỉ quản trị viên)") — `inputs/ui-strings.jsonl:6036`, `inputs/ui-strings.jsonl:5968`
- [B] Thêm, gỡ thành viên và đổi vai toàn hệ thống — `inputs/ui-strings.jsonl:7408`, `inputs/ui-strings.jsonl:7522`
- [B] Tạo và thu hồi liên kết chia sẻ — `inputs/ui-strings.jsonl:6264`
- [C] Mở chế độ chi tiết kỹ thuật ở Sơ đồ xử lý — `inputs/ui-strings.jsonl:6884`
- [F] Xem và kích hoạt/tắt mô hình AI cho cả hệ thống — `inputs/ui-strings.jsonl:5517`, `inputs/ui-strings.jsonl:5574`
- [F] Tạo, theo dõi, huỷ lượt huấn luyện; xem bộ dữ liệu — `inputs/ui-strings.jsonl:5651`, `inputs/ui-strings.jsonl:5629`, `inputs/ui-strings.jsonl:5614`
- [F] Vào khu Quản trị (Thư viện mẫu 3D, Mô hình AI, Huấn luyện) — `inputs/ui-strings.jsonl:5436`

**Không được làm**

- [A] Tự đổi vai, tự vô hiệu hoá, tự xoá tài khoản của chính mình — `inputs/ui-strings.jsonl:5814`, `inputs/ui-strings.jsonl:5815`, `inputs/ui-strings.jsonl:5816`
- [A] Hạ vai/vô hiệu/xoá quản trị viên cuối cùng của hệ thống — `inputs/ui-strings.jsonl:5817`
- [A] Hạ vai hoặc vô hiệu hoá người sửa cuối cùng của một dự án — `inputs/ui-strings.jsonl:5845`, `inputs/docs/AppBack/changes/UIFIX-B5.md:3`
- [A] Xem dự án mình không phải thành viên — `inputs/docs/AppBack/docs/contracts/openapi.descriptions.md:183`
- [A] Gỡ hoặc đổi vai chủ sở hữu dự án — `inputs/ui-strings.jsonl:6257`, `inputs/ui-strings.jsonl:2808`
- [B] Gỡ chủ dự án hoặc đổi vai chủ dự án — `inputs/ui-strings.jsonl:6257`
- [B] Xem dự án mình không phải thành viên (kể cả quản trị viên hệ thống) — `inputs/docs/AppBack/docs/contracts/openapi.descriptions.md:183`
- [F] Dựng bộ dữ liệu trên màn (chỉ bằng công cụ dòng lệnh) — `inputs/ui-strings.jsonl:5601`

## Kỹ sư

**Được làm**

- [A] Sửa dự án: bản vẽ, tầng, cài đặt dự án; duyệt tường/phòng/cửa và nội thất… — `inputs/ui-strings.jsonl:5877`, `inputs/ui-strings.jsonl:7525`, `inputs/ui-strings.jsonl:7526`
- [A] Tải bản vẽ/bộ hồ sơ lên dự án — `inputs/ui-strings.jsonl:9476`
- [A] Xuất mô hình/bản vẽ và tạo liên kết chia sẻ — `inputs/ui-strings.jsonl:2799`, `inputs/ui-strings.jsonl:6198`, `inputs/ui-strings.jsonl:2826`, `inputs/docs/AppBack/changes/FIX-SHARE.md:4`
- [B] Tạo dự án, tải bản vẽ, sửa bản vẽ, tầng và cài đặt — `inputs/ui-strings.jsonl:7526`, `inputs/ui-strings.jsonl:6650`
- [B] Tạo liên kết chia sẻ — `inputs/ui-strings.jsonl:6264`
- [F] Xuất mô hình — `inputs/ui-strings.jsonl:6173`, `inputs/ui-strings.jsonl:2799`
- [F] Sửa dự án (kể cả áp cách sửa vi phạm, phục hồi phiên bản nếu được sửa lớp của tầng) — `inputs/git-log.txt:6212`, `inputs/ui-strings.jsonl:6520`

**Không được làm**

- [A] Vào khu Quản trị, mời hay đổi vai người dùng — `inputs/ui-strings.jsonl:7525`, `inputs/ui-strings.jsonl:5437`, `inputs/ui-strings.jsonl:5825`
- [A] Xoá dự án — `inputs/ui-strings.jsonl:6036`
- [A] Đổi bộ luật — `inputs/ui-strings.jsonl:9014`
- [A] Xem trang Mô hình AI và Huấn luyện — `inputs/ui-strings.jsonl:5517`, `inputs/ui-strings.jsonl:5651`
- [B] Xoá dự án (chỉ quản trị viên) — `inputs/ui-strings.jsonl:6036`
- [F] Đổi bộ luật (chỉ đọc) — `inputs/ui-strings.jsonl:9009`

## Người xem

**Được làm**

- [A] Mở dự án được chia sẻ, xem mặt bằng, các lớp, mô hình 3D, phóng to — `inputs/ui-strings.jsonl:5969`, `inputs/ui-strings.jsonl:8540`, `inputs/ui-strings.jsonl:7999`, `inputs/dev-notes.jsonl:522`
- [A] Đo và đọc số đo — `inputs/ui-strings.jsonl:10136`
- [A] Xem bình luận — `inputs/ui-strings.jsonl:9214`
- [A] Xem các bước/phiên bản trong lịch sử (tên người thực hiện bị ẩn) — `inputs/ui-strings.jsonl:9966`, `inputs/ui-strings.jsonl:6537`
- [A] Xem thư viện mẫu 3D ở chế độ chỉ xem — `inputs/ui-strings.jsonl:3031`, `inputs/ui-strings.jsonl:5491`
- [B] Mở dự án và duyệt kết quả ở chế độ chỉ xem — `inputs/ui-strings.jsonl:5969`, `inputs/ui-strings.jsonl:6641`, `inputs/ui-strings.jsonl:5992`
- [B] Xem cài đặt dự án ở chế độ "Chỉ xem" — `inputs/ui-strings.jsonl:7456`, `inputs/ui-strings.jsonl:858`
- [C] Xem danh sách tệp ở màn Tải bản vẽ — `inputs/ui-strings.jsonl:9702`
- [C] Xem và phóng to bản vẽ ở màn Tỷ lệ — `inputs/ui-strings.jsonl:7050`
- [C] Xem màn So với bản vẽ — `inputs/ui-strings.jsonl:10246`
- [C] Xem chi tiết lỗi xử lý — `inputs/ui-strings.jsonl:1378`
- [D] Xem ngăn xếp tầng và mở từng tầng để xem tường, phòng máy đọc được. — `inputs/ui-strings.jsonl:8013`, `inputs/ui-strings.jsonl:7999`
- [D] Xem và phóng to bản vẽ, chọn xem đối tượng trong danh sách. — `inputs/ui-strings.jsonl:8540`, `inputs/ui-strings.jsonl:8230`
- [E] Xem mô hình 3D — `inputs/ui-strings.jsonl:4883`
- [E] Đo và đọc số — `inputs/ui-strings.jsonl:10136`, `commit 05e48799 (AppFront)`
- [E] Xem các bước trong lịch sử (tên người thực hiện bị ẩn) — `inputs/ui-strings.jsonl:9966`
- [E] Đổi phong cách chỉ trên máy mình — `inputs/ui-strings.jsonl:5029`, `commit 18e38267 (AppFront)`
- [E] Bật “Hiện dữ liệu gốc (bỏ tự xử lý)” để đổi cảnh — `commit abc9c2d9 (AppFront)`
- [F] Đọc lịch sử phiên bản (không có nút phục hồi) — `inputs/ui-strings.jsonl:6537`

**Không được làm**

- [A] Tạo hoặc xoá dự án — `inputs/ui-strings.jsonl:5969`, `inputs/ui-strings.jsonl:7275`
- [A] Tải bản vẽ lên, xử lý lại bước bị lỗi — `inputs/ui-strings.jsonl:1123`, `inputs/ui-strings.jsonl:9702`, `inputs/ui-strings.jsonl:6721`, `inputs/ui-strings.jsonl:1377`
- [A] Duyệt hay sửa tường, phòng, cửa và nội thất, kích thước, trục, độ dày tường, ngăn xếp tầng; căn chỉnh tầng — `inputs/ui-strings.jsonl:8653`, `inputs/ui-strings.jsonl:8425`, `inputs/ui-strings.jsonl:8230`, `inputs/ui-strings.jsonl:7805`, `inputs/ui-strings.jsonl:7720`, `inputs/ui-strings.jsonl:8530`, `inputs/ui-strings.jsonl:8013`, `inputs/ui-strings.jsonl:7726`
- [A] Hiệu chỉnh tỷ lệ bản vẽ — `inputs/ui-strings.jsonl:7044`, `inputs/ui-strings.jsonl:7050`
- [A] Sửa mô hình 3D, kéo mẫu nội thất vào bản vẽ — `inputs/ui-strings.jsonl:10426`, `inputs/ui-strings.jsonl:10322`, `inputs/ui-strings.jsonl:9912`
- [A] Phục hồi phiên bản, gắn nhãn phiên bản — `inputs/ui-strings.jsonl:6537`, `inputs/ui-strings.jsonl:6530`
- [A] Xuất mô hình/bản vẽ, tạo liên kết chia sẻ — `inputs/ui-strings.jsonl:2799`, `inputs/ui-strings.jsonl:2826`
- [A] Sửa hoặc xoá gì trong Cài đặt dự án — `inputs/ui-strings.jsonl:858`, `inputs/ui-strings.jsonl:912`
- [A] Viết bình luận; ghim hoặc xoá phép đo — `inputs/ui-strings.jsonl:9214`, `inputs/ui-strings.jsonl:10139`, `inputs/ui-strings.jsonl:10143`
- [A] Chạy lại kiểm tra luật ở báo cáo luật — `commit b044f882 (AppFront)`
- [B] Tạo hoặc xoá dự án, tải bản vẽ — `inputs/ui-strings.jsonl:5969`, `inputs/ui-strings.jsonl:6641`, `inputs/ui-strings.jsonl:7275`
- [B] Đổi tên dự án — `inputs/ui-strings.jsonl:6034`
- [B] Sửa hoặc xoá gì ở cài đặt dự án — `inputs/ui-strings.jsonl:858`, `inputs/ui-strings.jsonl:7410`
- [B] Tạo liên kết chia sẻ — `inputs/ui-strings.jsonl:6264`
- [B] Viết bình luận, sửa trên mô hình 3D — `inputs/ui-strings.jsonl:9214`, `inputs/ui-strings.jsonl:9195`
- [C] Tải bản vẽ hay bộ hồ sơ, bấm "Bắt đầu xử lý" — `inputs/ui-strings.jsonl:9702`, `inputs/ui-strings.jsonl:9476`, `inputs/ui-strings.jsonl:1123`, `inputs/dev-notes.jsonl:697`
- [C] Chạy lại hay huỷ lượt xử lý — `inputs/ui-strings.jsonl:6721`, `inputs/ui-strings.jsonl:1377`, `inputs/docs/AppBack/docs/contracts/openapi.descriptions.md:255`
- [C] Hiệu chỉnh tỷ lệ — `inputs/ui-strings.jsonl:7044`, `inputs/ui-strings.jsonl:5102`
- [C] Xác nhận khớp hay đổi căn chỉnh ở So với bản vẽ — `inputs/ui-strings.jsonl:10271`, `inputs/ui-strings.jsonl:10279`
- [D] Sửa tầng (mọi thao tác sửa đã ẩn). — `inputs/ui-strings.jsonl:7832`, `inputs/ui-strings.jsonl:8013`, `INVARIANT: Người dùng không xem/sửa được dữ liệu của người khác hay của vai trò khác.`
- [D] Duyệt hay sửa đoạn tường; công cụ đo không đo được. — `inputs/ui-strings.jsonl:8653`, `inputs/dev-notes.jsonl:630`
- [D] Sửa lớp cửa và nội thất. — `inputs/ui-strings.jsonl:8195`
- [D] Đổi tên, đổi công năng, gộp, tách và duyệt phòng. — `inputs/ui-strings.jsonl:8425`
- [D] Thêm, sửa, xoá trục; căn chỉnh các tầng. — `inputs/ui-strings.jsonl:7713`, `inputs/ui-strings.jsonl:7726`
- [D] Chỉnh sửa lớp kích thước. — `inputs/ui-strings.jsonl:7805`
- [D] Áp chuẩn hoá, gán nhóm và sửa dung sai độ dày. — `inputs/ui-strings.jsonl:8530`
- [E] Sửa mô hình hay hình học trên mô hình 3D — `inputs/ui-strings.jsonl:4883`, `inputs/ui-strings.jsonl:10426`, `inputs/ui-strings.jsonl:10456`, `inputs/ui-strings.jsonl:10322`
- [E] Kéo mô hình từ thư viện vào bản vẽ — `inputs/ui-strings.jsonl:9912`, `inputs/ui-strings.jsonl:9923`
- [E] Ghim phép đo — `inputs/ui-strings.jsonl:10136`
- [E] Quay mô hình về bước cũ — `inputs/ui-strings.jsonl:9966`
- [E] Xem bảng diện tích phòng — `inputs/ui-strings.jsonl:10363`, `inputs/ui-strings.jsonl:10364`
- [E] Duyệt mái — `commit 17a41caa (AppFront)`
- [E] Dùng công cụ sửa hình học tường (bị gỡ khỏi thanh) — `inputs/ui-strings.jsonl:10580`
- [E] Đặt tỷ lệ (phải nhờ người có quyền sửa dự án) — `inputs/ui-strings.jsonl:5102`
- [F] Xuất bất kỳ định dạng nào — `inputs/git-log.txt:33874`, `inputs/ui-strings.jsonl:6100`
- [F] Phục hồi hoặc gắn nhãn phiên bản — `inputs/ui-strings.jsonl:6537`, `inputs/ui-strings.jsonl:6530`
- [F] Xác nhận đã xử lý hoặc áp cách sửa vi phạm — `inputs/git-log.txt:11819`

## Chủ sở hữu dự án

**Được làm**

- [A] Luôn giữ quyền quản trị dự án của mình — `inputs/ui-strings.jsonl:6257`
- [A] Là người được hỏi khi người khác xin quyền xem dự án/mô hình — `inputs/ui-strings.jsonl:9159`, `inputs/ui-strings.jsonl:9322`

**Không được làm**

- [A] Bị gỡ khỏi dự án hoặc bị đổi vai trong dự án — `inputs/ui-strings.jsonl:2808`, `inputs/ui-strings.jsonl:6257`

## Thành viên bất kỳ của dự án

**Được làm**

- [A] Tự gỡ mình khỏi dự án (sau cảnh báo mất quyền xem) — `inputs/ui-strings.jsonl:7534`
- [A] Chỉ thấy thông báo của chính mình và của dự án được chia sẻ với mình — `inputs/ui-strings.jsonl:9434`

**Không được làm**

- [A] Gỡ người sửa cuối cùng hoặc quản trị viên duy nhất của dự án — `inputs/ui-strings.jsonl:7504`, `inputs/ui-strings.jsonl:7533`

## Người ngoài dự án (đã đăng nhập)

**Được làm**

- [A] Gửi “Yêu cầu quyền truy cập” từ màn Không có quyền — `inputs/ui-strings.jsonl:3320`, `inputs/ui-strings.jsonl:9162`

**Không được làm**

- [A] Xem nội dung dự án mình không được thêm vào — `inputs/ui-strings.jsonl:9173`, `inputs/docs/AppBack/docs/contracts/openapi.descriptions.md:183`
- [E] Mở mô hình 3D của dự án — `inputs/ui-strings.jsonl:5047`, `INVARIANT: Người dùng không xem/sửa được dữ liệu của người khác hay của vai trò khác.`

## Người nhận liên kết chia sẻ

**Được làm**

- [A] Xem chỉ đọc mọi tầng của dự án qua liên kết (không thấy địa chỉ dự án) — `inputs/ui-strings.jsonl:2828`, `inputs/ui-strings.jsonl:6250`, `inputs/ui-strings.jsonl:9125`
- [B] Xem mặt bằng 2D và mô hình 3D chỉ đọc của mọi tầng — `inputs/ui-strings.jsonl:9125`, `inputs/ui-strings.jsonl:6271`

**Không được làm**

- [A] Sửa bản vẽ hay mô hình — `inputs/ui-strings.jsonl:6250`, `inputs/ui-strings.jsonl:9113`
- [B] Sửa bất cứ gì — `inputs/ui-strings.jsonl:6250`
- [B] Thấy địa chỉ dự án — `inputs/ui-strings.jsonl:6271`, `inputs/docs/AppBack/changes/L6-N06.md:6`
- [B] Mở liên kết đã hết hạn hoặc đã thu hồi — `inputs/ui-strings.jsonl:9145`

## Khách (chưa đăng nhập) / tài khoản bị vô hiệu hoá

**Được làm**

- [A] Xem trang giới thiệu, đăng nhập, quên mật khẩu, nhận lời mời — `commit 2e46ff97 (AppFront)`, `inputs/routes.md:20`, `inputs/routes.md:21`, `inputs/routes.md:23`

**Không được làm**

- [A] Tự đăng ký tài khoản — `inputs/ui-strings.jsonl:5942`, `inputs/docs/AppBack/docs/contracts/openapi.descriptions.md:68`
- [A] Mở bất kỳ trang cần đăng nhập; tài khoản bị vô hiệu hoá không đăng nhập được — `inputs/ui-strings.jsonl:9409`, `inputs/ui-strings.jsonl:754`

## Người có quyền sửa dự án (Quản trị viên / Kỹ sư của dự án)

**Được làm**

- [C] Tải bản vẽ tầng và tải cả bộ hồ sơ — `inputs/ui-strings.jsonl:9476`
- [C] Bắt đầu, huỷ và chạy lại lượt xử lý — `inputs/docs/AppBack/docs/contracts/openapi.descriptions.md:255`, `inputs/docs/AppBack/changes/K-06.md:4`
- [C] Hiệu chỉnh tỷ lệ bản vẽ — `inputs/ui-strings.jsonl:7050`
- [C] Xác nhận tầng khớp bản vẽ, đổi căn chỉnh đối chiếu — `inputs/ui-strings.jsonl:10271`, `inputs/ui-strings.jsonl:10246`
- [D] Thêm, đổi tên, đổi chiều cao/cao độ, sắp xếp, nhân bản, ẩn khỏi 3D và xoá tầng; nhận đề xuất của máy; đánh dấu mặt cắt. — `inputs/ui-strings.jsonl:7888`, `inputs/ui-strings.jsonl:7898`, `inputs/ui-strings.jsonl:7897`, `inputs/ui-strings.jsonl:7889`, `inputs/ui-strings.jsonl:7901`, `inputs/ui-strings.jsonl:7902`, `inputs/ui-strings.jsonl:7861`, `inputs/ui-strings.jsonl:7872`
- [D] Duyệt và sửa tường, cửa và nội thất, phòng, kích thước, trục, độ dày tường. — `inputs/ui-strings.jsonl:8628`, `inputs/ui-strings.jsonl:8127`, `inputs/ui-strings.jsonl:8362`, `inputs/ui-strings.jsonl:7817`, `inputs/ui-strings.jsonl:7620`, `inputs/ui-strings.jsonl:8485`
- [E] Sửa mô hình trong 3D (đồ đạc, tường, cửa, màu), tự động lưu — `inputs/ui-strings.jsonl:4881`, `inputs/ui-strings.jsonl:5128`
- [E] Duyệt mái do máy dựng — `commit 17a41caa (AppFront)`, `inputs/ui-strings.jsonl:5023`
- [E] Lưu phong cách cảnh cho cả dự án — `commit 18e38267 (AppFront)`, `inputs/ui-strings.jsonl:5030`
- [E] Ghim và xoá phép đo (nếu có quyền ghim trong dự án) — `inputs/ui-strings.jsonl:10088`, `inputs/ui-strings.jsonl:10139`, `inputs/ui-strings.jsonl:10143`
- [E] Quay mô hình về một bước cũ trong lịch sử — `inputs/ui-strings.jsonl:9973`
- [E] Đặt tên phòng trong bảng diện tích — `inputs/ui-strings.jsonl:10367`

**Không được làm**

- [C] Xem chi tiết kỹ thuật và đổi nhánh ở Sơ đồ xử lý nếu không phải vai quản trị — `inputs/ui-strings.jsonl:6884`
- [D] Duyệt phòng chưa đặt tên. — `inputs/ui-strings.jsonl:8298`
- [D] Khôi phục tầng đã xoá sau khi quá thời gian khôi phục. — `inputs/ui-strings.jsonl:8030`
- [E] Sửa hình học tường trên màn hình nhỏ hoặc khi đang ở chế độ trực giao lát cắt — `inputs/ui-strings.jsonl:10583`, `inputs/ui-strings.jsonl:10581`

## Quản trị dự án

**Được làm**

- [F] Đổi bộ luật (bật/tắt, mức độ, ngưỡng, bộ luật sẵn, khôi phục mặc định) — `inputs/ui-strings.jsonl:9009`, `inputs/ui-strings.jsonl:8969`
- [F] Xuất mô hình mọi định dạng — `inputs/ui-strings.jsonl:6173`, `inputs/ui-strings.jsonl:2799`

## Người dùng không phải quản trị viên hệ thống

**Không được làm**

- [F] Vào khu Quản trị; thấy “Khu Quản trị chỉ dành cho quản trị viên” — `inputs/ui-strings.jsonl:5436`, `inputs/ui-strings.jsonl:5437`
- [F] Xem mô hình AI và trang huấn luyện — `inputs/ui-strings.jsonl:5517`, `inputs/ui-strings.jsonl:5651`

## Quy tắc liên quan tới quyền

- BR-021 (UI_PROMISE/HIGH): Khi quản trị viên gửi lại lời mời, liên kết trong thư cũ không còn dùng được (mở ra thấy câu hết hạn/đã gửi lại) và thư mới ghi rõ điều đó; chỉ liên kết mới nhất tạo được tài khoản.
- BR-024 (GIT_INTENT/MEDIUM): Người đang “Chờ chấp nhận” mà bị quản trị viên vô hiệu hoá thì liên kết mời của họ không còn tạo được tài khoản (hiện câu lời mời không dùng được).
- BR-025 (INVARIANT/HIGH): Đăng xuất phải qua hộp xác nhận “Đăng xuất? — Bạn sẽ phải đăng nhập lại để tiếp tục làm việc.”; sau khi đăng xuất, mở lại bất kỳ trang dự án/tài khoản/quản trị nào đều bị đưa về đăng nhập, không thao tác được gì.
- BR-030 (UI_PROMISE/HIGH): Tài khoản đăng nhập một lần của công ty không đổi mật khẩu ở trang tài khoản: khối mật khẩu chỉ đọc với câu “Do quản trị viên công ty quản lý.”; nút đăng nhập bằng SSO chỉ hiện khi thực sự có luồng SSO.
- BR-033 (UI_PROMISE/HIGH): Màn “Không có quyền” nêu đúng lý do (dự án giới hạn người xem, quyền đã bị thu hồi, đường dẫn hết hạn), hiện địa chỉ thư đang đăng nhập và gợi ý có thể đang nhầm tài khoản; có “Đăng nhập bằng tài khoản khác” và “Về danh sách dự án”; không hiện mã nội bộ tiếng Anh.
- BR-034 (INVARIANT/HIGH): “Yêu cầu quyền truy cập” gửi một lần, kèm lý do không bắt buộc; sau khi gửi hiện “Đã gửi yêu cầu” / “Đã gửi …” và lượt gửi tiếp bị khoá tới hết thời gian chờ (“lượt gửi tiếp theo mở lại sau …”).
- BR-035 (GIT_INTENT/MEDIUM): Khi bị từ chối vì thiếu quyền (ví dụ đọc danh sách dự án), màn hình nói về quyền (“Tài khoản của bạn chưa có quyền xem hoặc thay đổi nội dung này…”), không nói lỗi máy chủ và không có nút “Thử lại” vô ích.
- BR-036 (DOC/MEDIUM): Người không phải thành viên dự án — kể cả quản trị viên hệ thống — mở đường dẫn của dự án đó thì không thấy nội dung dự án (nhận trạng thái không tìm thấy/không có quyền).
- BR-037 (INVARIANT/HIGH): Người không phải quản trị viên không mời, đổi vai, vô hiệu hoá, bật lại hay xoá được người dùng; nếu mở được khu vực này thì không thấy danh sách tài khoản và không có nút thao tác.
- BR-038 (UI_PROMISE/HIGH): Trong danh sách người dùng, hàng của chính mình có nhãn “Bạn” và thay cho nút là câu “Không tự đổi vai hoặc xoá tài khoản của chính mình”; mọi lượt tự đổi vai/tự vô hiệu/tự xoá đều bị từ chối với câu “Bạn không thể tự …”.
- BR-039 (UI_PROMISE/HIGH): Không hạ vai, vô hiệu hoá hay xoá được quản trị viên cuối cùng của hệ thống: thao tác bị chặn với câu “Đây là quản trị cuối cùng, hệ thống cần ít nhất một người giữ vai này”.
- BR-040 (UI_PROMISE/HIGH): Không hạ vai xuống Người xem hay vô hiệu hoá được người là người sửa cuối cùng của ít nhất một dự án; thao tác bị chặn với câu yêu cầu thêm người sửa khác cho dự án đó trước, và vai/trạng thái của người đó không đổi.
- BR-045 (UI_PROMISE/HIGH): Đổi vai cần xác nhận; hộp xác nhận nói rõ vai mới mất những việc gì (“Vai mới không còn: …”) hoặc giữ nguyên mọi việc; xác nhận xong hiện “Đã đổi vai”, vai mới hiện trong bảng và còn nguyên sau khi tải lại; tài khoản đã vô hiệu phải “Bật lại” trước mới đổi vai được.
- BR-046 (UI_PROMISE/HIGH): Vai của một người là vai toàn hệ thống: đổi vai (từ khu Quản trị hoặc từ mục Thành viên của dự án) áp dụng cho mọi dự án của người đó; hộp xác nhận liệt kê các dự án bị ảnh hưởng và thông báo ghi “(mọi dự án)”.
- BR-050 (UI_PROMISE/HIGH): Thêm thành viên dự án chỉ nhận email đã có tài khoản: email lạ báo “Không thêm được: chưa có tài khoản nào dùng email này…” kèm chỉ dẫn mời ở Quản trị › Người dùng; người đã là thành viên báo “Người này đã là thành viên.” và không thêm trùng; thêm quá nhiều trong một giờ thì bị tạm chặn.
- BR-051 (UI_PROMISE/HIGH): Gỡ thành viên dự án phải xác nhận; tự gỡ mình thì được cảnh báo “Bạn sẽ mất quyền xem dự án này…”; không gỡ được người sửa cuối cùng (“dự án cần ít nhất một người sửa được cài đặt”) hay quản trị viên duy nhất của dự án; chủ sở hữu dự án không gỡ và không đổi vai được; người đã gỡ không còn mở được dự án.
- BR-055 (UI_PROMISE/HIGH): Thư điện tử ở hồ sơ chỉ đọc (là tên đăng nhập); muốn đổi phải nhờ quản trị viên.
- BR-062 (UI_PROMISE/HIGH): Ở vai Người xem, mọi màn sửa (tường, phòng, cửa và nội thất, kích thước, trục, độ dày tường, tầng, tỷ lệ, mô hình 3D, tải bản vẽ) vẫn cho xem/phóng to nhưng không còn nút sửa hoặc nút bị khoá kèm câu giải thích; không có nút nào bấm vào mà không làm gì.
- BR-063 (INVARIANT/HIGH): Người bị hạ quyền trong lúc đang mở màn sửa thì lượt lưu tiếp theo bị từ chối với câu “Bạn không còn quyền sửa tầng này.” (hoặc “Vai của bạn không còn quyền đổi bộ luật.”) và thay đổi không được ghi.
- BR-064 (UI_PROMISE/HIGH): Chỉ Quản trị viên và Kỹ sư của dự án xuất được mô hình/bản vẽ và tạo được liên kết chia sẻ; Người xem thấy câu giải thích và không có thao tác này, kể cả khi cố gửi thẳng thì cũng bị từ chối.
- BR-065 (UI_PROMISE/HIGH): Chỉ Quản trị viên xoá được dự án: mục “Xoá (chỉ quản trị viên)” trên thẻ dự án; vai khác bấm vào hoặc gửi thẳng thì nhận “Bạn không có quyền xoá dự án này.”
- BR-066 (UI_PROMISE/HIGH): Người xem không tạo được dự án mới (“Không có quyền tạo dự án”), không tải được bản vẽ; danh sách dự án của họ ở chế độ chỉ xem.
- BR-067 (UI_PROMISE/HIGH): Trang Mô hình AI và trang Huấn luyện chỉ quản trị viên hệ thống xem được; vai khác thấy “Không có quyền truy cập”.
- BR-068 (UI_PROMISE/HIGH): Vai chỉ đọc lịch sử thì xem được các bước/phiên bản nhưng không có nút phục hồi hay gắn nhãn; ở bảng lịch sử thao tác, tên người thực hiện được ẩn.
- BR-069 (UI_PROMISE/HIGH): Người chỉ có quyền xem vẫn đo và đọc số bình thường nhưng không ghim hay xoá được phép đo; xem được bình luận nhưng không viết được.
- BR-070 (UI_PROMISE/HIGH): Vai trong một dự án có đặt riêng được khác vai toàn hệ thống hay không đang được hai nguồn nói khác nhau.
- BR-071 (UI_PROMISE/HIGH): Người không phải quản trị viên mở khu Quản trị thì thấy gì đang được các nguồn nói khác nhau.
- BR-073 (UI_PROMISE/HIGH): Người không phải quản trị viên có xem được (chỉ đọc) trang cài đặt bộ luật hay không đang được hai câu UI nói khác nhau.
- BR-074 (UI_PROMISE/HIGH): Màn “Không có quyền” còn mời mở đường dẫn bằng mật khẩu liên kết, trong khi liên kết chia sẻ đã bỏ mật khẩu.
- BR-082 (INVARIANT/HIGH): Danh sách dự án chỉ hiện các dự án mà tài khoản đang là thành viên. Mở thẳng đường dẫn của một dự án mình không phải thành viên thì không xem được nội dung (màn "Bạn chưa có quyền truy cập" hoặc không tìm thấy) — kể cả quản trị viên hệ thống. Người chưa được thêm vào dự án nào thấy "Bạn chưa được thêm vào dự án nào. Khi được mời, dự án sẽ hiện ở đây."
- BR-083 (INVARIANT/HIGH): Các con số đầu trang danh sách ("N dự án cần duyệt", "N dự án AI đang xử lý", "N dự án chưa có bản vẽ", "Mọi dự án đã duyệt xong", "N dự án", "x/y dự án khớp tìm kiếm và bộ lọc") phải bằng đúng số thẻ hiện ra khi lọc theo trạng thái tương ứng ("Cần duyệt", "Đang xử lý", "Chưa có bản vẽ", "Hoàn thành") và đi theo ô tìm kiếm. Người xem không thấy dòng "N dự án cần duyệt".
- BR-087 (UI_PROMISE/HIGH): Đổi tên dự án: tên phải từ min đến max ký tự; tên có ký tự điều khiển/đảo chiều chữ bị từ chối và tên cũ được giữ; thành công thì báo "Đã đổi tên thành "…"" và tên mới hiện ở danh sách, thanh trên/đường dẫn trang và Cài đặt dự án, còn nguyên sau khi tải lại; "Hoàn tác" đưa tên cũ về ("Đã khôi phục tên …"). Người không có quyền sửa thấy "Đổi tên (cần quyền chỉnh sửa)" / "Bạn không có quyền đổi tên dự án này."
- BR-090 (UI_PROMISE/HIGH): Khi chỉ đọc được một phần danh sách, màn hiện câu "Có N dự án chưa đọc được" / "Danh sách dự án chưa hiện đủ." thay vì lặng lẽ hiện danh sách thiếu; không có quyền xem danh sách thì nói "Tài khoản của bạn chưa được phép xem danh sách dự án…", khác với lỗi máy chủ ("Máy chủ gặp lỗi khi đọc danh sách. Bấm "Thử lại"…").
- BR-105 (UI_PROMISE/HIGH): Thêm thành viên bằng email: email phải đúng dạng; email chưa có tài khoản thì không thêm được và được hướng dẫn nhờ quản trị viên mời ở Quản trị › Người dùng; người đã là thành viên thì báo "Người này đã là thành viên." và không tạo dòng trùng; người được mời hiện "Chờ chấp nhận" và chỉ vào dự án sau khi họ chấp nhận; thêm quá nhiều trong một giờ thì bị chặn. "Hoàn tác" việc thêm gỡ người đó ra, nhưng thông báo mời đã gửi không thu hồi được.
- BR-106 (UI_PROMISE/HIGH): Gỡ thành viên luôn hỏi "Gỡ … khỏi dự án?"; tự gỡ mình thì cảnh báo "Bạn sẽ mất quyền xem dự án này…". Không gỡ được chủ dự án ("Chủ dự án luôn giữ quyền quản trị, không đổi vai hay gỡ được."), quản trị viên duy nhất, hoặc người sửa cuối cùng ("dự án cần ít nhất một người sửa được cài đặt"). Sau "Đã gỡ … khỏi dự án." người đó không còn thấy dự án trong danh sách và không mở được đường dẫn của dự án.
- BR-107 (UI_PROMISE/HIGH): Đổi vai toàn hệ thống của một thành viên phải qua hộp xác nhận nêu hậu quả (ví dụ "… sẽ chỉ xem được, không sửa được bản vẽ, tầng hay cài đặt ở …") và liệt kê mọi dự án bị ảnh hưởng; không hạ vai được người sửa cuối cùng của bất kỳ dự án nào ("Chưa hạ được vai: người này là người sửa cuối cùng của ít nhất một dự án…"). Thành công thì báo "Đã đổi vai … thành … (mọi dự án)."
- BR-108 (UI_PROMISE/MEDIUM): Có hay không quyền riêng cho từng dự án (khác vai toàn hệ thống) — các nguồn nói khác nhau.
- BR-109 (UI_PROMISE/HIGH): Chỉ quản trị viên và kỹ sư của dự án tạo được liên kết chia sẻ; người xem mở hộp Chia sẻ thấy câu "Chỉ quản trị viên và kỹ sư của dự án tạo được liên kết chia sẻ; hãy nhờ một người trong hai vai đó tạo giúp" và không có nút tạo. Hộp chỉ liệt kê người đã có quyền, chủ dự án được ghi "chủ dự án"; mời thêm/đổi vai làm ở Cài đặt dự án.
- BR-110 (UI_PROMISE/HIGH): Liên kết chia sẻ mới luôn chỉ có quyền xem: hộp ghi "Người có liên kết chỉ xem được bản vẽ, không sửa được."; trang /share/:token là "Bản xem chỉ đọc qua liên kết chia sẻ", không có thao tác sửa nào và mở được không cần đăng nhập.
- BR-117 (UI_PROMISE/HIGH): Nếu có liên kết không đọc được, hộp Chia sẻ phải nói "N trong M liên kết không đọc được và không hiện ở đây; hãy tải lại hoặc báo quản trị trước khi kết luận dự án đã sạch." — không được hiện danh sách thiếu như thể đó là toàn bộ.
- BR-118 (UI_PROMISE/MEDIUM): Liên kết chia sẻ có tuỳ chọn mật khẩu, mã nhúng, kèm góc nhìn và quyền "Góp ý" hay không — chữ UI còn lại và lịch sử thay đổi nói khác nhau.
- BR-119 (UI_PROMISE/HIGH): Màn xem trên điện thoại chỉ để xem: có "Tầng", "Chế độ xem", "Đo", "Thông tin"; mục cần sửa thì gợi ý "Sửa trên máy tính để chính xác hơn" và "Gửi liên kết sang máy tính" mở ứng dụng thư kèm liên kết đúng dự án. Không có quyền xem thì hiện "Bạn chưa có quyền xem mô hình này"; chưa có bản dựng thì "Chưa có mô hình để xem"; mô hình thiếu tầng thì báo "Mô hình mới có một phần…"; máy yếu thì đề nghị "Xem bản 2D".
- BR-121 (UI_PROMISE/HIGH): Lớp cộng tác luôn cho biết ai đang xem (ít nhất chính bạn, hoặc "Chỉ mình bạn đang xem"); người có vai xem thấy "Bạn đang xem, không sửa được"; trạng thái kết nối hiện rõ ("Đang nối phiên cộng tác", "Đang đồng bộ chậm", "Mất kết nối — thay đổi sẽ đồng bộ khi có mạng lại"). Người chỉ xem được bình luận thấy "Bạn chỉ xem được bình luận, không viết được ở dự án này."
- BR-123 (UI_PROMISE/MEDIUM): Đối tượng đang bị người khác giữ hiện "… đang giữ, từ …" và nút "Yêu cầu quyền chỉnh sửa"; người khác đang sửa đối tượng hiện nhãn "… đang chỉnh sửa".
- BR-128 (UI_PROMISE/HIGH): Lưu tầng bị từ chối thì nói lý do cụ thể và việc cần làm: mất quyền ("Bạn không còn quyền sửa tầng này."), hỏng liên kết hình học ("Tầng này có N chỗ hỏng liên kết hình học nên chưa lưu được."), tỷ lệ vừa đổi ("Tỷ lệ tầng này vừa đổi trong lúc bạn sửa. Tải lại để sửa trên số đo mới."), máy chủ không nhận một trường — không báo "Đã lưu".
- BR-130 (UI_PROMISE/HIGH): Màn "Dữ liệu dự án" chỉ đọc: hiện cấu trúc dự án với số tầng, tường, ô mở, phòng, đồ đạc, trục, kích thước, ghi chú — các số này phải khớp với các màn duyệt và mô hình 3D; "Tải xuống .json" cho toàn bộ dữ liệu; bản vẽ chưa xử lý thì nói "Chưa có dữ liệu không gian"; đang làm mới thì nói phần đang hiện "vẫn đúng với lượt tải trước"; không có quyền thì "Không có quyền xem dữ liệu".
- BR-141 (INVARIANT/HIGH): Vai chỉ xem ở màn tải bản vẽ chỉ thấy danh sách tệp: không có vùng thả mời tải, không có nút "Bắt đầu xử lý"; ở màn bộ hồ sơ, vai không tải được thấy câu nhờ quản trị viên hoặc kỹ sư tải.
- BR-157 (UI_PROMISE/HIGH): "Chạy lại từ bản gốc" mở một lượt mới cho lượt tải hỏng gần nhất; nếu không chạy lại được, màn nói đúng lý do (bản vẽ chưa tải xong, không còn tệp gốc, đã có bản tải mới hơn, đang chạy lại rồi, không còn ở trạng thái hỏng, không có quyền, chạy lại quá nhiều lần, mất mạng); bấm lặp khi đang chạy không mở lượt thứ hai. Màn nói các kết quả đã có, bản vẽ gốc và thiết lập vẫn được giữ.
- BR-169 (INVARIANT/HIGH): Người không có quyền sửa vẫn xem và phóng to bản vẽ ở màn Tỷ lệ nhưng không kéo được đường tham chiếu, không có nút xác nhận, và được nhắc nhờ người có quyền; ở 3D họ thấy câu "Chủ dự án chưa đặt tỷ lệ…" thay vì bị bảo tự đặt.
- BR-171 (UI_PROMISE/HIGH): Nút "Khớp rồi, xác nhận" chỉ dùng được với người có quyền sửa; khi tắt, một dòng dưới nút nói vì sao (còn lỗi, chưa đọc được tỷ lệ, không có quyền); tầng máy không đo được tỷ lệ thì màn nói so với bản vẽ chưa có nghĩa và mời đặt tỷ lệ trước.
- BR-192 (UI_PROMISE/HIGH): Phần chi tiết kỹ thuật và nút đổi nhánh ở Sơ đồ xử lý chỉ hiện cho vai quản trị; vai khác thấy câu giải thích thay vì nút bị ẩn im lặng. Đổi nhánh (nếu có) phải hỏi xác nhận vì bỏ toàn bộ kết quả.
- BR-256 (INVARIANT/HIGH): Người xem vào được mọi màn duyệt tầng và xem bản vẽ, danh sách, số liệu, nhưng không có thao tác sửa nào (thêm/xoá/đổi tầng, duyệt, vẽ, xoá, đổi tên, gộp/tách phòng, chuẩn hoá, căn trục); mỗi màn nói rõ đang ở vai người xem; thông báo về nhân bản/xoá tầng không hiện với người xem.
- BR-257 (UI_PROMISE/MEDIUM): Vai người xem được mô tả khác nhau giữa màn chào và các màn duyệt tầng.
- BR-272 (UI_PROMISE/HIGH): Mái do máy dựng hiện “Mái do máy dựng — cần duyệt”; người có quyền sửa chọn mái và bấm “Duyệt mái” thì thẻ chuyển “Bạn đã duyệt”, trạng thái này còn sau khi tải lại và bước Xử lý không còn báo mái chưa duyệt. Kể cả sau một chuỗi duyệt → sửa → hoàn tác, bấm “Duyệt mái” phải thực sự lưu.
- BR-283 (UI_PROMISE/HIGH): Không sửa được hình học tường khi: không có quyền sửa (công cụ sửa bị gỡ khỏi thanh), đang ở chế độ trực giao lát cắt, hoặc trên màn hình nhỏ — mỗi trường hợp có câu giải thích tương ứng.
- BR-286 (UI_PROMISE/HIGH): Ghim/xoá phép đo thất bại thì báo đúng lý do và phép đo không hiện như đã ghim/đã xoá: dự án chạm giới hạn số phép đo, mã phép đo bị phiên khác dùng, không có quyền ghim/xoá, phép đo đã bị xoá ở nơi khác, lỗi chung “Chưa ghim được phép đo, hãy thử lại”.
- BR-296 (UI_PROMISE/HIGH): Đặt tên phòng ngay trong bảng diện tích thì bảng tự lưu; Esc huỷ tên đang gõ; “Hoàn tác” trả lại tên cũ và không bị tên mới ghi đè sau đó; lưu thất bại thì báo “Không lưu được tên phòng vừa sửa. Thử lại giúp tôi.”; người không có quyền sửa thấy “Bảng chỉ xem — không có quyền sửa tên phòng.”
- BR-303 (UI_PROMISE/HIGH): Phong cách cảnh: người có quyền sửa cài đặt dự án chọn phong cách thì thấy “Đang lưu rồi tải lại…” và phong cách áp cho cả dự án (còn sau tải lại, người khác cũng thấy); người không có quyền chỉ đổi trên máy mình với ghi chú “Chỉ áp dụng trên máy này”; lưu lỗi thì “Chưa lưu được phong cách, cảnh giữ nguyên.” kèm “Thử lại”.
- BR-308 (UI_PROMISE/HIGH): Mô hình 3D chỉ dựng sau khi lớp tường đã được duyệt (trước đó hiện “Mô hình 3D sẽ xuất hiện sau khi bạn duyệt lớp tường.” với nút “Quay lại xem lớp tường”); tầng chưa có tỷ lệ thì không dựng và báo “Chưa dựng được mô hình 3D” / “Máy không đo được tỷ lệ của bản vẽ. Đặt tỷ lệ để dựng mô hình.” (người không có quyền sửa thấy câu nhờ người có quyền đặt tỷ lệ).
- BR-316 (UI_PROMISE/HIGH): Khi thư viện nội thất hoặc phong cách AI không tải được, hay mẫu đã lưu hết hạn/không còn quyền xem, cảnh vẫn mở với hình thay thế và có câu báo rõ (vd. “Một số mẫu nội thất đã lưu không còn trong thư viện hoặc bạn không có quyền xem, đang hiện hình thay thế.”), kể cả với người chỉ xem.
- BR-332 (UI_PROMISE/HIGH): Nếu bộ luật vừa bị đổi ở nơi khác, lượt lưu của người dùng không ghi đè mà báo “Bộ luật vừa được đổi ở nơi khác nên thay đổi của bạn chưa được lưu. Tải lại để xem bản mới nhất.”; mọi trường hợp lưu hỏng đều nói rõ “chưa được lưu” (mất kết nối, ngưỡng ngoài khoảng, vai không còn quyền…) và không hiện trạng thái “Đã lưu”.
- BR-338 (UI_PROMISE/HIGH): Người không phải quản trị dự án không đổi được bộ luật (không có điều khiển bật/tắt, không lưu được); nếu vai bị hạ giữa chừng thì lượt lưu báo “Vai của bạn không còn quyền đổi bộ luật.”
- BR-340 (GIT_INTENT/MEDIUM): Người xem có thấy báo cáo kiểm tra luật hay không đang có hai nguồn nói khác nhau; nếu thấy thì không có nút “Xác nhận đã xử lý” và các cách sửa.
- BR-341 (UI_PROMISE/HIGH): Chỉ Quản trị và Kỹ sư của dự án xuất được; Người xem không xuất được định dạng nào và thấy “Không có quyền xuất bản vẽ” / “Chỉ quản trị viên và kỹ sư mới xuất được bản vẽ…”; nếu máy chủ từ chối thì hiện “Tài khoản này không có quyền xuất mô hình…”.
- BR-354 (UI_PROMISE/HIGH): Người không có quyền xem dữ liệu không gian của dự án thấy “Bạn không có quyền xem dữ liệu không gian của dự án này…”, không thấy cây dữ liệu.
- BR-366 (UI_PROMISE/HIGH): Người chỉ có quyền đọc lịch sử không thấy nút phục hồi (“Vai trò của bạn trên dự án này chỉ đọc được lịch sử, nên nút phục hồi không hiện”), không gắn được nhãn; người không có quyền xem lịch sử thấy “Không đủ quyền xem”.
- BR-369 (UI_PROMISE/HIGH): Chỉ quản trị viên hệ thống vào được “Mô hình AI” và “Huấn luyện”; người khác thấy “Không có quyền truy cập” và không thấy dữ liệu model/lượt huấn luyện.
- BR-380 (UI_PROMISE/MEDIUM): Ai vào được Thư viện mẫu 3D đang có hai nguồn nói khác nhau; vai chỉ xem (nếu vào được) không thấy hành động sửa danh mục.
