# 05 — Vòng đời trạng thái (chỉ trạng thái người dùng nhìn thấy trên giao diện)

## Luồng A — Truy cập, tài khoản, vai trò, quản trị người dùng

### Tài khoản người dùng (khu Quản trị)

| Trạng thái (chữ UI) | Nghĩa | Source |
|---|---|---|
| Chờ chấp nhận | Đã được mời, chưa nhận lời mời | `inputs/ui-strings.jsonl:5880` |
| Lời mời đã hết hạn | Đang chờ nhưng liên kết mời đã quá hạn; cần gửi lại | `inputs/ui-strings.jsonl:5793` |
| Đang hoạt động | Đăng nhập và làm việc được | `inputs/ui-strings.jsonl:5879` |
| Đã vô hiệu hoá | Không đăng nhập được, phiên và lời mời đang chờ bị thu hồi | `inputs/ui-strings.jsonl:5881`, `inputs/docs/AppBack/docs/contracts/openapi.descriptions.md:478` |

**Chuyển trạng thái**

- (chưa có) → Chờ chấp nhận: Quản trị viên bấm “Gửi lời mời” — `inputs/ui-strings.jsonl:5807`, `inputs/ui-strings.jsonl:5835`
- Chờ chấp nhận → Đang hoạt động: Người được mời bấm “Nhận lời mời” với liên kết còn hạn — `inputs/ui-strings.jsonl:717`, `inputs/ui-strings.jsonl:5965`
- Lời mời đã hết hạn → Chờ chấp nhận: Quản trị viên bấm “Gửi lại” — `inputs/ui-strings.jsonl:5794`, `inputs/ui-strings.jsonl:5839`
- Đang hoạt động → Đã vô hiệu hoá: Quản trị viên bấm “Vô hiệu hoá” — `inputs/ui-strings.jsonl:5796`, `inputs/ui-strings.jsonl:5832`
- Chờ chấp nhận → Đã vô hiệu hoá: Quản trị viên vô hiệu hoá người đang chờ; liên kết mời mất hiệu lực — `commit f216c4a9 (AppBack)`, `inputs/docs/AppBack/docs/contracts/openapi.descriptions.md:478`
- Đã vô hiệu hoá → Đang hoạt động: Quản trị viên bấm “Bật lại” — `inputs/ui-strings.jsonl:5797`, `inputs/ui-strings.jsonl:5833`
- (mọi trạng thái) → (không còn trong danh sách): Quản trị viên “Xoá hẳn” sau khi gõ đúng thư điện tử — `inputs/ui-strings.jsonl:5780`, `inputs/ui-strings.jsonl:5837`, `inputs/docs/AppBack/docs/contracts/openapi.descriptions.md:458`

### Liên kết lời mời

| Trạng thái (chữ UI) | Nghĩa | Source |
|---|---|---|
| Đang kiểm tra lời mời… | Trang đang xác minh liên kết | `inputs/ui-strings.jsonl:5960` |
| Nhận lời mời | Liên kết hợp lệ, hiện biểu mẫu đặt họ tên và mật khẩu | `inputs/ui-strings.jsonl:761`, `inputs/ui-strings.jsonl:762` |
| Lời mời đã hết hạn hoặc đã được gửi lại bằng thư mới | Quá hạn hoặc đã có thư mời mới hơn | `inputs/ui-strings.jsonl:5955` |
| Lời mời này đã được nhận | Tài khoản đã được tạo từ liên kết này | `inputs/ui-strings.jsonl:5956` |
| Liên kết lời mời không đúng | Liên kết bị chép sai/thiếu | `inputs/ui-strings.jsonl:5954` |

**Chuyển trạng thái**

- Nhận lời mời → Lời mời này đã được nhận: Gửi biểu mẫu thành công — `inputs/ui-strings.jsonl:5965`, `inputs/ui-strings.jsonl:5956`
- Nhận lời mời → Lời mời đã hết hạn hoặc đã được gửi lại bằng thư mới: Quá hạn trong thư, hoặc quản trị viên gửi lại lời mời — `inputs/ui-strings.jsonl:10620`, `inputs/ui-strings.jsonl:10611`, `inputs/docs/AppBack/docs/contracts/openapi.descriptions.md:466`

### Liên kết đặt lại mật khẩu

| Trạng thái (chữ UI) | Nghĩa | Source |
|---|---|---|
| Đặt lại mật khẩu | Liên kết hợp lệ, nhập mật khẩu mới | `inputs/ui-strings.jsonl:771` |
| Mật khẩu mới đã có hiệu lực. | Đã đặt xong | `inputs/ui-strings.jsonl:774` |
| Liên kết đã hết hạn hoặc đã được dùng. | Không dùng lại được; phải xin liên kết mới | `inputs/ui-strings.jsonl:775` |

**Chuyển trạng thái**

- Đặt lại mật khẩu → Mật khẩu mới đã có hiệu lực.: Bấm “Đổi mật khẩu” với hai ô hợp lệ — `inputs/ui-strings.jsonl:723`, `inputs/ui-strings.jsonl:777`
- Mật khẩu mới đã có hiệu lực. → Liên kết đã hết hạn hoặc đã được dùng.: Mở lại cùng liên kết — `inputs/ui-strings.jsonl:775`

### Phiên đăng nhập

| Trạng thái (chữ UI) | Nghĩa | Source |
|---|---|---|
| Chưa đăng nhập | Khách, chỉ thấy trang giới thiệu/đăng nhập | `inputs/ui-strings.jsonl:5936` |
| Đang mở phiên | Đang khôi phục phiên khi mở ứng dụng | `inputs/ui-strings.jsonl:5162` |
| Đã đăng nhập | Làm việc được theo vai | `inputs/ui-strings.jsonl:5940`, `inputs/ui-strings.jsonl:5941` |
| Phiên đăng nhập đã kết thúc. Hãy đăng nhập lại. | Hết hạn hoặc bị thu hồi; mọi thao tác cần đăng nhập bị chặn | `inputs/ui-strings.jsonl:780` |

**Chuyển trạng thái**

- Chưa đăng nhập → Đã đăng nhập: Đăng nhập đúng hoặc nhận lời mời thành công — `inputs/ui-strings.jsonl:785`, `inputs/ui-strings.jsonl:770`
- Đã đăng nhập → Chưa đăng nhập: Bấm “Đăng xuất” và xác nhận — `inputs/ui-strings.jsonl:139`, `inputs/ui-strings.jsonl:142`
- Đã đăng nhập → Phiên đăng nhập đã kết thúc. Hãy đăng nhập lại.: Phiên hết hạn; đổi mật khẩu ở máy khác; bị vô hiệu hoá — `inputs/ui-strings.jsonl:661`, `inputs/ui-strings.jsonl:5394`, `inputs/docs/AppBack/docs/contracts/openapi.descriptions.md:478`
- Đã đăng nhập → Chưa đăng nhập: Bỏ chọn “Ghi nhớ máy này” rồi đóng trình duyệt — `commit 2e46ff97 (AppFront)`

### Thông báo

| Trạng thái (chữ UI) | Nghĩa | Source |
|---|---|---|
| chưa đọc | Mới, được đếm vào số chưa đọc | `inputs/ui-strings.jsonl:9438` |
| Đã đánh dấu là đã đọc | Không còn tính vào số chưa đọc | `inputs/ui-strings.jsonl:9454` |
| Đã chấp nhận | Thông báo lời mời dự án đã được chấp nhận | `inputs/ui-strings.jsonl:9457` |

**Chuyển trạng thái**

- chưa đọc → Đã đánh dấu là đã đọc: “Đánh dấu đã đọc” hoặc “Đánh dấu đã đọc hết” — `inputs/ui-strings.jsonl:9437`, `inputs/ui-strings.jsonl:9415`
- chưa đọc → Đã chấp nhận: Bấm “Chấp nhận” trên thông báo được mời vào dự án — `inputs/ui-strings.jsonl:9442`, `inputs/ui-strings.jsonl:9456`

### Kết nối và đồng bộ

| Trạng thái (chữ UI) | Nghĩa | Source |
|---|---|---|
| Kết nối bình thường | Không có việc chờ | `inputs/ui-strings.jsonl:9264` |
| Kết nối chậm, thao tác có thể trễ. | Mạng chậm | `inputs/ui-strings.jsonl:9275` |
| Mất kết nối máy chủ | Không liên lạc được máy chủ | `inputs/ui-strings.jsonl:5169` |
| Đăng nhập lại để lưu … thay đổi chờ đồng bộ. | Phiên đã hết, thay đổi đang giữ trên máy | `inputs/ui-strings.jsonl:3498` |
| Đã đồng bộ xong. | Thay đổi chờ đã gửi hết | `inputs/ui-strings.jsonl:9274` |

**Chuyển trạng thái**

- Đăng nhập lại để lưu … thay đổi chờ đồng bộ. → Đã đồng bộ xong.: Bấm “Đăng nhập lại” và đăng nhập thành công — `inputs/ui-strings.jsonl:3505`, `inputs/ui-strings.jsonl:3499`

## Luồng B — Dự án, giới thiệu sản phẩm, chia sẻ, cộng tác

### Trạng thái dự án (danh sách dự án)

| Trạng thái (chữ UI) | Nghĩa | Source |
|---|---|---|
| Chưa có bản vẽ | Dự án đã tạo nhưng chưa tải bản vẽ nào | `inputs/ui-strings.jsonl:6038`, `inputs/ui-strings.jsonl:5979` |
| Đang xử lý | AI đang đọc bản vẽ ("AI đang đọc bản vẽ") | `inputs/ui-strings.jsonl:6039`, `inputs/ui-strings.jsonl:5980` |
| Cần duyệt | Đã xử lý, còn đối tượng chờ người duyệt | `inputs/ui-strings.jsonl:6040` |
| Hoàn thành | Đã duyệt xong | `inputs/ui-strings.jsonl:6041`, `inputs/ui-strings.jsonl:5973` |

**Chuyển trạng thái**

- Chưa có bản vẽ → Đang xử lý: Tải bản vẽ lên — `inputs/ui-strings.jsonl:6057`, `inputs/ui-strings.jsonl:5980`
- Đang xử lý → Cần duyệt: AI xử lý xong — `inputs/ui-strings.jsonl:5970`, `inputs/ui-strings.jsonl:6055`
- Cần duyệt → Hoàn thành: Duyệt xong ("x/y tường đã duyệt" đủ) — `inputs/ui-strings.jsonl:6063`, `inputs/ui-strings.jsonl:5973`

### Bước của dự án (thanh bước)

| Trạng thái (chữ UI) | Nghĩa | Source |
|---|---|---|
| đã xong | Bước đã hoàn tất | `inputs/ui-strings.jsonl:5192` |
| còn việc | Bước đã bắt đầu, còn việc phải làm | `inputs/ui-strings.jsonl:5193` |
| chưa xong | Bước chưa làm | `inputs/ui-strings.jsonl:5194` |
| đang mở | Bước đang hiển thị | `inputs/ui-strings.jsonl:5195` |

### Liên kết chia sẻ

| Trạng thái (chữ UI) | Nghĩa | Source |
|---|---|---|
| đang dùng được | Còn hạn, chưa thu hồi; mở được | `inputs/ui-strings.jsonl:3956` |
| đã hết hạn | Quá hạn dùng; người mở thấy "Liên kết đã hết hạn…" | `inputs/ui-strings.jsonl:3957`, `inputs/ui-strings.jsonl:9144` |
| đã thu hồi | Người chia sẻ đã thu hồi; không lấy lại được | `inputs/ui-strings.jsonl:3958`, `inputs/ui-strings.jsonl:9143` |

**Chuyển trạng thái**

- (chưa có) → đang dùng được: Bấm "Tạo liên kết" — `inputs/ui-strings.jsonl:6252`, `inputs/ui-strings.jsonl:643`
- đang dùng được → đã hết hạn: Hết "Hạn dùng" đã chọn — `inputs/ui-strings.jsonl:6251`, `inputs/ui-strings.jsonl:9144`
- đang dùng được → đã thu hồi: Bấm "Thu hồi" và xác nhận — `inputs/ui-strings.jsonl:6242`, `inputs/ui-strings.jsonl:644`

### Thành viên dự án

| Trạng thái (chữ UI) | Nghĩa | Source |
|---|---|---|
| Chờ chấp nhận | Đã gửi lời mời, chưa vào dự án | `inputs/ui-strings.jsonl:7439`, `inputs/ui-strings.jsonl:7509` |
| Thành viên | Đã có quyền trong dự án | `inputs/ui-strings.jsonl:7437` |

**Chuyển trạng thái**

- Chờ chấp nhận → Thành viên: Người được mời chấp nhận — `inputs/ui-strings.jsonl:7509`
- Thành viên → (không còn quyền): Bấm "Gỡ" và xác nhận — `inputs/ui-strings.jsonl:7441`, `inputs/ui-strings.jsonl:7529`

### Chỉ báo lưu tự động

| Trạng thái (chữ UI) | Nghĩa | Source |
|---|---|---|
| Chưa có thay đổi | Không có gì cần lưu | `inputs/ui-strings.jsonl:682` |
| Có thay đổi chờ đồng bộ | Có thay đổi chưa gửi | `inputs/ui-strings.jsonl:683` |
| Đang lưu… | Đang gửi lên máy chủ | `inputs/ui-strings.jsonl:684` |
| Đã lưu lúc {{time}} | Máy chủ đã nhận thay đổi | `inputs/ui-strings.jsonl:649` |
| Lưu thất bại. Hệ thống sẽ thử lưu lại ở lần chỉnh sửa tới. | Lần lưu vừa rồi hỏng | `inputs/ui-strings.jsonl:685` |
| Ngoại tuyến — sẽ lưu khi có mạng | Mất mạng, thay đổi giữ lại chờ gửi | `inputs/ui-strings.jsonl:686` |

**Chuyển trạng thái**

- Có thay đổi chờ đồng bộ → Đang lưu…: Tự lưu sau khi sửa — `inputs/ui-strings.jsonl:684`
- Đang lưu… → Đã lưu lúc {{time}}: Máy chủ nhận — `inputs/ui-strings.jsonl:649`
- Đang lưu… → Ngoại tuyến — sẽ lưu khi có mạng: Mất mạng — `inputs/ui-strings.jsonl:686`, `commit 6cb9e427 (AppFront)`

### Phiên cộng tác

| Trạng thái (chữ UI) | Nghĩa | Source |
|---|---|---|
| Đang nối phiên cộng tác | Đang kết nối | `inputs/ui-strings.jsonl:9196` |
| Đang đồng bộ chậm | Kết nối chậm | `inputs/ui-strings.jsonl:9197` |
| Đang làm việc riêng | Không có người khác cùng phiên | `inputs/ui-strings.jsonl:9198` |
| Mất kết nối — thay đổi sẽ đồng bộ khi có mạng lại | Mất mạng, thay đổi chờ gửi | `inputs/ui-strings.jsonl:9199` |

## Luồng C — Tải bản vẽ và xử lý (tải bản vẽ tầng, chất lượng ảnh đầu vào, bộ hồ sơ nhiều tờ, xử lý, xử lý thất bại, sơ đồ xử lý, tỷ lệ bản vẽ, so với bản vẽ)

### Bộ hồ sơ

| Trạng thái (chữ UI) | Nghĩa | Source |
|---|---|---|
| Đang tải bộ hồ sơ lên | Các tệp đang được gửi lên | `inputs/ui-strings.jsonl:9466` |
| Bộ hồ sơ tải dở | Tải chưa xong nên máy chưa đọc; phải bỏ và tải lại | `inputs/ui-strings.jsonl:9488`, `inputs/ui-strings.jsonl:9486` |
| máy đang đọc | Máy đang tách hình, đọc chữ, phân loại | `inputs/ui-strings.jsonl:9479`, `inputs/ui-strings.jsonl:9518` |
| đang duyệt | Đã có đề xuất của máy, chờ người duyệt | `inputs/ui-strings.jsonl:9479`, `inputs/ui-strings.jsonl:9493` |
| Bộ hồ sơ chưa dùng được | Máy không nhận tệp nào hoặc chưa đọc xong được | `inputs/ui-strings.jsonl:9485`, `inputs/ui-strings.jsonl:9482`, `inputs/ui-strings.jsonl:9483` |
| Đã xác nhận bộ hồ sơ | Tầng đã tạo, xử lý từng mặt bằng đã bắt đầu; không sửa được nữa | `inputs/ui-strings.jsonl:9523`, `inputs/ui-strings.jsonl:9524`, `inputs/ui-strings.jsonl:9593` |

**Chuyển trạng thái**

- Đang tải bộ hồ sơ lên → máy đang đọc: Tải xong mọi tệp và chốt bộ — `inputs/docs/AppBack/docs/contracts/openapi.descriptions.md:227`
- máy đang đọc → đang duyệt: Máy đọc xong — `inputs/ui-strings.jsonl:9520`, `inputs/ui-strings.jsonl:9512`
- máy đang đọc → Bộ hồ sơ chưa dùng được: Không trang nào đọc được hoặc đọc treo quá hạn — `inputs/ui-strings.jsonl:9483`, `inputs/docs/AppBack/changes/K-32a.md:189`
- đang duyệt → Đã xác nhận bộ hồ sơ: Bấm "Xác nhận và dựng" khi không còn điều kiện chặn — `inputs/ui-strings.jsonl:9494`, `inputs/ui-strings.jsonl:9548`
- đang duyệt → (không còn trong danh sách): Bấm "Bỏ bộ này" và xác nhận — `inputs/ui-strings.jsonl:9495`, `inputs/ui-strings.jsonl:9610`

### Bản vẽ của một tầng ở màn Tải bản vẽ

| Trạng thái (chữ UI) | Nghĩa | Source |
|---|---|---|
| Chưa có bản vẽ | Tầng chưa có tệp nào | `inputs/ui-strings.jsonl:9712` |
| Chờ xử lý | Đã thả tệp nhưng chưa tải hoặc chưa xử lý | `inputs/ui-strings.jsonl:9708`, `inputs/dev-notes.jsonl:703` |
| Đang tải lên | Đang gửi tệp, có phần trăm | `inputs/ui-strings.jsonl:9709`, `inputs/ui-strings.jsonl:9737` |
| Đã có bản vẽ | Tệp đã tải xong cho tầng | `inputs/ui-strings.jsonl:9710` |
| Lỗi | Tệp bị lỗi, cần chọn tệp khác hoặc thử lại | `inputs/ui-strings.jsonl:9711`, `inputs/ui-strings.jsonl:9729` |

**Chuyển trạng thái**

- Chưa có bản vẽ → Đang tải lên: Gán tệp (và chọn trang nếu là PDF nhiều trang) — `inputs/ui-strings.jsonl:9722`
- Đang tải lên → Đã có bản vẽ: Tải xong — `inputs/ui-strings.jsonl:9736`
- Đang tải lên → Lỗi: Tệp bị từ chối hoặc người dùng huỷ (thẻ mời "Thử lại") — `inputs/dev-notes.jsonl:705`, `inputs/dev-notes.jsonl:706`

### Lượt xử lý

| Trạng thái (chữ UI) | Nghĩa | Source |
|---|---|---|
| Đang chờ | Đã xếp hàng, chưa chạy | `inputs/ui-strings.jsonl:7030`, `inputs/ui-strings.jsonl:6965` |
| Đang chạy | Đang chạy các bước, có phần trăm | `inputs/ui-strings.jsonl:7031`, `inputs/ui-strings.jsonl:6966` |
| Hoàn tất | Đã chạy xong | `inputs/ui-strings.jsonl:7026` |
| Lỗi | Một bước không hoàn tất | `inputs/ui-strings.jsonl:7029`, `inputs/ui-strings.jsonl:6738` |
| Đã huỷ | Người dùng huỷ; bản gốc vẫn giữ để chạy lại | `inputs/ui-strings.jsonl:7028`, `inputs/ui-strings.jsonl:7232` |
| Đã thay bằng lượt mới | Có bản tải mới hơn cho tầng | `inputs/ui-strings.jsonl:7027`, `inputs/ui-strings.jsonl:7230` |

**Chuyển trạng thái**

- Đang chờ → Đang chạy: Tới lượt — `inputs/ui-strings.jsonl:7014`
- Đang chạy → Hoàn tất: Mọi bước xong — `inputs/ui-strings.jsonl:6895`
- Đang chạy → Lỗi: Một bước hỏng — `inputs/ui-strings.jsonl:7001`
- Đang chạy → Đã huỷ: Bấm "Huỷ xử lý" và xác nhận — `inputs/ui-strings.jsonl:6887`, `inputs/ui-strings.jsonl:6890`
- Lỗi → Đang chờ: Bấm "Chạy lại từ bản gốc" — `inputs/ui-strings.jsonl:6696`, `inputs/docs/AppBack/changes/K-06.md:5`
- Đang chạy → Đã thay bằng lượt mới: Tải bản vẽ mới cho tầng — `inputs/ui-strings.jsonl:7230`

### Kết quả xử lý của tầng (khối cổng màn Xử lý)

| Trạng thái (chữ UI) | Nghĩa | Source |
|---|---|---|
| Chờ AI xong | AI chưa xong | `inputs/ui-strings.jsonl:6963` |
| Còn 1 việc: đặt tỷ lệ | Máy không suy được tỷ lệ, người dùng phải đặt | `inputs/ui-strings.jsonl:6968`, `inputs/ui-strings.jsonl:7018` |
| Xong · cần xem lại | Còn lý do cần kiểm (tỷ lệ tạm, hình học đáng ngờ, mái chưa duyệt…) | `inputs/ui-strings.jsonl:6970`, `inputs/ui-strings.jsonl:6972` |
| Sẵn sàng duyệt tầng | Không còn lý do cần xem lại | `inputs/ui-strings.jsonl:6974` |

**Chuyển trạng thái**

- Chờ AI xong → Còn 1 việc: đặt tỷ lệ: AI xong mà không đọc được số kích thước nào — `inputs/ui-strings.jsonl:7018`
- Xong · cần xem lại → Sẵn sàng duyệt tầng: Giải quyết hết lý do (ví dụ hiệu chỉnh tỷ lệ, duyệt mái) — `inputs/ui-strings.jsonl:6942`, `inputs/ui-strings.jsonl:6948`

### Tỷ lệ bản vẽ của tầng

| Trạng thái (chữ UI) | Nghĩa | Source |
|---|---|---|
| Chưa có tỷ lệ | Máy không đo được; 3D không dựng tầng này | `inputs/ui-strings.jsonl:4762`, `inputs/ui-strings.jsonl:4791` |
| Tỷ lệ chưa xác định | Máy không chắc; số đo chỉ gần đúng | `inputs/ui-strings.jsonl:4766`, `inputs/ui-strings.jsonl:5098` |
| Tỷ lệ ước lượng | Máy ước từ cửa/tường hoặc người dùng chấp nhận số máy; số đo kèm ≈ | `inputs/ui-strings.jsonl:4768`, `inputs/ui-strings.jsonl:4786`, `inputs/ui-strings.jsonl:4800` |
| Tỷ lệ đọc từ bản vẽ | Máy đọc từ chuỗi kích thước trên bản vẽ | `inputs/ui-strings.jsonl:4770`, `inputs/ui-strings.jsonl:4775` |
| Tỷ lệ đã xác nhận | Người dùng hiệu chỉnh bằng một kích thước đã biết | `inputs/ui-strings.jsonl:4771`, `inputs/ui-strings.jsonl:4785` |

**Chuyển trạng thái**

- Tỷ lệ ước lượng → Tỷ lệ đã xác nhận: Đo một đoạn đã biết và nhập chiều dài thật (hoặc 1:N, rộng × dài, diện tích căn), bấm "Xác nhận tỷ lệ" — `inputs/ui-strings.jsonl:7102`, `inputs/git-log.txt:1812`
- Tỷ lệ ước lượng → Tỷ lệ ước lượng: "Dùng tạm tỷ lệ máy ước lượng" — tầng vẫn ghi là ước lượng — `inputs/ui-strings.jsonl:7105`, `inputs/ui-strings.jsonl:7210`
- Tỷ lệ đã xác nhận → Tỷ lệ ước lượng: Trang bản vẽ đổi sau lần hiệu chỉnh — `inputs/ui-strings.jsonl:4784`

### Mức chất lượng ảnh của tầng

| Trạng thái (chữ UI) | Nghĩa | Source |
|---|---|---|
| Tốt | Chỉ số đạt | `inputs/ui-strings.jsonl:9785`, `inputs/ui-strings.jsonl:9806` |
| Cần chú ý | Có phát hiện có thể làm AI đọc kém | `inputs/ui-strings.jsonl:9786`, `inputs/ui-strings.jsonl:9812` |
| Kém | Chỉ số kém | `inputs/ui-strings.jsonl:9787`, `inputs/ui-strings.jsonl:9811` |
| Chưa đo | Chưa chạy đủ bốn phép kiểm | `inputs/ui-strings.jsonl:9847`, `inputs/ui-strings.jsonl:9903` |

**Chuyển trạng thái**

- Cần chú ý → Chưa đo: Nắn thẳng hoặc cắt theo bốn góc làm tầng được xử lý lại — `inputs/ui-strings.jsonl:9841`, `inputs/ui-strings.jsonl:9845`

### Đối chiếu tầng với bản vẽ

| Trạng thái (chữ UI) | Nghĩa | Source |
|---|---|---|
| Chưa có mô hình | Tầng chưa có mô hình để đối chiếu | `inputs/ui-strings.jsonl:10248`, `inputs/ui-strings.jsonl:10177` |
| Chưa có bản vẽ | Tầng chưa có ảnh bản vẽ gốc | `inputs/ui-strings.jsonl:10249`, `inputs/ui-strings.jsonl:10178` |
| Chưa đo | Máy chưa đo được vùng lệch | `inputs/ui-strings.jsonl:10250`, `inputs/ui-strings.jsonl:10179` |
| Lệch | Có vùng vượt dung sai | `inputs/ui-strings.jsonl:10251`, `inputs/ui-strings.jsonl:10254` |
| Khớp | Mọi vùng trong dung sai | `inputs/ui-strings.jsonl:10252`, `inputs/ui-strings.jsonl:10255` |
| Đã xác nhận khớp | Người dùng đã bấm xác nhận trong phiên này (máy chủ chưa lưu) | `inputs/ui-strings.jsonl:10253`, `inputs/ui-strings.jsonl:10261` |

**Chuyển trạng thái**

- Khớp → Đã xác nhận khớp: Bấm "Khớp rồi, xác nhận" — `inputs/ui-strings.jsonl:10262`, `inputs/ui-strings.jsonl:10263`
- Lệch → Đã xác nhận khớp: Người dùng vẫn xác nhận dù còn vùng vượt dung sai — `inputs/ui-strings.jsonl:10264`
- Đã xác nhận khớp → (trạng thái trước): Tải lại trang — `inputs/ui-strings.jsonl:10261`

## Luồng D — Duyệt tầng (kiểm tra kết quả nhận diện: quản lý tầng, tường, cửa và nội thất, phòng, kích thước, trục, độ dày tường)

### Đoạn tường

| Trạng thái (chữ UI) | Nghĩa | Source |
|---|---|---|
| Chưa duyệt | Máy tìm thấy, chưa có người xác nhận. | `inputs/ui-strings.jsonl:8562`, `inputs/ui-strings.jsonl:8615` |
| Đã duyệt | Người duyệt đã xác nhận đoạn này. | `inputs/ui-strings.jsonl:8561`, `inputs/ui-strings.jsonl:8613`, `inputs/ui-strings.jsonl:8617` |
| Máy chưa chắc | Độ tin cậy dưới ngưỡng, hoặc tường cắt chéo/không nối/vụn; nằm trong hàng cần xem. | `inputs/ui-strings.jsonl:8623`, `inputs/ui-strings.jsonl:8698`, `inputs/ui-strings.jsonl:8720`, `inputs/ui-strings.jsonl:8722` |
| Không chuẩn | Độ dày lệch quá dung sai so với nhóm chuẩn. | `inputs/ui-strings.jsonl:8560`, `inputs/ui-strings.jsonl:8611` |

**Chuyển trạng thái**

- Chưa duyệt → Đã duyệt: "Duyệt đoạn này" hoặc phím duyệt nhanh; hoặc "Duyệt N đoạn máy chắc chắn". — `inputs/ui-strings.jsonl:8564`, `inputs/ui-strings.jsonl:8670`, `inputs/ui-strings.jsonl:8730`
- Đã duyệt → Chưa duyệt: "Bỏ duyệt đoạn này". — `inputs/ui-strings.jsonl:8565`, `inputs/ui-strings.jsonl:8622`
- Không chuẩn → Đã duyệt: Đổi về chuẩn gần nhất rồi duyệt. — `inputs/ui-strings.jsonl:8689`

### Cửa / nội thất

| Trạng thái (chữ UI) | Nghĩa | Source |
|---|---|---|
| Gợi ý | Nét vẽ máy chưa nhận ra là gì; chưa nhận thì không dựng 3D. | `inputs/ui-strings.jsonl:8078`, `inputs/ui-strings.jsonl:8141` |
| Cần xem | Đối tượng chưa duyệt (máy chưa chắc loại, hoặc chưa gắn vào tường). | `inputs/ui-strings.jsonl:8077`, `inputs/ui-strings.jsonl:8270`, `inputs/ui-strings.jsonl:8271` |
| Chưa gắn vào tường nào | Cửa chưa có tường chứa. | `inputs/ui-strings.jsonl:8072` |
| Đã duyệt | Người duyệt đã xác nhận. | `inputs/ui-strings.jsonl:8076` |

**Chuyển trạng thái**

- Gợi ý → Cần xem: "Nhận gợi ý" / "Nhận tất cả gợi ý" (đối tượng được giữ lại để duyệt). — `inputs/ui-strings.jsonl:8080`, `inputs/ui-strings.jsonl:8139`
- Gợi ý → (bị bỏ): "Bỏ gợi ý" / "Bỏ tất cả gợi ý". — `inputs/ui-strings.jsonl:8081`, `inputs/ui-strings.jsonl:8140`, `inputs/ui-strings.jsonl:8174`
- Chưa gắn vào tường nào → Cần xem: "Gắn vào tường gần nhất". — `inputs/ui-strings.jsonl:8074`, `inputs/ui-strings.jsonl:8212`
- Cần xem → Đã duyệt: "Duyệt" (tự sang đối tượng chưa duyệt kế tiếp) hoặc duyệt hàng loạt. — `inputs/ui-strings.jsonl:8075`, `inputs/ui-strings.jsonl:8079`, `inputs/ui-strings.jsonl:8176`, `inputs/ui-strings.jsonl:8177`

### Phòng

| Trạng thái (chữ UI) | Nghĩa | Source |
|---|---|---|
| Cần đặt tên | Phòng chưa có tên ("Chưa đặt tên"); chưa duyệt được. | `inputs/ui-strings.jsonl:8338`, `inputs/ui-strings.jsonl:8330`, `inputs/ui-strings.jsonl:8421` |
| Chờ duyệt | Đã có tên, chưa xác nhận: "AI đề xuất, chưa duyệt" hoặc "Tên do bạn đặt, chưa duyệt". | `inputs/ui-strings.jsonl:8339`, `inputs/ui-strings.jsonl:8335`, `inputs/ui-strings.jsonl:8337`, `inputs/ui-strings.jsonl:8422` |
| Đã duyệt | Người duyệt đã xác nhận tên phòng. | `inputs/ui-strings.jsonl:8340` |

**Chuyển trạng thái**

- Cần đặt tên → Chờ duyệt: Gõ tên phòng hoặc chọn gợi ý tên. — `inputs/ui-strings.jsonl:8342`, `inputs/ui-strings.jsonl:8345`
- Chờ duyệt → Đã duyệt: "Duyệt" (hoặc duyệt rồi sang phòng chưa duyệt kế tiếp); "Duyệt N phòng máy chắc chắn". — `inputs/ui-strings.jsonl:8292`, `inputs/ui-strings.jsonl:8429`, `inputs/ui-strings.jsonl:8418`
- Cần đặt tên → Đã duyệt: Không cho phép: "Đặt tên phòng trước khi duyệt." — `inputs/ui-strings.jsonl:8298`

### Lớp kích thước của tầng

| Trạng thái (chữ UI) | Nghĩa | Source |
|---|---|---|
| Đang đọc | Hệ thống đang nhận diện chuỗi kích thước. | `inputs/ui-strings.jsonl:7742`, `inputs/ui-strings.jsonl:7794` |
| Chưa có kích thước | Máy đọc được 0 kích thước. | `inputs/ui-strings.jsonl:7743`, `inputs/ui-strings.jsonl:7749` |
| Không đọc được kích thước | Lỗi khi xử lý bản vẽ; có "Thử lại". | `inputs/ui-strings.jsonl:7744`, `inputs/ui-strings.jsonl:7800` |
| Chưa duyệt xong | Còn chuỗi chưa duyệt. | `inputs/ui-strings.jsonl:7745` |
| Đã duyệt hết | Mọi chuỗi đã kiểm tra xong. | `inputs/ui-strings.jsonl:7746`, `inputs/ui-strings.jsonl:7803` |
| Chỉ xem | Vai hiện tại không sửa được lớp kích thước. | `inputs/ui-strings.jsonl:7747`, `inputs/ui-strings.jsonl:7805` |

**Chuyển trạng thái**

- Chưa duyệt xong → Đã duyệt hết: Duyệt chuỗi cuối cùng ("Duyệt kích thước"). — `inputs/ui-strings.jsonl:7766`, `inputs/ui-strings.jsonl:7802`

### Căn trục của tầng

| Trạng thái (chữ UI) | Nghĩa | Source |
|---|---|---|
| Tầng gốc | Tầng làm mốc, độ lệch bằng 0. | `inputs/ui-strings.jsonl:7593`, `inputs/ui-strings.jsonl:7670` |
| Trong ngưỡng | Lệch so với tầng gốc không vượt ngưỡng. | `inputs/ui-strings.jsonl:7595`, `inputs/ui-strings.jsonl:7641` |
| Cần chú ý | Lệch vượt ngưỡng ("Tầng này lệch quá ngưỡng"). | `inputs/ui-strings.jsonl:7596`, `inputs/ui-strings.jsonl:7635`, `inputs/ui-strings.jsonl:7640` |
| Không căn được | Không khớp trục nào với tầng gốc; phải sửa trục bằng tay. | `inputs/ui-strings.jsonl:7597`, `inputs/ui-strings.jsonl:7729` |
| Đã duyệt | Tầng đã được duyệt căn trục; không hiện cho tầng chưa có trục hay dự án một tầng. | `inputs/ui-strings.jsonl:7594`, `inputs/dev-notes.jsonl:399` |

**Chuyển trạng thái**

- Cần chú ý → Trong ngưỡng: "Căn tự động" thành công ("Đã căn chỉnh N tầng thành công."). — `inputs/ui-strings.jsonl:7592`, `inputs/ui-strings.jsonl:7698`
- Trong ngưỡng → Cần chú ý: Hoàn tác căn chỉnh ("Đã hoàn tác căn chỉnh."). — `inputs/ui-strings.jsonl:7699`

### Chuẩn hoá độ dày của tầng

| Trạng thái (chữ UI) | Nghĩa | Source |
|---|---|---|
| Chưa có số đo | Chưa có số đo độ dày nào. | `inputs/ui-strings.jsonl:8496`, `inputs/ui-strings.jsonl:8529` |
| Chưa chuẩn hoá | Còn đoạn lệch nhóm chuẩn. | `inputs/ui-strings.jsonl:8497` |
| Còn đoạn xem tay | Còn đoạn dày bất thường (có thể là cột BTCT) lô không đổi. | `inputs/ui-strings.jsonl:8498`, `inputs/ui-strings.jsonl:8528` |
| Đã chuẩn hoá | Mọi đoạn đã ở đúng nhóm chuẩn. | `inputs/ui-strings.jsonl:8499`, `inputs/ui-strings.jsonl:8527` |

**Chuyển trạng thái**

- Chưa chuẩn hoá → Đã chuẩn hoá: "Đổi N đoạn" (lô đã tích) khi không còn đoạn xem tay. — `inputs/ui-strings.jsonl:8446`, `inputs/ui-strings.jsonl:8533`
- Chưa chuẩn hoá → Còn đoạn xem tay: Đổi lô khi còn đoạn cần xem tay. — `inputs/ui-strings.jsonl:8519`, `inputs/ui-strings.jsonl:8528`

### Tầng (tiến độ duyệt)

| Trạng thái (chữ UI) | Nghĩa | Source |
|---|---|---|
| Chưa có bản vẽ | Tầng chưa tải bản vẽ, chưa có gì để kiểm. | `inputs/ui-strings.jsonl:7984`, `inputs/ui-strings.jsonl:8768` |
| Đã có bản vẽ | Tầng có bản vẽ, việc tiếp là duyệt tường, phòng. | `inputs/ui-strings.jsonl:7990`, `inputs/ui-strings.jsonl:7991` |
| Tầng đã duyệt xong | Cả bốn bước duyệt đã xong. | `inputs/ui-strings.jsonl:8758`, `inputs/ui-strings.jsonl:8841` |
| Mặt cắt | Bản vẽ của dòng là mặt cắt, không phải tầng; ẩn khỏi 3D. | `inputs/ui-strings.jsonl:7862`, `inputs/ui-strings.jsonl:7916`, `inputs/ui-strings.jsonl:8048` |

**Chuyển trạng thái**

- Chưa có bản vẽ → Đã có bản vẽ: Tải bản vẽ mặt bằng cho tầng. — `inputs/ui-strings.jsonl:7994`, `inputs/ui-strings.jsonl:7995`
- Đã có bản vẽ → Tầng đã duyệt xong: Hoàn tất Kiểm tỷ lệ, Duyệt tường, Duyệt cửa và nội thất, Đặt tên phòng. — `inputs/ui-strings.jsonl:8803`, `inputs/ui-strings.jsonl:8804`, `inputs/ui-strings.jsonl:8805`, `inputs/ui-strings.jsonl:8806`, `inputs/ui-strings.jsonl:8841`
- Đã có bản vẽ → Mặt cắt: "Đây là mặt cắt" ở bảng đề xuất; trở lại bằng "Không phải mặt cắt". — `inputs/ui-strings.jsonl:7872`, `inputs/ui-strings.jsonl:7871`

### Đề xuất của máy cho một giá trị tầng

| Trạng thái (chữ UI) | Nghĩa | Source |
|---|---|---|
| máy đề xuất | Máy có giá trị khác hiện tại, chưa nhận. | `inputs/ui-strings.jsonl:7856` |
| giống giá trị hiện tại | Đề xuất trùng giá trị đang có. | `inputs/ui-strings.jsonl:7857` |
| máy không đề xuất | Máy không có đề xuất cho ô này. | `inputs/ui-strings.jsonl:7858` |
| Đã nhận từ đề xuất của máy | Người dùng đã bấm "Nhận". | `inputs/ui-strings.jsonl:7859` |

**Chuyển trạng thái**

- máy đề xuất → Đã nhận từ đề xuất của máy: "Nhận"; báo "Đã nhận …" kèm các tầng bị dời. — `inputs/ui-strings.jsonl:7861`, `inputs/ui-strings.jsonl:8043`

## Luồng E — Mô hình 3D và chỉnh sửa

### Trạng thái lưu của mô hình 3D

| Trạng thái (chữ UI) | Nghĩa | Source |
|---|---|---|
| Chưa có thay đổi nào. | Chưa sửa gì kể từ khi mở | `inputs/ui-strings.jsonl:10302` |
| Đang chờ lưu… | Có sửa đổi, chờ tới lượt gửi | `inputs/ui-strings.jsonl:10303` |
| Đang lưu… | Đang gửi lên máy chủ | `inputs/ui-strings.jsonl:10304`, `inputs/ui-strings.jsonl:4887` |
| Đã lưu | Máy chủ đã nhận, kèm giờ lưu | `inputs/ui-strings.jsonl:10305`, `inputs/ui-strings.jsonl:10308` |
| Tạm dừng lưu. | Việc lưu bị tạm ngưng | `inputs/ui-strings.jsonl:10306` |
| Chưa lưu được thay đổi. | Lưu thất bại | `inputs/ui-strings.jsonl:10307`, `inputs/ui-strings.jsonl:4893` |
| Mất mạng — chưa gửi được | Ngoại tuyến, sửa đổi còn chờ | `inputs/ui-strings.jsonl:4890`, `inputs/ui-strings.jsonl:5051` |

**Chuyển trạng thái**

- Chưa có thay đổi nào. → Đang chờ lưu…: Người dùng sửa mô hình — `inputs/ui-strings.jsonl:10303`
- Đang lưu… → Đã lưu: Máy chủ nhận thay đổi — `inputs/ui-strings.jsonl:10305`
- Đang lưu… → Mất mạng — chưa gửi được: Mất kết nối — `inputs/ui-strings.jsonl:4890`, `commit 6cb9e427 (AppFront)`
- Đang lưu… → Chưa lưu được thay đổi.: Máy chủ từ chối hoặc lỗi — `inputs/ui-strings.jsonl:10307`, `inputs/ui-strings.jsonl:5050`

### Duyệt mái

| Trạng thái (chữ UI) | Nghĩa | Source |
|---|---|---|
| Mái do máy dựng — cần duyệt | Mái AI dựng, chưa ai duyệt | `inputs/ui-strings.jsonl:4227` |
| Bạn đã duyệt | Người có quyền sửa đã duyệt mái | `inputs/ui-strings.jsonl:4228` |

**Chuyển trạng thái**

- Mái do máy dựng — cần duyệt → Bạn đã duyệt: Bấm “Duyệt mái” — `inputs/ui-strings.jsonl:5023`, `commit 17a41caa (AppFront)`
- Bạn đã duyệt → Mái do máy dựng — cần duyệt: Sửa mái đã duyệt (dấu duyệt bị bỏ khi lưu) — `commit 72362254 (AppFront)`, `inputs/ui-strings.jsonl:4169`

### Độ tin cậy của món đồ

| Trạng thái (chữ UI) | Nghĩa | Source |
|---|---|---|
| Máy thêm | Máy tự thêm, không có trên bản vẽ | `inputs/ui-strings.jsonl:4952`, `inputs/ui-strings.jsonl:4947` |
| Chưa duyệt | Máy chưa chắc, chưa ai duyệt | `inputs/ui-strings.jsonl:4951`, `inputs/ui-strings.jsonl:4949` |
| Đã duyệt | Người dùng đã duyệt | `inputs/ui-strings.jsonl:4950`, `inputs/ui-strings.jsonl:4948` |

**Chuyển trạng thái**

- Đã duyệt → Chưa duyệt: Sửa món đã duyệt — `commit 72362254 (AppFront)`, `inputs/ui-strings.jsonl:4169`

### Nướng ánh sáng

| Trạng thái (chữ UI) | Nghĩa | Source |
|---|---|---|
| Chưa nướng lần nào | Chưa có kết quả nướng | `inputs/ui-strings.jsonl:4908` |
| Đang chờ nướng… | Đã gửi, đang xếp hàng | `inputs/ui-strings.jsonl:5136` |
| Đang nướng ánh sáng… | Máy chủ đang nướng | `inputs/ui-strings.jsonl:5137` |
| Đã nướng xong | Có kết quả để xem | `inputs/ui-strings.jsonl:5138` |
| Nướng lỗi: ${…} | Thất bại, kèm lý do | `inputs/ui-strings.jsonl:5139` |

**Chuyển trạng thái**

- Chưa nướng lần nào → Đang chờ nướng…: Bấm “Nướng ánh sáng” — `inputs/ui-strings.jsonl:4909`
- Đã nướng xong → Đang chờ nướng…: Bấm “Nướng lại” — `inputs/ui-strings.jsonl:4910`

### Phép đo đang làm

| Trạng thái (chữ UI) | Nghĩa | Source |
|---|---|---|
| Chưa bắt được điểm nào | Chưa chọn điểm | `inputs/ui-strings.jsonl:10110` |
| Chuỗi đo chưa đóng. Chọn thêm điểm để đóng chuỗi, hoặc nhấn Esc để bỏ. | Đo chuỗi/diện tích còn dở | `inputs/ui-strings.jsonl:10083` |
| Đã đủ hai điểm. Nhấn Enter để ghim phép đo, hoặc nhấn Esc để bỏ. | Sẵn sàng ghim | `inputs/ui-strings.jsonl:10084` |

**Chuyển trạng thái**

- Đã đủ hai điểm. Nhấn Enter để ghim phép đo, hoặc nhấn Esc để bỏ. → (phép đo đã ghim trong danh sách): Nhấn Enter — `inputs/ui-strings.jsonl:10088`
- Đã đủ hai điểm. Nhấn Enter để ghim phép đo, hoặc nhấn Esc để bỏ. → Chưa bắt được điểm nào: Nhấn Esc (vẫn ở chế độ đo) — `inputs/ui-strings.jsonl:10130`

### Trạng thái phòng trong bảng diện tích

| Trạng thái (chữ UI) | Nghĩa | Source |
|---|---|---|
| Máy dò được, chưa duyệt | Phòng do máy dò, chưa ai duyệt | `inputs/ui-strings.jsonl:10370` |
| Cần xem lại | Phòng bị gắn cờ cần kiểm tra | `inputs/ui-strings.jsonl:10371` |
| Đã xác minh | Phòng đã được xác minh | `inputs/ui-strings.jsonl:10372` |

### Dựng mô hình 3D

| Trạng thái (chữ UI) | Nghĩa | Source |
|---|---|---|
| Đang dựng mô hình… | Đang dựng cảnh | `inputs/ui-strings.jsonl:10491` |
| Mô hình đã dựng xong. | Cảnh sẵn sàng | `inputs/ui-strings.jsonl:10492`, `inputs/ui-strings.jsonl:10425` |
| Đã dựng xong, nhưng một số đối tượng chưa chuyển sang được. | Dựng một phần | `inputs/ui-strings.jsonl:10297` |
| Bản vẽ chưa có đối tượng nào để dựng. | Rỗng | `inputs/ui-strings.jsonl:10296` |
| Không nạp được khung dựng hình. | Lỗi nạp | `inputs/ui-strings.jsonl:10299` |

### Bước trong lịch sử thao tác

| Trạng thái (chữ UI) | Nghĩa | Source |
|---|---|---|
| Vị trí hiện tại | Trạng thái mô hình đang ở bước này | `inputs/ui-strings.jsonl:9978` |
| Đã hoàn tác | Bước đã bị lùi qua, có thể làm lại | `inputs/ui-strings.jsonl:9977` |

**Chuyển trạng thái**

- Vị trí hiện tại → Đã hoàn tác: Ctrl+Z hoặc “Quay lại trạng thái này” ở bước trước — `inputs/ui-strings.jsonl:9973`, `inputs/ui-strings.jsonl:4066`

## Luồng F — Quy chuẩn, xuất, phiên bản, quản trị mô hình AI

### Mức độ của luật / phát hiện

| Trạng thái (chữ UI) | Nghĩa | Source |
|---|---|---|
| Nghiêm trọng | Lỗi chặn; còn thì màn Quy chuẩn hỏi trước khi sang Xuất | `inputs/ui-strings.jsonl:8917`, `inputs/ui-strings.jsonl:8903` |
| Cảnh báo | Cần xem nhưng không chặn | `inputs/ui-strings.jsonl:8918` |
| Gợi ý | Đề xuất cải thiện | `inputs/ui-strings.jsonl:8919` |
| Đạt | Luật chạy xong không bắt được lỗi | `inputs/ui-strings.jsonl:8929`, `inputs/ui-strings.jsonl:8874` |

**Chuyển trạng thái**

- Nghiêm trọng/Cảnh báo/Gợi ý → (mức khác): Quản trị “Đổi mức của luật” trong cài đặt bộ luật hoặc áp bộ luật sẵn — `inputs/ui-strings.jsonl:9033`, `inputs/ui-strings.jsonl:517`

### Báo cáo kiểm tra quy chuẩn

| Trạng thái (chữ UI) | Nghĩa | Source |
|---|---|---|
| Chưa có mô hình | Bản vẽ chưa xử lý xong, không có gì để kiểm | `inputs/ui-strings.jsonl:8878`, `inputs/ui-strings.jsonl:8895` |
| Đang kiểm tra | Lượt kiểm tra đang chạy | `inputs/ui-strings.jsonl:8879` |
| Không có vi phạm | Mọi luật đã chạy đều đạt | `inputs/ui-strings.jsonl:8882`, `inputs/ui-strings.jsonl:8873` |
| Chỉ chạy được một phần | Một số nhóm luật chưa chạy vì thiếu dữ liệu (vd. mô hình chưa có tầng) | `inputs/ui-strings.jsonl:2677`, `inputs/ui-strings.jsonl:2678`, `inputs/ui-strings.jsonl:8946` |
| Không chạy được lượt kiểm tra | Lượt kiểm tra dừng giữa chừng, chưa có kết quả | `inputs/ui-strings.jsonl:8897`, `inputs/ui-strings.jsonl:8898` |

**Chuyển trạng thái**

- Chưa có mô hình → Đang kiểm tra: Bản vẽ xử lý xong rồi mở lại màn hoặc “Kiểm tra lại” — `inputs/ui-strings.jsonl:8896`, `inputs/ui-strings.jsonl:8894`
- Không chạy được lượt kiểm tra → Đang kiểm tra: Bấm “Thử lại” — `inputs/ui-strings.jsonl:8899`

### Mục vi phạm trong báo cáo

| Trạng thái (chữ UI) | Nghĩa | Source |
|---|---|---|
| chưa xử lý | Mục còn mở trong nhóm luật (“N mục chưa xử lý”) | `inputs/ui-strings.jsonl:8914` |
| Đã xử lý | Đã sửa hết lỗi hoặc được xác nhận đã xử lý | `inputs/ui-strings.jsonl:8915`, `inputs/ui-strings.jsonl:2672` |
| Tạm, chờ tỷ lệ | Kết quả dựa trên tỷ lệ chưa xác nhận | `inputs/ui-strings.jsonl:8914`, `inputs/ui-strings.jsonl:8941` |

**Chuyển trạng thái**

- chưa xử lý → Đã xử lý: Áp cách sửa và luật chạy lại không còn lỗi, hoặc “Xác nhận đã xử lý” — `inputs/ui-strings.jsonl:9107`, `inputs/ui-strings.jsonl:2671`
- Đã xử lý → chưa xử lý: Hoàn tác cách sửa trong tám giây — `inputs/ui-strings.jsonl:9109`, `inputs/git-log.txt:11120`

### Lưu cài đặt bộ luật

| Trạng thái (chữ UI) | Nghĩa | Source |
|---|---|---|
| Đang lưu… | Thay đổi đang được gửi | `inputs/ui-strings.jsonl:9013` |
| Chưa lưu — tải lại để lấy bản mới nhất. | Lưu bị từ chối vì bộ luật đổi ở nơi khác | `inputs/ui-strings.jsonl:9025`, `inputs/ui-strings.jsonl:9015` |
| Cấu hình đã khác mặc định. | Có ít nhất một luật/ngưỡng khác mặc định | `inputs/ui-strings.jsonl:8970` |
| Mọi luật đang tắt | Không luật nào được kiểm | `inputs/ui-strings.jsonl:8956` |

**Chuyển trạng thái**

- Chưa lưu — tải lại để lấy bản mới nhất. → (bản mới nhất của máy chủ): “Bỏ thay đổi và tải lại” — `inputs/ui-strings.jsonl:8985`
- Cấu hình đã khác mặc định. → (mặc định): “Khôi phục mặc định” — `inputs/ui-strings.jsonl:8971`, `inputs/ui-strings.jsonl:9038`

### Lượt xuất

| Trạng thái (chữ UI) | Nghĩa | Source |
|---|---|---|
| Sẵn sàng xuất | Không còn việc nên làm trước khi xuất | `inputs/ui-strings.jsonl:6089` |
| Xuất được · còn N việc nên xem | Xuất được nhưng còn việc nên kiểm | `inputs/ui-strings.jsonl:6091` |
| Chưa duyệt xong · nên làm N việc dưới đây trước khi xuất | Còn tầng chưa duyệt | `inputs/ui-strings.jsonl:6090` |
| Đang xuất | Đang dựng hình/mã hoá tệp | `inputs/ui-strings.jsonl:6087`, `inputs/ui-strings.jsonl:6216`, `inputs/ui-strings.jsonl:6217` |
| Xuất chưa thành công | Lượt xuất hỏng, không có tệp | `inputs/ui-strings.jsonl:6088`, `inputs/ui-strings.jsonl:6224` |
| Chưa có mô hình để xuất | Dự án chưa có bản vẽ xử lý xong | `inputs/ui-strings.jsonl:6097`, `inputs/ui-strings.jsonl:6102` |
| Chỉ được xem | Vai không có quyền xuất | `inputs/ui-strings.jsonl:6096` |

**Chuyển trạng thái**

- Sẵn sàng xuất → Đang xuất: Bấm “Xuất” (hoặc “Vẫn xuất” sau hộp hỏi) — `inputs/ui-strings.jsonl:6111`, `inputs/ui-strings.jsonl:6110`
- Đang xuất → (tệp trong “Tệp đã xuất”): Xuất xong, thông báo “Đã xuất …” — `inputs/ui-strings.jsonl:6093`, `inputs/ui-strings.jsonl:2798`
- Đang xuất → Xuất chưa thành công: Lỗi khi dựng/mã hoá — `inputs/ui-strings.jsonl:6224`, `inputs/ui-strings.jsonl:6223`

### Tầng trong phạm vi xuất

| Trạng thái (chữ UI) | Nghĩa | Source |
|---|---|---|
| Đã duyệt | Tầng duyệt xong | `inputs/ui-strings.jsonl:6122` |
| Chưa có bản vẽ | Tầng không có bản vẽ, ô tích bị khoá | `inputs/ui-strings.jsonl:6123`, `inputs/git-log.txt:6174` |
| Thiếu tỷ lệ | Đã duyệt đối tượng, chỉ thiếu xác nhận tỷ lệ | `inputs/ui-strings.jsonl:6124`, `inputs/ui-strings.jsonl:6176` |
| Chờ duyệt tầng | Còn bước duyệt tầng | `inputs/ui-strings.jsonl:6125`, `inputs/ui-strings.jsonl:6177` |
| Chưa duyệt | Còn đối tượng chưa duyệt; vẫn chọn được để xuất | `inputs/ui-strings.jsonl:6126`, `inputs/ui-strings.jsonl:2797` |

### Phiên bản của tầng

| Trạng thái (chữ UI) | Nghĩa | Source |
|---|---|---|
| Hiện tại | Phiên bản trùng trạng thái đang có của tầng | `inputs/ui-strings.jsonl:6398`, `inputs/git-log.txt:7022` |
| Đang tính số thay đổi | Đang nạp nội dung để đếm thay đổi | `inputs/ui-strings.jsonl:6397` |
| Chưa tải được nội dung bản này | Nạp nội dung lỗi, có “Thử lại” | `inputs/ui-strings.jsonl:6515`, `inputs/ui-strings.jsonl:6399` |
| chỉ còn siêu dữ liệu | Không so sánh, không phục hồi được | `inputs/ui-strings.jsonl:6474` |

**Chuyển trạng thái**

- (phiên bản cũ) → Hiện tại: Phục hồi; bản phục hồi được thêm lên đầu danh sách — `inputs/ui-strings.jsonl:6538`, `inputs/ui-strings.jsonl:6420`
- Hiện tại → (trạng thái trước phục hồi): Hoàn tác lượt phục hồi trong thời hạn — `inputs/ui-strings.jsonl:6485`, `inputs/ui-strings.jsonl:6418`
- (đủ nội dung) → chỉ còn siêu dữ liệu: Ra khỏi nhóm N bản gần nhất hoặc quá 90 ngày (đang mâu thuẫn) — `inputs/ui-strings.jsonl:6474`, `inputs/ui-strings.jsonl:2951`

### Phiên bản mô hình AI (đánh giá)

| Trạng thái (chữ UI) | Nghĩa | Source |
|---|---|---|
| Chờ đánh giá | Mới ghi, chưa đánh giá; chưa kích hoạt được | `inputs/ui-strings.jsonl:5549` |
| Đang đánh giá | Đang chấm; chưa kích hoạt được | `inputs/ui-strings.jsonl:5550` |
| Đã đánh giá | Kích hoạt được (nếu là onnx) | `inputs/ui-strings.jsonl:5551`, `inputs/ui-strings.jsonl:5556` |
| Đánh giá không thành công | Không kích hoạt được; xem lại lượt huấn luyện hoặc tệp trọng số | `inputs/ui-strings.jsonl:5552`, `inputs/ui-strings.jsonl:5569` |

**Chuyển trạng thái**

- Chờ đánh giá → Đang đánh giá: Hệ thống bắt đầu chấm bản — `inputs/ui-strings.jsonl:5591`
- Đang đánh giá → Đã đánh giá: Chấm xong — `inputs/ui-strings.jsonl:5591`

### Họ mô hình AI (đang dùng)

| Trạng thái (chữ UI) | Nghĩa | Source |
|---|---|---|
| Đang dùng mô hình AI | Họ có bản đang kích hoạt | `inputs/ui-strings.jsonl:5512` |
| Chưa dùng mô hình AI | Chuỗi xử lý dùng đường cổ điển | `inputs/ui-strings.jsonl:5513`, `inputs/ui-strings.jsonl:5573` |
| Chưa kích hoạt bản nào | Họ chưa từng kích hoạt | `inputs/ui-strings.jsonl:5548` |

**Chuyển trạng thái**

- Chưa dùng mô hình AI → Đang dùng mô hình AI: “Kích hoạt” một bản đã đánh giá — `inputs/ui-strings.jsonl:5522`, `inputs/ui-strings.jsonl:5589`
- Đang dùng mô hình AI → Chưa dùng mô hình AI: “Tắt AI, dùng thuật toán cũ” — `inputs/ui-strings.jsonl:5503`, `inputs/ui-strings.jsonl:5588`

### Lượt huấn luyện

| Trạng thái (chữ UI) | Nghĩa | Source |
|---|---|---|
| Chờ chạy | Đã xếp hàng, chờ máy huấn luyện rảnh | `inputs/ui-strings.jsonl:5714`, `inputs/ui-strings.jsonl:5726` |
| Đang chạy | Đang học, số đo/nhật ký cập nhật | `inputs/ui-strings.jsonl:5715` |
| Xong | Hoàn tất, xem model đã tạo | `inputs/ui-strings.jsonl:3105`, `inputs/ui-strings.jsonl:5732` |
| Hỏng | Không thành công, có lý do | `inputs/ui-strings.jsonl:5716`, `inputs/ui-strings.jsonl:5672` |
| Đang huỷ | Đang dừng ở vòng hiện tại | `inputs/ui-strings.jsonl:5717` |
| Đã huỷ | Đã dừng, không chạy tiếp được | `inputs/ui-strings.jsonl:5718`, `inputs/ui-strings.jsonl:5617` |

**Chuyển trạng thái**

- Chờ chạy → Đã huỷ: “Huỷ lượt” — `inputs/docs/AppBack/docs/contracts/openapi.descriptions.md:56`
- Đang chạy → Đang huỷ: “Huỷ lượt” — `inputs/docs/AppBack/docs/contracts/openapi.descriptions.md:56`, `inputs/ui-strings.jsonl:5614`
- Chờ chạy → Đang chạy: Máy huấn luyện rảnh — `inputs/ui-strings.jsonl:5726`
- Xong/Hỏng/Đã huỷ → (không đổi): Huỷ lượt đã kết thúc bị từ chối — `inputs/ui-strings.jsonl:5691`

### Phiên bản bộ dữ liệu huấn luyện

| Trạng thái (chữ UI) | Nghĩa | Source |
|---|---|---|
| Sẵn sàng | Dùng được để huấn luyện | `inputs/ui-strings.jsonl:5719`, `inputs/ui-strings.jsonl:5639` |
| Đang dựng | Chưa dùng được | `inputs/ui-strings.jsonl:5720` |
| Hỏng | Dựng không thành công, có lý do | `inputs/ui-strings.jsonl:5721`, `inputs/ui-strings.jsonl:5683` |
