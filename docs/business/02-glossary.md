# 02 — Thuật ngữ (lấy từ chữ trên giao diện)

| Thuật ngữ | Nghĩa theo giao diện | Source |
|---|---|---|
| (tạm) | Số đo tính theo tỷ lệ còn ước lượng, chưa xác nhận. | `inputs/ui-strings.jsonl:8687`, `inputs/ui-strings.jsonl:8500` |
| Ai đang xem | Danh sách người đang mở cùng dự án | `inputs/ui-strings.jsonl:9188` |
| AI thêm | Nguồn món đồ: do máy thêm (khác “Bạn thêm”, “Theo bản vẽ”) | `inputs/ui-strings.jsonl:5079`, `inputs/ui-strings.jsonl:5080`, `inputs/ui-strings.jsonl:5081` |
| Bảng phụ | Cột bên của khung 3D chứa Diện tích phòng, Lịch sử thao tác, Thư viện đồ đạc | `inputs/ui-strings.jsonl:10316`, `inputs/ui-strings.jsonl:10434` |
| Bộ hồ sơ | Một lần tải nhiều tờ (PDF nhiều trang hoặc nhiều ảnh) của cùng ngôi nhà, máy tách hình và đề xuất tầng | `inputs/ui-strings.jsonl:9491`, `inputs/ui-strings.jsonl:9467` |
| Bộ luật sẵn | Cấu hình luật dựng sẵn theo loại công trình (Nhà ở, Văn phòng, Nhà xưởng) | `inputs/ui-strings.jsonl:8979`, `inputs/ui-strings.jsonl:514`, `inputs/ui-strings.jsonl:516`, `inputs/ui-strings.jsonl:518` |
| Các tầng là các căn hộ riêng | Chế độ mỗi bản vẽ là một căn hộ; 3D dựng từng căn, không chồng tầng, không cần cao độ. | `inputs/ui-strings.jsonl:7834`, `inputs/ui-strings.jsonl:7835` |
| Cao độ | Độ cao của sàn tầng; tầng hầm có cao độ âm / Cao trình mặt sàn của tầng so với mốc ±0.000, đơn vị m; tầng hầm có cao độ âm. | `inputs/ui-strings.jsonl:7288`, `inputs/ui-strings.jsonl:7281`, `inputs/ui-strings.jsonl:7975`, `inputs/ui-strings.jsonl:809` |
| Chạy lại từ bản gốc | Mở lượt mới từ tệp gốc đã lưu của lượt tải hỏng, không cần tải lại | `inputs/ui-strings.jsonl:6696`, `inputs/docs/AppBack/docs/contracts/openapi.descriptions.md:271` |
| Chất lượng hình | Mức chi tiết hiển thị (Tự động/Thấp/Vừa/cao), chỉ lưu trên máy | `inputs/ui-strings.jsonl:5018`, `inputs/ui-strings.jsonl:5017` |
| Chiều cao tầng (sàn–sàn) | Khoảng cách từ sàn tầng này tới sàn tầng trên | `inputs/ui-strings.jsonl:7287` |
| Chiều cao thông thuỷ | Chiều cao thông thuỷ (của tầng ở bước khai báo, của phòng ở Duyệt phòng); khác chiều cao tầng đúng bằng chiều dày sàn/trần. | `inputs/ui-strings.jsonl:816`, `inputs/ui-strings.jsonl:8306`, `inputs/ui-strings.jsonl:8406` |
| Chủ sở hữu | Chủ dự án; luôn giữ quyền quản trị dự án, không đổi vai hay gỡ được. / Chủ dự án; luôn giữ quyền quản trị, không đổi vai hay gỡ được | `inputs/ui-strings.jsonl:2807`, `inputs/ui-strings.jsonl:2808`, `inputs/ui-strings.jsonl:6257`, `inputs/ui-strings.jsonl:6269` |
| Chuẩn hoá tên | Đưa tên phòng về kiểu câu (viết hoa chữ đầu) sau khi xem trước. | `inputs/ui-strings.jsonl:8325`, `inputs/ui-strings.jsonl:8351` |
| Cô lập | Công tắc chỉ hiện đối tượng đang chọn | `inputs/ui-strings.jsonl:10481`, `inputs/ui-strings.jsonl:10535` |
| Cốt | Cao độ so với mốc ±0.000 | `inputs/ui-strings.jsonl:9561`, `inputs/docs/AppBack/docs/thiet-ke-bo-ho-so.md:18` |
| Cột BTCT | Đoạn dày bất thường, có thể là cột bê tông cốt thép; cần xem tay, lô chuẩn hoá không đổi. | `inputs/ui-strings.jsonl:8474`, `inputs/ui-strings.jsonl:8501`, `inputs/ui-strings.jsonl:8522` |
| Diện tích thông thuỷ | Diện tích trừ nửa bề dày tường bao | `inputs/ui-strings.jsonl:4869`, `inputs/ui-strings.jsonl:8431` |
| Diện tích tim tường | Diện tích tính theo đường tim tường của ranh phòng | `inputs/ui-strings.jsonl:4870`, `inputs/ui-strings.jsonl:8430` |
| dòng mặt cắt | Hình mặt cắt được đưa vào danh sách tầng như một dòng riêng, ẩn khỏi 3D, dùng để đọc cốt | `inputs/ui-strings.jsonl:9539`, `inputs/ui-strings.jsonl:4704` |
| Dung sai | Ngưỡng lệch cho phép giữa mô hình và bản vẽ gốc | `inputs/ui-strings.jsonl:10169`, `inputs/ui-strings.jsonl:10184` |
| Dung sai bắt điểm | Khoảng cách để các điểm được bắt dính nhau; "Chỉ đổi khi máy đọc sai nhiều." | `inputs/ui-strings.jsonl:7472`, `inputs/ui-strings.jsonl:7471` |
| Duyệt mái | Xác nhận mái do máy dựng là đúng | `inputs/ui-strings.jsonl:5023`, `inputs/ui-strings.jsonl:4227` |
| Dự án | Một công trình được số hoá từ bản vẽ, gồm nhiều tầng | `inputs/routes.md:14`, `inputs/ui-strings.jsonl:5999` |
| Dữ liệu dự án (.json) | Toàn bộ dữ liệu dự án cho người nối sang hệ khác | `inputs/ui-strings.jsonl:6211`, `inputs/ui-strings.jsonl:6215` |
| Dữ liệu minh hoạ | Số liệu mẫu trên trang giới thiệu, không phải dự án thật | `inputs/ui-strings.jsonl:6597`, `inputs/ui-strings.jsonl:6622` |
| Đã được thay thế bởi | Luật cũ được thay bằng luật khác | `inputs/ui-strings.jsonl:8991`, `inputs/ui-strings.jsonl:2728` |
| Đã tự xử lý | Hệ thống tự dời/xoay/ẩn/chỉnh cỡ món đồ trên cảnh, không đổi dữ liệu đã lưu | `inputs/ui-strings.jsonl:5003`, `inputs/ui-strings.jsonl:5007` |
| Đăng nhập một lần của công ty | Tài khoản do quản trị viên công ty quản lý (SSO); không đổi mật khẩu trong ứng dụng. | `inputs/ui-strings.jsonl:5358`, `inputs/ui-strings.jsonl:5352` |
| Điểm luật | Điểm kiểm tra luật = 100 − 8 × lỗi nghiêm trọng − 3 × cảnh báo − 1 × gợi ý, thấp nhất 0; không phải chất lượng ảnh. | `inputs/ui-strings.jsonl:7979`, `inputs/ui-strings.jsonl:7980` |
| Đoạn tham chiếu | Đoạn người dùng kéo dọc một cạnh đã biết rồi nhập chiều dài thật | `inputs/ui-strings.jsonl:7052`, `inputs/ui-strings.jsonl:7064` |
| Đường cổ điển | Thuật toán không học máy dùng khi tắt AI | `inputs/ui-strings.jsonl:5547`, `inputs/ui-strings.jsonl:5504` |
| Ghi đè | Cao độ đang nhập tay, khác cao độ tính từ các tầng dưới. | `inputs/ui-strings.jsonl:7907`, `inputs/ui-strings.jsonl:7893` |
| Ghi nhớ máy này | Giữ phiên sau khi đóng trình duyệt; mặc định bật. | `inputs/ui-strings.jsonl:716`, `commit 2e46ff97 (AppFront)` |
| Ghim phép đo | Lưu phép đo vào danh sách phép đo của dự án | `inputs/ui-strings.jsonl:10088`, `inputs/ui-strings.jsonl:10131` |
| Giao trục neo | Giao điểm trục dùng làm gốc khi di chuyển tầng để căn lên tầng gốc. | `inputs/ui-strings.jsonl:7644`, `inputs/ui-strings.jsonl:7645` |
| Gốc ±0.000 | Gốc toạ độ, phải nằm ở một giao trục (cần ít nhất một trục ngang và một trục dọc). | `inputs/ui-strings.jsonl:7643`, `inputs/ui-strings.jsonl:7679`, `inputs/ui-strings.jsonl:7681` |
| Gợi ý | Chỗ có nét vẽ máy chưa nhận ra là gì (có thể là đồ, cũng có thể là chữ số); chưa nhận thì không dựng 3D. | `inputs/ui-strings.jsonl:8141` |
| Hạn dùng | Thời gian liên kết chia sẻ còn mở được | `inputs/ui-strings.jsonl:6251` |
| Hàng đợi ngoại tuyến | Các thay đổi làm khi mất mạng/hết phiên, giữ trên máy chờ gửi. | `inputs/ui-strings.jsonl:9256`, `inputs/ui-strings.jsonl:3499` |
| Hình | Một hình vẽ trên một trang (mặt bằng, mặt cắt, mặt đứng, mái…); một tờ có thể chứa nhiều hình | `inputs/ui-strings.jsonl:9512`, `inputs/docs/AppBack/docs/thiet-ke-bo-ho-so.md:17` |
| Họ model | Loại mô hình AI: Tách lớp tường, Nhận diện cửa và đồ đạc, Đọc kích thước | `inputs/ui-strings.jsonl:3052`, `inputs/ui-strings.jsonl:5539`, `inputs/ui-strings.jsonl:5540`, `inputs/ui-strings.jsonl:5541` |
| Hoãn lại | Đóng bảng xung đột mà không chọn bản nào; không ghi đè gì, xung đột vẫn còn | `inputs/ui-strings.jsonl:9223`, `inputs/ui-strings.jsonl:9225` |
| Huấn luyện tại chỗ | Nguồn phiên bản model: do lượt huấn luyện tạo; khác “Bản gốc”, “Tải lên” | `inputs/ui-strings.jsonl:5553`, `inputs/ui-strings.jsonl:5554`, `inputs/ui-strings.jsonl:5555` |
| IoU | Độ khớp vùng máy đoán với vùng chuẩn, 0–1, càng gần 1 càng tốt | `inputs/ui-strings.jsonl:5612` |
| Khe hở | Chỗ hở giữa các đoạn tường khiến phòng không khép kín và chưa tính được diện tích | `inputs/ui-strings.jsonl:10576`, `inputs/ui-strings.jsonl:10359` |
| Không chuẩn | Độ dày tường lệch quá dung sai so với nhóm độ dày chuẩn. | `inputs/ui-strings.jsonl:8560`, `inputs/ui-strings.jsonl:8607` |
| Kích thước bao | Kích thước hộp bao của mẫu 3D trong thư viện | `inputs/ui-strings.jsonl:5453` |
| Kiểm tra trước khi xuất | Khối liệt kê việc còn dở trước khi xuất | `inputs/ui-strings.jsonl:6145` |
| Kỹ sư | Vai được sửa dự án (bản vẽ, tầng, cài đặt), không vào khu Quản trị. | `inputs/ui-strings.jsonl:5877`, `inputs/ui-strings.jsonl:7525`, `inputs/ui-strings.jsonl:7526` |
| Lát cắt | Hình cắt các tầng theo đúng tỷ lệ chiều cao, kèm "Thang cao độ". | `inputs/ui-strings.jsonl:7880`, `inputs/ui-strings.jsonl:7881`, `inputs/ui-strings.jsonl:7884` |
| Liên kết chia sẻ | Đường dẫn cho người ngoài xem dự án chỉ đọc, có hạn dùng | `inputs/ui-strings.jsonl:6248`, `inputs/ui-strings.jsonl:6250` |
| Lỗi đặt đồ | Món đồ đặt sai chỗ (ngoài nhà, chồng, chắn cửa, lấn tường) | `inputs/ui-strings.jsonl:4996`, `inputs/ui-strings.jsonl:4223` |
| Luật kiểm | Các luật ghép tầng/mái mức lỗi, cảnh báo, gợi ý; cảnh báo phải bấm "Đã xem" | `inputs/ui-strings.jsonl:9555`, `inputs/docs/AppBack/docs/thiet-ke-bo-ho-so.md:450` |
| Lượt xử lý | Một lần AI chạy các bước trên bản vẽ của một tầng | `inputs/ui-strings.jsonl:6889`, `inputs/ui-strings.jsonl:6905` |
| Mã dự án | Mã ngắn để tra cứu nhanh, tự tạo từ tên và sửa được | `inputs/ui-strings.jsonl:7419`, `inputs/ui-strings.jsonl:7301` |
| Ma trận quyền theo vai trò | Bảng cho biết mỗi vai được hay không được: Tải bản vẽ, Sửa hình học, Duyệt QC, Đổi bộ luật, Xuất, Chia sẻ, Quản lý người dùng. | `inputs/ui-strings.jsonl:5752`, `inputs/ui-strings.jsonl:3147`, `inputs/ui-strings.jsonl:3149`, `inputs/ui-strings.jsonl:3155` |
| Mái do máy dựng | Mái máy dựng từ bộ hồ sơ; luôn phải bấm "Duyệt mái" thì tầng mới sẵn sàng | `inputs/ui-strings.jsonl:6948`, `inputs/docs/AppBack/docs/thiet-ke-bo-ho-so.md:36` |
| Máy chưa chắc | Kết quả nhận diện có độ tin cậy thấp, cần người xem kỹ. | `inputs/ui-strings.jsonl:8623`, `inputs/ui-strings.jsonl:8698`, `inputs/ui-strings.jsonl:8110` |
| Mặt cắt | Bản vẽ mặt cắt tải lên như một dòng tầng; được đánh dấu để không tính là tầng và ẩn khỏi 3D. | `inputs/ui-strings.jsonl:7855`, `inputs/ui-strings.jsonl:7862`, `inputs/ui-strings.jsonl:8048` |
| Mâu thuẫn giữa các nguồn | Hai nguồn (mặt bằng, mặt cắt, mặt đứng…) cho giá trị lệch nhau quá dung sai; người duyệt phải chọn nguồn | `inputs/ui-strings.jsonl:9554`, `inputs/docs/AppBack/docs/thiet-ke-bo-ho-so.md:354` |
| Model nền | Mạng có sẵn để bắt đầu học (mitB0 nhỏ nhanh / mitB1 lớn chính xác hơn) | `inputs/ui-strings.jsonl:5633`, `inputs/ui-strings.jsonl:5640`, `inputs/ui-strings.jsonl:5712`, `inputs/ui-strings.jsonl:5713` |
| Món đồ bày sẵn | Đồ hệ thống tự bày theo phòng/bản vẽ; sửa hoặc xoá có giới hạn | `inputs/ui-strings.jsonl:10323`, `inputs/ui-strings.jsonl:4178` |
| Mô hình 3D, bản rút gọn (.glb) | Mô hình ba chiều không vật liệu, đồ nội thất là hộp | `inputs/ui-strings.jsonl:6208`, `inputs/ui-strings.jsonl:6212` |
| người có quyền sửa dự án | Cách UI gọi chung người làm được thao tác sửa (Quản trị viên, Kỹ sư) khi khuyên Người xem nhờ giúp. | `inputs/ui-strings.jsonl:8653`, `inputs/ui-strings.jsonl:7050` |
| Người xem | Vai chỉ xem, không sửa bản vẽ, tầng hay cài đặt. | `inputs/ui-strings.jsonl:5878`, `inputs/ui-strings.jsonl:7524` |
| Ngưỡng chung | Dung sai hình học dùng chung cho nhiều luật | `inputs/ui-strings.jsonl:8973`, `inputs/ui-strings.jsonl:8975` |
| Ngưỡng tin cậy | Mức tin cậy dưới đó đối tượng AI nhận diện được coi là cần xem lại | `inputs/ui-strings.jsonl:7473`, `inputs/ui-strings.jsonl:7584` |
| Nhánh ảnh quét | Đường xử lý chạy sáu bước nhận dạng trên ảnh | `inputs/ui-strings.jsonl:6825`, `inputs/ui-strings.jsonl:6826` |
| Nhóm luật | Hình học, Lưu thông, Diện tích, Ghi chú, Cao độ tầng | `inputs/ui-strings.jsonl:8937`, `inputs/ui-strings.jsonl:8920`, `inputs/ui-strings.jsonl:8921`, `inputs/ui-strings.jsonl:8922`, `inputs/ui-strings.jsonl:8923`, `inputs/ui-strings.jsonl:8924` |
| Nướng ánh sáng | Máy chủ tính sẵn ánh sáng cho cảnh để xem đẹp hơn; kết quả bật/tắt bằng “Xem ánh sáng nướng” | `inputs/ui-strings.jsonl:4909`, `inputs/ui-strings.jsonl:4912` |
| Phiên bản gốc | Bản bên trái khi so sánh; “Phiên bản đối chiếu” là bản còn lại | `inputs/ui-strings.jsonl:6336`, `inputs/ui-strings.jsonl:6337` |
| Phong cách | Bộ vật liệu/màu của cảnh; người có quyền lưu cho cả dự án | `inputs/ui-strings.jsonl:5033`, `inputs/ui-strings.jsonl:5029` |
| Quản trị viên | Vai toàn hệ thống cao nhất: vào khu Quản trị, mời và đổi vai người dùng; ở khu Quản trị nhãn ngắn là “Quản trị”, kèm mô tả “(quản lý cả hệ thống)”. | `inputs/ui-strings.jsonl:10606`, `inputs/ui-strings.jsonl:5873`, `inputs/ui-strings.jsonl:5876`, `inputs/ui-strings.jsonl:7522` |
| Quy chuẩn | Bước 5: kiểm mô hình không gian theo bộ luật của dự án | `inputs/routes.md:44`, `inputs/ui-strings.jsonl:8891` |
| Quyền trong riêng dự án này | Quyền đặt riêng cho một thành viên trong một dự án (“Theo vai hệ thống”, “Được sửa”, “Chỉ xem”) — đang có mâu thuẫn về việc tồn tại. | `inputs/ui-strings.jsonl:7440`, `inputs/ui-strings.jsonl:7515`, `inputs/ui-strings.jsonl:7516`, `inputs/ui-strings.jsonl:7517` |
| siêu dữ liệu | Bản chỉ còn thông tin cơ bản, mất nội dung | `inputs/ui-strings.jsonl:6474` |
| So sánh hai bên | Trái: bản vẽ gốc, phải: đã nhận diện. | `inputs/ui-strings.jsonl:8825` |
| Soi trên từng tầng | Phạm vi luật: từng tầng hay “Soi trên cả công trình” | `inputs/ui-strings.jsonl:2729`, `inputs/ui-strings.jsonl:2730` |
| Số vòng | Số lần máy đọc hết bộ dữ liệu để học, 1–300 | `inputs/ui-strings.jsonl:5641`, `inputs/ui-strings.jsonl:5689` |
| Tách tầng | Xem các tầng tách rời theo phương đứng; mức tách chỉnh bằng “Độ tách” | `inputs/ui-strings.jsonl:10436`, `inputs/ui-strings.jsonl:10505` |
| tạm tính, chưa đặt tỷ lệ | Diện tích ước lượng khi tầng chưa hiệu chỉnh tỷ lệ, có thể lệch | `inputs/ui-strings.jsonl:6062`, `inputs/ui-strings.jsonl:9123` |
| Tầng gốc | Tầng làm mốc để căn trục các tầng khác. | `inputs/ui-strings.jsonl:7593`, `inputs/ui-strings.jsonl:7640` |
| Tệp chưa gán tầng | Khay chứa tệp đã chọn nhưng chưa thuộc tầng nào | `inputs/ui-strings.jsonl:9699`, `inputs/ui-strings.jsonl:9748` |
| Tệp đã xuất | Danh sách 20 tệp gần nhất trên trình duyệt này | `inputs/ui-strings.jsonl:6078`, `inputs/ui-strings.jsonl:6076` |
| Theo vai hệ thống | Quyền trong dự án lấy theo vai toàn hệ thống của người đó | `inputs/ui-strings.jsonl:7515` |
| Thu hồi | Cắt liên kết chia sẻ ngay; không lấy lại được | `inputs/ui-strings.jsonl:6242`, `inputs/ui-strings.jsonl:6240` |
| Tim tường | Đường giữa bề dày tường; diện tích "tim tường" đo theo đường này. | `inputs/ui-strings.jsonl:8633`, `inputs/ui-strings.jsonl:8411`, `inputs/ui-strings.jsonl:8430` |
| Tự tính cao độ | Công tắc: cao độ tính tự động từ chiều cao các tầng dưới. | `inputs/ui-strings.jsonl:7895`, `inputs/ui-strings.jsonl:7891` |
| Từng việc / Tổng thể | Hai chế độ nhìn của khung bản vẽ duyệt (phím F). | `inputs/ui-strings.jsonl:8819`, `inputs/ui-strings.jsonl:8821`, `inputs/ui-strings.jsonl:8822` |
| Tỷ lệ bản vẽ | Số milimét thực tế ứng với một điểm ảnh của bản vẽ / Quy đổi từ điểm ảnh sang mm thật; gốc của mọi số đo | `inputs/ui-strings.jsonl:7474`, `inputs/ui-strings.jsonl:7585`, `inputs/ui-strings.jsonl:7036`, `inputs/ui-strings.jsonl:7219` |
| Tỷ lệ ước lượng | Tỷ lệ máy đoán hoặc người dùng chấp nhận số máy mà chưa đo kích thước thật; số đo kèm ≈ | `inputs/ui-strings.jsonl:4768`, `inputs/ui-strings.jsonl:4786` |
| Vai (toàn hệ thống) | Vai gắn với người dùng, áp dụng cho mọi dự án của người đó. | `inputs/ui-strings.jsonl:7438`, `inputs/ui-strings.jsonl:7447` |
| Vòng tường hở | Chỗ tường chưa khép kín khiến máy không dò được phòng. | `inputs/ui-strings.jsonl:8315`, `inputs/ui-strings.jsonl:8317` |
| Vô hiệu hoá | Khoá tài khoản (không đăng nhập được) nhưng giữ lại để bật lại sau. | `inputs/ui-strings.jsonl:5796`, `inputs/ui-strings.jsonl:754` |
| vùng lệch | Chỗ mô hình sinh ra lệch khỏi bản vẽ gốc | `inputs/ui-strings.jsonl:10280`, `inputs/ui-strings.jsonl:10193` |
| Vùng nguy hiểm | Nhóm thao tác không hoàn tác được (xoá mọi tầng, xoá dự án) | `inputs/ui-strings.jsonl:7564`, `inputs/ui-strings.jsonl:7448` |
| Xem hộp gốc | Bật khung hộp vị trí gốc của món chưa bố trí được | `inputs/ui-strings.jsonl:5002`, `inputs/ui-strings.jsonl:5001` |
| Xoá hẳn | Xoá người dùng khỏi hệ thống, gỡ ghi công trong lịch sử, không hoàn tác. | `inputs/ui-strings.jsonl:5775`, `inputs/ui-strings.jsonl:5826` |
| Yêu cầu quyền truy cập | Lời xin quyền gửi tới chủ/quản trị dự án từ màn Không có quyền. | `inputs/ui-strings.jsonl:3320`, `inputs/ui-strings.jsonl:9159` |
