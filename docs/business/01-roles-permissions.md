# 01 — Vai trò và quyền

Chỉ ghi điều giao diện/tài liệu nói ra. Status mọi dòng: INFERRED. Quy tắc kiểm được tương ứng nằm ở `04-business-rules.md`.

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

## Người xem

**Được làm**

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

## Quản trị viên (vai toàn hệ thống)

**Được làm**

- [C] Mở chế độ chi tiết kỹ thuật ở Sơ đồ xử lý — `inputs/ui-strings.jsonl:6884`

## Người ngoài dự án (đã đăng nhập)

**Không được làm**

- [E] Mở mô hình 3D của dự án — `inputs/ui-strings.jsonl:5047`, `INVARIANT: Người dùng không xem/sửa được dữ liệu của người khác hay của vai trò khác.`

## Quản trị dự án

**Được làm**

- [F] Đổi bộ luật (bật/tắt, mức độ, ngưỡng, bộ luật sẵn, khôi phục mặc định) — `inputs/ui-strings.jsonl:9009`, `inputs/ui-strings.jsonl:8969`
- [F] Xuất mô hình mọi định dạng — `inputs/ui-strings.jsonl:6173`, `inputs/ui-strings.jsonl:2799`

## Kỹ sư

**Được làm**

- [F] Xuất mô hình — `inputs/ui-strings.jsonl:6173`, `inputs/ui-strings.jsonl:2799`
- [F] Sửa dự án (kể cả áp cách sửa vi phạm, phục hồi phiên bản nếu được sửa lớp của tầng) — `inputs/git-log.txt:6212`, `inputs/ui-strings.jsonl:6520`

**Không được làm**

- [F] Đổi bộ luật (chỉ đọc) — `inputs/ui-strings.jsonl:9009`

## Người dùng không phải quản trị viên hệ thống

**Không được làm**

- [F] Vào khu Quản trị; thấy “Khu Quản trị chỉ dành cho quản trị viên” — `inputs/ui-strings.jsonl:5436`, `inputs/ui-strings.jsonl:5437`

## Quy tắc liên quan tới quyền

- BR-011 (INVARIANT/HIGH): Vai chỉ xem ở màn tải bản vẽ chỉ thấy danh sách tệp: không có vùng thả mời tải, không có nút "Bắt đầu xử lý"; ở màn bộ hồ sơ, vai không tải được thấy câu nhờ quản trị viên hoặc kỹ sư tải.
- BR-027 (UI_PROMISE/HIGH): "Chạy lại từ bản gốc" mở một lượt mới cho lượt tải hỏng gần nhất; nếu không chạy lại được, màn nói đúng lý do (bản vẽ chưa tải xong, không còn tệp gốc, đã có bản tải mới hơn, đang chạy lại rồi, không còn ở trạng thái hỏng, không có quyền, chạy lại quá nhiều lần, mất mạng); bấm lặp khi đang chạy không mở lượt thứ hai. Màn nói các kết quả đã có, bản vẽ gốc và thiết lập vẫn được giữ.
- BR-039 (INVARIANT/HIGH): Người không có quyền sửa vẫn xem và phóng to bản vẽ ở màn Tỷ lệ nhưng không kéo được đường tham chiếu, không có nút xác nhận, và được nhắc nhờ người có quyền; ở 3D họ thấy câu "Chủ dự án chưa đặt tỷ lệ…" thay vì bị bảo tự đặt.
- BR-041 (UI_PROMISE/HIGH): Nút "Khớp rồi, xác nhận" chỉ dùng được với người có quyền sửa; khi tắt, một dòng dưới nút nói vì sao (còn lỗi, chưa đọc được tỷ lệ, không có quyền); tầng máy không đo được tỷ lệ thì màn nói so với bản vẽ chưa có nghĩa và mời đặt tỷ lệ trước.
- BR-062 (UI_PROMISE/HIGH): Phần chi tiết kỹ thuật và nút đổi nhánh ở Sơ đồ xử lý chỉ hiện cho vai quản trị; vai khác thấy câu giải thích thay vì nút bị ẩn im lặng. Đổi nhánh (nếu có) phải hỏi xác nhận vì bỏ toàn bộ kết quả.
- BR-126 (INVARIANT/HIGH): Người xem vào được mọi màn duyệt tầng và xem bản vẽ, danh sách, số liệu, nhưng không có thao tác sửa nào (thêm/xoá/đổi tầng, duyệt, vẽ, xoá, đổi tên, gộp/tách phòng, chuẩn hoá, căn trục); mỗi màn nói rõ đang ở vai người xem; thông báo về nhân bản/xoá tầng không hiện với người xem.
- BR-127 (UI_PROMISE/MEDIUM): Vai người xem được mô tả khác nhau giữa màn chào và các màn duyệt tầng.
- BR-142 (UI_PROMISE/HIGH): Mái do máy dựng hiện “Mái do máy dựng — cần duyệt”; người có quyền sửa chọn mái và bấm “Duyệt mái” thì thẻ chuyển “Bạn đã duyệt”, trạng thái này còn sau khi tải lại và bước Xử lý không còn báo mái chưa duyệt. Kể cả sau một chuỗi duyệt → sửa → hoàn tác, bấm “Duyệt mái” phải thực sự lưu.
- BR-153 (UI_PROMISE/HIGH): Không sửa được hình học tường khi: không có quyền sửa (công cụ sửa bị gỡ khỏi thanh), đang ở chế độ trực giao lát cắt, hoặc trên màn hình nhỏ — mỗi trường hợp có câu giải thích tương ứng.
- BR-156 (UI_PROMISE/HIGH): Ghim/xoá phép đo thất bại thì báo đúng lý do và phép đo không hiện như đã ghim/đã xoá: dự án chạm giới hạn số phép đo, mã phép đo bị phiên khác dùng, không có quyền ghim/xoá, phép đo đã bị xoá ở nơi khác, lỗi chung “Chưa ghim được phép đo, hãy thử lại”.
- BR-166 (UI_PROMISE/HIGH): Đặt tên phòng ngay trong bảng diện tích thì bảng tự lưu; Esc huỷ tên đang gõ; “Hoàn tác” trả lại tên cũ và không bị tên mới ghi đè sau đó; lưu thất bại thì báo “Không lưu được tên phòng vừa sửa. Thử lại giúp tôi.”; người không có quyền sửa thấy “Bảng chỉ xem — không có quyền sửa tên phòng.”
- BR-173 (UI_PROMISE/HIGH): Phong cách cảnh: người có quyền sửa cài đặt dự án chọn phong cách thì thấy “Đang lưu rồi tải lại…” và phong cách áp cho cả dự án (còn sau tải lại, người khác cũng thấy); người không có quyền chỉ đổi trên máy mình với ghi chú “Chỉ áp dụng trên máy này”; lưu lỗi thì “Chưa lưu được phong cách, cảnh giữ nguyên.” kèm “Thử lại”.
- BR-178 (UI_PROMISE/HIGH): Mô hình 3D chỉ dựng sau khi lớp tường đã được duyệt (trước đó hiện “Mô hình 3D sẽ xuất hiện sau khi bạn duyệt lớp tường.” với nút “Quay lại xem lớp tường”); tầng chưa có tỷ lệ thì không dựng và báo “Chưa dựng được mô hình 3D” / “Máy không đo được tỷ lệ của bản vẽ. Đặt tỷ lệ để dựng mô hình.” (người không có quyền sửa thấy câu nhờ người có quyền đặt tỷ lệ).
- BR-186 (UI_PROMISE/HIGH): Khi thư viện nội thất hoặc phong cách AI không tải được, hay mẫu đã lưu hết hạn/không còn quyền xem, cảnh vẫn mở với hình thay thế và có câu báo rõ (vd. “Một số mẫu nội thất đã lưu không còn trong thư viện hoặc bạn không có quyền xem, đang hiện hình thay thế.”), kể cả với người chỉ xem.
- BR-202 (UI_PROMISE/HIGH): Nếu bộ luật vừa bị đổi ở nơi khác, lượt lưu của người dùng không ghi đè mà báo “Bộ luật vừa được đổi ở nơi khác nên thay đổi của bạn chưa được lưu. Tải lại để xem bản mới nhất.”; mọi trường hợp lưu hỏng đều nói rõ “chưa được lưu” (mất kết nối, ngưỡng ngoài khoảng, vai không còn quyền…) và không hiện trạng thái “Đã lưu”.
- BR-208 (UI_PROMISE/HIGH): Người không phải quản trị dự án không đổi được bộ luật (không có điều khiển bật/tắt, không lưu được); nếu vai bị hạ giữa chừng thì lượt lưu báo “Vai của bạn không còn quyền đổi bộ luật.”
- BR-210 (GIT_INTENT/MEDIUM): Người xem có thấy báo cáo kiểm tra luật hay không đang có hai nguồn nói khác nhau; nếu thấy thì không có nút “Xác nhận đã xử lý” và các cách sửa.
- BR-211 (UI_PROMISE/HIGH): Chỉ Quản trị và Kỹ sư của dự án xuất được; Người xem không xuất được định dạng nào và thấy “Không có quyền xuất bản vẽ” / “Chỉ quản trị viên và kỹ sư mới xuất được bản vẽ…”; nếu máy chủ từ chối thì hiện “Tài khoản này không có quyền xuất mô hình…”.
- BR-224 (UI_PROMISE/HIGH): Người không có quyền xem dữ liệu không gian của dự án thấy “Bạn không có quyền xem dữ liệu không gian của dự án này…”, không thấy cây dữ liệu.
- BR-236 (UI_PROMISE/HIGH): Người chỉ có quyền đọc lịch sử không thấy nút phục hồi (“Vai trò của bạn trên dự án này chỉ đọc được lịch sử, nên nút phục hồi không hiện”), không gắn được nhãn; người không có quyền xem lịch sử thấy “Không đủ quyền xem”.
- BR-240 (UI_PROMISE/HIGH): Lớp cộng tác luôn cho biết ai đang xem (ít nhất chính bạn, hoặc "Chỉ mình bạn đang xem"); người có vai xem thấy "Bạn đang xem, không sửa được"; trạng thái kết nối hiện rõ ("Đang nối phiên cộng tác", "Đang đồng bộ chậm", "Mất kết nối — thay đổi sẽ đồng bộ khi có mạng lại"). Người chỉ xem được bình luận thấy "Bạn chỉ xem được bình luận, không viết được ở dự án này."
- BR-242 (UI_PROMISE/MEDIUM): Đối tượng đang bị người khác giữ hiện "… đang giữ, từ …" và nút "Yêu cầu quyền chỉnh sửa"; người khác đang sửa đối tượng hiện nhãn "… đang chỉnh sửa".
- BR-247 (UI_PROMISE/HIGH): Lưu tầng bị từ chối thì nói lý do cụ thể và việc cần làm: mất quyền ("Bạn không còn quyền sửa tầng này."), hỏng liên kết hình học ("Tầng này có N chỗ hỏng liên kết hình học nên chưa lưu được."), tỷ lệ vừa đổi ("Tỷ lệ tầng này vừa đổi trong lúc bạn sửa. Tải lại để sửa trên số đo mới."), máy chủ không nhận một trường — không báo "Đã lưu".
