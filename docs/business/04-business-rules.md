# 04 — Business rules (Inferred Expectations)

Mọi mục: Status = INFERRED (hoặc CONFLICT khi hai nguồn nói khác nhau), Sign-off = PENDING. Source trỏ tới vị trí trong `inputs/`.

## Luồng C — Tải bản vẽ và xử lý (tải bản vẽ tầng, chất lượng ảnh đầu vào, bộ hồ sơ nhiều tờ, xử lý, xử lý thất bại, sơ đồ xử lý, tỷ lệ bản vẽ, so với bản vẽ) (63 mục)

### BR-001

- **Kỳ vọng:** Ở màn bộ hồ sơ, chỉ nhận PDF, PNG hoặc JPEG; vượt trần số tệp, số trang mỗi PDF, tổng số trang hoặc tổng dung lượng thì màn nêu đúng tệp vi phạm và con số trần, và không tải bộ đó lên cho tới khi người dùng bỏ bớt.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:9606`, `inputs/ui-strings.jsonl:9599`, `inputs/ui-strings.jsonl:9600`, `inputs/ui-strings.jsonl:9601`, `inputs/ui-strings.jsonl:9603`, `inputs/ui-strings.jsonl:9604`, `inputs/ui-strings.jsonl:9605`, `inputs/ui-strings.jsonl:9469`, `inputs/docs/AppBack/docs/contracts/openapi.descriptions.md:207`
- **Rationale:** Màn đã hứa giới hạn và câu báo theo từng tệp; thiếu thì người dùng không biết bỏ tệp nào.
- **Sign-off:** PENDING

### BR-002

- **Kỳ vọng:** Tệp bị từ chối nói rõ lý do bằng câu nghiệp vụ: CAD .dwg chưa hỗ trợ (xuất sang PDF), PDF có mật khẩu, nội dung không khớp đuôi tệp, tệp hỏng, ảnh quá lớn, PDF không có trang; tệp bị từ chối không gán được cho tầng nào và chỉ còn lối bỏ.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** LOW
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:9579`, `inputs/ui-strings.jsonl:9580`, `inputs/ui-strings.jsonl:9581`, `inputs/ui-strings.jsonl:9583`, `inputs/ui-strings.jsonl:9584`, `inputs/ui-strings.jsonl:9585`, `inputs/ui-strings.jsonl:9671`, `inputs/ui-strings.jsonl:9673`, `inputs/ui-strings.jsonl:9676`, `inputs/dev-notes.jsonl:691`, `commit 5173c0c3 (AppFront)`
- **Rationale:** Câu lỗi đã có cho từng loại; tệp hỏng không được giữ chỗ tầng.
- **Sign-off:** PENDING

### BR-003

- **Kỳ vọng:** Các màn nói khác nhau về việc có nhận tệp CAD hay không: người kiểm thử cần thấy một câu trả lời nhất quán giữa màn chào, màn tải bản vẽ và sơ đồ xử lý.
- **Basis:** UI_PROMISE · **Confidence:** MEDIUM · **Rủi ro nếu sai:** MEDIUM
- **Status:** CONFLICT
- **Source:** `inputs/ui-strings.jsonl:1107`, `inputs/ui-strings.jsonl:9671`, `inputs/ui-strings.jsonl:6823`, `inputs/ui-strings.jsonl:6751`
- **CONFLICT — phía A:** Người dùng được mời kéo ảnh quét hoặc tệp CAD vào từng tầng; sơ đồ xử lý có nhánh tệp CAD đọc thẳng hình học. (`inputs/ui-strings.jsonl:1107`, `inputs/ui-strings.jsonl:6823`, `inputs/ui-strings.jsonl:6824`, `inputs/ui-strings.jsonl:9617`)
- **CONFLICT — phía B:** Bản vẽ CAD (.dwg) chưa được hỗ trợ, phải xuất sang PDF; chưa có trường nào phân biệt tệp CAD với ảnh quét. (`inputs/ui-strings.jsonl:9671`, `inputs/ui-strings.jsonl:1173`, `inputs/ui-strings.jsonl:6751`, `inputs/ui-strings.jsonl:7245`)
- **Rationale:** Màn chào mời kéo tệp CAD vào từng tầng, trong khi màn tải từ chối .dwg; sơ đồ xử lý có "Nhánh tệp CAD" mà ghi chú lập trình nói chưa phân biệt được tệp CAD.
- **Sign-off:** PENDING

### BR-004

- **Kỳ vọng:** PDF nhiều trang chưa chọn trang thì không bắt đầu tải và thẻ tầng nói "chưa chọn trang"; PDF một trang tải ngay, không hiện ô "Chọn trang".
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:9722`, `inputs/ui-strings.jsonl:9728`, `inputs/dev-notes.jsonl:714`, `inputs/dev-notes.jsonl:716`, `inputs/git-log.txt:16304`
- **Rationale:** Chọn sai trang thì cả tầng dựng từ hình sai.
- **Sign-off:** PENDING

### BR-005

- **Kỳ vọng:** Tải lặp không tạo bản vẽ trùng: chọn lại đúng tệp đang dùng của một tầng thì màn báo giống hệt và chỉ tải lại khi người dùng tự gán tầng; tệp đã có trong danh sách bị bỏ qua kèm câu báo; tệp trùng tên với bản vẽ đang có chỉ thay bản cũ khi người dùng gán vào tầng ấy. Gửi lặp lời mở lượt tải hay một khúc tệp không sinh lượt tải thứ hai.
- **Basis:** INVARIANT · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `INVARIANT: Thao tác lặp (double submit, retry) không tạo bản ghi trùng hay trừ tiền lặp.`, `inputs/ui-strings.jsonl:9745`, `inputs/ui-strings.jsonl:9746`, `inputs/ui-strings.jsonl:9747`, `inputs/docs/AppBack/docs/contracts/openapi.descriptions.md:295`, `inputs/docs/AppBack/docs/contracts/openapi.descriptions.md:259`, `inputs/git-log.txt:6291`
- **Rationale:** Màn đã hứa nhận ra tệp trùng; máy chủ khử trùng lời mở lượt tải giống hệt.
- **Sign-off:** PENDING

### BR-006

- **Kỳ vọng:** Thay bản vẽ của tầng đã có kết quả phải bấm "Xử lý lại" hai lần; sau khi thay, màn nói tường, cửa, phòng đã duyệt, tự vẽ hoặc đã sửa vẫn được giữ, phần AI chưa duyệt dựng lại từ bản mới, và nhắc kiểm lại vì phần đã duyệt có thể không còn khớp hình học mới.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:9706`, `inputs/ui-strings.jsonl:9734`, `inputs/ui-strings.jsonl:9735`, `inputs/git-log.txt:1068`, `inputs/git-log.txt:944`
- **Rationale:** Thay bản vẽ là thao tác có thể làm mất công duyệt; câu hiện tại là bản đã sửa sau hai lần đổi ý (ce33fac6, 605b7216).
- **Sign-off:** PENDING

### BR-007

- **Kỳ vọng:** "Bắt đầu xử lý" chỉ chạy khi mọi tầng có bản vẽ đã tải xong, đã chọn trang, có cao độ sàn hợp lệ (trong giới hạn mét cho phép) và không trùng cao độ; khi bị chặn, màn liệt kê từng tầng và lý do; tầng chưa có bản vẽ được bỏ qua và nêu tên, không chặn các tầng khác.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:9705`, `inputs/ui-strings.jsonl:9627`, `inputs/ui-strings.jsonl:9628`, `inputs/ui-strings.jsonl:9713`, `inputs/ui-strings.jsonl:9714`, `inputs/ui-strings.jsonl:9732`, `inputs/ui-strings.jsonl:9730`, `inputs/ui-strings.jsonl:9729`, `inputs/ui-strings.jsonl:9633`, `inputs/ui-strings.jsonl:9638`, `inputs/git-log.txt:6363`
- **Rationale:** Cao độ sai làm sai chồng tầng trong 3D; khối điều kiện đã hứa nêu lý do cụ thể.
- **Sign-off:** PENDING

### BR-008

- **Kỳ vọng:** Tệp máy tự gán vào tầng luôn mang nhắc "kiểm tra lại cho đúng tầng", và khối điều kiện đếm số tầng được tự gán chưa được người dùng đánh dấu đã xác nhận.
- **Basis:** UI_PROMISE · **Confidence:** MEDIUM · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:9698`, `inputs/ui-strings.jsonl:9639`, `inputs/ui-strings.jsonl:9614`
- **Rationale:** Gán nhầm tầng dẫn tới mô hình đặt sai tầng; chưa rõ việc chưa xác nhận có chặn xử lý hay chỉ nhắc.
- **Sign-off:** PENDING

### BR-009

- **Kỳ vọng:** Nếu một tầng bị xoá ở nơi khác trong lúc đang gán tệp, tệp không biến mất mà về khay "Tệp chưa gán tầng" kèm câu báo để gán cho tầng khác.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:9750`, `inputs/dev-notes.jsonl:711`, `inputs/dev-notes.jsonl:712`, `inputs/git-log.txt:15508`
- **Rationale:** Tránh mất tệp người dùng đã chọn mà không báo.
- **Sign-off:** PENDING

### BR-010

- **Kỳ vọng:** Xoá một bản vẽ trong khay hay thẻ tầng hiện câu "Đã xoá bản vẽ …" kèm hoàn tác; sau khi xoá (không hoàn tác) tệp đó không còn ở thẻ tầng hay khay.
- **Basis:** INVARIANT · **Confidence:** MEDIUM · **Rủi ro nếu sai:** LOW
- **Status:** INFERRED
- **Source:** `INVARIANT: Dữ liệu đã xóa không còn xuất hiện ở các màn hình liên quan.`, `inputs/ui-strings.jsonl:9727`, `inputs/ui-strings.jsonl:9726`, `inputs/ui-strings.jsonl:9738`
- **Rationale:** Có câu báo xoá và lệnh hoàn tác; bất biến 7 áp cho kết quả cuối.
- **Sign-off:** PENDING

### BR-011

- **Kỳ vọng:** Vai chỉ xem ở màn tải bản vẽ chỉ thấy danh sách tệp: không có vùng thả mời tải, không có nút "Bắt đầu xử lý"; ở màn bộ hồ sơ, vai không tải được thấy câu nhờ quản trị viên hoặc kỹ sư tải.
- **Basis:** INVARIANT · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `INVARIANT: Người dùng không xem/sửa được dữ liệu của người khác hay của vai trò khác.`, `inputs/ui-strings.jsonl:9702`, `inputs/ui-strings.jsonl:9476`, `inputs/ui-strings.jsonl:1123`, `inputs/dev-notes.jsonl:697`, `inputs/git-log.txt:16234`
- **Rationale:** Nút bấm mà không làm gì là lời hứa không giữ; vai người xem không được tải.
- **Sign-off:** PENDING

### BR-012

- **Kỳ vọng:** Khi mất mạng, tệp đã chọn hiện "Tải bản vẽ … khi có mạng" và tự tải khi có mạng lại; màn nói rõ nếu tải lại trang thì phải chọn lại tệp.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** LOW
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:9723`, `inputs/ui-strings.jsonl:9679`, `inputs/ui-strings.jsonl:9701`
- **Rationale:** Màn tự khai giới hạn: tệp chờ mạng không sống qua lần tải lại trang.
- **Sign-off:** PENDING

### BR-013

- **Kỳ vọng:** Khi chia tờ theo tầng, chỉ các tầng đã khoanh mới được tải; nút ghi "Tải lên N tầng" với N bằng số tầng đã khoanh hợp lệ; vùng quá nhỏ bị đánh dấu.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** LOW
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:9752`, `inputs/ui-strings.jsonl:9756`, `inputs/ui-strings.jsonl:9754`, `inputs/ui-strings.jsonl:9755`
- **Rationale:** Đếm sai thì tầng bị bỏ qua mà người dùng không biết.
- **Sign-off:** PENDING

### BR-014

- **Kỳ vọng:** Công tắc "Nhận diện đồ đạc" chỉ áp cho lượt xử lý tiếp theo, không đổi kết quả đã có.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** LOW
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:9644`, `inputs/ui-strings.jsonl:9645`
- **Rationale:** Câu trợ giúp đã nói rõ phạm vi áp dụng.
- **Sign-off:** PENDING

### BR-015

- **Kỳ vọng:** Màn chất lượng ảnh không nêu mức (Tốt / Cần chú ý / Kém) cho một tầng chưa chạy đủ bốn phép kiểm; khi mới đo xong một phần, màn nói "Mới có x/y tầng đo xong" và kể tên tầng còn chờ.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:9903`, `inputs/ui-strings.jsonl:9902`, `inputs/ui-strings.jsonl:9904`, `inputs/ui-strings.jsonl:9831`, `inputs/dev-notes.jsonl:739`
- **Rationale:** Không được báo "đạt" khi chưa đo xong.
- **Sign-off:** PENDING

### BR-016

- **Kỳ vọng:** Khi không đo được độ nghiêng (ảnh quá ít nét thẳng), màn hiện "Không đo được độ nghiêng" và nói con số 0,0° không có nghĩa là ảnh thẳng; ảnh méo hình thang được báo là tự động nắn không sửa được, gợi ý chọn 4 góc.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:9884`, `inputs/ui-strings.jsonl:9885`, `inputs/ui-strings.jsonl:9886`, `inputs/ui-strings.jsonl:9888`, `inputs/ui-strings.jsonl:9889`, `inputs/git-log.txt:9963`
- **Rationale:** Báo 0° cho ảnh không đo được là kết quả đo giả.
- **Sign-off:** PENDING

### BR-017

- **Kỳ vọng:** Muốn "Tiếp tục xử lý" bản vẽ còn cảnh báo chất lượng thì phải đánh dấu ô "Tôi đã đọc cảnh báo và vẫn muốn xử lý bản vẽ này"; bấm khi chưa đánh dấu thì màn nhắc đánh dấu rồi thử lại.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:9828`, `inputs/ui-strings.jsonl:9829`, `inputs/ui-strings.jsonl:1211`, `inputs/ui-strings.jsonl:1212`, `inputs/ui-strings.jsonl:9817`
- **Rationale:** Ảnh kém dẫn tới tường bị sót; người dùng phải chủ động chấp nhận rủi ro.
- **Sign-off:** PENDING

### BR-018

- **Kỳ vọng:** "Nắn thẳng" và "Cắt và nắn" theo bốn góc hỏi xác nhận vì thay ảnh gốc và không hoàn tác được; sau câu "Đã nắn thẳng bản vẽ" / "Đã gửi bốn góc khung bản vẽ", tầng đó thực sự được xử lý lại (thấy lượt mới ở màn Xử lý) và ảnh hiển thị là ảnh đã nắn.
- **Basis:** INVARIANT · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `INVARIANT: Thông báo thành công thì kết quả nghiệp vụ phải thực sự xảy ra và quan sát được.`, `inputs/ui-strings.jsonl:9841`, `inputs/ui-strings.jsonl:9845`, `inputs/ui-strings.jsonl:9852`, `inputs/ui-strings.jsonl:9853`, `inputs/docs/AppBack/docs/contracts/openapi.descriptions.md:303`, `inputs/docs/AppBack/docs/contracts/openapi.descriptions.md:307`
- **Rationale:** Thao tác phá huỷ ảnh gốc; câu thành công phải đi kèm kết quả quan sát được.
- **Sign-off:** PENDING

### BR-019

- **Kỳ vọng:** Tầng đã có tỷ lệ hoặc hình học do người chỉnh thì không nắn hay cắt lại được nữa ở màn chất lượng; màn tỷ lệ báo trước điều này khi áp tỷ lệ cho mọi tầng (chỉ mở lại khi tải bản vẽ mới).
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:9819`, `inputs/ui-strings.jsonl:7207`, `inputs/ui-strings.jsonl:1453`
- **Rationale:** Hai màn phải nói cùng một luật khoá; nắn sau khi đã hiệu chỉnh sẽ làm tỷ lệ sai.
- **Sign-off:** PENDING

### BR-020

- **Kỳ vọng:** Một tầng lỗi không dừng các tầng khác: màn Xử lý nêu tên tầng gặp lỗi và, khi còn tầng chưa xong, nói các tầng còn lại vẫn đang được xử lý; lỗi đọc tạm thời hay lượt bị huỷ không bị hiện thành "tầng gặp lỗi".
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:7016`, `inputs/ui-strings.jsonl:7017`, `inputs/ui-strings.jsonl:1373`, `inputs/ui-strings.jsonl:1374`, `inputs/dev-notes.jsonl:285`, `inputs/dev-notes.jsonl:293`, `inputs/git-log.txt:15449`
- **Rationale:** Chip "lỗi" trên tầng chạy tốt là thông tin sai giữa các tầng.
- **Sign-off:** PENDING

### BR-021

- **Kỳ vọng:** "Huỷ xử lý" hỏi xác nhận; sau khi huỷ, lượt hiện "Đã huỷ" và màn nói bản vẽ gốc vẫn được giữ để chạy lại; bấm huỷ hai lần không gây lỗi; lượt đã xong trước khi lời huỷ tới vẫn giữ kết quả; huỷ chưa được thì màn báo lượt vẫn đang chạy và mời thử lại.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:6887`, `inputs/ui-strings.jsonl:6889`, `inputs/ui-strings.jsonl:6890`, `inputs/ui-strings.jsonl:7028`, `inputs/ui-strings.jsonl:7232`, `inputs/ui-strings.jsonl:6998`, `inputs/ui-strings.jsonl:6999`, `inputs/docs/AppBack/changes/K-24.md:5`, `inputs/docs/AppBack/changes/K-24.md:6`, `inputs/git-log.txt:750`, `INVARIANT: Thao tác lặp (double submit, retry) không tạo bản ghi trùng hay trừ tiền lặp.`
- **Rationale:** Huỷ phải an toàn khi bấm lặp và không làm mất bản gốc.
- **Sign-off:** PENDING

### BR-022

- **Kỳ vọng:** Màn Xử lý chỉ hiện "Sẵn sàng duyệt tầng" khi tầng không còn lý do cần xem lại; tỷ lệ tạm hoặc ước lượng luôn hiện thành việc phải làm ("Còn 1 việc: đặt tỷ lệ" hoặc dòng "Tỷ lệ bản vẽ mới là tạm, chưa ai kiểm"), không bao giờ là sẵn sàng.
- **Basis:** INVARIANT · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `INVARIANT: Thông báo thành công thì kết quả nghiệp vụ phải thực sự xảy ra và quan sát được.`, `inputs/ui-strings.jsonl:6974`, `inputs/ui-strings.jsonl:6968`, `inputs/ui-strings.jsonl:6942`, `inputs/ui-strings.jsonl:6970`, `inputs/ui-strings.jsonl:7018`, `inputs/git-log.txt:7097`, `inputs/docs/AppBack/docs/thiet-ke-bo-ho-so.md:23`
- **Rationale:** Thiết kế gọi kết quả sai mà vẫn báo "Sẵn sàng" là lỗi im lặng, đích là 0; commit 75fe3324 cấm sẵn sàng khi tỷ lệ tạm.
- **Sign-off:** PENDING

### BR-023

- **Kỳ vọng:** Tầng có mái do máy dựng mà chưa ai duyệt thì không "Sẵn sàng": màn Xử lý ghi việc cần làm "Mái do máy dựng chưa được duyệt: mở mô hình 3D, chọn mái rồi bấm \"Duyệt mái\"", kể cả khi bản vẽ ghi rõ độ dốc.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:6948`, `inputs/docs/AppBack/changes/NHA-07b.md:8`, `inputs/docs/AppBack/docs/thiet-ke-bo-ho-so.md:36`, `inputs/docs/AppBack/docs/thiet-ke-bo-ho-so.md:760`
- **Rationale:** Hướng mái luôn là đoán; chủ dự án đồng ý chặn mọi mái máy dựng.
- **Sign-off:** PENDING

### BR-024

- **Kỳ vọng:** Trên thẻ tổng kết màn Xử lý, nhãn tỷ lệ và số liệu phải của cùng một tầng (có tên tầng); tầng khác cần hiệu chỉnh được kể tên riêng; không có lượt nào thì không hiện kiểu "Đã xong 0/0 tầng" cạnh một dự án có nhiều tầng.
- **Basis:** INVARIANT · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `INVARIANT: Cùng một số liệu thì phải khớp nhau giữa các màn hình.`, `inputs/git-log.txt:1934`, `inputs/dev-notes.jsonl:284`, `inputs/ui-strings.jsonl:7010`, `inputs/ui-strings.jsonl:7021`
- **Rationale:** Đã từng có lỗi số đếm tầng A nằm dưới nhãn tỷ lệ của tầng B.
- **Sign-off:** PENDING

### BR-025

- **Kỳ vọng:** Nút "Chạy nền, báo tôi khi xong" chỉ hiện khi còn lượt chưa xong; bấm thì màn hứa sẽ báo khi xử lý xong, và nói đóng thẻ trình duyệt thì không báo được.
- **Basis:** UI_PROMISE · **Confidence:** MEDIUM · **Rủi ro nếu sai:** MEDIUM
- **Status:** CONFLICT
- **Source:** `inputs/ui-strings.jsonl:6917`, `inputs/ui-strings.jsonl:6990`, `inputs/ui-strings.jsonl:6994`, `inputs/ui-strings.jsonl:7000`, `inputs/ui-strings.jsonl:7001`, `inputs/dev-notes.jsonl:297`
- **CONFLICT — phía A:** Màn hứa "Sẽ báo cho bạn khi xử lý xong" và có câu "… đã xử lý xong" / "… gặp lỗi khi xử lý". (`inputs/ui-strings.jsonl:6990`, `inputs/ui-strings.jsonl:7000`, `inputs/ui-strings.jsonl:7001`)
- **CONFLICT — phía B:** Ghi chú trong cổng dữ liệu màn Xử lý: máy chủ đã ghi thông báo xong/hỏng nhưng màn Xử lý chưa nối với kênh đó, chưa thử thật. (`inputs/ui-strings.jsonl:6979`)
- **Rationale:** Màn hứa thông báo, nhưng ghi chú lập trình nói màn Xử lý chưa nối kênh thông báo.
- **Sign-off:** PENDING

### BR-026

- **Kỳ vọng:** Khi lượt đang chờ hàng, màn có hứa hiện số lượt phía trước và thời gian đã chờ; người kiểm thử cần xác nhận con số này có thật hay màn chỉ nói chung chung.
- **Basis:** UI_PROMISE · **Confidence:** MEDIUM · **Rủi ro nếu sai:** MEDIUM
- **Status:** CONFLICT
- **Source:** `inputs/ui-strings.jsonl:7014`, `inputs/ui-strings.jsonl:7015`, `inputs/ui-strings.jsonl:6977`, `inputs/git-log.txt:6236`
- **CONFLICT — phía A:** Màn hiện "Đang xếp hàng: còn N lượt phía trước" và "Đã chờ …". (`inputs/ui-strings.jsonl:7014`, `inputs/ui-strings.jsonl:7015`, `inputs/git-log.txt:6236`)
- **CONFLICT — phía B:** Ghi chú cổng dữ liệu: trường vị trí hàng đợi chưa có. (`inputs/ui-strings.jsonl:6977`)
- **Rationale:** Số vị trí hàng đợi bịa ra là thông tin giả.
- **Sign-off:** PENDING

### BR-027

- **Kỳ vọng:** "Chạy lại từ bản gốc" mở một lượt mới cho lượt tải hỏng gần nhất; nếu không chạy lại được, màn nói đúng lý do (bản vẽ chưa tải xong, không còn tệp gốc, đã có bản tải mới hơn, đang chạy lại rồi, không còn ở trạng thái hỏng, không có quyền, chạy lại quá nhiều lần, mất mạng); bấm lặp khi đang chạy không mở lượt thứ hai. Màn nói các kết quả đã có, bản vẽ gốc và thiết lập vẫn được giữ.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:6696`, `inputs/ui-strings.jsonl:6715`, `inputs/ui-strings.jsonl:6716`, `inputs/ui-strings.jsonl:6717`, `inputs/ui-strings.jsonl:6718`, `inputs/ui-strings.jsonl:6719`, `inputs/ui-strings.jsonl:6721`, `inputs/ui-strings.jsonl:6722`, `inputs/ui-strings.jsonl:6723`, `inputs/ui-strings.jsonl:6706`, `inputs/ui-strings.jsonl:6707`, `inputs/docs/AppBack/changes/K-06.md:3`, `inputs/docs/AppBack/changes/K-06.md:8`, `inputs/docs/AppBack/docs/contracts/openapi.descriptions.md:271`
- **Rationale:** Chạy lại là lối thoát chính sau lỗi; phải không mất dữ liệu và không tạo lượt trùng.
- **Sign-off:** PENDING

### BR-028

- **Kỳ vọng:** Các lối hệ thống chưa làm được không được giả vờ chạy: "Thử lại bước này", "Bỏ qua tầng đó", "Thử lại với ngưỡng thấp hơn", "Chạy lại từ bước này", "Đổi sang nhánh ảnh quét" hoặc bị ẩn, hoặc nói rõ "chưa … được" và chỉ sang "Chạy lại từ bản gốc" / "Tải lại bản vẽ"; không có bước nào hiện "đang chạy" giả.
- **Basis:** GIT_INTENT · **Confidence:** MEDIUM · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/git-log.txt:7107`, `inputs/ui-strings.jsonl:6705`, `inputs/ui-strings.jsonl:6713`, `inputs/ui-strings.jsonl:6714`, `inputs/ui-strings.jsonl:6676`, `inputs/ui-strings.jsonl:6679`, `inputs/ui-strings.jsonl:6754`, `inputs/ui-strings.jsonl:6755`, `inputs/git-log.txt:965`
- **Rationale:** Commit 534d3613 ẩn lối chạy lại không có máy chủ đỡ; ghi chú cổng xác nhận các lệnh ấy chưa có.
- **Sign-off:** PENDING

### BR-029

- **Kỳ vọng:** Ảnh không phải mặt bằng (ví dụ ảnh phối cảnh 3D) bị báo "không giống bản vẽ mặt bằng" và mời chọn bản vẽ khác, thay vì dựng ra mô hình rỗng.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:7248`, `inputs/ui-strings.jsonl:9678`
- **Rationale:** Câu báo đã có ở cả lúc tải và lúc xử lý.
- **Sign-off:** PENDING

### BR-030

- **Kỳ vọng:** Chấp nhận tỷ lệ máy ước lượng ("Dùng tạm tỷ lệ máy ước lượng", chọn một số máy đọc, gợi ý từ độ dày tường) không bao giờ làm tầng thành "Tỷ lệ đã xác nhận": tầng vẫn ghi là tỷ lệ ước lượng, kèm căn cứ "Bạn đã chấp nhận số của máy, chưa nhập kích thước thật". Chỉ khi người dùng nhập kích thước thật (đoạn kéo + chiều dài gõ tay, 1:N, rộng × dài, diện tích căn) thì mới thành đã xác nhận.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:7103`, `inputs/ui-strings.jsonl:7105`, `inputs/ui-strings.jsonl:7210`, `inputs/ui-strings.jsonl:4786`, `inputs/ui-strings.jsonl:4785`, `inputs/git-log.txt:1792`, `inputs/git-log.txt:1812`
- **Rationale:** Không được nâng độ tin chỉ vì người dùng bấm xác nhận; sai số có thể tới ±40 %.
- **Sign-off:** PENDING

### BR-031

- **Kỳ vọng:** "Áp cho mọi tầng" hỏi xác nhận với số tầng có bản vẽ; tầng chưa có bản vẽ không được áp; sau khi áp, màn báo riêng số tầng đã lưu, tầng không lưu được, tầng đang bị khoá lưu và tầng bị bỏ qua. Các tầng được áp theo cách này không được ghi là do người đo; tỷ lệ máy đề xuất chỉ áp cho tầng đang mở.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:7213`, `inputs/ui-strings.jsonl:7207`, `inputs/ui-strings.jsonl:7208`, `inputs/ui-strings.jsonl:7214`, `inputs/ui-strings.jsonl:7215`, `inputs/ui-strings.jsonl:7216`, `inputs/ui-strings.jsonl:7217`, `inputs/ui-strings.jsonl:7211`, `inputs/git-log.txt:1792`, `inputs/git-log.txt:1812`
- **Rationale:** Báo "Đã áp tỷ lệ cho N tầng" phải khớp với số tầng thực sự đổi tỷ lệ.
- **Sign-off:** PENDING

### BR-032

- **Kỳ vọng:** Lưu tỷ lệ không thành thì màn nói tầng giữ tỷ lệ cũ; mất mạng thì nói sẽ tự gửi khi có mạng, không cần bấm lại; tầng vừa bị sửa ở nơi khác thì mời tải lại rồi áp lại; Ctrl+Z khi lượt áp còn đang gửi hoàn tác đúng lượt áp đó.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:7203`, `inputs/ui-strings.jsonl:7204`, `inputs/ui-strings.jsonl:7200`, `inputs/ui-strings.jsonl:7205`, `inputs/ui-strings.jsonl:7166`, `inputs/dev-notes.jsonl:331`, `inputs/dev-notes.jsonl:333`
- **Rationale:** Không được hiện thành công khi tỷ lệ chưa lưu; xung đột phải có lối ra.
- **Sign-off:** PENDING

### BR-033

- **Kỳ vọng:** Sau "Đã áp tỷ lệ cho bản vẽ", mọi kích thước dẫn xuất của tầng (chiều dài tường, độ dày, diện tích phòng, kích thước 3D) ở các màn khác đổi theo tỷ lệ mới; mở lại màn Tỷ lệ vẫn thấy tỷ lệ và đoạn đo đã xác nhận.
- **Basis:** INVARIANT · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `INVARIANT: Cùng một số liệu thì phải khớp nhau giữa các màn hình.`, `INVARIANT: Dữ liệu đã lưu vẫn còn sau khi tải lại trang hoặc đăng nhập lại.`, `inputs/ui-strings.jsonl:7043`, `inputs/ui-strings.jsonl:7179`, `inputs/ui-strings.jsonl:7162`, `inputs/git-log.txt:5817`
- **Rationale:** Tỷ lệ là gốc của mọi số đo; lệch giữa màn là sai số đo.
- **Sign-off:** PENDING

### BR-034

- **Kỳ vọng:** Màn Tỷ lệ chặn hoặc cảnh báo số nhập vô lý: chiều dài thật phải lớn hơn 0; tỷ lệ nhập dạng 1:100 hoặc 100; đoạn quá ngắn; cửa đi ra ngoài 700–1 000 mm; tường ra độ dày bất thường; cỡ căn vô lý phải bấm xác nhận lần nữa; hai cạnh rộng × dài cho hai tỷ lệ khác nhau; lệch nhiều so với ước tính của AI vẫn áp được nhưng có cảnh báo.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:7152`, `inputs/ui-strings.jsonl:7190`, `inputs/ui-strings.jsonl:7153`, `inputs/ui-strings.jsonl:7160`, `inputs/ui-strings.jsonl:7224`, `inputs/ui-strings.jsonl:7225`, `inputs/ui-strings.jsonl:7226`, `inputs/ui-strings.jsonl:7193`, `inputs/ui-strings.jsonl:7227`, `inputs/ui-strings.jsonl:7228`
- **Rationale:** Thừa/thiếu số 0 là lỗi nhập phổ biến làm sai toàn bộ kích thước.
- **Sign-off:** PENDING

### BR-035

- **Kỳ vọng:** Khi có kích thước đã biết để kiểm chéo, màn hiện "Đo ra X mm, bản vẽ ghi Y mm" và nói lệch nằm trong hay quá sai số; không có kích thước thứ hai thì nói chưa kiểm chéo được.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:7134`, `inputs/ui-strings.jsonl:7135`, `inputs/ui-strings.jsonl:7136`, `inputs/ui-strings.jsonl:7118`
- **Rationale:** Phép kiểm chéo là cách người dùng thấy tỷ lệ đúng hay sai.
- **Sign-off:** PENDING

### BR-036

- **Kỳ vọng:** Ghi chú "TL 1/100" trên khung tên chỉ được dùng để suy tỷ lệ cho PDF; với ảnh chụp/JPG màn nói không biết cỡ in thật và yêu cầu đo theo một số kích thước.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:7199`, `inputs/ui-strings.jsonl:4777`, `inputs/ui-strings.jsonl:7019`
- **Rationale:** Áp 1:N cho ảnh chụp cho ra kích thước sai.
- **Sign-off:** PENDING

### BR-037

- **Kỳ vọng:** Tầng có tỷ lệ ước lượng hoặc chưa xác định hiện số đo dạng "≈ … (ước lượng)" ở mọi màn (danh sách tầng, tường, cửa, 3D, xuất); tầng chưa có tỷ lệ thì 3D không dựng tầng đó và nói "Không dựng (chưa có tỷ lệ)" kèm tên tầng và lối "Đặt tỷ lệ".
- **Basis:** INVARIANT · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `INVARIANT: Cùng một số liệu thì phải khớp nhau giữa các màn hình.`, `inputs/ui-strings.jsonl:4800`, `inputs/ui-strings.jsonl:4796`, `inputs/ui-strings.jsonl:4798`, `inputs/ui-strings.jsonl:5096`, `inputs/ui-strings.jsonl:5100`, `inputs/ui-strings.jsonl:5101`, `inputs/git-log.txt:1905`, `inputs/git-log.txt:1883`, `inputs/git-log.txt:1841`, `inputs/git-log.txt:1951`
- **Rationale:** Trạng thái tỷ lệ phải khớp giữa màn Tỷ lệ và mọi nơi hiện số đo.
- **Sign-off:** PENDING

### BR-038

- **Kỳ vọng:** Khi máy không tìm thấy khung bản vẽ, màn Tỷ lệ cảnh báo ảnh có thể chưa thẳng và tỷ lệ đo trên ảnh méo sẽ sai, mời quay lại bước tiền xử lý; áp tỷ lệ xong thì câu thành công thay cho lời nhắc.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:7042`, `inputs/ui-strings.jsonl:7175`, `inputs/ui-strings.jsonl:7045`, `inputs/dev-notes.jsonl:336`, `inputs/git-log.txt:16098`
- **Rationale:** Đo trên ảnh méo cho tỷ lệ sai.
- **Sign-off:** PENDING

### BR-039

- **Kỳ vọng:** Người không có quyền sửa vẫn xem và phóng to bản vẽ ở màn Tỷ lệ nhưng không kéo được đường tham chiếu, không có nút xác nhận, và được nhắc nhờ người có quyền; ở 3D họ thấy câu "Chủ dự án chưa đặt tỷ lệ…" thay vì bị bảo tự đặt.
- **Basis:** INVARIANT · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `INVARIANT: Người dùng không xem/sửa được dữ liệu của người khác hay của vai trò khác.`, `inputs/ui-strings.jsonl:7044`, `inputs/ui-strings.jsonl:7050`, `inputs/ui-strings.jsonl:5102`, `inputs/dev-notes.jsonl:340`
- **Rationale:** Vai chỉ xem không được đổi tỷ lệ.
- **Sign-off:** PENDING

### BR-040

- **Kỳ vọng:** Màn So với bản vẽ chỉ ghi "Khớp" khi máy đã đo vùng lệch và mọi vùng nằm trong dung sai; chưa đo được thì nói "Máy chưa đo được vùng lệch. So hai lớp bằng mắt"; còn vùng vượt dung sai thì hiện số vùng vượt.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:10179`, `inputs/ui-strings.jsonl:10196`, `inputs/ui-strings.jsonl:10250`, `inputs/ui-strings.jsonl:10252`, `inputs/ui-strings.jsonl:10254`, `inputs/ui-strings.jsonl:10255`, `inputs/dev-notes.jsonl:753`
- **Rationale:** Báo "Khớp" khi chưa đo là báo thành công giả.
- **Sign-off:** PENDING

### BR-041

- **Kỳ vọng:** Nút "Khớp rồi, xác nhận" chỉ dùng được với người có quyền sửa; khi tắt, một dòng dưới nút nói vì sao (còn lỗi, chưa đọc được tỷ lệ, không có quyền); tầng máy không đo được tỷ lệ thì màn nói so với bản vẽ chưa có nghĩa và mời đặt tỷ lệ trước.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:10271`, `inputs/ui-strings.jsonl:10272`, `inputs/ui-strings.jsonl:10273`, `inputs/ui-strings.jsonl:10270`, `inputs/ui-strings.jsonl:10246`, `inputs/dev-notes.jsonl:759`, `inputs/dev-notes.jsonl:777`
- **Rationale:** Xác nhận khớp trên mô hình sai cỡ là vô nghĩa.
- **Sign-off:** PENDING

### BR-042

- **Kỳ vọng:** Lượt "Khớp rồi, xác nhận" ở màn So với bản vẽ không được máy chủ lưu: người kiểm thử cần thấy màn nói rõ "tải lại trang là mất", và sau khi tải lại trang thì nhãn "Đã xác nhận khớp" không còn.
- **Basis:** UI_PROMISE · **Confidence:** MEDIUM · **Rủi ro nếu sai:** MEDIUM
- **Status:** CONFLICT
- **Source:** `inputs/ui-strings.jsonl:10261`, `inputs/ui-strings.jsonl:10263`, `inputs/ui-strings.jsonl:10253`, `inputs/ui-strings.jsonl:10212`
- **CONFLICT — phía A:** Điều người dùng đã xác nhận phải còn sau khi tải lại; màn có trạng thái "Đã xác nhận khớp". (`INVARIANT: Dữ liệu đã lưu vẫn còn sau khi tải lại trang hoặc đăng nhập lại.`, `inputs/ui-strings.jsonl:10253`)
- **CONFLICT — phía B:** Máy chủ chưa lưu lượt xác nhận này: tải lại trang là mất; cần một chỗ nhận lượt xác nhận chưa có. (`inputs/ui-strings.jsonl:10261`, `inputs/ui-strings.jsonl:10212`)
- **Rationale:** Màn tự khai giới hạn, trái với kỳ vọng chung rằng điều người dùng đã xác nhận phải còn sau khi tải lại.
- **Sign-off:** PENDING

### BR-043

- **Kỳ vọng:** Tầng chưa có bản vẽ ở màn So với bản vẽ (và màn Tỷ lệ) hiện trạng thái "chưa có bản vẽ" với nút "Tải bản vẽ lên", không hiện lỗi "không đọc được ảnh"; tầng nhập từ CAD nói không có ảnh gốc để đối chiếu.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** LOW
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:10284`, `inputs/ui-strings.jsonl:10266`, `inputs/ui-strings.jsonl:7173`, `inputs/ui-strings.jsonl:7174`, `inputs/dev-notes.jsonl:772`, `inputs/git-log.txt:18245`
- **Rationale:** Đổ lỗi sai chỗ làm người dùng đi sai hướng.
- **Sign-off:** PENDING

### BR-044

- **Kỳ vọng:** Ở màn So với bản vẽ, tầng đang xem luôn theo đường dẫn: mở thẳng một liên kết thì ô chọn tầng có đủ tầng và hiện đúng tầng trong liên kết; đổi tầng thì đường dẫn đổi theo.
- **Basis:** DEV_NOTE · **Confidence:** MEDIUM · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/dev-notes.jsonl:749`, `inputs/dev-notes.jsonl:756`, `inputs/dev-notes.jsonl:775`, `inputs/git-log.txt:14259`
- **Rationale:** So nhầm tầng thì kết luận khớp/lệch sai.
- **Sign-off:** PENDING

### BR-045

- **Kỳ vọng:** Mọi thứ máy đọc từ bộ hồ sơ được ghi là đề xuất chưa có người duyệt (chip có chữ như "Máy đề xuất", không dùng dấu xanh "đã xác minh"); không tầng nào được tạo trước khi người dùng bấm "Xác nhận và dựng".
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:9493`, `inputs/ui-strings.jsonl:9548`, `inputs/ui-strings.jsonl:4677`, `inputs/ui-strings.jsonl:9610`, `inputs/docs/AppBack/changes/K-32a.md:29`, `inputs/docs/AppBack/docs/thiet-ke-bo-ho-so.md:406`
- **Rationale:** Nguyên tắc người luôn duyệt trước khi tạo tầng.
- **Sign-off:** PENDING

### BR-046

- **Kỳ vọng:** Trước khi xác nhận bộ hồ sơ: ít nhất một hình mặt bằng phải có tầng; mỗi tầng chỉ một mặt bằng; tầng mới phải có tên; tầng đã có bản vẽ chỉ nhận hình khi chọn "Thay bản vẽ cũ"; vượt số mặt bằng tối đa một lần dựng thì phải bỏ bớt. Mỗi vi phạm hiện ngay trên thẻ hình liên quan.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:4684`, `inputs/ui-strings.jsonl:4685`, `inputs/ui-strings.jsonl:4686`, `inputs/ui-strings.jsonl:4687`, `inputs/ui-strings.jsonl:4689`, `inputs/ui-strings.jsonl:4690`, `inputs/ui-strings.jsonl:9595`, `inputs/docs/AppBack/docs/thiet-ke-bo-ho-so.md:463`
- **Rationale:** Hai mặt bằng cho một tầng hoặc thay bản vẽ ngầm đều làm sai mô hình.
- **Sign-off:** PENDING

### BR-047

- **Kỳ vọng:** Không xác nhận được bộ hồ sơ khi còn mâu thuẫn giữa các nguồn chưa chọn, còn thông số tầng/mái mức lỗi, còn cảnh báo chưa bấm "Đã xem", hoặc còn giá trị đã nhập cho hình không còn trong bản duyệt; mỗi trường hợp có câu báo riêng, và máy chủ cũng từ chối y như vậy (không chỉ màn chặn).
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:9548`, `inputs/ui-strings.jsonl:9587`, `inputs/ui-strings.jsonl:9588`, `inputs/ui-strings.jsonl:9589`, `inputs/ui-strings.jsonl:9590`, `inputs/docs/AppBack/docs/thiet-ke-bo-ho-so.md:354`, `inputs/docs/AppBack/docs/thiet-ke-bo-ho-so.md:358`, `inputs/docs/AppBack/changes/NHA-06b.md:21`, `inputs/git-log.txt:471`
- **Rationale:** Mâu thuẫn không được tự chọn âm thầm; commit 73695f04 sửa ca bị kẹt vì quyết định của hình đã bỏ.
- **Sign-off:** PENDING

### BR-048

- **Kỳ vọng:** Hộp "Xác nhận và dựng?" tóm tắt đúng việc sẽ làm (tạo N tầng mới, gắn bản vẽ vào N tầng đã có, thêm N dòng mặt cắt, tên các tầng bị thay bản vẽ và phải duyệt lại); sau "Đã xác nhận bộ hồ sơ", Duyệt tầng và màn Xử lý thấy đúng các tầng đó và lượt xử lý từng mặt bằng; dòng mặt cắt không hiện trong 3D, kể cả sau khi tải lại trang.
- **Basis:** INVARIANT · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `INVARIANT: Thông báo thành công thì kết quả nghiệp vụ phải thực sự xảy ra và quan sát được.`, `INVARIANT: Cùng một số liệu thì phải khớp nhau giữa các màn hình.`, `inputs/ui-strings.jsonl:4691`, `inputs/ui-strings.jsonl:4692`, `inputs/ui-strings.jsonl:4693`, `inputs/ui-strings.jsonl:4694`, `inputs/ui-strings.jsonl:4695`, `inputs/ui-strings.jsonl:9524`, `inputs/ui-strings.jsonl:9539`, `inputs/docs/AppBack/changes/K-31.md:5`
- **Rationale:** Số tầng hứa trong hộp xác nhận phải khớp với số tầng thực sự xuất hiện.
- **Sign-off:** PENDING

### BR-049

- **Kỳ vọng:** Tầng mới tạo từ bộ hồ sơ mang cốt và chiều cao đang hiệu lực ở khối "Ngôi nhà" (số người duyệt nhập, nếu không thì nguồn đã chọn, nếu không thì số máy); tầng đã có sẵn trong dự án không bị đổi cốt.
- **Basis:** DOC · **Confidence:** MEDIUM · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/docs/AppBack/changes/NHA-06b.md:13`, `inputs/docs/AppBack/changes/NHA-06b.md:23`, `inputs/docs/AppBack/changes/NHA-06b.md:24`, `inputs/docs/AppBack/docs/thiet-ke-bo-ho-so.md:142`, `inputs/docs/AppBack/docs/thiet-ke-bo-ho-so.md:361`
- **Rationale:** Trước đây tầng mới luôn cao 3000 mm cố định; nay phải theo số đã duyệt.
- **Sign-off:** PENDING

### BR-050

- **Kỳ vọng:** Khi tầng mới lấy cốt từ bộ hồ sơ trùng hoặc lệch nhiều so với tầng đã có trong dự án, người duyệt phải được báo trước khi xác nhận.
- **Basis:** DOC · **Confidence:** LOW · **Rủi ro nếu sai:** HIGH
- **Status:** CONFLICT
- **Source:** `inputs/docs/AppBack/docs/thiet-ke-bo-ho-so.md:361`, `inputs/docs/AppBack/changes/NHA-06b.md:48`, `inputs/docs/AppBack/changes/NHA-06b.md:49`, `inputs/docs/AppBack/changes/NHA-06b.md:83`
- **CONFLICT — phía A:** Thiết kế: tầng có sẵn lệch quá 250 mm so với đề xuất thì sinh mâu thuẫn ở bước duyệt, người dùng sửa ở Quản lý tầng. (`inputs/docs/AppBack/docs/thiet-ke-bo-ho-so.md:361`, `inputs/docs/AppBack/docs/thiet-ke-bo-ho-so.md:464`)
- **CONFLICT — phía B:** Ghi chép NHA-06b: chưa có kiểm với tầng có sẵn; dự án đã có tầng ở cùng cốt thì tầng mới chồng lên đó (NO-593 mở). (`inputs/docs/AppBack/changes/NHA-06b.md:48`, `inputs/docs/AppBack/changes/NHA-06b.md:49`, `inputs/docs/AppBack/changes/NHA-06b.md:83`)
- **Rationale:** Thiết kế hứa câu hỏi mâu thuẫn cốt với tầng có sẵn; ghi chép lát nói chưa làm, tầng mới có thể chồng lên tầng cũ.
- **Sign-off:** PENDING

### BR-051

- **Kỳ vọng:** Bấm "Xác nhận và dựng" lặp (bấm đôi, mạng chậm) không tạo tầng hay lượt tải trùng: lần gọi lại trả về bộ đã xác nhận; nếu mã tầng mới bị trùng, màn mời bấm xác nhận lại để máy cấp mã khác.
- **Basis:** INVARIANT · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `INVARIANT: Thao tác lặp (double submit, retry) không tạo bản ghi trùng hay trừ tiền lặp.`, `inputs/docs/AppBack/docs/contracts/openapi.descriptions.md:231`, `inputs/docs/AppBack/docs/contracts/openapi.descriptions.md:227`, `inputs/ui-strings.jsonl:9596`
- **Rationale:** Xác nhận tạo tầng hàng loạt; lặp sẽ nhân đôi tầng.
- **Sign-off:** PENDING

### BR-052

- **Kỳ vọng:** Bộ hồ sơ đã xác nhận không sửa được nữa ở màn duyệt (màn báo "đã được xác nhận, không sửa được nữa"); muốn đổi thông số mái sau đó thì sửa trong 3D.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:9593`, `inputs/ui-strings.jsonl:9522`, `inputs/docs/AppBack/docs/thiet-ke-bo-ho-so.md:339`
- **Rationale:** Trạng thái xác nhận là cuối; quyết định đã đóng băng.
- **Sign-off:** PENDING

### BR-053

- **Kỳ vọng:** Bản duyệt bộ hồ sơ tự lưu và hiện trạng thái "Có thay đổi, sắp lưu" / "Đang lưu…" / "Đã lưu bản duyệt" / "Chưa lưu được bản duyệt"; tải lại trang vẫn thấy loại hình, tầng đích, tên bộ và các số đã nhập ở khối "Ngôi nhà". Khi bộ vừa đổi ở nơi khác, màn tải bản mới nhất và nói rõ; lựa chọn chưa lưu trong khối "Ngôi nhà" bị mất thì màn nói "đã mất".
- **Basis:** INVARIANT · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `INVARIANT: Dữ liệu đã lưu vẫn còn sau khi tải lại trang hoặc đăng nhập lại.`, `inputs/ui-strings.jsonl:9508`, `inputs/ui-strings.jsonl:9509`, `inputs/ui-strings.jsonl:9510`, `inputs/ui-strings.jsonl:9511`, `inputs/ui-strings.jsonl:9594`, `inputs/ui-strings.jsonl:9609`, `inputs/docs/AppBack/docs/thiet-ke-bo-ho-so.md:399`, `inputs/docs/AppBack/docs/contracts/openapi.descriptions.md:239`
- **Rationale:** Công duyệt nhiều hình không được mất im lặng.
- **Sign-off:** PENDING

### BR-054

- **Kỳ vọng:** Có thể rời màn khi máy đang đọc bộ hồ sơ; bộ vẫn nằm trong danh sách bộ đang dở ("Bộ hồ sơ ngày … · máy đang đọc / đang duyệt") và mở lại được bằng "Tiếp tục".
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:9520`, `inputs/ui-strings.jsonl:9470`, `inputs/ui-strings.jsonl:9471`, `inputs/ui-strings.jsonl:9478`, `inputs/ui-strings.jsonl:9479`
- **Rationale:** Phân tích có thể mất vài phút; người dùng không được mất bộ đã tải.
- **Sign-off:** PENDING

### BR-055

- **Kỳ vọng:** Bộ tải dở hoặc máy không đọc được hiện trạng thái riêng ("Bộ hồ sơ tải dở", "Bộ hồ sơ chưa dùng được") với lối ra rõ ("Bỏ bộ này và tải lại", "Tải bộ khác"), không treo ở màn chờ.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:9488`, `inputs/ui-strings.jsonl:9486`, `inputs/ui-strings.jsonl:9487`, `inputs/ui-strings.jsonl:9485`, `inputs/ui-strings.jsonl:9482`, `inputs/ui-strings.jsonl:9483`, `inputs/ui-strings.jsonl:9484`
- **Rationale:** Ghi chép K-32a nêu ca bộ nằm "đang đọc" tới khi bị chốt treo; người dùng cần lối ra.
- **Sign-off:** PENDING

### BR-056

- **Kỳ vọng:** "Bỏ bộ hồ sơ này?" hỏi xác nhận; bỏ xong bộ không còn trong danh sách bộ đang dở; các tầng đã tạo từ bộ (nếu có) vẫn giữ nguyên.
- **Basis:** INVARIANT · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `INVARIANT: Dữ liệu đã xóa không còn xuất hiện ở các màn hình liên quan.`, `inputs/ui-strings.jsonl:9506`, `inputs/ui-strings.jsonl:9610`, `inputs/docs/AppBack/docs/contracts/openapi.descriptions.md:211`
- **Rationale:** Xoá bộ không được kéo theo tầng đã tạo.
- **Sign-off:** PENDING

### BR-057

- **Kỳ vọng:** Khi tính năng tải cả bộ hồ sơ đang tắt cho dự án, màn nói đúng điều đó thay vì báo lỗi; khối "Ngôi nhà" vắng dữ liệu thì ẩn, không báo lỗi.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** LOW
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:9577`, `inputs/docs/AppBack/docs/thiet-ke-bo-ho-so.md:405`, `inputs/docs/AppBack/docs/thiet-ke-bo-ho-so.md:577`
- **Rationale:** Cờ tính năng giữ tắt suốt đợt đầu.
- **Sign-off:** PENDING

### BR-058

- **Kỳ vọng:** Hình loại mặt cắt thành một dòng mặt cắt ẩn khỏi 3D; hình loại mặt đứng, mái, tổng thể, chi tiết, khác không thành tầng; hình đã bỏ ghi rõ "đã bị bỏ và không được dùng" và có thể dùng lại.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:9539`, `inputs/ui-strings.jsonl:9540`, `inputs/ui-strings.jsonl:9536`, `inputs/ui-strings.jsonl:9535`, `inputs/ui-strings.jsonl:4668`, `inputs/ui-strings.jsonl:4674`
- **Rationale:** Loại hình quyết định hình nào thành tầng trong mô hình.
- **Sign-off:** PENDING

### BR-059

- **Kỳ vọng:** Thẻ mái ở khối "Ngôi nhà" nhận độ dốc theo °, % hoặc x:12 và có lựa chọn "Không dựng mái, tôi tự vẽ"; độ dốc đọc được dưới 5 % (kiểu i=2 % thoát nước) không biến mái thành mái dốc.
- **Basis:** DOC · **Confidence:** MEDIUM · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:9574`, `inputs/ui-strings.jsonl:9572`, `inputs/docs/AppBack/docs/thiet-ke-bo-ho-so.md:401`, `inputs/docs/AppBack/docs/thiet-ke-bo-ho-so.md:277`
- **Rationale:** Ngưỡng 5 % là [ĐỀ XUẤT] trong thiết kế nên hạ độ tin.
- **Sign-off:** PENDING

### BR-060

- **Kỳ vọng:** Sau khi xác nhận, khối "Ngôi nhà" có hiện kết quả ráp theo từng tầng (đã dựng mái, hình phức tạp cần vẽ tay, tầng chưa có tường, mái cũ lệch tường) hay không — hai tài liệu nói khác nhau.
- **Basis:** DOC · **Confidence:** LOW · **Rủi ro nếu sai:** MEDIUM
- **Status:** CONFLICT
- **Source:** `inputs/docs/AppBack/docs/thiet-ke-bo-ho-so.md:404`, `inputs/docs/AppBack/changes/NHA-07a.md:28`
- **CONFLICT — phía A:** Thiết kế §2.F: sau xác nhận khối chuyển sang chỉ đọc và hiện kết quả ráp theo từng tầng. (`inputs/docs/AppBack/docs/thiet-ke-bo-ho-so.md:404`)
- **CONFLICT — phía B:** NHA-07a: kết quả ráp chỉ nằm trong máy chủ, chưa gửi ra màn (NO-595 mở). (`inputs/docs/AppBack/changes/NHA-07a.md:28`)
- **Rationale:** Người duyệt không thấy vì sao một tầng không có mái thì không biết phải vẽ tay.
- **Sign-off:** PENDING

### BR-061

- **Kỳ vọng:** Mái người dùng đã xoá không được máy dựng lại; nhưng xác nhận một bộ hồ sơ mới trên cùng tầng thì có dựng lại hay không — tài liệu nói khác nhau.
- **Basis:** DOC · **Confidence:** LOW · **Rủi ro nếu sai:** MEDIUM
- **Status:** CONFLICT
- **Source:** `inputs/docs/AppBack/docs/thiet-ke-bo-ho-so.md:493`, `inputs/docs/AppBack/changes/NHA-07a.md:44`
- **CONFLICT — phía A:** Luật M-11: không tạo lại mái người dùng đã xoá. (`inputs/docs/AppBack/docs/thiet-ke-bo-ho-so.md:493`)
- **CONFLICT — phía B:** NHA-07a: cờ "người đã xoá mái" lưu theo bộ; bộ mới được xác nhận trên cùng tầng sẽ dựng lại mái. (`inputs/docs/AppBack/changes/NHA-07a.md:44`)
- **Rationale:** Mái hiện lại sau khi người dùng đã xoá là mất công sửa.
- **Sign-off:** PENDING

### BR-062

- **Kỳ vọng:** Phần chi tiết kỹ thuật và nút đổi nhánh ở Sơ đồ xử lý chỉ hiện cho vai quản trị; vai khác thấy câu giải thích thay vì nút bị ẩn im lặng. Đổi nhánh (nếu có) phải hỏi xác nhận vì bỏ toàn bộ kết quả.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:6884`, `inputs/ui-strings.jsonl:6857`, `inputs/ui-strings.jsonl:6858`, `INVARIANT: Người dùng không xem/sửa được dữ liệu của người khác hay của vai trò khác.`
- **Rationale:** Đổi nhánh phá kết quả cả hồ sơ.
- **Sign-off:** PENDING

### BR-063

- **Kỳ vọng:** Màn Xử lý dẫn đúng bước kế: tầng thiếu tỷ lệ có nút "Đặt tỷ lệ" dẫn tới màn Tỷ lệ của đúng tầng; khi AI xong luôn có lối sang Duyệt tầng (màn xong không phải ngõ cụt kể cả khi chưa đọc được số liệu).
- **Basis:** DEV_NOTE · **Confidence:** MEDIUM · **Rủi ro nếu sai:** LOW
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:6935`, `inputs/ui-strings.jsonl:6936`, `inputs/ui-strings.jsonl:6938`, `inputs/dev-notes.jsonl:302`, `inputs/git-log.txt:6236`
- **Rationale:** Ghi chú BUG-285 yêu cầu lối đi tiếp không phụ thuộc số liệu.
- **Sign-off:** PENDING

## Luồng D — Duyệt tầng (kiểm tra kết quả nhận diện: quản lý tầng, tường, cửa và nội thất, phòng, kích thước, trục, độ dày tường) (64 mục)

### BR-064

- **Kỳ vọng:** Tên tầng bị từ chối khi để trống ("Tên tầng không được để trống."), dài quá 120 ký tự, hoặc có ký tự điều khiển/đảo chiều chữ; đổi tên giống tên cũ thì báo "Tên tầng không đổi nên không có gì để lưu." và không ghi gì.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** LOW
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:7956`, `inputs/ui-strings.jsonl:7957`, `inputs/ui-strings.jsonl:7958`, `inputs/ui-strings.jsonl:7960`, `inputs/ui-strings.jsonl:8023`
- **Rationale:** Các câu lỗi hiện thẳng cho người dùng ở màn quản lý tầng.
- **Sign-off:** PENDING

### BR-065

- **Kỳ vọng:** Chiều cao tầng nhập nhỏ hơn 2 m bị từ chối với thông báo "Chiều cao tầng không nhỏ hơn 2 m. Nhập lại một giá trị từ 2 m trở lên." và tầng giữ chiều cao cũ.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:8015`, `inputs/ui-strings.jsonl:8016`
- **Rationale:** Chặn số đo phi lý làm sai cao độ các tầng phía trên.
- **Sign-off:** PENDING

### BR-066

- **Kỳ vọng:** Không thể đặt hai tầng cùng một cao độ: hệ thống từ chối và gọi tên cả hai tầng (vd. "Tầng "X" đã ở cao độ …; đặt tầng "Y" ở đúng cao độ đó thì hai tầng trùng nhau."); chỉ ô cao độ bị đánh dấu lỗi, tên và chiều cao của dòng vẫn giữ nguyên giá trị.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:7939`, `inputs/ui-strings.jsonl:7940`, `inputs/ui-strings.jsonl:7941`, `inputs/ui-strings.jsonl:7908`, `inputs/ui-strings.jsonl:1925`, `inputs/git-log.txt:19876`
- **Rationale:** Hai tầng trùng cao độ sẽ chồng lên nhau trong 3D; commit sửa lỗi dòng bị trống tên/chiều cao khi cao độ bị từ chối.
- **Sign-off:** PENDING

### BR-067

- **Kỳ vọng:** Khi bật "Tự tính cao độ", cao độ mỗi tầng bằng cao độ tầng dưới cộng chiều cao tầng dưới; đổi chiều cao hoặc đổi thứ tự thì các tầng phía trên được tính lại. Tầng có cao độ nhập tay được đánh dấu "Ghi đè" và giữ nguyên cao độ đó sau khi đổi chiều cao/thứ tự; tầng hầm có cao độ âm không bị đẩy lên 0.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:7891`, `inputs/ui-strings.jsonl:7892`, `inputs/ui-strings.jsonl:7893`, `inputs/ui-strings.jsonl:7895`, `inputs/ui-strings.jsonl:7907`, `inputs/git-log.txt:15792`, `inputs/git-log.txt:16392`
- **Rationale:** Chú thích bảng tầng hứa cách tính; hai commit sửa lỗi mất cao độ ghi đè và tầng hầm -3 m bị nâng lên 0.
- **Sign-off:** PENDING

### BR-068

- **Kỳ vọng:** Mốc bắt đầu dồn cao độ khi tự tính chưa thống nhất giữa các nguồn: chữ trên màn nói dồn "từ mốc chuẩn", còn ý định sửa lỗi nói dồn từ tầng thấp nhất hiện có (không từ mốc ±0.000).
- **Basis:** UI_PROMISE · **Confidence:** MEDIUM · **Rủi ro nếu sai:** HIGH
- **Status:** CONFLICT
- **Source:** `inputs/ui-strings.jsonl:1919`, `inputs/git-log.txt:16392`
- **CONFLICT — phía A:** Cao độ từng tầng được dồn lại từ mốc chuẩn mỗi khi ngăn xếp đổi thứ tự. (`inputs/ui-strings.jsonl:1919`)
- **CONFLICT — phía B:** Dồn lại từ tầng thấp nhất trong ngăn xếp; mốc ±0.000 chỉ dùng khi chưa có tầng nào (tầng hầm -3,0 m không được nâng lên 0,0 m). (`inputs/git-log.txt:16392`)
- **Rationale:** Hai cách cho kết quả khác nhau khi có tầng hầm; người kiểm thử cần biết cao độ đúng là bao nhiêu.
- **Sign-off:** PENDING

### BR-069

- **Kỳ vọng:** Tầng hầm luôn nằm dưới tầng trệt và có cao độ âm; khi đổi thứ tự làm tầng mái không còn trên cùng, hoặc tầng trệt nằm trên một tầng không phải tầng hầm, màn hình cảnh báo "hãy xem lại thứ tự".
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:809`, `inputs/ui-strings.jsonl:8036`, `inputs/ui-strings.jsonl:8037`
- **Rationale:** Thứ tự sai làm sai cao độ và mô hình 3D.
- **Sign-off:** PENDING

### BR-070

- **Kỳ vọng:** Một dự án có tối đa 50 tầng, tính cả tầng hầm; thao tác thêm tầng vượt mức bị huỷ với thông báo "Dự án đã đủ 50 tầng, thao tác vừa rồi đã được huỷ."
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** LOW
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:8026`, `inputs/ui-strings.jsonl:811`, `inputs/git-log.txt:22682`
- **Rationale:** Giới hạn nói thẳng với người dùng; commit xác nhận tầng hầm được tính vào mức 50.
- **Sign-off:** PENDING

### BR-071

- **Kỳ vọng:** Đổi thứ tự tầng (kéo hoặc Alt + ↑ ↓) báo "Đã đổi thứ tự tầng." và thứ tự mới vẫn còn sau khi tải lại trang; nếu danh sách tầng vừa đổi ở nơi khác thì báo "Danh sách tầng vừa đổi ở nơi khác, thứ tự chưa được lưu." thay vì báo thành công.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:7897`, `inputs/ui-strings.jsonl:7949`, `inputs/ui-strings.jsonl:8027`, `INVARIANT: Dữ liệu đã lưu vẫn còn sau khi tải lại trang hoặc đăng nhập lại.`, `INVARIANT: Thông báo thành công thì kết quả nghiệp vụ phải thực sự xảy ra và quan sát được.`
- **Rationale:** Thông báo thành công phải đi kèm thứ tự thực sự được lưu.
- **Sign-off:** PENDING

### BR-072

- **Kỳ vọng:** Nhân bản tầng tạo tầng mới (tên có hậu tố "bản sao") kèm tường, phòng và nội thất của tầng gốc, ghi rõ "Nhân bản tầng "X" thành "Y", kèm N đối tượng."; tuỳ chọn "Sao chép nội thất sang tầng mới" quyết định nội thất có đi theo không. Các nguồn bất đồng về việc nội dung tầng nhân bản còn sau khi tải lại trang.
- **Basis:** UI_PROMISE · **Confidence:** MEDIUM · **Rủi ro nếu sai:** HIGH
- **Status:** CONFLICT
- **Source:** `inputs/ui-strings.jsonl:7889`, `inputs/ui-strings.jsonl:7905`, `inputs/ui-strings.jsonl:7943`, `inputs/ui-strings.jsonl:8020`, `inputs/ui-strings.jsonl:7935`, `inputs/ui-strings.jsonl:7937`, `inputs/git-log.txt:9180`
- **CONFLICT — phía A:** Tường, phòng và nội thất đi theo khi nhân bản hay xoá tầng chưa được lưu; tải lại trang sẽ mất phần thay đổi đó. (`inputs/ui-strings.jsonl:7935`, `inputs/ui-strings.jsonl:1951`)
- **CONFLICT — phía B:** Nhân bản tầng ghi tường, phòng, nội thất và kích thước đã sao chép lên máy chủ (commit "hide-in-3D and duplicated floor contents are saved"); chỉ khi ghi lỗi mới báo "Không lưu được tường, phòng và nội thất của tầng vừa nhân bản; tải lại trang sẽ mất phần đó." (`inputs/git-log.txt:9180`, `inputs/ui-strings.jsonl:7937`)
- **Rationale:** Nếu nội dung nhân bản mất sau khi tải lại, người dùng mất công duyệt mà không biết.
- **Sign-off:** PENDING

### BR-073

- **Kỳ vọng:** Ẩn một tầng khỏi mô hình 3D ("Ẩn khỏi mô hình 3D"/"Hiện trong mô hình 3D"); nếu không lưu được thì báo "Không lưu được lựa chọn ẩn tầng khỏi mô hình 3D. Hãy thử lại." và công tắc trở lại như cũ. Các nguồn bất đồng về việc lựa chọn ẩn còn sau khi tải lại trang.
- **Basis:** UI_PROMISE · **Confidence:** MEDIUM · **Rủi ro nếu sai:** MEDIUM
- **Status:** CONFLICT
- **Source:** `inputs/ui-strings.jsonl:7900`, `inputs/ui-strings.jsonl:7901`, `inputs/ui-strings.jsonl:7936`, `inputs/ui-strings.jsonl:7938`, `inputs/git-log.txt:9180`, `inputs/docs/AppBack/changes/FE3D-B3.md:5`
- **CONFLICT — phía A:** Tầng đang ẩn khỏi mô hình 3D sẽ hiện lại sau khi tải lại trang. (`inputs/ui-strings.jsonl:7936`, `inputs/ui-strings.jsonl:1952`)
- **CONFLICT — phía B:** Ẩn tầng được ghi lên máy chủ và đọc lại khi mở trang; ghi lỗi thì công tắc trả về như cũ. (`inputs/git-log.txt:9180`, `inputs/docs/AppBack/changes/FE3D-B3.md:5`, `inputs/ui-strings.jsonl:7938`)
- **Cùng điểm nghiệp vụ với:** BR-187 (duyệt chung)
- **Rationale:** Tầng bị hiện lại ngoài ý muốn sau khi tải lại làm mô hình 3D sai.
- **Sign-off:** PENDING

### BR-074

- **Kỳ vọng:** Xoá tầng báo "Đã xoá tầng X." kèm nút hoàn tác; lịch sử ghi "Xoá tầng "X" và N đối tượng trên nó."; hoàn tác trong thời gian cho phép thì tầng trở lại, quá thời gian thì báo "Đã quá thời gian khôi phục tầng, tầng đã xoá không lấy lại được." Hoàn tác từ thông báo chỉ được khi đó còn là thay đổi gần nhất.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:7947`, `inputs/ui-strings.jsonl:7944`, `inputs/ui-strings.jsonl:8018`, `inputs/ui-strings.jsonl:8030`, `inputs/ui-strings.jsonl:8031`, `inputs/docs/AppBack/docs/contracts/openapi.descriptions.md:111`, `inputs/docs/AppBack/docs/contracts/openapi.descriptions.md:283`
- **Rationale:** Xoá tầng kéo theo mọi đối tượng trên tầng; cửa sổ khôi phục là lưới an toàn duy nhất.
- **Sign-off:** PENDING

### BR-075

- **Kỳ vọng:** Tầng đã xoá (sau khi hết hoàn tác) không còn trong bảng tầng, bộ chọn tầng của các bước duyệt ("Tất cả tầng"), số tầng tóm tắt và các màn khác; mở đường dẫn duyệt của tầng đó thì thấy "Không mở được tầng này" với lối "Về quản lý tầng".
- **Basis:** INVARIANT · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `INVARIANT: Dữ liệu đã xóa không còn xuất hiện ở các màn hình liên quan.`, `inputs/ui-strings.jsonl:8767`, `inputs/ui-strings.jsonl:8843`, `inputs/ui-strings.jsonl:8844`, `inputs/ui-strings.jsonl:8845`, `inputs/ui-strings.jsonl:698`, `inputs/docs/AppBack/docs/contracts/openapi.descriptions.md:279`
- **Rationale:** Tầng ma còn trong danh sách sẽ bị duyệt, xuất hoặc dựng 3D nhầm.
- **Sign-off:** PENDING

### BR-076

- **Kỳ vọng:** Bảng tầng tóm tắt mỗi tầng "N tường, M phòng, diện tích"; các số này phải khớp với số tường ở Duyệt tường ("Mặt bằng … — N tường", "x/N tường đã duyệt"), số phòng và diện tích sàn ở Duyệt phòng ("N phòng · sàn …") và màn "Tầng đã duyệt xong" ("N đoạn, tổng dài …", "N phòng", "Sàn ≈ …").
- **Basis:** INVARIANT · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `INVARIANT: Cùng một số liệu thì phải khớp nhau giữa các màn hình.`, `inputs/ui-strings.jsonl:7992`, `inputs/ui-strings.jsonl:7989`, `inputs/ui-strings.jsonl:8714`, `inputs/ui-strings.jsonl:8716`, `inputs/ui-strings.jsonl:8371`, `inputs/ui-strings.jsonl:8836`, `inputs/ui-strings.jsonl:8838`, `inputs/ui-strings.jsonl:8763`, `inputs/ui-strings.jsonl:1901`, `inputs/ui-strings.jsonl:1902`
- **Rationale:** Cùng một số liệu tường/phòng/diện tích hiện ở nhiều màn; lệch nhau là dấu hiệu dữ liệu sai.
- **Sign-off:** PENDING

### BR-077

- **Kỳ vọng:** Khi tầng chưa có tỷ lệ, diện tích hiện "Chưa có" (không hiện số); khi tỷ lệ còn là số ước, số đo hiện kèm "≈ … (tạm)"; độ dài/độ dày ở Duyệt tường hiện "Chưa có — cần đặt tỷ lệ".
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:7987`, `inputs/ui-strings.jsonl:7989`, `inputs/ui-strings.jsonl:8687`, `inputs/ui-strings.jsonl:8715`, `inputs/ui-strings.jsonl:8500`
- **Rationale:** Hiện số đo khi tỷ lệ sai là đưa số sai cho người dùng.
- **Sign-off:** PENDING

### BR-078

- **Kỳ vọng:** Tầng mà máy không đo được tỷ lệ bị nêu rõ ("Máy không đo được tỷ lệ của N tầng, nên kích thước đang sai. Đặt tỷ lệ trước, rồi mới duyệt tường."); trong các bước duyệt, cổng nhắc "Đặt tỷ lệ trước: tầng này chưa có tỷ lệ đúng" và dải báo "Chưa có tỷ lệ: … kích thước và mô hình 3D đang sai. Đặt tỷ lệ trước khi duyệt tiếp."
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:8002`, `inputs/ui-strings.jsonl:8004`, `inputs/ui-strings.jsonl:8860`, `inputs/ui-strings.jsonl:8861`, `inputs/ui-strings.jsonl:8651`, `inputs/ui-strings.jsonl:8685`
- **Rationale:** Duyệt tường khi tỷ lệ sai làm mọi kích thước dẫn xuất sai.
- **Sign-off:** PENDING

### BR-079

- **Kỳ vọng:** Điểm luật của tầng tính đúng công thức "100 − 8 × lỗi nghiêm trọng − 3 × cảnh báo − 1 × gợi ý, thấp nhất 0"; tầng chưa có bản vẽ hiện "Chưa chấm", không hiện 100.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:7980`, `inputs/ui-strings.jsonl:7982`, `inputs/dev-notes.jsonl:502`
- **Rationale:** Chú thích cột hứa công thức; ghi chú lỗi nói "không có vi phạm không có nghĩa là 100%" khi chưa có bản vẽ.
- **Sign-off:** PENDING

### BR-080

- **Kỳ vọng:** Giá trị trong "Đề xuất của máy cho cả nhà" chỉ là đề xuất ("chưa có người duyệt") — bảng tầng không đổi cho tới khi bấm "Nhận"; nhận cao độ/chiều cao thì báo "Đã nhận … " kèm danh sách tầng bị dời cao độ; nếu chưa ghi được thì báo "Đã đổi trên màn hình nhưng chưa lưu được lên máy chủ" hoặc "Chưa nhận được …", không báo đã nhận.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:7842`, `inputs/ui-strings.jsonl:7861`, `inputs/ui-strings.jsonl:7859`, `inputs/ui-strings.jsonl:8043`, `inputs/ui-strings.jsonl:8040`, `inputs/ui-strings.jsonl:8044`, `inputs/ui-strings.jsonl:8045`, `inputs/ui-strings.jsonl:8047`, `INVARIANT: Thông báo thành công thì kết quả nghiệp vụ phải thực sự xảy ra và quan sát được.`
- **Rationale:** Đề xuất tự áp vào mà không có người duyệt, hoặc báo nhận giả, đều làm sai cao độ.
- **Sign-off:** PENDING

### BR-081

- **Kỳ vọng:** Đánh dấu một dòng là mặt cắt ("Đây là mặt cắt") thì tầng đó bị ẩn khỏi 3D, không còn nút nhận đề xuất, và chiều cao của nó không được tính vào ngăn xếp hay danh sách tầng bị dời; bỏ đánh dấu ("Không phải mặt cắt") thì tầng vẫn ẩn khỏi 3D cho tới khi bật lại ở bảng tầng.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:7872`, `inputs/ui-strings.jsonl:7871`, `inputs/ui-strings.jsonl:8048`, `inputs/ui-strings.jsonl:8049`, `inputs/ui-strings.jsonl:7862`, `inputs/docs/AppBack/changes/HS-03.md:41`, `inputs/git-log.txt:1211`, `inputs/git-log.txt:1229`
- **Rationale:** UI, ghi chép thay đổi và commit cùng nói một hành vi.
- **Sign-off:** PENDING

### BR-082

- **Kỳ vọng:** Bật "Các tầng là các căn hộ riêng" thì mô hình 3D dựng từng căn riêng, không chồng tầng, không cần cao độ; khi phần lớn bản vẽ không khớp trục với nhau, màn tầng gợi ý bật công tắc này ("Các tầng không có trục chung").
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:7834`, `inputs/ui-strings.jsonl:7835`, `inputs/ui-strings.jsonl:7836`, `inputs/ui-strings.jsonl:8034`, `inputs/ui-strings.jsonl:8035`, `inputs/git-log.txt:6724`
- **Rationale:** Chọn sai chế độ làm 3D chồng các căn hộ lên nhau.
- **Sign-off:** PENDING

### BR-083

- **Kỳ vọng:** Các bước duyệt tầng chỉ hiện "Đã lưu" khi thay đổi đã thực sự lưu; lưu lỗi thì hiện "Chưa lưu. Xem dải báo phía trên." / "Chưa lưu được thay đổi tầng"; lỗi tạm thời của máy chủ được tự gửi lại mà không khoá tầng. Mọi trạng thái đã duyệt, tên phòng, độ dày đã đổi vẫn còn sau khi tải lại trang.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:8641`, `inputs/ui-strings.jsonl:8847`, `inputs/ui-strings.jsonl:8017`, `inputs/ui-strings.jsonl:693`, `inputs/git-log.txt:4656`, `INVARIANT: Dữ liệu đã lưu vẫn còn sau khi tải lại trang hoặc đăng nhập lại.`, `INVARIANT: Thông báo thành công thì kết quả nghiệp vụ phải thực sự xảy ra và quan sát được.`
- **Rationale:** Báo lưu giả là mất công duyệt mà người dùng không biết.
- **Sign-off:** PENDING

### BR-084

- **Kỳ vọng:** Khi tầng vừa được sửa ở nơi khác, màn hình báo "Tầng này vừa được sửa ở nơi khác. Tải lại để xem bản mới nhất."; "Tải lại và bỏ thay đổi" hỏi xác nhận rõ "Bản mới nhất trên máy chủ sẽ thay mọi sửa đổi chưa lưu của tầng này. Thao tác này không hoàn tác được." và sau đó báo "Đã tải lại bản mới nhất của tầng; các thay đổi chưa lưu đã bị bỏ."
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:688`, `inputs/ui-strings.jsonl:8534`, `inputs/ui-strings.jsonl:8535`, `inputs/ui-strings.jsonl:8537`, `inputs/ui-strings.jsonl:8538`, `inputs/ui-strings.jsonl:695`, `inputs/ui-strings.jsonl:696`
- **Rationale:** Không được âm thầm ghi đè hoặc âm thầm bỏ sửa đổi của người khác/của mình.
- **Sign-off:** PENDING

### BR-085

- **Kỳ vọng:** Các nguồn bất đồng về việc phòng chưa đặt tên có chặn lưu cả tầng hay không.
- **Basis:** UI_PROMISE · **Confidence:** MEDIUM · **Rủi ro nếu sai:** HIGH
- **Status:** CONFLICT
- **Source:** `inputs/ui-strings.jsonl:691`, `inputs/git-log.txt:7361`, `inputs/git-log.txt:26344`
- **CONFLICT — phía A:** Có phòng chưa đặt tên nên chưa lưu được tầng này. Đặt tên cho phòng đó rồi lưu lại. (`inputs/ui-strings.jsonl:691`, `inputs/git-log.txt:26344`)
- **CONFLICT — phía B:** Phòng chưa đặt tên không còn chặn lưu lớp của tầng; phòng đó được lưu ở trạng thái chưa duyệt và vẫn hiện nhắc đặt tên. (`inputs/git-log.txt:7361`)
- **Cùng điểm nghiệp vụ với:** BR-248 (duyệt chung)
- **Rationale:** Nếu một phòng chưa tên chặn lưu, mọi sửa đổi khác của tầng có thể mất.
- **Sign-off:** PENDING

### BR-086

- **Kỳ vọng:** Chạy lại xử lý từ một bước có thể dựng lại tường đã duyệt: hệ thống phải báo trước ("Chạy lại từ bước … sẽ dựng lại N tường đã duyệt") và cho chọn "Giữ lại phần đã duyệt" để các tường đó không bị ghi đè.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:1590`, `inputs/ui-strings.jsonl:1591`, `inputs/ui-strings.jsonl:1592`
- **Rationale:** Bảo vệ công duyệt của người dùng khỏi bị ghi đè.
- **Sign-off:** PENDING

### BR-087

- **Kỳ vọng:** "Duyệt đoạn này" chuyển đoạn tường sang "Đã duyệt" và tăng bộ đếm "x/N tường đã duyệt"; "Bỏ duyệt" trả về "Chưa duyệt" và giảm bộ đếm; phím duyệt nhanh duyệt đoạn đang chọn rồi sang đoạn chưa duyệt kế tiếp, và không nhảy ra khỏi bộ lọc đang bật.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:8564`, `inputs/ui-strings.jsonl:8565`, `inputs/ui-strings.jsonl:8716`, `inputs/ui-strings.jsonl:8670`, `inputs/ui-strings.jsonl:8617`, `inputs/ui-strings.jsonl:8622`, `inputs/ui-strings.jsonl:8615`, `inputs/dev-notes.jsonl:628`
- **Rationale:** Bộ đếm phải phản ánh đúng số đoạn đã duyệt.
- **Sign-off:** PENDING

### BR-088

- **Kỳ vọng:** "Duyệt N đoạn máy chắc chắn" chỉ duyệt các đoạn máy chắc chắn, đúng N đoạn đã nêu.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:8730`, `inputs/ui-strings.jsonl:8696`, `INVARIANT: Thông báo thành công thì kết quả nghiệp vụ phải thực sự xảy ra và quan sát được.`
- **Rationale:** Duyệt hàng loạt nhầm cả đoạn máy chưa chắc là bỏ qua bước kiểm tra.
- **Sign-off:** PENDING

### BR-089

- **Kỳ vọng:** Xoá một đoạn tường bao hoặc tường dài hơn 3 m phải hỏi lại ("Đây là tường bao hoặc tường dài hơn 3 m. Xoá thật? Sau khi xoá vẫn bấm "Hoàn tác" được."); xoá tường thì các cửa gắn trên tường đó cũng bị xoá và thông báo nói rõ "Đã xoá tường … và N cửa gắn trên tường."; đoạn đã xoá không còn trong danh sách, bộ đếm và tóm tắt tầng.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:8568`, `inputs/ui-strings.jsonl:8569`, `inputs/ui-strings.jsonl:8570`, `inputs/ui-strings.jsonl:8712`, `inputs/ui-strings.jsonl:8711`, `inputs/git-log.txt:10215`, `INVARIANT: Dữ liệu đã xóa không còn xuất hiện ở các màn hình liên quan.`
- **Rationale:** Xoá tường kéo theo mất cửa; phải nói ra và cho hoàn tác.
- **Sign-off:** PENDING

### BR-090

- **Kỳ vọng:** Mã hiển thị của tường (vd. #W-005) giữ nguyên trong phiên: xoá #W-005 không làm #W-006 thành #W-005.
- **Basis:** DEV_NOTE · **Confidence:** MEDIUM · **Rủi ro nếu sai:** LOW
- **Status:** INFERRED
- **Source:** `inputs/dev-notes.jsonl:625`, `inputs/dev-notes.jsonl:537`
- **Rationale:** Mã đổi giữa chừng làm người duyệt nhầm đoạn khi đối chiếu.
- **Sign-off:** PENDING

### BR-091

- **Kỳ vọng:** Vẽ tường mới: điểm cuối phải chạm một tường có sẵn ("Tường mới phải chạm một tường có sẵn."), hai đầu không được nằm trên cùng một tường; nối đoạn chỉ được với hai đoạn thẳng hàng, cùng độ dày và cùng loại.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** LOW
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:8690`, `inputs/ui-strings.jsonl:8691`, `inputs/ui-strings.jsonl:8680`, `inputs/ui-strings.jsonl:8671`, `inputs/ui-strings.jsonl:8648`
- **Rationale:** Ngăn tạo tường lơ lửng làm hỏng việc dò phòng.
- **Sign-off:** PENDING

### BR-092

- **Kỳ vọng:** Chiều dài tường phải là số lớn hơn 0 ("Nhập một số lớn hơn 0."); độ dày tự nhập phải nằm trong khoảng cho phép ("Nhập số từ … đến … mm.").
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:8574`, `inputs/ui-strings.jsonl:8575`, `inputs/ui-strings.jsonl:8576`, `inputs/ui-strings.jsonl:8578`
- **Rationale:** Chặn số đo phi lý.
- **Sign-off:** PENDING

### BR-093

- **Kỳ vọng:** Ở Duyệt tường, đoạn có độ dày gần chuẩn trong dung sai được ghi "Hiện … mm, gần chuẩn … mm (…). Không tự đổi."; đoạn dày trên ngưỡng cột được ghi "dày bất thường, có thể là cột BTCT. Cần xem tay." và không bị đưa về chuẩn tự động; "Đưa N đoạn về độ dày chuẩn…" chỉ đổi đúng N đoạn nêu.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:8607`, `inputs/ui-strings.jsonl:8726`, `inputs/ui-strings.jsonl:8727`, `inputs/ui-strings.jsonl:8728`, `inputs/ui-strings.jsonl:8596`, `inputs/ui-strings.jsonl:8616`, `inputs/ui-strings.jsonl:8689`
- **Rationale:** Đổi độ dày sai làm sai diện tích thông thuỷ và mô hình 3D.
- **Sign-off:** PENDING

### BR-094

- **Kỳ vọng:** Hoàn tác từ thông báo bị từ chối khi đã có thay đổi mới hơn trên cùng đối tượng, với câu giải thích ("Chưa hoàn tác: một thay đổi sau đó đã sửa cùng tường. Dùng Ctrl+Z để hoàn tác lần lượt."), không hoàn tác nhầm thay đổi khác.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:8674`, `inputs/ui-strings.jsonl:8272`, `inputs/ui-strings.jsonl:8031`
- **Rationale:** Hoàn tác sai bước làm mất sửa đổi mới.
- **Sign-off:** PENDING

### BR-095

- **Kỳ vọng:** Chỉ đổi được loại giữa cửa đơn, cửa đôi và cửa sổ; đồ đạc không đổi thành cửa và ngược lại; đối tượng chưa gắn tường phải gắn vào tường trước rồi mới đổi loại; mọi lần bị từ chối đều có câu lý do, không im lặng.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:8196`, `inputs/ui-strings.jsonl:8167`, `inputs/ui-strings.jsonl:8198`, `inputs/ui-strings.jsonl:8197`, `inputs/dev-notes.jsonl:538`
- **Rationale:** Đổi loại sai làm 3D dựng cửa vào chỗ đồ đạc.
- **Sign-off:** PENDING

### BR-096

- **Kỳ vọng:** "Gợi ý" là chỗ nét vẽ máy chưa nhận ra; gợi ý chưa nhận thì không được dựng 3D. "Nhận tất cả gợi ý" báo "Đã nhận tất cả gợi ý.", "Bỏ tất cả gợi ý" báo "Đã bỏ N gợi ý." và số gợi ý đang chờ về 0.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:8141`, `inputs/ui-strings.jsonl:8139`, `inputs/ui-strings.jsonl:8140`, `inputs/ui-strings.jsonl:8207`, `inputs/ui-strings.jsonl:8174`, `inputs/ui-strings.jsonl:8175`, `INVARIANT: Thông báo thành công thì kết quả nghiệp vụ phải thực sự xảy ra và quan sát được.`
- **Rationale:** Gợi ý chưa nhận mà vẫn lên 3D là đưa dữ liệu chưa kiểm vào mô hình.
- **Sign-off:** PENDING

### BR-097

- **Kỳ vọng:** Duyệt hàng loạt các mục máy chưa chắc phải hỏi lại ("Duyệt luôn N mục máy chưa chắc? Máy có thể nhận sai loại hoặc chỗ đặt…") với lựa chọn "Vẫn duyệt"/"Thôi"; duyệt mục máy chắc chắn thì duyệt đúng N mục nêu.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:8176`, `inputs/ui-strings.jsonl:8177`, `inputs/ui-strings.jsonl:8178`, `inputs/ui-strings.jsonl:8051`, `inputs/ui-strings.jsonl:8052`
- **Rationale:** Bảo vệ khỏi duyệt nhầm hàng loạt.
- **Sign-off:** PENDING

### BR-098

- **Kỳ vọng:** Bộ đếm "x/y đối tượng đã duyệt" và "Tổng y đối tượng" luôn đếm cả tầng; khi lọc thì hiện thêm "số đang hiện / y đối tượng"; dòng "N cần xem = … máy chắc chắn + … máy chưa chắc + … gợi ý + … chưa gắn tường" phải cộng đúng.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:8187`, `inputs/ui-strings.jsonl:8188`, `inputs/ui-strings.jsonl:8189`, `inputs/ui-strings.jsonl:8183`, `inputs/ui-strings.jsonl:8179`, `inputs/ui-strings.jsonl:8180`, `inputs/ui-strings.jsonl:8181`, `inputs/ui-strings.jsonl:8182`, `inputs/dev-notes.jsonl:521`
- **Rationale:** Bộ đếm sai làm người duyệt tưởng đã xong.
- **Sign-off:** PENDING

### BR-099

- **Kỳ vọng:** Thêm cửa chỉ được khi tầng đã có đoạn tường ("Tầng này chưa có đoạn tường nào, nên chưa có chỗ đặt cửa hay cửa sổ…"), bấm sát một bức tường để đặt; tầng chưa có bản vẽ thì nói rõ và đưa lối "Về quản lý tầng".
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** LOW
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:8215`, `inputs/ui-strings.jsonl:8213`, `inputs/ui-strings.jsonl:8214`, `inputs/ui-strings.jsonl:8216`, `inputs/ui-strings.jsonl:8217`, `inputs/git-log.txt:7380`
- **Rationale:** Cửa không gắn tường không dựng được 3D.
- **Sign-off:** PENDING

### BR-100

- **Kỳ vọng:** Xoá đối tượng phải hỏi lại trước khi xoá; sau khi xoá báo "Đã xoá đối tượng …" và bấm Hoàn tác trên thông báo lấy lại được; đối tượng đã xoá không còn trong danh sách và bộ đếm.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:8202`, `inputs/ui-strings.jsonl:8079`, `inputs/ui-strings.jsonl:8184`, `INVARIANT: Dữ liệu đã xóa không còn xuất hiện ở các màn hình liên quan.`
- **Rationale:** Xoá nhầm cửa/nội thất phải lấy lại được.
- **Sign-off:** PENDING

### BR-101

- **Kỳ vọng:** Cửa có bề rộng hẹp bất thường được cảnh báo "Cửa hẹp bất thường (… mm), kiểm lại"; khi tỷ lệ tầng còn là số ước thì cảnh báo nhắc kiểm tỷ lệ trước.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:8185`, `inputs/ui-strings.jsonl:8186`
- **Rationale:** Số đo cửa sai thường do tỷ lệ sai.
- **Sign-off:** PENDING

### BR-102

- **Kỳ vọng:** Khi nhận diện nội thất lỗi nhưng cửa vẫn xong, màn nói rõ "Nhận diện nội thất lỗi, cửa vẫn xong" thay vì báo lớp rỗng.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** LOW
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:8194`, `inputs/ui-strings.jsonl:8192`
- **Rationale:** Phân biệt "không có đối tượng" với "nhận diện hỏng".
- **Sign-off:** PENDING

### BR-103

- **Kỳ vọng:** Tên phòng không được để trống; phòng chưa có tên không duyệt được ("Đặt tên phòng trước khi duyệt."); tên tự gõ luôn được giữ nguyên, gợi ý tên chỉ để chọn nhanh.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:8344`, `inputs/ui-strings.jsonl:8298`, `inputs/ui-strings.jsonl:8343`, `inputs/dev-notes.jsonl:553`
- **Rationale:** Phòng chưa tên mà được ghi là đã duyệt là trạng thái giả.
- **Sign-off:** PENDING

### BR-104

- **Kỳ vọng:** "Chuẩn hoá tên…" mở bảng xem trước "Tên hiện tại" → "Tên sẽ thành" theo kiểu câu (viết hoa chữ đầu); "Áp dụng" đổi đúng số tên đã nêu ("Bấm "Áp dụng" để đổi N tên phòng như bảng dưới."); nếu không có tên nào cần đổi thì báo "Không có tên nào cần chuẩn hoá — mọi tên phòng đã đúng kiểu câu." và không đổi gì.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:8323`, `inputs/ui-strings.jsonl:8346`, `inputs/ui-strings.jsonl:8349`, `inputs/ui-strings.jsonl:8350`, `inputs/ui-strings.jsonl:8356`, `inputs/ui-strings.jsonl:8351`, `inputs/ui-strings.jsonl:8417`, `inputs/git-log.txt:18308`
- **Rationale:** Đổi tên ngoài bảng xem trước là sửa dữ liệu người dùng không đồng ý.
- **Sign-off:** PENDING

### BR-105

- **Kỳ vọng:** Gộp hai phòng chỉ được khi giữa chúng không còn đoạn tường ngăn; gộp xong hai phòng thành một, một mã phòng biến mất; nếu còn tường ngăn thì báo "Chưa gộp được: … Sang lớp tường xoá đoạn tường đó rồi quay lại đây gộp."
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:8275`, `inputs/ui-strings.jsonl:8283`, `inputs/ui-strings.jsonl:8398`, `inputs/ui-strings.jsonl:8399`, `inputs/ui-strings.jsonl:8278`
- **Rationale:** Gộp phòng thay đổi số phòng và diện tích.
- **Sign-off:** PENDING

### BR-106

- **Kỳ vọng:** Cách tách phòng chưa thống nhất: hộp thoại nói cắt tại điểm chọn trên ranh phòng, còn các câu khác nói phải vẽ một đoạn tường chia phòng ở lớp tường trước.
- **Basis:** UI_PROMISE · **Confidence:** MEDIUM · **Rủi ro nếu sai:** MEDIUM
- **Status:** CONFLICT
- **Source:** `inputs/ui-strings.jsonl:8284`, `inputs/ui-strings.jsonl:8296`, `inputs/ui-strings.jsonl:8400`, `inputs/dev-notes.jsonl:551`
- **CONFLICT — phía A:** Phòng sẽ cắt làm hai tại điểm đã chọn trên ranh phòng, và một mã phòng mới được sinh ra. (`inputs/ui-strings.jsonl:8284`)
- **CONFLICT — phía B:** Muốn tách phòng, sang lớp tường vẽ một đoạn tường chia phòng rồi quay lại; điểm cắt chỉ đến từ đoạn tường chia phòng, không từ một cú bấm lên ranh. (`inputs/ui-strings.jsonl:8296`, `inputs/ui-strings.jsonl:8400`, `inputs/dev-notes.jsonl:551`)
- **Rationale:** Hai cách tạo số phòng/diện tích khác nhau; người kiểm thử cần biết cách đúng.
- **Sign-off:** PENDING

### BR-107

- **Kỳ vọng:** Phòng có đường bao tràn ra ngoài tường bao bị gắn "Đường bao tràn ra ngoài tường bao" và chưa duyệt được cho tới khi sửa tường ở lớp tường.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:8300`, `inputs/ui-strings.jsonl:8301`, `inputs/ui-strings.jsonl:8332`
- **Rationale:** Phòng tràn ra ngoài làm sai diện tích sàn.
- **Sign-off:** PENDING

### BR-108

- **Kỳ vọng:** Khi tường chưa khép kín, Duyệt phòng nói rõ "N chỗ tường chưa khép kín nên máy chỉ tìm được M phòng" và mỗi khe dẫn tới chỗ đó ở lớp tường; khi đầu tường đều đã nối nhưng vẫn có phòng chưa kín, màn nói đúng điều đó thay vì "không có vòng tường hở".
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:8317`, `inputs/ui-strings.jsonl:8316`, `inputs/ui-strings.jsonl:8320`, `inputs/ui-strings.jsonl:8318`, `inputs/git-log.txt:18387`
- **Rationale:** Số phòng thiếu do tường hở phải được giải thích, không im lặng.
- **Sign-off:** PENDING

### BR-109

- **Kỳ vọng:** Ô "Diện tích" của phòng nói rõ cách đo: khi có cả hai số thì số chính là diện tích thông thuỷ (trừ nửa bề dày tường bao) và số phụ tính theo tim tường; khi chỉ có một số thì ghi "Diện tích tính theo tim tường của ranh phòng."
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:8431`, `inputs/ui-strings.jsonl:8430`, `inputs/ui-strings.jsonl:2032`, `inputs/ui-strings.jsonl:8410`, `inputs/ui-strings.jsonl:8411`
- **Rationale:** Hai cách đo chênh nhau đáng kể; nhầm cách đo là sai diện tích.
- **Sign-off:** PENDING

### BR-110

- **Kỳ vọng:** Ô "Chiều cao thông thuỷ" của phòng hiện "Chưa có số đo chiều cao thông thuỷ cho phòng này." khi chưa có số đo riêng của phòng; không được lấy chiều cao tầng để hiện dưới nhãn thông thuỷ.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:8306`, `inputs/ui-strings.jsonl:8307`, `inputs/ui-strings.jsonl:8406`
- **Rationale:** Ghi chú trong chuỗi giao diện nói hiện chiều cao tầng dưới nhãn "thông thuỷ" là sai số đo.
- **Sign-off:** PENDING

### BR-111

- **Kỳ vọng:** Nhãn của chiều cao từng tầng chưa thống nhất giữa màn tạo dự án/tải bản vẽ ("Chiều cao thông thuỷ") và màn quản lý tầng ("Chiều cao tầng", dùng để tính cao độ tầng trên); chiều cao tầng và chiều cao thông thuỷ khác nhau đúng bằng chiều dày sàn/trần.
- **Basis:** UI_PROMISE · **Confidence:** MEDIUM · **Rủi ro nếu sai:** HIGH
- **Status:** CONFLICT
- **Source:** `inputs/ui-strings.jsonl:816`, `inputs/ui-strings.jsonl:817`, `inputs/ui-strings.jsonl:1140`, `inputs/ui-strings.jsonl:7914`, `inputs/ui-strings.jsonl:7976`, `inputs/ui-strings.jsonl:7891`, `inputs/ui-strings.jsonl:8406`, `inputs/git-log.txt:10185`
- **CONFLICT — phía A:** Ở bước khai báo tầng, giá trị nhập cho mỗi tầng là "Chiều cao thông thuỷ" (vd. "Chiều cao thông thuỷ tầng {{name}}", "Áp cho mọi tầng"). (`inputs/ui-strings.jsonl:816`, `inputs/ui-strings.jsonl:817`, `inputs/ui-strings.jsonl:818`, `inputs/ui-strings.jsonl:1140`, `inputs/git-log.txt:10185`)
- **CONFLICT — phía B:** Ở quản lý tầng, giá trị đó là "Chiều cao tầng", và cao độ tầng trên được tính từ chiều cao các tầng dưới; chiều cao tầng khác chiều cao thông thuỷ. (`inputs/ui-strings.jsonl:7914`, `inputs/ui-strings.jsonl:7976`, `inputs/ui-strings.jsonl:7891`, `inputs/ui-strings.jsonl:8406`)
- **Rationale:** Nếu người dùng nhập thông thuỷ mà hệ thống coi là chiều cao tầng, mọi cao độ phía trên lệch đúng bằng bề dày sàn.
- **Sign-off:** PENDING

### BR-112

- **Kỳ vọng:** Mỗi chuỗi kích thước hiện số máy đọc, số đo lại từ bản vẽ và độ lệch ("chuỗi đọc được … · đo từ bản vẽ … · lệch …"); lệch quá 2 % thì cảnh báo "tỷ lệ có thể sai. Đặt lại tỷ lệ, hoặc sửa số rồi duyệt." và có nút "Đặt lại tỷ lệ từ số này".
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:7764`, `inputs/ui-strings.jsonl:7810`, `inputs/ui-strings.jsonl:7813`, `inputs/ui-strings.jsonl:7812`, `inputs/ui-strings.jsonl:7811`
- **Rationale:** Kích thước là căn cứ kiểm chéo tỷ lệ; bỏ sót lệch là sai mọi số đo.
- **Sign-off:** PENDING

### BR-113

- **Kỳ vọng:** Bộ đếm "x/y kích thước đã duyệt" phản ánh đúng số chuỗi đã duyệt; khi tất cả đã duyệt màn hiện "Tất cả kích thước đã duyệt"/"Đã duyệt hết"; khi máy đọc được 0 kích thước thì nói rõ và mời "Đặt tỷ lệ" bằng tay.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:7761`, `inputs/ui-strings.jsonl:7745`, `inputs/ui-strings.jsonl:7746`, `inputs/ui-strings.jsonl:7802`, `inputs/ui-strings.jsonl:7803`, `inputs/ui-strings.jsonl:7749`, `inputs/ui-strings.jsonl:7790`, `inputs/ui-strings.jsonl:7791`, `inputs/ui-strings.jsonl:7792`
- **Rationale:** Trạng thái "đã duyệt hết" giả làm bỏ sót số sai.
- **Sign-off:** PENDING

### BR-114

- **Kỳ vọng:** Nhãn lưu của màn Kích thước ("Đã lưu lúc…", "Chưa lưu") chỉ báo đã lưu khi thực sự có lượt lưu; các ghi chú trong mã còn mâu thuẫn về việc lớp kích thước có được lưu lên máy chủ hay không.
- **Basis:** DEV_NOTE · **Confidence:** MEDIUM · **Rủi ro nếu sai:** HIGH
- **Status:** CONFLICT
- **Source:** `inputs/dev-notes.jsonl:443`, `inputs/dev-notes.jsonl:449`, `inputs/dev-notes.jsonl:450`, `inputs/dev-notes.jsonl:649`, `inputs/ui-strings.jsonl:7758`, `inputs/git-log.txt:14321`
- **CONFLICT — phía A:** Không có đường ghi lớp kích thước nên không gì được lưu lên máy chủ; tải lại là mất. (`inputs/dev-notes.jsonl:443`, `inputs/dev-notes.jsonl:649`)
- **CONFLICT — phía B:** Tự lưu thật: kích thước được ghi cùng lớp của tầng; nhãn lưu thật "Đã lưu lúc…". (`inputs/dev-notes.jsonl:449`, `inputs/dev-notes.jsonl:450`, `inputs/ui-strings.jsonl:7758`)
- **Rationale:** Commit đã bỏ một lần báo "Đã lưu" giả; nếu kích thước đã duyệt mất sau khi tải lại là mất công duyệt.
- **Sign-off:** PENDING

### BR-115

- **Kỳ vọng:** Tên trục không được trống và không trùng ("Đã có trục … Chọn tên khác."); hai trục không được cách nhau dưới khoảng tối thiểu (câu báo nêu khoảng cách tối thiểu và khoảng cách hiện tại); trục cuối cùng không có ô khoảng cách tới trục kế.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:7732`, `inputs/ui-strings.jsonl:7730`, `inputs/ui-strings.jsonl:7731`, `inputs/ui-strings.jsonl:7690`, `inputs/ui-strings.jsonl:7691`, `inputs/ui-strings.jsonl:7692`, `inputs/ui-strings.jsonl:7734`
- **Rationale:** Trục trùng tên/quá sát làm sai gốc toạ độ và căn tầng.
- **Sign-off:** PENDING

### BR-116

- **Kỳ vọng:** Xoá trục phải hỏi lại ("Xoá trục …?"), câu xác nhận nói trục sẽ bị xoá khỏi lưới trục của tầng và vẫn hoàn tác được trong vài giây; thông báo "Đã xoá trục …" gọi trục bằng đúng nhãn đang hiện trên dòng.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:7617`, `inputs/ui-strings.jsonl:7615`, `inputs/ui-strings.jsonl:7616`, `inputs/ui-strings.jsonl:7701`, `inputs/git-log.txt:11246`
- **Rationale:** Gọi sai tên trục vừa xoá làm người dùng không biết mình xoá gì.
- **Sign-off:** PENDING

### BR-117

- **Kỳ vọng:** Các nguồn bất đồng về việc thay đổi lưới trục có được lưu lên máy chủ hay chỉ giữ trong phiên.
- **Basis:** UI_PROMISE · **Confidence:** MEDIUM · **Rủi ro nếu sai:** HIGH
- **Status:** CONFLICT
- **Source:** `inputs/ui-strings.jsonl:7615`, `inputs/ui-strings.jsonl:7724`, `inputs/ui-strings.jsonl:7725`, `inputs/dev-notes.jsonl:416`, `inputs/git-log.txt:9975`
- **CONFLICT — phía A:** Trục bị xoá khỏi lưới trục và lưu ngay lên máy chủ; lưới trục được lưu (commit "save axes and origin"); câu "chỉ giữ trong phiên" chỉ dành cho bộ mẫu. (`inputs/ui-strings.jsonl:7615`, `inputs/git-log.txt:9975`, `inputs/dev-notes.jsonl:416`)
- **CONFLICT — phía B:** Trục chỉ giữ trong phiên này — tải lại trang sẽ mất các thay đổi. (`inputs/ui-strings.jsonl:7724`)
- **Rationale:** Nếu trục chỉ sống trong phiên, căn tầng và gốc toạ độ mất sau khi tải lại.
- **Sign-off:** PENDING

### BR-118

- **Kỳ vọng:** Các nguồn bất đồng về việc gốc toạ độ (giao trục neo) đã ghim có còn sau khi tải lại trang.
- **Basis:** UI_PROMISE · **Confidence:** MEDIUM · **Rủi ro nếu sai:** MEDIUM
- **Status:** CONFLICT
- **Source:** `inputs/ui-strings.jsonl:7721`, `inputs/ui-strings.jsonl:7688`, `inputs/git-log.txt:9975`
- **CONFLICT — phía A:** Đã ghim gốc toạ độ cho phiên làm việc này. Hệ thống chưa có chỗ lưu lựa chọn đó, nên nó mất sau khi tải lại trang. (`inputs/ui-strings.jsonl:7721`, `inputs/ui-strings.jsonl:7688`)
- **CONFLICT — phía B:** Commit "save axes and origin" nói trục và gốc toạ độ được lưu. (`inputs/git-log.txt:9975`)
- **Rationale:** Gốc toạ độ mất sau khi tải lại làm sai căn chỉnh giữa các tầng.
- **Sign-off:** PENDING

### BR-119

- **Kỳ vọng:** Gốc ±0.000 chỉ đặt được khi có ít nhất một trục ngang và một trục dọc; thiếu loại nào thì nói rõ ("Chưa có trục ngang nên chưa đặt được gốc"/"Chưa có trục dọc nên chưa đặt được gốc"); tầng chưa có trục thì không hiện số 0 hay "Đã duyệt" giả.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:7678`, `inputs/ui-strings.jsonl:7679`, `inputs/ui-strings.jsonl:7680`, `inputs/ui-strings.jsonl:7681`, `inputs/ui-strings.jsonl:7626`, `inputs/ui-strings.jsonl:7638`, `inputs/dev-notes.jsonl:399`
- **Rationale:** Số 0 giả làm người dùng tưởng gốc đã đặt.
- **Sign-off:** PENDING

### BR-120

- **Kỳ vọng:** "Căn tự động" chỉ chạy khi có ít nhất hai tầng có trục và còn lệch; nếu không thì nút bị khoá kèm lý do ("Cần ít nhất hai tầng có trục để căn chỉnh.", "Các tầng đã khớp nhau, không còn gì để căn.", tầng không khớp trục nào thì "Máy không tự căn được…"); khi báo "Đã căn chỉnh N tầng thành công." thì danh sách "Lệch giữa các tầng" phải cho thấy N tầng đó về trong ngưỡng.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:7727`, `inputs/ui-strings.jsonl:7728`, `inputs/ui-strings.jsonl:7729`, `inputs/ui-strings.jsonl:7698`, `inputs/ui-strings.jsonl:7699`, `inputs/ui-strings.jsonl:7591`, `inputs/ui-strings.jsonl:7641`, `inputs/dev-notes.jsonl:397`, `INVARIANT: Thông báo thành công thì kết quả nghiệp vụ phải thực sự xảy ra và quan sát được.`
- **Rationale:** Báo căn thành công mà tầng vẫn lệch là thông báo giả.
- **Sign-off:** PENDING

### BR-121

- **Kỳ vọng:** Chuẩn hoá độ dày theo lô: không đổi các tường đã duyệt (nếu lượt áp lại đụng tường đã duyệt thì cảnh báo "N tường đã duyệt sẽ bị đổi" và cho "Loại tường đã duyệt ra rồi áp lại"), không đổi các đoạn cần xem tay (dày bất thường, có thể là cột BTCT), chỉ áp đúng các hàng đang xem trước, và cả lô được trả lại bằng một lần hoàn tác.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:8510`, `inputs/ui-strings.jsonl:8509`, `inputs/ui-strings.jsonl:8519`, `inputs/ui-strings.jsonl:8528`, `inputs/ui-strings.jsonl:8447`, `inputs/ui-strings.jsonl:8448`, `inputs/ui-strings.jsonl:2140`, `inputs/ui-strings.jsonl:2141`, `inputs/ui-strings.jsonl:2142`, `inputs/dev-notes.jsonl:602`
- **Rationale:** Áp lô đè lên tường đã duyệt là xoá công duyệt.
- **Sign-off:** PENDING

### BR-122

- **Kỳ vọng:** Trạng thái độ dày của tầng là một trong "Chưa có số đo", "Chưa chuẩn hoá", "Còn đoạn xem tay", "Đã chuẩn hoá"; khi còn đoạn xem tay thì không được nói "mọi đoạn đã đúng nhóm".
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:8496`, `inputs/ui-strings.jsonl:8497`, `inputs/ui-strings.jsonl:8498`, `inputs/ui-strings.jsonl:8499`, `inputs/ui-strings.jsonl:8527`, `inputs/ui-strings.jsonl:8528`, `inputs/dev-notes.jsonl:597`
- **Rationale:** Câu "đã xong" sai làm bỏ sót cột BTCT.
- **Sign-off:** PENDING

### BR-123

- **Kỳ vọng:** Đổi nhóm độ dày của một hàng ngay trong ô "Độ dày chuẩn hoá" là một lượt ghi thật (hoàn tác được), không phải thay đổi tạm trên màn hình.
- **Basis:** DEV_NOTE · **Confidence:** MEDIUM · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/dev-notes.jsonl:604`, `inputs/ui-strings.jsonl:8475`
- **Rationale:** Sửa tay mà không lưu là mất dữ liệu.
- **Sign-off:** PENDING

### BR-124

- **Kỳ vọng:** "Tầng đã duyệt xong" chỉ hiện khi cả bốn bước (Kiểm tỷ lệ, Duyệt tường, Duyệt cửa và nội thất, Đặt tên phòng) đã xong; khi chưa xong, cổng duyệt liệt kê phần còn lại ("Còn N tường, … chưa duyệt; tỷ lệ chưa xác nhận") và bộ chọn tầng ghi ": đã duyệt X trên Y" thay vì ": đã xong".
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:8758`, `inputs/ui-strings.jsonl:8841`, `inputs/ui-strings.jsonl:8763`, `inputs/ui-strings.jsonl:8803`, `inputs/ui-strings.jsonl:8804`, `inputs/ui-strings.jsonl:8805`, `inputs/ui-strings.jsonl:8806`, `inputs/ui-strings.jsonl:8857`, `inputs/ui-strings.jsonl:8858`, `inputs/ui-strings.jsonl:8859`, `inputs/ui-strings.jsonl:8773`, `inputs/ui-strings.jsonl:8774`, `inputs/ui-strings.jsonl:8814`
- **Rationale:** Báo xong khi còn việc là trạng thái giả.
- **Sign-off:** PENDING

### BR-125

- **Kỳ vọng:** Sau khi tầng đã duyệt xong, mở lại bước nào cũng được; sửa xong thì mô hình 3D dựng lại theo bản mới.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:8842`, `inputs/ui-strings.jsonl:8757`
- **Rationale:** Mô hình 3D cũ sau khi sửa là sai lệch giữa các màn.
- **Sign-off:** PENDING

### BR-126

- **Kỳ vọng:** Người xem vào được mọi màn duyệt tầng và xem bản vẽ, danh sách, số liệu, nhưng không có thao tác sửa nào (thêm/xoá/đổi tầng, duyệt, vẽ, xoá, đổi tên, gộp/tách phòng, chuẩn hoá, căn trục); mỗi màn nói rõ đang ở vai người xem; thông báo về nhân bản/xoá tầng không hiện với người xem.
- **Basis:** INVARIANT · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `INVARIANT: Người dùng không xem/sửa được dữ liệu của người khác hay của vai trò khác.`, `inputs/ui-strings.jsonl:7832`, `inputs/ui-strings.jsonl:8013`, `inputs/ui-strings.jsonl:8653`, `inputs/ui-strings.jsonl:8540`, `inputs/ui-strings.jsonl:8195`, `inputs/ui-strings.jsonl:8230`, `inputs/ui-strings.jsonl:8425`, `inputs/ui-strings.jsonl:7713`, `inputs/ui-strings.jsonl:7720`, `inputs/ui-strings.jsonl:7726`, `inputs/ui-strings.jsonl:7805`, `inputs/ui-strings.jsonl:8530`, `inputs/git-log.txt:15972`
- **Rationale:** Người xem sửa được dữ liệu là sai quyền.
- **Sign-off:** PENDING

### BR-127

- **Kỳ vọng:** Vai người xem được mô tả khác nhau giữa màn chào và các màn duyệt tầng.
- **Basis:** UI_PROMISE · **Confidence:** MEDIUM · **Rủi ro nếu sai:** HIGH
- **Status:** CONFLICT
- **Source:** `inputs/ui-strings.jsonl:1123`, `inputs/ui-strings.jsonl:8653`, `inputs/ui-strings.jsonl:8425`
- **CONFLICT — phía A:** Vai người xem chỉ duyệt được kết quả, không tạo dự án và không tải bản vẽ. (`inputs/ui-strings.jsonl:1123`)
- **CONFLICT — phía B:** Bạn đang xem với vai người xem, nên không duyệt hay sửa được đoạn tường nào; với phòng thì đổi tên, đổi công năng, gộp, tách và duyệt đều tắt. (`inputs/ui-strings.jsonl:8653`, `inputs/ui-strings.jsonl:8425`)
- **Rationale:** Nếu người xem duyệt được, kết quả duyệt có thể do người không có quyền xác nhận.
- **Sign-off:** PENDING

## Luồng E — Mô hình 3D và chỉnh sửa (60 mục)

### BR-128

- **Kỳ vọng:** Mọi sửa đổi trong màn 3D thuộc loại được lưu (đồ đạc: vị trí, xoay, kích thước, màu, mẫu; tường; cửa sổ; màu sàn/tường) mà trạng thái đã chuyển sang “Đã lưu”/“Tự động lưu” thì vẫn còn y nguyên sau khi tải lại trang hoặc đăng nhập lại.
- **Basis:** INVARIANT · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `INVARIANT: Dữ liệu đã lưu vẫn còn sau khi tải lại trang hoặc đăng nhập lại.`, `inputs/ui-strings.jsonl:5128`, `inputs/ui-strings.jsonl:10305`, `commit c66b5977 (AppFront)`, `commit 0e560e2c (AppFront)`, `commit aa72cd2e (AppFront)`
- **Rationale:** Hướng dẫn trên màn hứa đồ đạc, tường, cửa sổ và vật liệu được lưu tự động; commit nêu rõ màu sàn/tường và thuộc tính đồ đạc được lưu.
- **Sign-off:** PENDING

### BR-129

- **Kỳ vọng:** Chỉ báo lưu phản ánh đúng thực tế: khi đang gửi hiện “Đang lưu…”/“Đang chờ lưu…”, khi máy chủ đã nhận hiện “Đã lưu” (kèm “lúc HH:MM”), khi thất bại hiện “Chưa lưu được thay đổi.” hoặc thẻ “Lưu thất bại” — không bao giờ hiện “Đã lưu” khi thay đổi chưa tới máy chủ.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:10302`, `inputs/ui-strings.jsonl:10303`, `inputs/ui-strings.jsonl:10304`, `inputs/ui-strings.jsonl:10305`, `inputs/ui-strings.jsonl:10306`, `inputs/ui-strings.jsonl:10307`, `inputs/ui-strings.jsonl:10308`, `inputs/ui-strings.jsonl:4893`, `INVARIANT: Thông báo thành công thì kết quả nghiệp vụ phải thực sự xảy ra và quan sát được.`
- **Rationale:** Màn có bộ nhãn trạng thái lưu riêng; báo “Đã lưu” sai sẽ khiến người dùng rời trang và mất sửa đổi.
- **Sign-off:** PENDING

### BR-130

- **Kỳ vọng:** Khi mất mạng, màn 3D hiện “Mất mạng — chưa gửi được” hoặc “Đang ngoại tuyến, sẽ lưu khi có mạng.”, không chuyển sang “Đã lưu”; khi có mạng trở lại, các sửa đổi đang chờ được gửi và trạng thái chuyển sang đã lưu.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:4890`, `inputs/ui-strings.jsonl:5051`, `commit 6cb9e427 (AppFront)`
- **Rationale:** UI hứa sẽ lưu khi có mạng; commit sửa đúng lỗi báo đã lưu khi đang ngoại tuyến.
- **Sign-off:** PENDING

### BR-131

- **Kỳ vọng:** Khi phiên đăng nhập hết hạn, màn 3D báo “Phiên đăng nhập đã hết — thay đổi vừa rồi CHƯA được lưu. Đăng nhập lại rồi làm lại phần đó.” (hoặc “…sửa lúc này sẽ không được lưu…”) và có nút “Đăng nhập lại”; sửa đổi làm sau lúc hết phiên không được ghi nhận là đã lưu.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:5054`, `inputs/ui-strings.jsonl:5055`, `inputs/ui-strings.jsonl:4895`, `inputs/ui-strings.jsonl:5046`, `INVARIANT: Hết session hoặc bị đăng xuất thì không thực hiện được thao tác cần đăng nhập.`
- **Rationale:** Hết phiên mà vẫn báo lưu là báo thành công giả và gây mất dữ liệu.
- **Sign-off:** PENDING

### BR-132

- **Kỳ vọng:** Sửa đổi thuộc loại chưa lưu được (đồ gắn trần như đèn/quạt, vật gắn trên tường không phải cửa đi/cửa sổ, vật đặt trên đồ đạc không phải đồ vật, sàn riêng, trần vẽ thêm…) thì hệ thống báo “Chưa lưu được: … — đã đặt về như cũ.” kèm lý do, và đối tượng trên cảnh trở về như trước khi sửa.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:5052`, `inputs/ui-strings.jsonl:4462`, `inputs/ui-strings.jsonl:4484`, `inputs/ui-strings.jsonl:4489`, `inputs/ui-strings.jsonl:4483`, `inputs/ui-strings.jsonl:4503`, `inputs/ui-strings.jsonl:4504`
- **Rationale:** Người dùng phải thấy rõ phần nào không được lưu thay vì tưởng đã lưu rồi mất khi tải lại.
- **Sign-off:** PENDING

### BR-133

- **Kỳ vọng:** Khi một tầng không lưu được lên máy chủ, thẻ góc trên hiện “Tầng này chưa lưu được.” với nút “Tải lại tầng”; bấm nút thì hỏi “Tải lại tầng từ máy chủ?” và nói rõ các thay đổi chưa lưu sẽ bị bỏ; chỉ sau khi chọn “Bỏ phần sửa và tải lại” mô hình mới quay về bản đang lưu trên máy chủ, chọn “Huỷ” thì giữ nguyên.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:4892`, `inputs/ui-strings.jsonl:4894`, `inputs/ui-strings.jsonl:5053`, `inputs/ui-strings.jsonl:5056`, `inputs/ui-strings.jsonl:5057`, `inputs/ui-strings.jsonl:5060`, `inputs/ui-strings.jsonl:4896`
- **Rationale:** Hành động bỏ sửa đổi phải có xác nhận rõ hậu quả.
- **Sign-off:** PENDING

### BR-134

- **Kỳ vọng:** Thao tác xoá một phần lớn đối tượng của một tầng phải qua hộp “Xoá nhiều đối tượng cùng lúc?” nêu số đối tượng và cảnh báo không hoàn tác được bằng Ctrl+Z; trước khi bấm “Xoá” không đối tượng nào bị xoá hay lưu.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:5058`, `inputs/ui-strings.jsonl:5059`, `inputs/ui-strings.jsonl:5061`, `inputs/ui-strings.jsonl:4182`
- **Rationale:** Xoá hàng loạt là thao tác mất dữ liệu khó lấy lại.
- **Sign-off:** PENDING

### BR-135

- **Kỳ vọng:** Có bất đồng về việc mọi bước sửa có quay lại được hay không: bảng lịch sử hứa mọi bước đều quay lại được, trong khi hộp xoá nhiều đối tượng nói sau khi xoá không hoàn tác được bằng Ctrl+Z.
- **Basis:** UI_PROMISE · **Confidence:** MEDIUM · **Rủi ro nếu sai:** MEDIUM
- **Status:** CONFLICT
- **Source:** `inputs/ui-strings.jsonl:9961`, `inputs/ui-strings.jsonl:5059`
- **CONFLICT — phía A:** “Mọi thay đổi bạn làm trên mô hình sẽ hiện ở đây theo thứ tự thời gian, và bước nào cũng quay lại được.” (`inputs/ui-strings.jsonl:9961`)
- **CONFLICT — phía B:** Xoá nhiều đối tượng: “Sau khi xoá không hoàn tác được bằng Ctrl+Z.” (`inputs/ui-strings.jsonl:5059`)
- **Rationale:** Hai câu trên cùng màn 3D hứa khác nhau về khả năng hoàn tác.
- **Sign-off:** PENDING

### BR-136

- **Kỳ vọng:** Ctrl+Z hoàn tác thao tác gần nhất và hiện “Đã hoàn tác thay đổi gần nhất” / “Bản vẽ đã lùi một bước và đang được lưu lại.”; làm lại hiện “Đã làm lại thay đổi vừa hoàn tác”. Kết quả sau hoàn tác/làm lại được lưu: tải lại trang thấy đúng trạng thái sau hoàn tác/làm lại.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:4066`, `inputs/ui-strings.jsonl:4067`, `inputs/ui-strings.jsonl:10317`, `inputs/ui-strings.jsonl:10318`, `inputs/ui-strings.jsonl:10319`, `inputs/ui-strings.jsonl:10320`, `INVARIANT: Dữ liệu đã lưu vẫn còn sau khi tải lại trang hoặc đăng nhập lại.`
- **Rationale:** Thông báo nói rõ bản vẽ đang được lưu lại sau khi lùi/tiến một bước.
- **Sign-off:** PENDING

### BR-137

- **Kỳ vọng:** Nút “Hoàn tác” trên một thông báo chỉ lấy lại đúng bước của thông báo đó; nếu đã có thay đổi mới hơn thì hệ thống từ chối với câu “Chưa hoàn tác: đã có N thay đổi sau thay đổi này. Dùng Ctrl+Z để hoàn tác lần lượt.” và không đụng tới bước khác.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:3861`, `inputs/ui-strings.jsonl:3860`, `inputs/dev-notes.jsonl:80`
- **Rationale:** Hoàn tác nhầm bước là sửa sai dữ liệu một cách âm thầm.
- **Sign-off:** PENDING

### BR-138

- **Kỳ vọng:** Bảng “Lịch sử thao tác” liệt kê từng sửa đổi theo thời gian (người thực hiện chính mình hiện là “Bạn”), lọc được theo loại việc và người thực hiện, đánh dấu “Vị trí hiện tại” và các bước “Đã hoàn tác”; bấm “Quay lại trạng thái này” đưa mô hình về đúng trạng thái đó, còn nếu lịch sử vừa đổi thì báo “Không lùi hết được tới bước đã chọn. Lịch sử vừa đổi, mời bạn chọn lại.”
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:9955`, `inputs/ui-strings.jsonl:9956`, `inputs/ui-strings.jsonl:9957`, `inputs/ui-strings.jsonl:9973`, `inputs/ui-strings.jsonl:9977`, `inputs/ui-strings.jsonl:9978`, `inputs/ui-strings.jsonl:9983`, `inputs/ui-strings.jsonl:10040`, `commit 0b121245 (AppFront)`
- **Rationale:** Commit sửa lỗi bảng lịch sử luôn rỗng dù đã sửa; bảng phải phản ánh đúng các bước đã làm.
- **Sign-off:** PENDING

### BR-139

- **Kỳ vọng:** Lịch sử giữ một trăm bước gần nhất; khi gần đầy hiện “Lịch sử sắp đầy” và giải thích bước cũ nhất sẽ rời danh sách, không quay lại được nữa.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** LOW
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:9967`, `inputs/ui-strings.jsonl:9968`
- **Rationale:** Người dùng cần được báo trước khi mất khả năng quay lại bước cũ.
- **Sign-off:** PENDING

### BR-140

- **Kỳ vọng:** Nếu danh sách lịch sử không tải được, bảng hiện “Không tải được lịch sử” kèm câu mô hình vẫn nguyên vẹn và nút “Tải lại”; mô hình trên cảnh không bị ảnh hưởng.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** LOW
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:9962`, `inputs/ui-strings.jsonl:9963`, `inputs/ui-strings.jsonl:9964`
- **Rationale:** Lỗi phần phụ không được làm người dùng tưởng mất mô hình.
- **Sign-off:** PENDING

### BR-141

- **Kỳ vọng:** Sửa một đối tượng đã duyệt trong 3D thì chỉ đối tượng đó mất dấu “đã duyệt”, kèm thông báo “Bạn vừa sửa … đã duyệt nên dấu "đã duyệt" được bỏ. Hãy duyệt lại ở bước Duyệt tầng.”; các đối tượng đã duyệt khác giữ nguyên dấu, và chip trạng thái trên cảnh đổi theo ngay (không còn xanh).
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:4169`, `commit 0beacb6f (AppFront)`, `commit 72362254 (AppFront)`
- **Rationale:** Commit sửa lỗi lượt sửa đầu xoá hết dấu duyệt và lỗi chip vẫn xanh sau khi sửa.
- **Sign-off:** PENDING

### BR-142

- **Kỳ vọng:** Mái do máy dựng hiện “Mái do máy dựng — cần duyệt”; người có quyền sửa chọn mái và bấm “Duyệt mái” thì thẻ chuyển “Bạn đã duyệt”, trạng thái này còn sau khi tải lại và bước Xử lý không còn báo mái chưa duyệt. Kể cả sau một chuỗi duyệt → sửa → hoàn tác, bấm “Duyệt mái” phải thực sự lưu.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:4227`, `inputs/ui-strings.jsonl:4228`, `inputs/ui-strings.jsonl:5023`, `commit 17a41caa (AppFront)`, `commit 668f8d7f (AppFront)`, `commit b6fbd890 (AppFront)`, `INVARIANT: Thông báo thành công thì kết quả nghiệp vụ phải thực sự xảy ra và quan sát được.`
- **Rationale:** Commit sửa lỗi không có chỗ duyệt mái và lỗi nút “Duyệt mái” hiện mà không lưu gì.
- **Sign-off:** PENDING

### BR-143

- **Kỳ vọng:** Mái sửa trong 3D được lưu và dựng lại đúng sau khi tải lại trang; mái không lưu được thì báo lý do cụ thể (“Mái có N mặt, quá … mặt mà bản vẽ lưu được.”, “Mái quá lớn (quá 64 KB) nên chưa lưu được.”, “Mái này thiếu dữ liệu nên chưa lưu được.”).
- **Basis:** GIT_INTENT · **Confidence:** MEDIUM · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `commit 5e65c270 (AppFront)`, `inputs/docs/AppBack/changes/FE3D-ROOF.md:3`, `inputs/ui-strings.jsonl:4229`, `inputs/ui-strings.jsonl:4231`, `inputs/ui-strings.jsonl:4232`
- **Rationale:** Commit “lưu mái … dựng lại khi tải lại” và ghi chép backend nêu giới hạn mái.
- **Sign-off:** PENDING

### BR-144

- **Kỳ vọng:** Có bất đồng về việc kiểu cửa và màu trần chọn trong 3D có được lưu vào dự án hay không (kiểm tra bằng cách đổi kiểu cửa đi/màu trần, chờ lưu, tải lại trang).
- **Basis:** UI_PROMISE · **Confidence:** MEDIUM · **Rủi ro nếu sai:** HIGH
- **Status:** CONFLICT
- **Source:** `inputs/ui-strings.jsonl:5128`, `commit fefc4111 (AppFront)`, `inputs/docs/AppBack/changes/EDITOR3D-DOT2.md:6`, `inputs/docs/AppBack/changes/EDITOR3D-DOT2.md:7`, `inputs/docs/AppBack/changes/EDITOR3D-DOT2.md:8`
- **CONFLICT — phía A:** Hướng dẫn 3D: “Kiểu cửa, màu trần và màu tự pha hiện chưa lưu được.” (`inputs/ui-strings.jsonl:5128`)
- **CONFLICT — phía B:** Kiểu cửa đi/cửa sổ, hướng mở và màu trần được lưu (Opening doorStyle/reversed, Room ceilingMaterial). (`commit fefc4111 (AppFront)`, `inputs/docs/AppBack/changes/EDITOR3D-DOT2.md:6`, `inputs/docs/AppBack/changes/EDITOR3D-DOT2.md:7`, `inputs/docs/AppBack/changes/EDITOR3D-DOT2.md:8`)
- **Rationale:** Hướng dẫn trên màn nói chưa lưu được, còn commit và ghi chép backend nói đã lưu.
- **Sign-off:** PENDING

### BR-145

- **Kỳ vọng:** Với kiểu cửa chưa có chỗ lưu (vd. cửa sổ “Mở hất”, “Lá sách”), thẻ thao tác nhanh nói rõ “Chưa lưu vào dự án: tải lại trang sẽ mất kiểu này”; kiểu cửa nào không có câu này thì phải còn sau khi tải lại.
- **Basis:** UI_PROMISE · **Confidence:** MEDIUM · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:4929`, `inputs/ui-strings.jsonl:4927`, `inputs/ui-strings.jsonl:4928`, `inputs/docs/AppBack/changes/EDITOR3D-DOT2.md:15`
- **Rationale:** Câu cảnh báo có trên UI; danh sách kiểu chưa lưu lấy từ ghi chép backend nên hạ độ tin cậy.
- **Sign-off:** PENDING

### BR-146

- **Kỳ vọng:** Món đồ AI tự bày mà người dùng đã xoá thì không xuất hiện lại khi mở lại mô hình; bấm “Hoàn tác” thì món trở lại. Khi phòng đã chạm giới hạn số món bày sẵn được sửa/xoá, hệ thống báo “Phòng … đã có N món bày sẵn được sửa hoặc xoá, chưa nhận thêm được. Món đã được đặt về như cũ.” và món về chỗ cũ.
- **Basis:** GIT_INTENT · **Confidence:** MEDIUM · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `commit fefc4111 (AppFront)`, `inputs/docs/AppBack/changes/EDITOR3D-DOT2.md:4`, `inputs/ui-strings.jsonl:4178`, `INVARIANT: Dữ liệu đã xóa không còn xuất hiện ở các màn hình liên quan.`
- **Rationale:** Đồ đã xoá hiện lại sau tải lại là vi phạm bất biến xoá.
- **Sign-off:** PENDING

### BR-147

- **Kỳ vọng:** Sửa một món không nhận được vào bản vẽ thì bị từ chối kèm lý do và món về như cũ, không được lặng lẽ “biến mất” sau tải lại: “Món đồ bày sẵn này chưa xoá được…”, “Món đồ bày sẵn này chưa sửa được…”, “Đèn trần chưa dời được, chỉ xoá được.”, “Thay đổi này không làm bản vẽ khác đi nên không có gì để ghi.”.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:10323`, `inputs/ui-strings.jsonl:10324`, `inputs/ui-strings.jsonl:10325`, `inputs/ui-strings.jsonl:4177`, `commit d2958af8 (AppFront)`
- **Rationale:** Commit sửa lỗi đổi kích thước biến mất âm thầm vì “không có thay đổi” bị coi là thành công.
- **Sign-off:** PENDING

### BR-148

- **Kỳ vọng:** Món máy gợi ý chưa xác nhận hiện “Máy gợi ý, chưa xác nhận. Sửa thì món được nhận vào bản vẽ, xoá thì bỏ gợi ý.”; sửa món đó thì hiện “Đã nhận món này vào bản vẽ.” và món còn sau khi tải lại; xoá thì gợi ý không quay lại.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:4931`, `inputs/ui-strings.jsonl:10326`, `inputs/ui-strings.jsonl:4443`
- **Rationale:** UI hứa hệ quả cụ thể cho sửa và xoá gợi ý.
- **Sign-off:** PENDING

### BR-149

- **Kỳ vọng:** Ô “Kích thước (mm)” của món đồ chỉ nhận số từ 1 đến mức tối đa (báo “Nhập số từ 1 đến … mm”), có tuỳ chọn “Giữ tỉ lệ”, đồ cứng không bị kéo méo quá 25%; đổi kích thước món bày sẵn thì món thành đồ của người dùng; kích thước mới còn sau khi tải lại.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:4932`, `inputs/ui-strings.jsonl:4935`, `inputs/ui-strings.jsonl:5084`, `inputs/ui-strings.jsonl:5085`, `inputs/ui-strings.jsonl:4930`, `commit 31fff1ac (AppFront)`
- **Rationale:** Commit sửa lỗi đổi kích thước đồ không lưu được.
- **Sign-off:** PENDING

### BR-150

- **Kỳ vọng:** Không đặt được chiều cao tường thấp hơn đỉnh ô mở cao nhất trên tường đó; hệ thống báo (vd. “Chiều cao mới thấp hơn đỉnh một ô mở trên tường này nên chưa đặt được.”) và giữ chiều cao cũ.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:4174`, `inputs/ui-strings.jsonl:10588`
- **Rationale:** Ràng buộc hình học hiển thị trực tiếp cho người dùng.
- **Sign-off:** PENDING

### BR-151

- **Kỳ vọng:** Trong chế độ sửa hình học tường, mọi sửa không hợp lệ bị từ chối, hình giữ giá trị cũ và nêu lý do: toạ độ gõ sai trở về số cũ, đa giác tự cắt bị từ chối, không xoá được khi tường chỉ còn hai đỉnh, nối tường cần đúng hai đầu mút, điểm tách ngoài tường không tách được, chọn nhiều tường thì chỉ đổi được chiều cao.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:10560`, `inputs/ui-strings.jsonl:10578`, `inputs/ui-strings.jsonl:10585`, `inputs/ui-strings.jsonl:10586`, `inputs/ui-strings.jsonl:10587`, `inputs/ui-strings.jsonl:10575`, `inputs/dev-notes.jsonl:804`, `commit 75ab564f (AppFront)`
- **Rationale:** Sửa hình học sai làm hỏng phòng và diện tích; UI hứa giữ số cũ.
- **Sign-off:** PENDING

### BR-152

- **Kỳ vọng:** Sửa hình học tường thành công hiện thông báo tương ứng (“Đã dời đỉnh …”, “Đã thêm một đỉnh”, “Đã xoá một đỉnh”, “Đã tách tường …”, “Đã nối hai tường”, “Đã đổi chiều cao tường”, “Đã đóng khe hở”) và kết quả còn sau khi tải lại; khi máy chủ chưa nhận thì hiện “Máy chủ chưa nhận được hình học mới (…). Thay đổi vẫn còn trên máy này.” thay vì thông báo thành công.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:10592`, `inputs/ui-strings.jsonl:10593`, `inputs/ui-strings.jsonl:10594`, `inputs/ui-strings.jsonl:10595`, `inputs/ui-strings.jsonl:10596`, `inputs/ui-strings.jsonl:10597`, `inputs/ui-strings.jsonl:10598`, `inputs/ui-strings.jsonl:10591`, `INVARIANT: Thông báo thành công thì kết quả nghiệp vụ phải thực sự xảy ra và quan sát được.`, `INVARIANT: Dữ liệu đã lưu vẫn còn sau khi tải lại trang hoặc đăng nhập lại.`
- **Rationale:** Thông báo thành công phải đi kèm kết quả đã lưu thật.
- **Sign-off:** PENDING

### BR-153

- **Kỳ vọng:** Không sửa được hình học tường khi: không có quyền sửa (công cụ sửa bị gỡ khỏi thanh), đang ở chế độ trực giao lát cắt, hoặc trên màn hình nhỏ — mỗi trường hợp có câu giải thích tương ứng.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** LOW
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:10580`, `inputs/ui-strings.jsonl:10581`, `inputs/ui-strings.jsonl:10583`
- **Rationale:** Ba điều kiện khoá sửa được nói rõ trên UI.
- **Sign-off:** PENDING

### BR-154

- **Kỳ vọng:** Công cụ đo: nhấn M bật/tắt; nút ghim và gợi ý Enter chỉ xuất hiện khi đã đủ hai điểm; Enter ghim phép đo; Esc bỏ phần đo dở nhưng vẫn ở chế độ đo; chuỗi đo chưa đóng thì báo “Chuỗi đo chưa đóng…”.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:10092`, `inputs/ui-strings.jsonl:10084`, `inputs/ui-strings.jsonl:10088`, `inputs/ui-strings.jsonl:10090`, `inputs/ui-strings.jsonl:10130`, `inputs/ui-strings.jsonl:10083`, `commit 00fe269b (AppFront)`
- **Rationale:** Commit sửa lỗi nút ghim hiện sau một điểm mà bấm không làm gì.
- **Sign-off:** PENDING

### BR-155

- **Kỳ vọng:** Phép đo đã ghim thuộc về dự án: còn trong danh sách “Phép đo” sau khi tải lại trang; xoá một phép đo thì nó biến khỏi danh sách và khỏi mô hình, và việc xoá hoàn tác được (lỗi thì báo “Chưa hoàn tác được việc xoá phép đo”).
- **Basis:** INVARIANT · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `INVARIANT: Dữ liệu đã lưu vẫn còn sau khi tải lại trang hoặc đăng nhập lại.`, `INVARIANT: Dữ liệu đã xóa không còn xuất hiện ở các màn hình liên quan.`, `inputs/ui-strings.jsonl:10134`, `inputs/ui-strings.jsonl:10077`, `inputs/ui-strings.jsonl:10144`, `commit 2226f8fc (AppFront)`
- **Rationale:** Danh sách phép đo được tải theo dự án; xoá có hoàn tác theo commit.
- **Sign-off:** PENDING

### BR-156

- **Kỳ vọng:** Ghim/xoá phép đo thất bại thì báo đúng lý do và phép đo không hiện như đã ghim/đã xoá: dự án chạm giới hạn số phép đo, mã phép đo bị phiên khác dùng, không có quyền ghim/xoá, phép đo đã bị xoá ở nơi khác, lỗi chung “Chưa ghim được phép đo, hãy thử lại”.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:10137`, `inputs/ui-strings.jsonl:10138`, `inputs/ui-strings.jsonl:10139`, `inputs/ui-strings.jsonl:10140`, `inputs/ui-strings.jsonl:10141`, `inputs/ui-strings.jsonl:10142`, `inputs/ui-strings.jsonl:10143`
- **Rationale:** Không được báo ghim thành công khi máy chủ từ chối.
- **Sign-off:** PENDING

### BR-157

- **Kỳ vọng:** Màn đo dựng các tầng ở cao độ thật, không tách tầng: thanh “Độ tách” bị khoá và phím E không có tác dụng trên màn đo, để số đo chiều cao/khoảng cách giữa tầng đúng thực tế.
- **Basis:** DEV_NOTE · **Confidence:** MEDIUM · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/dev-notes.jsonl:748`, `inputs/dev-notes.jsonl:794`, `commit 4ebed6d4 (AppFront)`
- **Rationale:** Đo trên cảnh đã tách tầng sẽ cho số sai.
- **Sign-off:** PENDING

### BR-158

- **Kỳ vọng:** Khi còn tầng có tỷ lệ chưa xác định hoặc chỉ ước lượng, mọi con số kích thước trong 3D phải mang dấu số gần đúng: dải tỷ lệ (“Tỷ lệ ước lượng, kích thước chỉ gần đúng: …”), từng dòng phép đo, diện tích/chu vi từng phòng và tổng nhóm trong bảng diện tích (cả khi sao chép bảng), hàng thuộc tính Diện tích/Độ dày và tổng ở thanh trạng thái (nêu tên tầng ước lượng thay vì cộng chung).
- **Basis:** GIT_INTENT · **Confidence:** MEDIUM · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `commit 47b80d9c (AppFront)`, `inputs/ui-strings.jsonl:5098`, `inputs/ui-strings.jsonl:5099`, `inputs/ui-strings.jsonl:5097`
- **Rationale:** Số đo sai tỷ lệ mà không báo là rủi ro sai số đo nghiêm trọng.
- **Sign-off:** PENDING

### BR-159

- **Kỳ vọng:** Dự án chưa có tầng nào được dựng thì màn đo nói “Chưa có mô hình để đo: dự án chưa có tầng nào được dựng.” và không mời “Nhấn M rồi chọn hai điểm…”.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** LOW
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:10082`, `commit 60d25ad2 (AppFront)`
- **Rationale:** Lời mời đo khi không có mô hình là hứa suông.
- **Sign-off:** PENDING

### BR-160

- **Kỳ vọng:** Điểm đo bắt vào “Đỉnh”, “Trung điểm” hoặc “Giao trục”; không bắt được gì thì báo “Không bắt được bề mặt nào dưới con trỏ. Xoay lại góc nhìn rồi thử lại.”; chế độ “Vuông góc với bề mặt” cần chấm vào mặt tường/mặt sàn, nếu không báo “Chưa bắt được bề mặt để đo vuông góc…”.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:10127`, `inputs/ui-strings.jsonl:10128`, `inputs/ui-strings.jsonl:10129`, `inputs/ui-strings.jsonl:10120`, `inputs/ui-strings.jsonl:10133`
- **Rationale:** Điểm bắt quyết định độ chính xác số đo.
- **Sign-off:** PENDING

### BR-161

- **Kỳ vọng:** Có bất đồng về việc phép đo có được đánh dấu khi hình học nó tham chiếu (tường/phòng) đã bị xoá hay không.
- **Basis:** UI_PROMISE · **Confidence:** MEDIUM · **Rủi ro nếu sai:** MEDIUM
- **Status:** CONFLICT
- **Source:** `inputs/ui-strings.jsonl:2647`, `inputs/ui-strings.jsonl:10095`
- **CONFLICT — phía A:** Phép đo có thể hiện “Hình học mà phép đo này tham chiếu đã bị xoá.” (`inputs/ui-strings.jsonl:2647`, `inputs/ui-strings.jsonl:10108`)
- **CONFLICT — phía B:** Phép đo chỉ lưu điểm, không lưu đối tượng nào, nên khi tường hay phòng bị xoá không có gì để đối chiếu; dòng đo không bao giờ bị đánh dấu mất neo. (`inputs/ui-strings.jsonl:10095`)
- **Rationale:** UI có câu cảnh báo phép đo mất neo, nhưng ghi chú nội bộ nói phép đo chỉ lưu điểm nên không bao giờ được đánh dấu.
- **Sign-off:** PENDING

### BR-162

- **Kỳ vọng:** Diện tích phòng chỉ tính được khi các đoạn tường khép kín; nếu chưa khép, bảng hiện “Chưa khép được vòng phòng nào” với giải thích và nút “Kiểm tra khe hở tường”, không hiện số 0 hay số bịa.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:10358`, `inputs/ui-strings.jsonl:10359`, `inputs/ui-strings.jsonl:10360`, `inputs/ui-strings.jsonl:10382`, `inputs/ui-strings.jsonl:10383`
- **Rationale:** Hiện số sai cho phòng hở là sai số liệu nghiệp vụ.
- **Sign-off:** PENDING

### BR-163

- **Kỳ vọng:** Dòng tổng “Tổng diện tích sàn {phạm vi} — N phòng” bằng tổng diện tích các phòng đang liệt kê trong phạm vi chọn (tầng hoặc “Toàn nhà”) và N bằng số dòng phòng; tầng chưa có diện tích được nêu trong “Các tầng sau chưa có diện tích: …” thay vì bị cộng thành 0 im lặng.
- **Basis:** INVARIANT · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `INVARIANT: Cùng một số liệu thì phải khớp nhau giữa các màn hình.`, `inputs/ui-strings.jsonl:10403`, `inputs/ui-strings.jsonl:10345`, `inputs/ui-strings.jsonl:10365`, `inputs/ui-strings.jsonl:10366`
- **Rationale:** Tổng là con số người dùng đọc và sao chép nhiều nhất.
- **Sign-off:** PENDING

### BR-164

- **Kỳ vọng:** Diện tích của cùng một phòng phải khớp giữa: bảng diện tích phòng trong 3D, danh sách phòng kèm m² trong 3D, hàng “Diện tích” ở bảng thuộc tính, màn Duyệt phòng và tệp xuất.
- **Basis:** INVARIANT · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `INVARIANT: Cùng một số liệu thì phải khớp nhau giữa các màn hình.`, `inputs/ui-strings.jsonl:10390`, `inputs/ui-strings.jsonl:10495`, `commit 2be16dd3 (AppFront)`, `inputs/ui-strings.jsonl:8431`
- **Rationale:** Hệ thống có hai cách tính diện tích (thông thuỷ và tim tường) nên nguy cơ lệch giữa màn là có thật.
- **Sign-off:** PENDING

### BR-165

- **Kỳ vọng:** Có bất đồng về cơ sở tính diện tích phòng được mô tả cho người dùng: một câu giải thích nói diện tích đo trong mép thông thuỷ, trong khi commit nói ranh phòng là tim tường và câu cũ phải sửa; màn Duyệt phòng nói số chính là thông thuỷ, số phụ là tim tường.
- **Basis:** UI_PROMISE · **Confidence:** MEDIUM · **Rủi ro nếu sai:** HIGH
- **Status:** CONFLICT
- **Source:** `inputs/ui-strings.jsonl:2032`, `commit 89e72a8c (AppFront)`, `inputs/ui-strings.jsonl:8430`, `inputs/ui-strings.jsonl:8431`, `inputs/docs/AppBack/changes/BENCH3D-09.md:3`
- **CONFLICT — phía A:** “Diện tích sàn đo trong mép thông thuỷ của ranh phòng.” (`inputs/ui-strings.jsonl:2032`)
- **CONFLICT — phía B:** Ranh phòng là tim tường, chú giải nói “mép thông thuỷ” là sai và phải sửa; “Diện tích tính theo tim tường của ranh phòng.”; số thông thuỷ (trừ nửa bề dày tường bao) do máy chủ tính là số chính. (`commit 89e72a8c (AppFront)`, `inputs/ui-strings.jsonl:8430`, `inputs/ui-strings.jsonl:8431`, `inputs/docs/AppBack/changes/BENCH3D-09.md:3`)
- **Rationale:** Người dùng cần biết con số đang xem là loại diện tích nào; câu giải thích mâu thuẫn dẫn tới đọc sai số liệu.
- **Sign-off:** PENDING

### BR-166

- **Kỳ vọng:** Đặt tên phòng ngay trong bảng diện tích thì bảng tự lưu; Esc huỷ tên đang gõ; “Hoàn tác” trả lại tên cũ và không bị tên mới ghi đè sau đó; lưu thất bại thì báo “Không lưu được tên phòng vừa sửa. Thử lại giúp tôi.”; người không có quyền sửa thấy “Bảng chỉ xem — không có quyền sửa tên phòng.”
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:10367`, `inputs/ui-strings.jsonl:10404`, `inputs/ui-strings.jsonl:10385`, `commit f21a0f36 (AppFront)`
- **Rationale:** Commit sửa lỗi Hoàn tác nhanh bị tên mới ghi đè.
- **Sign-off:** PENDING

### BR-167

- **Kỳ vọng:** “Sao chép bảng” và “Xuất bảng diện tích phòng” cho ra đúng các con số đang hiện trên màn (cùng làm tròn, cùng đơn vị, cùng dấu số gần đúng).
- **Basis:** INVARIANT · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `INVARIANT: Cùng một số liệu thì phải khớp nhau giữa các màn hình.`, `inputs/ui-strings.jsonl:10355`, `inputs/ui-strings.jsonl:10381`, `commit 47b80d9c (AppFront)`
- **Rationale:** Commit nêu sao chép bảng lấy đúng chuỗi trên màn.
- **Sign-off:** PENDING

### BR-168

- **Kỳ vọng:** Thư viện đồ đạc: tìm không ra thì hiện “Không tìm thấy mô hình nào cho “…”.” hoặc “…khớp bộ lọc đang bật.” với nút “Xoá bộ lọc”; tải lỗi thì có “Thử lại”; mẫu nặng có cảnh báo “Mô hình nặng, có thể làm chậm khung cảnh khi thả vào.”
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** LOW
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:9914`, `inputs/ui-strings.jsonl:9915`, `inputs/ui-strings.jsonl:9916`, `inputs/ui-strings.jsonl:9919`, `inputs/ui-strings.jsonl:9920`, `inputs/ui-strings.jsonl:9922`, `inputs/ui-strings.jsonl:9917`, `inputs/ui-strings.jsonl:9918`
- **Rationale:** Các trạng thái rỗng/lỗi của thư viện được nói rõ trên UI.
- **Sign-off:** PENDING

### BR-169

- **Kỳ vọng:** “Thay thế tất cả” trước hết chỉ hiện danh sách mô hình sẽ được thay với câu “Xem lại danh sách dưới đây trước khi áp. Chưa có thay đổi nào được thực hiện.”; bấm “Huỷ” thì cảnh không đổi gì, chỉ khi bấm “Thay thế tất cả” trong hộp mới thay.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:9931`, `inputs/ui-strings.jsonl:9932`, `inputs/ui-strings.jsonl:9933`, `inputs/ui-strings.jsonl:9934`
- **Rationale:** Thay hàng loạt cần xem trước và không được áp ngầm.
- **Sign-off:** PENDING

### BR-170

- **Kỳ vọng:** Món đang kéo thả nhưng chưa đặt xong không được lưu: đóng trang giữa chừng rồi mở lại thì không có bản trùng của món đó.
- **Basis:** GIT_INTENT · **Confidence:** MEDIUM · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `commit 82ca09a6 (AppFront)`, `INVARIANT: Thao tác lặp (double submit, retry) không tạo bản ghi trùng hay trừ tiền lặp.`
- **Rationale:** Commit sửa lỗi bản nháp đang đặt bị tự lưu thành món trùng trên máy chủ.
- **Sign-off:** PENDING

### BR-171

- **Kỳ vọng:** Chip lỗi đặt đồ hiện “N lỗi đặt đồ” hoặc “Không thấy lỗi đặt đồ”; danh sách nêu món “Chưa bố trí được” kèm lý do và món “Đã tự xử lý” (“Đã dời/Đã xoay/Đã ẩn/Đã chỉnh cỡ”); bấm một dòng thì chọn món đó. Tự xử lý chỉ đổi cảnh, không đổi dữ liệu đã lưu; “Hiện dữ liệu gốc (bỏ tự xử lý)” đổi cảnh về dữ liệu gốc, kể cả với người chỉ xem.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:4985`, `inputs/ui-strings.jsonl:4986`, `inputs/ui-strings.jsonl:4987`, `inputs/ui-strings.jsonl:4999`, `inputs/ui-strings.jsonl:5003`, `inputs/ui-strings.jsonl:5005`, `inputs/ui-strings.jsonl:5006`, `inputs/ui-strings.jsonl:5007`, `commit abc9c2d9 (AppFront)`
- **Rationale:** Câu “Tự xử lý chỉ đổi cảnh, không đổi dữ liệu đã lưu” là lời hứa về toàn vẹn dữ liệu.
- **Sign-off:** PENDING

### BR-172

- **Kỳ vọng:** Cảnh báo đặt đồ nêu đúng loại vi phạm: đồ nằm ngoài nhà, chồng lên đồ khác, chắn lối mở cửa, lấn vào tường; thiết bị vệ sinh nằm trong phòng ngủ/phòng khách/bếp, phòng tắm thừa thiết bị, “Bồn cầu đối diện lavabo”.
- **Basis:** UI_PROMISE · **Confidence:** MEDIUM · **Rủi ro nếu sai:** LOW
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:4223`, `inputs/ui-strings.jsonl:4224`, `inputs/ui-strings.jsonl:4225`, `inputs/ui-strings.jsonl:4226`, `inputs/ui-strings.jsonl:4349`, `inputs/ui-strings.jsonl:4350`, `inputs/ui-strings.jsonl:4351`
- **Rationale:** Các mẫu câu cảnh báo có sẵn; điều kiện kích hoạt cụ thể không có trong inputs.
- **Sign-off:** PENDING

### BR-173

- **Kỳ vọng:** Phong cách cảnh: người có quyền sửa cài đặt dự án chọn phong cách thì thấy “Đang lưu rồi tải lại…” và phong cách áp cho cả dự án (còn sau tải lại, người khác cũng thấy); người không có quyền chỉ đổi trên máy mình với ghi chú “Chỉ áp dụng trên máy này”; lưu lỗi thì “Chưa lưu được phong cách, cảnh giữ nguyên.” kèm “Thử lại”.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:5028`, `inputs/ui-strings.jsonl:5029`, `inputs/ui-strings.jsonl:5030`, `inputs/ui-strings.jsonl:5031`, `inputs/ui-strings.jsonl:5032`, `commit 18e38267 (AppFront)`
- **Rationale:** Commit nêu rõ phân biệt lưu theo dự án và xem thử trên máy.
- **Sign-off:** PENDING

### BR-174

- **Kỳ vọng:** Lựa chọn ánh sáng (“Buổi tối”, “Ban ngày”, “Nắng chiều”, mặt đất, hướng nắng) và mức chất lượng hình (“Tự động”, “Thấp”, “Vừa”, cao) chỉ lưu trên máy đang dùng: tải lại trên cùng máy vẫn giữ lựa chọn; một phần thay đổi chất lượng chỉ áp khi mở lại trang. Tuỳ chọn trình sửa (bước lưới, bề rộng thanh bên) cũng còn sau khi tải lại.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** LOW
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:4964`, `inputs/ui-strings.jsonl:5017`, `inputs/ui-strings.jsonl:4953`, `inputs/ui-strings.jsonl:4954`, `inputs/ui-strings.jsonl:4955`, `inputs/ui-strings.jsonl:5008`, `inputs/ui-strings.jsonl:5010`, `inputs/ui-strings.jsonl:5012`, `inputs/dev-notes.jsonl:107`, `commit 6e8827f5 (AppFront)`
- **Rationale:** UI ghi “Chỉ lưu trên máy này”, nghĩa là phải lưu thật trên máy đó.
- **Sign-off:** PENDING

### BR-175

- **Kỳ vọng:** Nướng ánh sáng: thẻ chỉ hiện khi máy chủ nướng được; trạng thái đi “Chưa nướng lần nào” → “Đang chờ nướng…” → “Đang nướng ánh sáng…” → “Đã nướng xong”, lỗi thì “Nướng lỗi: …” với lý do (quá thời gian cho phép, kết quả nướng không hợp lệ, máy nướng ngừng phản hồi); xong mới bật được “Xem ánh sáng nướng”/“Tắt ánh sáng nướng”.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** LOW
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:4908`, `inputs/ui-strings.jsonl:5136`, `inputs/ui-strings.jsonl:5137`, `inputs/ui-strings.jsonl:5138`, `inputs/ui-strings.jsonl:5139`, `inputs/ui-strings.jsonl:5133`, `inputs/ui-strings.jsonl:5134`, `inputs/ui-strings.jsonl:5135`, `inputs/ui-strings.jsonl:4911`, `inputs/ui-strings.jsonl:4912`, `commit 5aa9c38a (AppFront)`
- **Rationale:** Nút không làm được việc thì không được hiện; trạng thái phải trung thực.
- **Sign-off:** PENDING

### BR-176

- **Kỳ vọng:** Mở mô hình 3D thất bại thì nói đúng lý do và có lối ra: ngoại tuyến (“Kết nối lại rồi bấm Thử lại”), hết phiên (“Đăng nhập lại”), không tìm thấy dự án hoặc chưa được thêm vào dự án, dự án chưa có mô hình, đường dẫn thiếu mã dự án (“Về trang chính”); kèm “Thử lại”/“Về dự án”.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:4970`, `inputs/ui-strings.jsonl:4971`, `inputs/ui-strings.jsonl:4972`, `inputs/ui-strings.jsonl:4973`, `inputs/ui-strings.jsonl:4974`, `inputs/ui-strings.jsonl:5046`, `inputs/ui-strings.jsonl:5047`, `inputs/ui-strings.jsonl:5048`, `inputs/ui-strings.jsonl:5049`, `inputs/ui-strings.jsonl:5090`, `inputs/ui-strings.jsonl:5091`, `inputs/ui-strings.jsonl:10413`
- **Rationale:** Người không thuộc dự án phải bị chặn với câu báo, không thấy mô hình.
- **Sign-off:** PENDING

### BR-177

- **Kỳ vọng:** Người không phải thành viên dự án mở đường dẫn 3D của dự án thì không thấy mô hình, chỉ thấy “Không tìm thấy dự án này, hoặc bạn chưa được thêm vào dự án.”
- **Basis:** INVARIANT · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `INVARIANT: Người dùng không xem/sửa được dữ liệu của người khác hay của vai trò khác.`, `inputs/ui-strings.jsonl:5047`
- **Rationale:** Bảo vệ dữ liệu dự án khỏi người ngoài.
- **Sign-off:** PENDING

### BR-178

- **Kỳ vọng:** Mô hình 3D chỉ dựng sau khi lớp tường đã được duyệt (trước đó hiện “Mô hình 3D sẽ xuất hiện sau khi bạn duyệt lớp tường.” với nút “Quay lại xem lớp tường”); tầng chưa có tỷ lệ thì không dựng và báo “Chưa dựng được mô hình 3D” / “Máy không đo được tỷ lệ của bản vẽ. Đặt tỷ lệ để dựng mô hình.” (người không có quyền sửa thấy câu nhờ người có quyền đặt tỷ lệ).
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:10414`, `inputs/ui-strings.jsonl:10415`, `inputs/ui-strings.jsonl:5096`, `inputs/ui-strings.jsonl:5100`, `inputs/ui-strings.jsonl:5101`, `inputs/ui-strings.jsonl:5102`
- **Rationale:** Điều kiện dựng mô hình được nói rõ cho người dùng.
- **Sign-off:** PENDING

### BR-179

- **Kỳ vọng:** Trình duyệt/máy không hiển thị được 3D thì hiện “Trình duyệt này chưa xem được mô hình 3D” với nút “Thử lại” và “Xem bản 2D”; dựng mô hình lỗi thì có câu hướng dẫn quay lại lớp tường.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** LOW
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:10419`, `inputs/ui-strings.jsonl:10420`, `inputs/ui-strings.jsonl:10421`, `inputs/ui-strings.jsonl:10422`, `inputs/ui-strings.jsonl:10423`, `inputs/ui-strings.jsonl:10493`
- **Rationale:** Không được để màn trắng không lối ra.
- **Sign-off:** PENDING

### BR-180

- **Kỳ vọng:** Xem tách tầng cần ít nhất 2 tầng; dự án một tầng thì báo “Cần ít nhất 2 tầng để xem tách tầng”.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** LOW
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:5130`, `inputs/routes.md:32`
- **Rationale:** Điều kiện của màn tách tầng.
- **Sign-off:** PENDING

### BR-181

- **Kỳ vọng:** Mọi phím được liệt kê trong bảng “Phím tắt” trên màn 3D đều chạy đúng việc ghi cạnh nó; “?” mở bảng phím tắt; Ctrl+H mở và đóng bảng lịch sử; M bật/tắt đo; Esc đóng lớp trên cùng; bảng phím tắt tự đóng khi đổi màn.
- **Basis:** DEV_NOTE · **Confidence:** MEDIUM · **Rủi ro nếu sai:** LOW
- **Status:** INFERRED
- **Source:** `inputs/dev-notes.jsonl:32`, `inputs/ui-strings.jsonl:4070`, `inputs/ui-strings.jsonl:4071`, `inputs/ui-strings.jsonl:10092`, `inputs/ui-strings.jsonl:10526`, `inputs/ui-strings.jsonl:10532`, `inputs/ui-strings.jsonl:10537`, `commit 6bcb7bf2 (AppFront)`, `commit aefe4976 (AppFront)`, `commit 8902d0a3 (AppFront)`
- **Rationale:** Ghi chú lỗi: liệt kê một phím không làm gì là hứa suông.
- **Sign-off:** PENDING

### BR-182

- **Kỳ vọng:** “Cô lập” là công tắc: bật thì chỉ hiện đối tượng đang chọn, bấm lại thì hiện lại; khi chưa chọn gì thì bấm “Cô lập” không làm gì (không được ẩn cả mô hình).
- **Basis:** GIT_INTENT · **Confidence:** MEDIUM · **Rủi ro nếu sai:** LOW
- **Status:** INFERRED
- **Source:** `commit 4ebed6d4 (AppFront)`, `inputs/dev-notes.jsonl:791`, `inputs/ui-strings.jsonl:10535`
- **Rationale:** Commit sửa lỗi cô lập khi chưa chọn làm biến mất mô hình.
- **Sign-off:** PENDING

### BR-183

- **Kỳ vọng:** Hướng dẫn thao tác 3D (“Gợi ý thao tác 3D”) chỉ tự hiện cho người chưa xem, kể cả khi đổi máy không chớp lên với người đã xem; bỏ qua được bằng “Bỏ qua hướng dẫn” hoặc Esc; mở lại bất cứ lúc nào bằng “Xem hướng dẫn”. Hướng dẫn trình sửa lớp tường tương tự, và khi khung vẽ trống thì báo “Chưa có gì trên khung vẽ”.
- **Basis:** GIT_INTENT · **Confidence:** MEDIUM · **Rủi ro nếu sai:** LOW
- **Status:** INFERRED
- **Source:** `commit 1d34236b (AppFront)`, `commit db891ebc (AppFront)`, `inputs/ui-strings.jsonl:5108`, `inputs/ui-strings.jsonl:5109`, `inputs/ui-strings.jsonl:5114`, `inputs/ui-strings.jsonl:5115`, `inputs/ui-strings.jsonl:9282`, `inputs/ui-strings.jsonl:9284`, `inputs/ui-strings.jsonl:9288`, `inputs/ui-strings.jsonl:9293`
- **Rationale:** Commit nêu tour chỉ hiện một lần và chờ máy chủ xác nhận đã xem.
- **Sign-off:** PENDING

### BR-184

- **Kỳ vọng:** Lưu khuôn mẫu thuộc tính thành công thì báo “Đã lưu khuôn mẫu "…" cho dự án này.” và khuôn có thể dùng lại trong dự án; thất bại thì báo “Chưa có khuôn nào được tạo.”; đối tượng chưa lưu xong thì yêu cầu chờ tự lưu xong rồi thử lại.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** LOW
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:4421`, `inputs/ui-strings.jsonl:4420`, `inputs/ui-strings.jsonl:4419`, `INVARIANT: Thông báo thành công thì kết quả nghiệp vụ phải thực sự xảy ra và quan sát được.`
- **Rationale:** Thông báo thành công phải có kết quả quan sát được.
- **Sign-off:** PENDING

### BR-185

- **Kỳ vọng:** Vẽ vách mới chia một phòng thì hiện “Phòng "…" có vách mới — mở màn Phòng để tách.”
- **Basis:** UI_PROMISE · **Confidence:** MEDIUM · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:4342`
- **Rationale:** Nếu không nhắc, diện tích phòng cũ vẫn tính gộp sai.
- **Sign-off:** PENDING

### BR-186

- **Kỳ vọng:** Khi thư viện nội thất hoặc phong cách AI không tải được, hay mẫu đã lưu hết hạn/không còn quyền xem, cảnh vẫn mở với hình thay thế và có câu báo rõ (vd. “Một số mẫu nội thất đã lưu không còn trong thư viện hoặc bạn không có quyền xem, đang hiện hình thay thế.”), kể cả với người chỉ xem.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** LOW
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:4359`, `inputs/ui-strings.jsonl:4360`, `inputs/ui-strings.jsonl:4410`, `inputs/ui-strings.jsonl:4352`, `commit f89ca125 (AppFront)`
- **Rationale:** Hình thay thế không báo dễ bị hiểu là dữ liệu đã đổi.
- **Sign-off:** PENDING

### BR-187

- **Kỳ vọng:** Có bất đồng về việc trạng thái “ẩn tầng khỏi mô hình 3D” có còn sau khi tải lại trang hay không.
- **Basis:** UI_PROMISE · **Confidence:** MEDIUM · **Rủi ro nếu sai:** MEDIUM
- **Status:** CONFLICT
- **Source:** `inputs/ui-strings.jsonl:1952`, `commit 65b87c9f (AppFront)`
- **CONFLICT — phía A:** “Tầng đang ẩn khỏi mô hình 3D sẽ hiện lại sau khi tải lại trang.” (`inputs/ui-strings.jsonl:1952`)
- **CONFLICT — phía B:** Ẩn tầng trong 3D được lưu (hiddenIn3d) và đọc lại khi tải; lưu lỗi thì công tắc trở lại. (`commit 65b87c9f (AppFront)`)
- **Cùng điểm nghiệp vụ với:** BR-073 (duyệt chung)
- **Rationale:** Câu trên UI nói tầng ẩn sẽ hiện lại, commit nói trạng thái ẩn được lưu và đọc lại khi nạp.
- **Sign-off:** PENDING

## Luồng F — Quy chuẩn, xuất, phiên bản (51 mục)

### BR-188

- **Kỳ vọng:** Khi dự án chưa có mô hình (bản vẽ chưa xử lý xong), màn Quy chuẩn hiện “Chưa có mô hình để kiểm tra luật”, không hiện “Không có vi phạm”/“Luật đạt” hay tỷ lệ kiểu “23/23”, và không cho chạy kiểm tra; màn Xuất cũng không báo “Sẵn sàng xuất”.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:8895`, `inputs/ui-strings.jsonl:8896`, `inputs/ui-strings.jsonl:8878`, `inputs/git-log.txt:8289`, `inputs/git-log.txt:28499`, `inputs/dev-notes.jsonl:502`
- **Rationale:** Báo “đạt” trên dự án rỗng là báo thành công giả; commit đã sửa đúng lỗi này.
- **Sign-off:** PENDING

### BR-189

- **Kỳ vọng:** Bốn con số tổng ở màn Quy chuẩn cùng đếm theo LUẬT (mỗi luật chỉ tính một lần, xếp theo phát hiện nặng nhất của nó); “Luật đã kiểm” = “Luật đạt” + luật có gợi ý + luật cảnh báo + luật nghiêm trọng, và dòng “x/y luật đạt.” khớp các ô này.
- **Basis:** DEV_NOTE · **Confidence:** MEDIUM · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/dev-notes.jsonl:652`, `inputs/dev-notes.jsonl:653`, `inputs/git-log.txt:17865`, `inputs/ui-strings.jsonl:8884`, `inputs/ui-strings.jsonl:8930`, `INVARIANT: Cùng một số liệu thì phải khớp nhau giữa các màn hình.`
- **Rationale:** Trước đây ô “Tổng”/“Đạt” đếm khác đơn vị với ô vi phạm (BUG-460).
- **Sign-off:** PENDING

### BR-190

- **Kỳ vọng:** Số luật nghiêm trọng/cảnh báo/gợi ý ở khối “Kiểm tra trước khi xuất” (“Quy chuẩn: còn …”) bằng đúng các con số tương ứng ở màn Quy chuẩn cho cùng dự án tại cùng thời điểm; đơn vị đếm (luật hay phát hiện) đang có hai nguồn nói khác.
- **Basis:** INVARIANT · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** CONFLICT
- **Source:** `INVARIANT: Cùng một số liệu thì phải khớp nhau giữa các màn hình.`, `inputs/ui-strings.jsonl:6180`, `inputs/ui-strings.jsonl:6184`, `inputs/ui-strings.jsonl:8889`
- **CONFLICT — phía A:** Màn Xuất đếm theo LUẬT, mỗi luật theo mức nặng nhất, cùng đơn vị màn Quy chuẩn (“N luật nghiêm trọng, N cảnh báo, N gợi ý”). (`inputs/dev-notes.jsonl:234`, `inputs/ui-strings.jsonl:6180`, `inputs/ui-strings.jsonl:6181`, `inputs/ui-strings.jsonl:6182`)
- **CONFLICT — phía B:** Màn Xuất đếm theo PHÁT HIỆN/vi phạm: “Còn N phát hiện từ kiểm tra luật chưa xử lý.” hoặc “Còn {{count}} vi phạm chưa xử lý.” (`inputs/git-log.txt:17423`, `inputs/ui-strings.jsonl:2793`)
- **Rationale:** Người dùng quyết định xuất dựa vào con số này; lệch giữa hai màn là sai số liệu.
- **Sign-off:** PENDING

### BR-191

- **Kỳ vọng:** Sau “Kiểm tra lại”, thông báo “Đã kiểm tra lại: không có vi phạm.” hoặc “Đã kiểm tra lại: còn N vi phạm.” phản ánh đúng kết quả mới hiện trên báo cáo; nếu chạy lại hỏng thì hiện “Không chạy lại được lượt kiểm tra.” và không thay báo cáo bằng kết quả rỗng.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:8948`, `inputs/ui-strings.jsonl:8949`, `inputs/ui-strings.jsonl:8947`, `inputs/ui-strings.jsonl:8898`, `INVARIANT: Thông báo thành công thì kết quả nghiệp vụ phải thực sự xảy ra và quan sát được.`
- **Rationale:** Thông báo kết quả phải khớp danh sách đang hiện.
- **Sign-off:** PENDING

### BR-192

- **Kỳ vọng:** Khi áp một cách sửa trong tấm chi tiết và hệ thống báo “Đã sửa xong; luật … chạy lại và không còn báo lỗi trên đối tượng này.”, lần “Kiểm tra lại” kế tiếp cũng không còn báo luật đó trên đối tượng đó (cùng cấu hình bộ luật của dự án), và mục chuyển vào nhóm “Đã xử lý”.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:9106`, `inputs/ui-strings.jsonl:9107`, `inputs/ui-strings.jsonl:8915`, `inputs/git-log.txt:11752`, `INVARIANT: Thông báo thành công thì kết quả nghiệp vụ phải thực sự xảy ra và quan sát được.`
- **Rationale:** Commit ghi nhận tấm chi tiết từng dùng bộ luật mặc định nên “Đã sửa xong” có thể trái với lần chạy sau.
- **Sign-off:** PENDING

### BR-193

- **Kỳ vọng:** Cách sửa áp từ tấm vi phạm (vd. xoá đồ đạc, đặt tên phòng) hoàn tác được trong tám giây; bấm hoàn tác thì đối tượng trở lại như cũ, báo cáo được làm mới và mục không còn nằm ở “Đã xử lý”.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:9109`, `inputs/ui-strings.jsonl:9111`, `inputs/git-log.txt:11770`, `inputs/git-log.txt:11120`, `inputs/dev-notes.jsonl:668`
- **Rationale:** Màn hứa hoàn tác; nếu báo cáo không làm mới thì người dùng tưởng lỗi đã sửa.
- **Sign-off:** PENDING

### BR-194

- **Kỳ vọng:** Nhóm “Đã xử lý” chỉ chứa mục thật sự hết lỗi sau sửa: luật bị tắt ở cài đặt bộ luật không được liệt kê là “Đã xử lý”, và các mục đã xử lý không biến mất khi báo cáo chạy lại liên tiếp.
- **Basis:** GIT_INTENT · **Confidence:** MEDIUM · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/git-log.txt:11785`, `inputs/git-log.txt:11571`, `inputs/ui-strings.jsonl:8913`, `inputs/ui-strings.jsonl:8915`
- **Rationale:** Tắt luật không phải là sửa lỗi; đếm nhầm thành “đã xử lý” là báo thành công giả.
- **Sign-off:** PENDING

### BR-195

- **Kỳ vọng:** Khi có tầng chưa xác nhận tỷ lệ, màn Quy chuẩn hiện “Có N tầng chưa có tỷ lệ: kết quả về diện tích, độ dài, lưu thông là tạm.” và nhóm luật liên quan ghi “Tạm, chờ tỷ lệ”.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:8941`, `inputs/ui-strings.jsonl:8914`
- **Rationale:** Kết quả đo dựa trên tỷ lệ tạm không được trình bày như số đo tin cậy.
- **Sign-off:** PENDING

### BR-196

- **Kỳ vọng:** Mỗi vi phạm trong báo cáo có dòng “Cách sửa:” và mô tả nêu mã đối tượng hiển thị (không dùng mã nội bộ), tầng, mức độ; thẻ vi phạm nói rõ là CHƯA đạt (tên luật là câu khẳng định như “Phòng đủ diện tích cho công năng”).
- **Basis:** GIT_INTENT · **Confidence:** MEDIUM · **Rủi ro nếu sai:** LOW
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:8907`, `inputs/ui-strings.jsonl:8908`, `inputs/ui-strings.jsonl:8910`, `inputs/ui-strings.jsonl:8911`, `inputs/git-log.txt:5799`, `inputs/git-log.txt:11603`, `inputs/dev-notes.jsonl:564`
- **Rationale:** Người sửa cần biết chính xác đối tượng nào và làm gì.
- **Sign-off:** PENDING

### BR-197

- **Kỳ vọng:** Vi phạm không có cách sửa tự động thì tấm chi tiết ghi “Chưa có cách sửa tự động nào cho vi phạm này…” thay vì hiện nút sửa không làm gì; khi chưa mở bản vẽ nào thì báo “Chưa mở bản vẽ nào nên không áp được cách sửa.”
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** LOW
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:9044`, `inputs/ui-strings.jsonl:9080`
- **Rationale:** Tránh nút giả và hiểu nhầm là đã sửa.
- **Sign-off:** PENDING

### BR-198

- **Kỳ vọng:** Nút “Sửa”/“Sửa ở lớp” của một vi phạm mở đúng lớp duyệt của tầng chứa đối tượng gây lỗi, với đối tượng đó được chọn, không nạp lại cả trang.
- **Basis:** GIT_INTENT · **Confidence:** MEDIUM · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/git-log.txt:5462`, `inputs/git-log.txt:10125`, `inputs/git-log.txt:28499`, `inputs/ui-strings.jsonl:9047`
- **Rationale:** Dẫn sai chỗ khiến người dùng sửa nhầm đối tượng.
- **Sign-off:** PENDING

### BR-199

- **Kỳ vọng:** Sang Xuất khi còn luật nghiêm trọng thì phải qua hộp “Sang Xuất khi còn lỗi nghiêm trọng?”; nếu đã chọn “Vẫn sang Xuất” thì màn Xuất không hỏi lại lần nữa trong lượt đó.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:8903`, `inputs/ui-strings.jsonl:8904`, `inputs/ui-strings.jsonl:8906`, `inputs/git-log.txt:5833`, `inputs/git-log.txt:5730`
- **Rationale:** Hứa “Vẫn xuất được, nhưng hồ sơ sẽ còn các lỗi này”; hỏi hai lần là lỗi đã được sửa.
- **Sign-off:** PENDING

### BR-200

- **Kỳ vọng:** Thay đổi bộ luật (bật/tắt, mức độ, ngưỡng, bộ luật sẵn) được lưu cho dự án: tải lại trang hoặc đăng nhập lại vẫn thấy đúng cấu hình đã lưu, và lần kiểm tra kế tiếp áp cấu hình đó.
- **Basis:** INVARIANT · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `INVARIANT: Dữ liệu đã lưu vẫn còn sau khi tải lại trang hoặc đăng nhập lại.`, `inputs/docs/AppBack/docs/contracts/openapi.descriptions.md:381`, `inputs/docs/AppBack/docs/contracts/openapi.descriptions.md:385`, `inputs/ui-strings.jsonl:9013`
- **Rationale:** Bộ luật quyết định kết quả kiểm tra; mất cấu hình làm sai báo cáo.
- **Sign-off:** PENDING

### BR-201

- **Kỳ vọng:** Cấu hình bộ luật của dự án này không bao giờ bị ghi sang dự án khác khi người dùng chuyển dự án giữa chừng.
- **Basis:** DEV_NOTE · **Confidence:** MEDIUM · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/dev-notes.jsonl:661`, `INVARIANT: Người dùng không xem/sửa được dữ liệu của người khác hay của vai trò khác.`
- **Rationale:** Ghi chú nêu đích danh rủi ro ghi cấu hình dự án A vào dự án B.
- **Sign-off:** PENDING

### BR-202

- **Kỳ vọng:** Nếu bộ luật vừa bị đổi ở nơi khác, lượt lưu của người dùng không ghi đè mà báo “Bộ luật vừa được đổi ở nơi khác nên thay đổi của bạn chưa được lưu. Tải lại để xem bản mới nhất.”; mọi trường hợp lưu hỏng đều nói rõ “chưa được lưu” (mất kết nối, ngưỡng ngoài khoảng, vai không còn quyền…) và không hiện trạng thái “Đã lưu”.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:9015`, `inputs/ui-strings.jsonl:9018`, `inputs/ui-strings.jsonl:9021`, `inputs/ui-strings.jsonl:9023`, `inputs/ui-strings.jsonl:9025`, `inputs/dev-notes.jsonl:657`, `inputs/git-log.txt:11849`
- **Rationale:** Ghi đè im lặng làm mất cấu hình của người khác; trạng thái lưu mâu thuẫn với câu lỗi là lỗi đã ghi (BUG-464).
- **Sign-off:** PENDING

### BR-203

- **Kỳ vọng:** “Tải lại” trong cài đặt bộ luật phải hỏi “Tải lại bộ luật?” (“Tải lại sẽ bỏ thay đổi chưa lưu…”) với “Để sau”/“Bỏ thay đổi và tải lại”; sau khi tải lại, các thông báo “Hoàn tác” của thay đổi đã bỏ không còn trên màn.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:8982`, `inputs/ui-strings.jsonl:8983`, `inputs/ui-strings.jsonl:8984`, `inputs/ui-strings.jsonl:8985`, `inputs/dev-notes.jsonl:654`, `inputs/git-log.txt:17809`
- **Rationale:** Hoàn tác một thay đổi đã bị bỏ có thể ghi lại dữ liệu cũ.
- **Sign-off:** PENDING

### BR-204

- **Kỳ vọng:** Áp bộ luật sẵn hiện “<Tên>: N luật đã đổi.” và hoàn tác được; bộ luật sẵn không làm đổi luật nào thì không hiện thông báo hoàn tác. “Khôi phục mặc định” đưa cấu hình về mặc định và báo “Đã trả bộ luật về mặc định.”; nhãn “Cấu hình đã khác mặc định.” biến mất sau đó.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:9036`, `inputs/ui-strings.jsonl:8981`, `inputs/ui-strings.jsonl:9038`, `inputs/ui-strings.jsonl:8970`, `inputs/ui-strings.jsonl:8971`, `inputs/git-log.txt:11849`
- **Rationale:** Hứa “hoàn tác được”; số luật đổi phải khớp thực tế.
- **Sign-off:** PENDING

### BR-205

- **Kỳ vọng:** Khi mọi luật đều tắt, màn cài đặt cảnh báo “Mọi luật đều đang tắt: lượt kiểm tra sẽ không soi gì nữa và mô hình báo sạch lỗi dù chưa được kiểm lần nào.” và tiêu đề ghi “Mọi luật đang tắt”.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:9026`, `inputs/ui-strings.jsonl:2745`, `inputs/ui-strings.jsonl:8956`
- **Rationale:** Báo cáo sạch khi không luật nào chạy là rủi ro bỏ sót lỗi.
- **Sign-off:** PENDING

### BR-206

- **Kỳ vọng:** Ô ngưỡng chỉ nhận giá trị trong khoảng cho phép và báo “<tên ngưỡng> nhận giá trị từ <thấp> đến <cao> <đơn vị>.” khi nhập ngoài khoảng; “Ngưỡng chung” chỉ đổi được con số, không bật/tắt hay đổi mức.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:9028`, `inputs/ui-strings.jsonl:2738`, `inputs/ui-strings.jsonl:9019`, `inputs/ui-strings.jsonl:2756`
- **Rationale:** Ngưỡng sai làm kết quả kiểm tra sai.
- **Sign-off:** PENDING

### BR-207

- **Kỳ vọng:** Mỗi luật trong cài đặt hiện số chỗ đang sai (“N chỗ đang sai”) hoặc “Chưa có dữ liệu để đánh giá”; khi tải cấu hình lỗi thì không giữ lại số cũ mà hiện “Không tải được cài đặt bộ luật” với “Thử lại”.
- **Basis:** UI_PROMISE · **Confidence:** MEDIUM · **Rủi ro nếu sai:** LOW
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:9029`, `inputs/ui-strings.jsonl:9024`, `inputs/ui-strings.jsonl:8963`, `inputs/ui-strings.jsonl:8965`, `inputs/git-log.txt:17798`
- **Rationale:** Số cũ cạnh câu lỗi gây hiểu nhầm.
- **Sign-off:** PENDING

### BR-208

- **Kỳ vọng:** Người không phải quản trị dự án không đổi được bộ luật (không có điều khiển bật/tắt, không lưu được); nếu vai bị hạ giữa chừng thì lượt lưu báo “Vai của bạn không còn quyền đổi bộ luật.”
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:9009`, `inputs/ui-strings.jsonl:9021`, `inputs/docs/AppBack/changes/B3-05.md:3`, `INVARIANT: Người dùng không xem/sửa được dữ liệu của người khác hay của vai trò khác.`
- **Rationale:** Đổi bộ luật thay đổi kết quả kiểm tra của cả dự án.
- **Sign-off:** PENDING

### BR-209

- **Kỳ vọng:** Ai được XEM màn cài đặt bộ luật đang có hai nguồn nói khác nhau.
- **Basis:** UI_PROMISE · **Confidence:** MEDIUM · **Rủi ro nếu sai:** MEDIUM
- **Status:** CONFLICT
- **Source:** `inputs/ui-strings.jsonl:8968`, `inputs/ui-strings.jsonl:9009`
- **CONFLICT — phía A:** “Không có quyền xem cài đặt bộ luật — Chỉ người có quyền quản trị dự án mới xem được mục này.” (`inputs/ui-strings.jsonl:8968`, `inputs/ui-strings.jsonl:8969`, `inputs/ui-strings.jsonl:2780`)
- **CONFLICT — phía B:** Người không phải quản trị vẫn xem được, ở chế độ chỉ đọc: “Chỉ quản trị viên đổi được bộ luật; bạn đang xem ở quyền chỉ đọc.” (`inputs/ui-strings.jsonl:9009`, `inputs/ui-strings.jsonl:9014`, `inputs/ui-strings.jsonl:2746`)
- **Rationale:** Quyết định này ảnh hưởng kiểm thử phân quyền.
- **Sign-off:** PENDING

### BR-210

- **Kỳ vọng:** Người xem có thấy báo cáo kiểm tra luật hay không đang có hai nguồn nói khác nhau; nếu thấy thì không có nút “Xác nhận đã xử lý” và các cách sửa.
- **Basis:** GIT_INTENT · **Confidence:** MEDIUM · **Rủi ro nếu sai:** MEDIUM
- **Status:** CONFLICT
- **Source:** `inputs/git-log.txt:11819`, `inputs/ui-strings.jsonl:2685`
- **CONFLICT — phía A:** Vai hiện tại có thể bị chặn xem: “Không có quyền xem báo cáo luật — Vai hiện tại không được xem kết quả kiểm tra luật không gian của dự án này.” (`inputs/ui-strings.jsonl:2684`, `inputs/ui-strings.jsonl:2685`)
- **CONFLICT — phía B:** Người xem thấy trạng thái báo cáo thật (bỏ trạng thái cấm-trước từng cho người xem một báo cáo sạch giả), chỉ không có quyền sửa. (`inputs/git-log.txt:11682`, `inputs/git-log.txt:11819`)
- **Rationale:** Commit ghi người xem từng thấy nút sửa rồi bị từ chối khi lưu.
- **Sign-off:** PENDING

### BR-211

- **Kỳ vọng:** Chỉ Quản trị và Kỹ sư của dự án xuất được; Người xem không xuất được định dạng nào và thấy “Không có quyền xuất bản vẽ” / “Chỉ quản trị viên và kỹ sư mới xuất được bản vẽ…”; nếu máy chủ từ chối thì hiện “Tài khoản này không có quyền xuất mô hình…”.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** CONFLICT
- **Source:** `inputs/ui-strings.jsonl:6100`, `inputs/ui-strings.jsonl:6173`, `inputs/ui-strings.jsonl:6198`, `inputs/ui-strings.jsonl:2799`, `inputs/git-log.txt:33874`, `inputs/git-log.txt:47523`
- **CONFLICT — phía A:** Chỉ quản trị viên và kỹ sư của dự án xuất được. (`inputs/ui-strings.jsonl:6173`, `inputs/ui-strings.jsonl:6198`, `inputs/ui-strings.jsonl:2799`)
- **CONFLICT — phía B:** “Chỉ chủ dự án hoặc thành viên được mời mới xuất được bản vẽ này.” (chuỗi trong tệp dữ liệu mẫu của màn Xuất) (`inputs/ui-strings.jsonl:6172`)
- **Rationale:** Quyền xuất được kiểm cả ở máy chủ.
- **Sign-off:** PENDING

### BR-212

- **Kỳ vọng:** Bấm “Xuất” một lần (kể cả bấm đúp) chỉ tạo đúng một tệp và một dòng trong “Tệp đã xuất”.
- **Basis:** GIT_INTENT · **Confidence:** MEDIUM · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/git-log.txt:11562`, `INVARIANT: Thao tác lặp (double submit, retry) không tạo bản ghi trùng hay trừ tiền lặp.`
- **Rationale:** Commit khoá nút Xuất chống bấm đúp cho mọi định dạng.
- **Sign-off:** PENDING

### BR-213

- **Kỳ vọng:** Khi báo “Đã xuất <tên tệp>”, tệp thực sự được tải về máy (thư mục tải xuống của trình duyệt) và hiện ngay trong bảng “Tệp đã xuất” với thời điểm và dung lượng thật; xuất hỏng thì hiện “Không xuất được tệp lần này.” và không thêm dòng.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:6093`, `inputs/ui-strings.jsonl:2798`, `inputs/ui-strings.jsonl:6220`, `inputs/ui-strings.jsonl:6224`, `inputs/git-log.txt:28499`, `INVARIANT: Thông báo thành công thì kết quả nghiệp vụ phải thực sự xảy ra và quan sát được.`
- **Rationale:** Commit B-V12-05 ghi lỗi bấm xuất mà không giao tệp.
- **Sign-off:** PENDING

### BR-214

- **Kỳ vọng:** Bảng “Tệp đã xuất” giữ 20 tệp gần nhất của dự án trên trình duyệt này sau khi tải lại trang; tệp từ lần mở trước ghi “Tệp cũ, xuất lại để tải về” và không có nút “Tải về lại”.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** LOW
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:6076`, `inputs/ui-strings.jsonl:6077`, `inputs/git-log.txt:5960`
- **Rationale:** Nói rõ giới hạn để người dùng không tưởng tệp cũ còn tải được.
- **Sign-off:** PENDING

### BR-215

- **Kỳ vọng:** Chọn .glb mà bỏ hết tầng thì nút Xuất bị khoá, hiện lý do “Chọn ít nhất một tầng để xuất mô hình 3D.” và không có dấu xanh “sẵn sàng”.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** LOW
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:6071`, `inputs/ui-strings.jsonl:6174`, `inputs/dev-notes.jsonl:231`, `inputs/git-log.txt:17786`
- **Rationale:** Không có tầng thì không có tệp để dựng.
- **Sign-off:** PENDING

### BR-216

- **Kỳ vọng:** Khối “Kiểm tra trước khi xuất” nói đúng việc còn dở theo từng tầng đã chọn: tầng chưa duyệt, tầng chỉ thiếu xác nhận tỷ lệ, tầng còn bước duyệt tầng, tầng chưa có bản vẽ (ô tích bị khoá); số việc không tăng lên khi người dùng duyệt thêm.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:6175`, `inputs/ui-strings.jsonl:6176`, `inputs/ui-strings.jsonl:6177`, `inputs/ui-strings.jsonl:6178`, `inputs/ui-strings.jsonl:6179`, `inputs/ui-strings.jsonl:6186`, `inputs/git-log.txt:5730`, `inputs/git-log.txt:6174`
- **Rationale:** Số việc còn lại là căn cứ quyết định xuất.
- **Sign-off:** PENDING

### BR-217

- **Kỳ vọng:** Tầng chưa xác nhận tỷ lệ thì: màn Xuất nhắc “Tỷ lệ chưa xác nhận - diện tích là số tạm.”; trong PDF chỉ diện tích phòng của đúng các tầng đó ghi “(tạm)” và dòng “Tổng diện tích” nêu tên các tầng tạm; tệp .json mang trạng thái tỷ lệ của từng tầng.
- **Basis:** GIT_INTENT · **Confidence:** MEDIUM · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:6189`, `inputs/ui-strings.jsonl:3905`, `inputs/ui-strings.jsonl:3907`, `inputs/ui-strings.jsonl:3912`, `inputs/git-log.txt:1862`, `inputs/git-log.txt:5845`
- **Rationale:** Số đo ước lượng rời ứng dụng mà không đánh dấu là sai số đo nguy hiểm.
- **Sign-off:** PENDING

### BR-218

- **Kỳ vọng:** Hồ sơ PDF có tiêu đề “Hồ sơ kiểm tra bản vẽ mặt bằng”, các mục Địa chỉ, Ngày lập, Người lập, Phiên bản dữ liệu, Tổng diện tích, Điểm chất lượng, Tổng vi phạm, bảng phòng và diện tích, bảng vi phạm (Mã luật, Mức độ, Đối tượng, Tầng, Mô tả, Đề xuất); không có vi phạm thì ghi “Không ghi nhận vi phạm nào.”
- **Basis:** UI_PROMISE · **Confidence:** MEDIUM · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:3902`, `inputs/ui-strings.jsonl:3908`, `inputs/ui-strings.jsonl:3909`, `inputs/ui-strings.jsonl:3910`, `inputs/ui-strings.jsonl:3911`, `inputs/ui-strings.jsonl:3912`, `inputs/ui-strings.jsonl:3913`, `inputs/ui-strings.jsonl:3914`, `inputs/ui-strings.jsonl:3938`, `inputs/ui-strings.jsonl:3943`, `inputs/ui-strings.jsonl:3904`
- **Rationale:** Nội dung hồ sơ in phải đủ để người duyệt dùng.
- **Sign-off:** PENDING

### BR-219

- **Kỳ vọng:** Tệp .glb tải về được đặt tên theo tên thật của tầng; mô tả định dạng nói rõ đây là bản rút gọn “không vật liệu, đồ nội thất là hộp”, cần bản đầy đủ thì “Mở editor để xuất bản đầy đủ”.
- **Basis:** UI_PROMISE · **Confidence:** MEDIUM · **Rủi ro nếu sai:** LOW
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:6208`, `inputs/ui-strings.jsonl:6212`, `inputs/ui-strings.jsonl:6118`, `inputs/git-log.txt:6253`
- **Rationale:** Người nhận tệp phải biết đây không phải mô hình đầy đủ.
- **Sign-off:** PENDING

### BR-220

- **Kỳ vọng:** Định dạng không dùng được ở màn này được nói rõ lý do (PDF: “Chưa xuất được PDF lúc này…”; ảnh: “Mở mô hình 3D để chụp ảnh…”; IFC/DXF: “dự án chưa có bộ xuất cho hai định dạng này”) thay vì cho bấm rồi hỏng.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** LOW
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:6115`, `inputs/ui-strings.jsonl:6116`, `inputs/ui-strings.jsonl:6154`, `inputs/ui-strings.jsonl:6149`, `inputs/git-log.txt:787`
- **Rationale:** Tránh báo thất bại muộn hoặc tệp rỗng.
- **Sign-off:** PENDING

### BR-221

- **Kỳ vọng:** Màn xem dữ liệu không gian hiện số tầng/tường/ô mở/phòng/đồ đạc/trục/kích thước/ghi chú khớp với nội dung tệp .json tải về và với số đối tượng ở các màn khác của cùng dự án.
- **Basis:** INVARIANT · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `INVARIANT: Cùng một số liệu thì phải khớp nhau giữa các màn hình.`, `inputs/ui-strings.jsonl:6319`, `inputs/ui-strings.jsonl:6320`, `inputs/ui-strings.jsonl:6321`, `inputs/ui-strings.jsonl:6322`, `inputs/ui-strings.jsonl:6323`, `inputs/git-log.txt:8289`
- **Rationale:** Commit đã thống nhất cách đếm đối tượng giữa màn Xử lý và Xuất.
- **Sign-off:** PENDING

### BR-222

- **Kỳ vọng:** Khi dữ liệu không gian rỗng, màn chỉ hiện “Chưa có dữ liệu không gian”, không đồng thời khoe “Tệp đúng cấu trúc”/“0 lỗi”; khi có lỗi thì ghi “N lỗi nghiêm trọng · N cảnh báo.”
- **Basis:** GIT_INTENT · **Confidence:** MEDIUM · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:6298`, `inputs/ui-strings.jsonl:6327`, `inputs/ui-strings.jsonl:6328`, `inputs/dev-notes.jsonl:239`, `inputs/git-log.txt:28499`
- **Rationale:** Báo hợp lệ trên dữ liệu rỗng là báo thành công giả.
- **Sign-off:** PENDING

### BR-223

- **Kỳ vọng:** Phần xem trước bị cắt thì ghi “Còn N dòng nữa. Bấm Tải xuống .json để lấy toàn bộ.” và tệp tải xuống chứa toàn bộ dữ liệu; tìm không khớp thì ghi “Không tìm thấy kết quả”; “Đã chép nhánh vào bộ nhớ tạm” chỉ hiện khi sao chép thật sự thành công.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:6280`, `inputs/ui-strings.jsonl:6281`, `inputs/ui-strings.jsonl:6334`, `inputs/ui-strings.jsonl:6335`, `inputs/dev-notes.jsonl:241`, `inputs/dev-notes.jsonl:242`
- **Rationale:** Hứa “lấy toàn bộ” và báo sao chép chỉ khi đã chép.
- **Sign-off:** PENDING

### BR-224

- **Kỳ vọng:** Người không có quyền xem dữ liệu không gian của dự án thấy “Bạn không có quyền xem dữ liệu không gian của dự án này…”, không thấy cây dữ liệu.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:6301`, `inputs/ui-strings.jsonl:6333`, `INVARIANT: Người dùng không xem/sửa được dữ liệu của người khác hay của vai trò khác.`
- **Rationale:** Bảo vệ dữ liệu dự án.
- **Sign-off:** PENDING

### BR-225

- **Kỳ vọng:** Phục hồi một phiên bản không xoá phiên bản nào: sau khi phục hồi, danh sách có thêm bản phục hồi ở đầu và trạng thái trước đó vẫn còn thành một phiên bản riêng; ngoại lệ duy nhất được báo trước là lịch sử hoàn tác (Ctrl+Z) của mọi tầng bị xoá.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:6538`, `inputs/ui-strings.jsonl:6539`, `inputs/ui-strings.jsonl:2928`, `inputs/ui-strings.jsonl:2938`, `inputs/git-log.txt:17659`, `INVARIANT: Thông báo thành công thì kết quả nghiệp vụ phải thực sự xảy ra và quan sát được.`
- **Rationale:** Lời hứa không mất dữ liệu khi phục hồi.
- **Sign-off:** PENDING

### BR-226

- **Kỳ vọng:** Nếu tầng đã được sửa sau phiên bản mới nhất (phần sửa chưa thành phiên bản), phục hồi có giữ lại phần sửa ấy hay không đang có hai nguồn nói khác nhau.
- **Basis:** UI_PROMISE · **Confidence:** MEDIUM · **Rủi ro nếu sai:** HIGH
- **Status:** CONFLICT
- **Source:** `inputs/ui-strings.jsonl:6503`, `inputs/ui-strings.jsonl:6538`
- **CONFLICT — phía A:** “Tầng đã sửa sau vN, phần sửa này chưa lưu thành phiên bản. Phục hồi về vN sẽ bỏ phần sửa ấy.” (`inputs/ui-strings.jsonl:6503`, `inputs/git-log.txt:7022`)
- **CONFLICT — phía B:** “Phục hồi không xoá phiên bản nào: trạng thái hiện tại được giữ lại thành một phiên bản riêng…” (`inputs/ui-strings.jsonl:6538`, `inputs/ui-strings.jsonl:2938`)
- **Rationale:** Rủi ro mất phần sửa tay của người dùng.
- **Sign-off:** PENDING

### BR-227

- **Kỳ vọng:** Phiên bản được tạo vào lúc nào đang có hai nguồn nói khác nhau.
- **Basis:** UI_PROMISE · **Confidence:** MEDIUM · **Rủi ro nếu sai:** HIGH
- **Status:** CONFLICT
- **Source:** `inputs/ui-strings.jsonl:6368`, `inputs/ui-strings.jsonl:6428`
- **CONFLICT — phía A:** “Phiên bản được lưu khi AI ghi kết quả và khi phục hồi một bản cũ.” Sửa tay không tạo phiên bản. (`inputs/ui-strings.jsonl:6368`, `inputs/ui-strings.jsonl:2955`, `inputs/git-log.txt:7022`)
- **CONFLICT — phía B:** “mỗi lần bạn sửa bản vẽ, hệ thống tự lưu thêm một phiên bản vào đây” (`inputs/ui-strings.jsonl:6428`, `inputs/ui-strings.jsonl:2890`)
- **Rationale:** Người dùng dựa vào lịch sử để quay lại; nếu sửa tay không tạo phiên bản mà màn hứa có thì sẽ mất đường lùi.
- **Sign-off:** PENDING

### BR-228

- **Kỳ vọng:** Phiên bản chỉ còn siêu dữ liệu thì không so sánh và không phục hồi được, kèm lý do; điều kiện để một bản bị rút còn siêu dữ liệu đang có hai nguồn nói khác nhau.
- **Basis:** UI_PROMISE · **Confidence:** MEDIUM · **Rủi ro nếu sai:** MEDIUM
- **Status:** CONFLICT
- **Source:** `inputs/ui-strings.jsonl:6474`, `inputs/ui-strings.jsonl:2892`, `inputs/ui-strings.jsonl:6525`
- **CONFLICT — phía A:** Theo số lượng: “Chỉ N phiên bản gần nhất còn giữ đủ nội dung; bản này chỉ còn siêu dữ liệu…” (`inputs/ui-strings.jsonl:6474`, `inputs/ui-strings.jsonl:2880`)
- **CONFLICT — phía B:** Theo tuổi: “Đã lưu quá 90 ngày, chỉ còn thông tin cơ bản.” (`inputs/ui-strings.jsonl:2951`, `inputs/ui-strings.jsonl:6447`)
- **Rationale:** Người dùng cần biết bản nào còn phục hồi được trước khi tin vào lịch sử.
- **Sign-off:** PENDING

### BR-229

- **Kỳ vọng:** Trước khi phục hồi, màn hiện tác động “So với hiện tại: thêm N, xoá N, sửa N đối tượng.”; nếu chưa so được thì ghi “Chưa xem trước thay đổi…”. Bản trùng hiện trạng thì báo “Phiên bản này trùng với hiện trạng”.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:6386`, `inputs/ui-strings.jsonl:6385`, `inputs/ui-strings.jsonl:6419`, `inputs/git-log.txt:10149`
- **Rationale:** Người dùng phải biết phục hồi sẽ thay đổi gì.
- **Sign-off:** PENDING

### BR-230

- **Kỳ vọng:** Sau “Đã phục hồi phiên bản … của …”, mô hình của tầng (tường, cửa, phòng, đồ đạc, cả trục và gốc toạ độ) đúng như phiên bản đã chọn ở mọi màn của tầng đó, kể cả sau khi tải lại trang.
- **Basis:** INVARIANT · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `INVARIANT: Thông báo thành công thì kết quả nghiệp vụ phải thực sự xảy ra và quan sát được.`, `INVARIANT: Dữ liệu đã lưu vẫn còn sau khi tải lại trang hoặc đăng nhập lại.`, `inputs/ui-strings.jsonl:6420`, `inputs/git-log.txt:47795`
- **Rationale:** Commit AppBack bổ sung trục và gốc toạ độ vào ảnh chụp và phục hồi.
- **Sign-off:** PENDING

### BR-231

- **Kỳ vọng:** Bấm phục hồi lại khi trạng thái chưa rõ (“Chưa rõ đã phục hồi chưa, bấm lại.”) không tạo thêm bản phục hồi trùng.
- **Basis:** DOC · **Confidence:** MEDIUM · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:6519`, `inputs/docs/AppBack/docs/contracts/openapi.descriptions.md:427`, `INVARIANT: Thao tác lặp (double submit, retry) không tạo bản ghi trùng hay trừ tiền lặp.`
- **Rationale:** Màn khuyên bấm lại nên lượt gửi lại phải an toàn.
- **Sign-off:** PENDING

### BR-232

- **Kỳ vọng:** Lượt phục hồi hoàn tác được trong khoảng thời gian màn nêu; hết hạn thì báo “Đã hết thời gian hoàn tác”, hoàn tác lần hai thì báo “Lượt phục hồi đã được hoàn tác”; thông báo “Hoàn tác” bấm được (không bị lớp khác che).
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:6420`, `inputs/ui-strings.jsonl:6479`, `inputs/ui-strings.jsonl:6480`, `inputs/ui-strings.jsonl:6482`, `inputs/ui-strings.jsonl:6418`, `inputs/dev-notes.jsonl:26`
- **Rationale:** Hoàn tác là lưới an toàn của thao tác phục hồi.
- **Sign-off:** PENDING

### BR-233

- **Kỳ vọng:** Nếu người khác sửa tầng sau lúc mình mở trang, lượt phục hồi không được ghi và báo “<tên> đã sửa tầng này sau lúc bạn mở trang, nên lượt phục hồi chưa được ghi. Tải lại để xem bản mới nhất.”; còn thay đổi chưa lưu của chính mình thì phải xác nhận “Bỏ thay đổi và tiếp tục” hoặc “Huỷ”.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:6476`, `inputs/ui-strings.jsonl:6477`, `inputs/ui-strings.jsonl:6540`, `inputs/ui-strings.jsonl:6541`, `inputs/ui-strings.jsonl:6542`
- **Rationale:** Ngăn ghi đè sửa đổi của người khác và mất thay đổi chưa lưu.
- **Sign-off:** PENDING

### BR-234

- **Kỳ vọng:** Dòng “Hiện tại” chỉ gắn cho phiên bản trùng đúng trạng thái đang có của tầng; nếu tầng đã sửa sau bản mới nhất thì không dòng nào là “Hiện tại” và bản mới nhất phục hồi được.
- **Basis:** GIT_INTENT · **Confidence:** MEDIUM · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/git-log.txt:7022`, `inputs/ui-strings.jsonl:6398`, `inputs/ui-strings.jsonl:6364`
- **Rationale:** Gắn nhầm “Hiện tại” khiến người dùng tưởng không cần phục hồi.
- **Sign-off:** PENDING

### BR-235

- **Kỳ vọng:** Gắn nhãn không tạo phiên bản mới; nhãn tối đa 60 ký tự, không nhận ký tự điều khiển/đảo chiều; để trống rồi bấm “Gắn nhãn” là gỡ nhãn (“Đã gỡ nhãn”); nhãn đã gắn vẫn còn sau khi tải lại.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** LOW
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:6393`, `inputs/ui-strings.jsonl:6531`, `inputs/ui-strings.jsonl:6532`, `inputs/ui-strings.jsonl:6422`, `inputs/ui-strings.jsonl:6423`, `inputs/docs/AppBack/docs/contracts/openapi.descriptions.md:423`, `INVARIANT: Dữ liệu đã lưu vẫn còn sau khi tải lại trang hoặc đăng nhập lại.`
- **Rationale:** Số phiên bản không được tăng chỉ vì gắn nhãn.
- **Sign-off:** PENDING

### BR-236

- **Kỳ vọng:** Người chỉ có quyền đọc lịch sử không thấy nút phục hồi (“Vai trò của bạn trên dự án này chỉ đọc được lịch sử, nên nút phục hồi không hiện”), không gắn được nhãn; người không có quyền xem lịch sử thấy “Không đủ quyền xem”.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:6537`, `inputs/ui-strings.jsonl:6530`, `inputs/ui-strings.jsonl:6520`, `inputs/ui-strings.jsonl:6369`, `inputs/ui-strings.jsonl:6370`, `INVARIANT: Người dùng không xem/sửa được dữ liệu của người khác hay của vai trò khác.`
- **Rationale:** Phục hồi thay toàn bộ lớp của tầng.
- **Sign-off:** PENDING

### BR-237

- **Kỳ vọng:** So sánh hai phiên bản: số “thêm/xoá/sửa” ở thẻ “Thay đổi” khớp với danh sách đối tượng bên dưới; hai bản giống nhau thì ghi “Không có khác biệt”; tab 3D nói rõ đang dựng bản nào (“Đây là phiên bản …” / “Đây là mô hình hiện tại chứ không phải …”).
- **Basis:** UI_PROMISE · **Confidence:** MEDIUM · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:6502`, `inputs/ui-strings.jsonl:6508`, `inputs/ui-strings.jsonl:6349`, `inputs/ui-strings.jsonl:6560`, `inputs/ui-strings.jsonl:6562`, `inputs/ui-strings.jsonl:6409`
- **Rationale:** Hiểu nhầm bản đang xem dẫn tới phục hồi sai bản.
- **Sign-off:** PENDING

### BR-238

- **Kỳ vọng:** Tầng chưa có phiên bản nào luôn hiện “<Tầng> chưa có phiên bản nào” ở mọi khổ màn hình; danh sách tải hỏng thì có nút “Thử lại”.
- **Basis:** UI_PROMISE · **Confidence:** MEDIUM · **Rủi ro nếu sai:** LOW
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:6425`, `inputs/dev-notes.jsonl:252`, `inputs/ui-strings.jsonl:6371`, `inputs/ui-strings.jsonl:6373`, `inputs/git-log.txt:17775`
- **Rationale:** Trạng thái rỗng không được bị nhầm thành lỗi hay bị ẩn.
- **Sign-off:** PENDING

## Luồng B — Lưu và cộng tác khi chỉnh sửa (10 mục)

### BR-239

- **Kỳ vọng:** Thanh bước của dự án luôn hiện sáu bước theo thứ tự "Tải bản vẽ" → "Xử lý" → "Duyệt tầng" → "Mô hình 3D" → "Quy chuẩn" → "Xuất", mỗi bước có trạng thái ("đã xong", "còn việc", "chưa xong", "đang mở"); khi chưa đi tiếp được thì nói lý do ("Tải bản vẽ lên để đi tiếp", "Đang xử lý bản vẽ: chờ xong rồi đi tiếp", "Xử lý gặp lỗi: xem chi tiết bên dưới trước khi đi tiếp").
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:5174`, `inputs/ui-strings.jsonl:5179`, `inputs/ui-strings.jsonl:5192`, `inputs/ui-strings.jsonl:5193`, `inputs/ui-strings.jsonl:5194`, `inputs/ui-strings.jsonl:5195`, `inputs/ui-strings.jsonl:145`, `inputs/ui-strings.jsonl:147`, `inputs/ui-strings.jsonl:148`
- **Rationale:** Trạng thái bước sai dẫn người dùng xuất hoặc kiểm tra quy chuẩn trên dữ liệu chưa duyệt.
- **Sign-off:** PENDING

### BR-240

- **Kỳ vọng:** Lớp cộng tác luôn cho biết ai đang xem (ít nhất chính bạn, hoặc "Chỉ mình bạn đang xem"); người có vai xem thấy "Bạn đang xem, không sửa được"; trạng thái kết nối hiện rõ ("Đang nối phiên cộng tác", "Đang đồng bộ chậm", "Mất kết nối — thay đổi sẽ đồng bộ khi có mạng lại"). Người chỉ xem được bình luận thấy "Bạn chỉ xem được bình luận, không viết được ở dự án này."
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:9188`, `inputs/ui-strings.jsonl:9194`, `inputs/ui-strings.jsonl:9195`, `inputs/ui-strings.jsonl:9196`, `inputs/ui-strings.jsonl:9197`, `inputs/ui-strings.jsonl:9199`, `inputs/ui-strings.jsonl:9214`, `commit 6f218280 (AppFront)`
- **Rationale:** Người xem phải biết vì sao không sửa được.
- **Sign-off:** PENDING

### BR-241

- **Kỳ vọng:** Khi hai người cùng sửa một chỗ, bảng "Xung đột: hai người cùng sửa một chỗ" hiện "Bản của tôi" và "Bản của họ" cho từng đối tượng/thuộc tính; chưa có giá trị nào được ghi cho tới khi người dùng chọn "Giữ bản của tôi", "Lấy bản của họ" hoặc "Nhập thủ công". "Hoãn lại" không ghi đè giá trị nào và xung đột vẫn còn để quay lại xử lý. Tóm tắt nêu số đối tượng bị người khác sửa ("N … bị sửa bởi người khác từ lúc bạn mở trang.").
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:9216`, `inputs/ui-strings.jsonl:9218`, `inputs/ui-strings.jsonl:9219`, `inputs/ui-strings.jsonl:9224`, `inputs/ui-strings.jsonl:9225`, `inputs/ui-strings.jsonl:4634`, `inputs/ui-strings.jsonl:4636`
- **Rationale:** Ghi đè âm thầm làm mất sửa đổi của người khác.
- **Sign-off:** PENDING

### BR-242

- **Kỳ vọng:** Đối tượng đang bị người khác giữ hiện "… đang giữ, từ …" và nút "Yêu cầu quyền chỉnh sửa"; người khác đang sửa đối tượng hiện nhãn "… đang chỉnh sửa".
- **Basis:** UI_PROMISE · **Confidence:** MEDIUM · **Rủi ro nếu sai:** MEDIUM
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:9235`, `inputs/ui-strings.jsonl:9238`, `inputs/ui-strings.jsonl:9237`, `inputs/ui-strings.jsonl:9239`
- **Rationale:** Hạ độ tin cậy vì commit nói chưa có nguồn dữ liệu hiện diện của người khác (xem câu hỏi mở).
- **Sign-off:** PENDING

### BR-243

- **Kỳ vọng:** Chỉ báo lưu chỉ được hiện "Đã lưu lúc HH:MM" khi thay đổi đã thực sự lên máy chủ; khi mất mạng phải hiện "Ngoại tuyến — sẽ lưu khi có mạng" / "Có thay đổi chờ đồng bộ" kèm số thay đổi đang chờ, không hiện "Đã lưu". Có mạng lại thì đồng bộ và báo "Đã đồng bộ xong."; phiên hết hạn thì giữ thay đổi trên máy và yêu cầu "Đăng nhập lại để lưu N thay đổi chờ đồng bộ."
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:622`, `inputs/ui-strings.jsonl:686`, `inputs/ui-strings.jsonl:683`, `inputs/ui-strings.jsonl:3494`, `inputs/ui-strings.jsonl:3497`, `inputs/ui-strings.jsonl:3498`, `inputs/ui-strings.jsonl:3499`, `commit 6cb9e427 (AppFront)`, `commit ea1041f8 (AppFront)`, `INVARIANT: Thông báo thành công thì kết quả nghiệp vụ phải thực sự xảy ra và quan sát được.`
- **Rationale:** "Đã lưu" giả là nguyên nhân mất dữ liệu khó phát hiện nhất.
- **Sign-off:** PENDING

### BR-244

- **Kỳ vọng:** Sửa xong rồi tải lại trang (F5) ngay trong khoảng một giây vẫn giữ được lần sửa cuối; rời trang khi còn thay đổi chưa gửi thì trình duyệt hỏi trước khi rời. Hàng đợi ngoại tuyến đầy thì cảnh báo "làm tiếp lúc này có thể mất thay đổi mới".
- **Basis:** GIT_INTENT · **Confidence:** MEDIUM · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `commit 8041b84d (AppFront)`, `inputs/ui-strings.jsonl:3500`, `INVARIANT: Dữ liệu đã lưu vẫn còn sau khi tải lại trang hoặc đăng nhập lại.`
- **Rationale:** Commit sửa đúng lỗi mất lần sửa cuối khi tải lại.
- **Sign-off:** PENDING

### BR-245

- **Kỳ vọng:** Lỗi lưu tạm thời (máy chủ lỗi, đứt kết nối) không khoá tầng và thay đổi được gửi lại; nhưng thời điểm gửi lại được mô tả khác nhau.
- **Basis:** GIT_INTENT · **Confidence:** MEDIUM · **Rủi ro nếu sai:** MEDIUM
- **Status:** CONFLICT
- **Source:** `commit 8d8065fb (AppFront)`, `inputs/ui-strings.jsonl:685`
- **CONFLICT — phía A:** "Lưu thất bại. Hệ thống sẽ thử lưu lại ở lần chỉnh sửa tới." (chỉ thử lại khi người dùng sửa tiếp). (`inputs/ui-strings.jsonl:685`)
- **CONFLICT — phía B:** Lỗi tạm thời được tự thử lại theo lịch 5/15/45 giây, không khoá tầng. (`commit 8d8065fb (AppFront)`)
- **Rationale:** Người dùng cần biết có phải sửa thêm thì mới lưu lại hay không.
- **Sign-off:** PENDING

### BR-246

- **Kỳ vọng:** Khi tầng vừa được sửa ở nơi khác (tab khác hoặc người khác): thay đổi của bạn không được ghi đè lên bản mới; màn báo "Tầng này vừa được sửa ở nơi khác nên thay đổi của bạn ở đây chưa lưu được. Tải lại để xem bản mới nhất; thay đổi chưa lưu sẽ bị bỏ." và hỏi xác nhận trước khi bỏ; tải lại xong báo "Đã tải lại bản mới nhất của tầng; các thay đổi chưa lưu đã bị bỏ." Tab cũ không có sửa dở thì tự hiện bản mới, kể cả các con số đếm trên màn.
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:3516`, `inputs/ui-strings.jsonl:1596`, `inputs/ui-strings.jsonl:1597`, `inputs/ui-strings.jsonl:626`, `inputs/ui-strings.jsonl:627`, `commit 2b9c614a (AppFront)`, `INVARIANT: Cùng một số liệu thì phải khớp nhau giữa các màn hình.`
- **Rationale:** Hai bản cùng tầng là nguồn mất dữ liệu và số đếm lệch giữa các tab.
- **Sign-off:** PENDING

### BR-247

- **Kỳ vọng:** Lưu tầng bị từ chối thì nói lý do cụ thể và việc cần làm: mất quyền ("Bạn không còn quyền sửa tầng này."), hỏng liên kết hình học ("Tầng này có N chỗ hỏng liên kết hình học nên chưa lưu được."), tỷ lệ vừa đổi ("Tỷ lệ tầng này vừa đổi trong lúc bạn sửa. Tải lại để sửa trên số đo mới."), máy chủ không nhận một trường — không báo "Đã lưu".
- **Basis:** UI_PROMISE · **Confidence:** HIGH · **Rủi ro nếu sai:** HIGH
- **Status:** INFERRED
- **Source:** `inputs/ui-strings.jsonl:3514`, `inputs/ui-strings.jsonl:3515`, `inputs/ui-strings.jsonl:3518`, `inputs/ui-strings.jsonl:3519`, `inputs/ui-strings.jsonl:3520`, `INVARIANT: Người dùng không xem/sửa được dữ liệu của người khác hay của vai trò khác.`
- **Rationale:** Lưu thất bại âm thầm làm mất công duyệt.
- **Sign-off:** PENDING

### BR-248

- **Kỳ vọng:** Phòng chưa đặt tên có chặn việc lưu tầng hay không — các nguồn nói khác nhau.
- **Basis:** UI_PROMISE · **Confidence:** MEDIUM · **Rủi ro nếu sai:** HIGH
- **Status:** CONFLICT
- **Source:** `inputs/ui-strings.jsonl:3517`, `commit 2c86b692 (AppFront)`
- **CONFLICT — phía A:** "Có phòng chưa đặt tên nên chưa lưu được tầng này. Đặt tên cho phòng đó rồi lưu lại." (`inputs/ui-strings.jsonl:3517`, `inputs/ui-strings.jsonl:691`)
- **CONFLICT — phía B:** Phòng chưa đặt tên không còn chặn việc lưu tầng; chỉ còn ghi chú không chặn nhắc đặt tên phòng. (`commit 2c86b692 (AppFront)`, `inputs/ui-strings.jsonl:2452`)
- **Cùng điểm nghiệp vụ với:** BR-085 (duyệt chung)
- **Rationale:** Nếu chặn mà không nói, cả tầng không được lưu.
- **Sign-off:** PENDING
