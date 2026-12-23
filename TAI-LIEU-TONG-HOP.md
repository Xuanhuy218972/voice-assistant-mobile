# Tài liệu tổng hợp — Trợ lý giọng nói local điều khiển máy tính

> Tổng hợp ngày 23/12/2026 từ nghiên cứu chọn mô hình, báo cáo triển khai mốc 1–5, báo cáo vòng training liên tục vòng A–G và trạng thái kiểm tra lúc 11:36 cùng ngày. Vòng training vẫn đang chạy khi tài liệu này được viết; số liệu training tính tới báo cáo vòng G kết thúc khoảng 11:20, cộng trạng thái health đọc lúc 11:36. Số đo sau thời điểm đó có thể thay đổi.
>
> Quy ước bằng chứng trong tài liệu:
>
> - **Đã kiểm chứng thật**: đã chạy trên máy đích hoặc điện thoại thật và có kết quả quan sát được.
> - **Ước lượng / công bố bên ngoài**: số từ nghiên cứu, nhà cung cấp mô hình hoặc suy luận trước khi đo; không coi là kết quả trên máy này.
> - **Chưa kết luận**: chưa có phép đo đủ điều kiện, đặc biệt là giọng thật ngoài các câu đã thử.

## Tóm tắt nửa trang — đọc phần này trước

**Muse là gì trong dự án này:** Muse là trợ lý AI của Xuân Huy, đóng vai điều phối, nghiên cứu, kiểm chứng và viết tài liệu. Muse không phải mô hình chạy thường trú trên máy bàn; trợ lý local trên Ubuntu mới là hệ thống nghe lệnh, lập kế hoạch và thực thi hằng ngày.

| Trạng thái | Nội dung |
|---|---|
| **Đã chạy thật** | Trên máy bàn Ubuntu: nghe tiếng Việt bằng Gipformer, planner Qwen3-8B, điều khiển Chrome và một số ứng dụng desktop, chụp màn hình, xác nhận việc nguy hiểm, nút dừng, nhắc việc, ghi chú, tính toán, nghiên cứu web có trích xuất và tóm tắt. Điện thoại thật đã ra lệnh thành công vài câu, gồm tìm nhạc và mở Chrome. |
| **Dữ liệu mẫu** | Ba laptop trong ứng dụng mobile đa máy vẫn là trạng thái mẫu, chưa cài tác nhân. Máy bàn trong ứng dụng đã nối và kiểm chứng với bộ não thật tối 23/12/2026 qua ghép nối mã ngắn hạn một lần; còn thiếu kiểm chứng bằng giọng thật của Xuân Huy trên điện thoại. |
| **Chưa làm** | Tác nhân tay chân trên MacBook, laptop Windows và laptop Ubuntu; token xác thực riêng cho trang điều khiển; đo giọng thật có hệ thống; thông báo đẩy bảo đảm khi điện thoại khóa; từ khóa đánh thức luôn nghe; mô hình nhìn màn hình thường trú. |
| **Việc tiếp theo** | Chốt ba việc thật muốn nằm ra lệnh — đề xuất xem/nghe video, đọc chính tả và theo dõi dự án — ghi âm 30–50 câu cho ba việc đó, một nửa để sửa và một nửa giữ riêng chỉ để chấm. Thêm token xác thực trước khi cho chạy test hoặc code thật. Sau đó nhập địa chỉ và token thật để kiểm chứng ứng dụng mobile với bộ não thật, rồi làm tác nhân Windows sớm vì Restaurant OS và C2C nằm trên Windows. |

**Cách đọc các điểm 100% trong tài liệu:** đó là điểm hồi quy sau khi đã sửa lỗi dựa trên chính bộ câu rồi chạy lại đúng bộ đó. Chúng chứng minh lỗi cũ không quay lại trong cùng điều kiện, **không phải độ chính xác thật với câu mới hoặc giọng thật**. Số lần chạy đầu trước sửa gần thực tế hơn và được đưa lên trước ở các mục liên quan.

## Mục lục

1. [Mục tiêu và nguyên tắc](#1-mục-tiêu-và-nguyên-tắc)
2. [Máy đích và đợt dọn máy](#2-máy-đích-và-đợt-dọn-máy)
3. [Nghiên cứu chọn mô hình](#3-nghiên-cứu-chọn-mô-hình)
4. [Kiến trúc hệ thống](#4-kiến-trúc-hệ-thống)
5. [Triển khai từng mốc và vòng training liên tục](#5-triển-khai-từng-mốc-và-vòng-training-liên-tục)
6. [Ứng dụng mobile đa máy và kho GitHub](#6-ứng-dụng-mobile-đa-máy-và-kho-github)
7. [Hiểu ngữ cảnh, cá nhân hóa và quyền riêng tư](#7-hiểu-ngữ-cảnh-cá-nhân-hóa-và-quyền-riêng-tư)
8. [Độ trễ từng khâu](#8-độ-trễ-từng-khâu)
9. [Ý tưởng tối ưu vận hành và công nghệ cốt lõi](#9-ý-tưởng-tối-ưu-vận-hành-và-công-nghệ-cốt-lõi)
10. [Giới hạn, rủi ro và việc tiếp theo](#10-giới-hạn-rủi-ro-và-việc-tiếp-theo)
11. [Cách chạy lại kiểm thử và nơi chứa báo cáo](#11-cách-chạy-lại-kiểm-thử-và-nơi-chứa-báo-cáo)

---

## 1. Mục tiêu và nguyên tắc

### 1.1. Bài toán

Xuân Huy muốn tự xây một trợ lý chạy trên máy của mình để **nằm cầm điện thoại, nói lệnh bằng tiếng Việt và để máy tính làm việc**, thay vì phải ngồi gõ dòng lệnh. Động lực ban đầu là sinh viên không muốn tốn chi phí token cho mỗi lệnh, đồng thời muốn dữ liệu và quyền điều khiển ở lại trong hệ máy cá nhân.

Mục tiêu dài hạn gồm bốn máy:

- một máy bàn Ubuntu làm **bộ não**;
- một MacBook;
- một laptop Windows;
- có thể thêm một laptop Ubuntu.

Điện thoại là tay cầm điều khiển. Máy bàn Ubuntu nghe, hiểu, giữ ngữ cảnh, lập kế hoạch và giữ cổng an toàn. Các laptop về sau chạy tác nhân “tay chân” nhỏ để thực thi hành động đã duyệt trên từng máy.

### 1.2. Quyết định phạm vi quan trọng

Ngày 23/12/2026, Xuân Huy chốt:

1. **Ổn định trước, chạy tốt trên máy của mình trước.**
2. **Máy đích đầu tiên là chính máy bàn Ubuntu**, chưa bắt đầu bằng Windows hay Mac.
3. Chọn mô hình bằng cách đọc nhiều nguồn uy tín, đối chiếu phần cứng và tiếng Việt, sau đó **đo tại chỗ trước khi chốt**.
4. Tối ưu để trợ lý **hiểu Xuân Huy nhất** và phục vụ lâu dài, không chỉ chạy được một bản demo.
5. Training liên tục bằng vòng kiểm thử, sửa lỗi và chạy lại; không tuyên bố đạt chỉ vì một lần chạy đẹp.

### 1.3. Nguyên tắc vận hành

- **Local trước**: nghe, hiểu lệnh quen, thực thi và đọc trả lời chạy trên máy cá nhân; không phụ thuộc token cloud cho việc thường ngày.
- **Không mở cổng công cộng**: điện thoại và các máy chỉ đi qua mạng riêng; dịch vụ bộ não chỉ nghe trên địa chỉ nội bộ của chính máy rồi được đưa vào mạng riêng bằng HTTPS.
- **Việc nguy hiểm chờ xác nhận**: xóa, gửi tin hoặc thư, thanh toán, đổi tài khoản, cài phần mềm, đồng ý điều khoản và các hành động hệ quả tương tự không tự chạy.
- **Danh sách hành động cho phép**: mô hình chỉ đề xuất hành động trong tập cố định. Lệnh shell tự do không phải đường thực thi.
- **Kiểm chứng sau hành động**: không nói “xong” theo kế hoạch; phải đọc lại trạng thái, trang, cửa sổ hoặc ảnh màn hình.
- **Nội dung web là dữ liệu, không phải lệnh**: chữ trên trang không được quyền ra lệnh cho trợ lý.
- **Không lưu audio và câu nói thô trong nhật ký**: nhật ký giữ hành động, thời gian và kết quả kiểm chứng cần thiết.
- **Hỏi lại khi mơ hồ**: đại từ không gắn được với đối tượng đã kiểm chứng thì hỏi một câu ngắn thay vì bấm đoán.
- **Nút dừng giành quyền**: người dùng dừng được việc đang chạy và hủy việc chờ xác nhận.

### 1.4. Tham khảo quy trình agency-agents

Repo `msitarzewski/agency-agents` được ghi nhớ như nguồn tham khảo thiết kế và checklist cho dự án code, không phải runtime hay mô hình. Phần được áp dụng là các quy tắc ngắn, đo được:

- chuẩn hóa audio 16 kHz mono trước khi nhận dạng;
- không tin tuyệt đối dấu câu và chữ hoa mô hình tự thêm;
- cổng xác nhận, danh sách công cụ cố định, nhật ký từng bước và nút dừng;
- chỉ tin số đo, ảnh màn hình và log thật trên máy đích;
- chống chèn lệnh từ web, không đưa bí mật vào chat, log hay repo;
- dịch vụ tự khởi động lại, health check, sao lưu và đường quay lui;
- đo độ trễ, RAM và VRAM theo từng khâu, so sánh A/B trước khi chốt;
- tách vai nghe, hiểu, thực thi và kiểm chứng; ép schema đầu ra.

Không cài toàn bộ đội ngũ agent và không nhét hồ sơ vai trò dài vào mô hình local nhỏ, vì sẽ ăn ngữ cảnh, làm chậm và tăng nguy cơ vỡ JSON hoặc tiếng Việt.

---

## 2. Máy đích và đợt dọn máy

### 2.1. Cấu hình máy bàn Ubuntu

| Hạng mục | Cấu hình đã kiểm chứng |
|---|---|
| CPU | Intel Core i5-12400F, 12 luồng |
| RAM | 15 GiB |
| GPU | NVIDIA GeForce GTX 1650, 4 GB VRAM |
| Đĩa hệ thống | 117 GB |
| Phiên đồ họa | Ubuntu, X11 |
| Trình duyệt | Google Chrome là trình duyệt duy nhất sau đợt dọn |
| Công cụ nền còn giữ | Docker engine, Node.js, Python, Git, Ollama, SSH, mạng riêng |

Cấu hình này phù hợp với mô hình ngôn ngữ 8B lượng tử hóa chạy lai CPU/GPU và mô hình nghe tiếng Việt nhỏ trên CPU. Nó không thoải mái cho mô hình thị giác 7B thường trú cùng lúc với planner, trình duyệt và màn hình desktop trong 4 GB VRAM.

### 2.2. Đợt dọn như reset máy mới

Trước khi dựng trợ lý, máy được dọn mạnh để dành chỗ cho AI:

- xóa dự án và dữ liệu không liên quan trong thư mục người dùng;
- xóa Chromium và Firefox, giữ Chrome duy nhất;
- gỡ nhiều công cụ lập trình, ứng dụng văn phòng, cơ sở dữ liệu, máy chủ và kernel cũ;
- xóa container, image, volume và build cache Docker cũ, nhưng giữ Docker engine;
- xóa cache mô hình và cache trình duyệt lớn, giữ hồ sơ Chrome cần thiết;
- giữ hệ điều hành, driver đồ họa, SSH, mạng riêng, Node.js, Python, Git và Ollama.

Kết quả đã kiểm chứng:

| Chỉ số | Trước dọn | Sau dọn |
|---|---:|---:|
| Đĩa trống | 45 GB | 75 GB trên tổng 117 GB |
| RAM khả dụng | khoảng 11–12 GiB | khoảng 13 GiB |
| Thư mục nhà | nhiều dự án và công cụ cũ | khoảng 1,2 GB, chủ yếu hồ sơ Chrome |
| Trình duyệt | Chrome, Chromium, Firefox | chỉ Chrome |

Sau khi tải mô hình và dựng dịch vụ ở mốc 1–2, đĩa trống còn 63 GB và RAM khả dụng khoảng 11 GiB khi dịch vụ, planner và Chrome đang chạy. Đây là số đo tại thời điểm báo cáo, không phải cam kết cố định.

### 2.3. Chế độ luôn sẵn sàng và đánh đổi an ninh

Máy bàn được cấu hình để phục vụ training dài và nhận lệnh khi người dùng nằm ở xa máy. Chi tiết cấu hình nguồn và khóa màn hình không ghi trong tài liệu công khai này. Đánh đổi phải quản lý là điện năng, an ninh vật lý và nguy cơ thiết bị khác trong cùng mạng riêng truy cập trang điều khiển; vì vậy token xác thực riêng cho trang điều khiển là việc cần làm trước khi mở thêm khả năng chạy test hoặc code thật, không chỉ dựa vào mạng riêng.

### 2.4. Trạng thái lúc viết tài liệu

Lúc 11:36 ngày 23/12/2026, health check đọc được:

- dịch vụ trả lời OK;
- ASR sẵn sàng;
- planner đang là `qwen3:8b`;
- không bận tại thời điểm đọc;
- không có việc chờ xác nhận;
- không có nhắc việc đang chờ;
- hồ sơ hiểu người dùng đang bật và đã có 15 cụm sửa lỗi đã xác nhận.

Trình duyệt tại thời điểm đó chưa được mở lại sau lần khởi động dịch vụ gần nhất; đây là trạng thái bình thường vì trình duyệt được mở theo nhu cầu và đã được kiểm chứng tự mở lại ở vòng C.

---

## 3. Nghiên cứu chọn mô hình

> Phần bảng so mô hình trong mục này đóng vai phụ lục tra cứu; kết luận vận hành nằm ở tóm tắt đầu tài liệu và mục 5.

Nghiên cứu ban đầu đọc nhiều nguồn về ASR tiếng Việt, planner, mô hình nhìn màn hình, TTS, kiến trúc điều khiển máy và giấy phép. Sau đó lựa chọn được điều chỉnh theo nguyên tắc ổn định và đo tại chỗ.

### 3.1. Nghe tiếng Việt — ASR

| Ứng viên | Điểm mạnh | Điểm yếu / rủi ro | Kết luận |
|---|---|---|---|
| Gipformer1.5-68M INT8 ONNX | Nhỏ khoảng 70 MB, nhanh trên CPU, WER công bố tốt | Giấy phép gốc và bản phái sinh mâu thuẫn; yếu tên riêng tiếng Anh | Chọn làm chính sau đo tại chỗ |
| PhoWhisper-medium CT2 int8 | Tiếng Việt tốt, giấy phép BSD-3-Clause thoáng hơn, có dấu câu tự nhiên hơn | Nặng khoảng 1,53 GB, chậm và tốn RAM hơn nhiều | Giữ dự phòng |
| PhoWhisper-small | Nhẹ hơn medium | WER công bố kém hơn medium | Không chọn làm chính |
| PhoWhisper-large | Nhỉnh hơn medium rất ít trong benchmark công bố | Nặng gấp đôi medium | Không đáng |
| Whisper large-v3 gốc | Hệ sinh thái lớn, giấy phép MIT | Thua PhoWhisper-medium trên tiếng Việt trong số liệu đã đối chiếu | Không chọn |
| Parakeet tiếng Việt | Có hỗ trợ tiếng Việt và chuyển mã Anh | Đường chính thức đòi GPU mạnh hơn máy đích; bản cộng đồng chưa xác minh đủ | Không chọn |
| Canary | Mạnh ở một số ngôn ngữ | Không đáp ứng tiếng Việt theo nghiên cứu | Không chọn |
| Wav2Vec2 tiếng Việt | Có bản công khai | Chất lượng yếu rõ rệt trong số liệu đã xét | Không chọn |

Số WER công bố trong nghiên cứu là **benchmark hoặc tuyên bố bên ngoài**, không phải kết quả trên giọng Xuân Huy. Ví dụ Gipformer được công bố VIVOS 4,53 và FLEURS tiếng Việt 5,66 ở bản INT8; PhoWhisper-medium có các WER công bố 8,27, 4,97, 14,12 và 26,85 tùy tập dữ liệu. Các tập này không so trực tiếp được với nhau nếu điều kiện khác nhau.

**Cảnh báo giấy phép Gipformer:** tài liệu gốc ghi CC BY-NC 4.0, một số bản phái sinh ghi MIT. Dự án hiện coi đây là giấy phép phi thương mại cho tới khi đối chiếu đúng tệp giấy phép của revision đang dùng. Nếu thương mại hóa, cần đổi ASR hoặc làm rõ quyền sử dụng. PhoWhisper BSD-3-Clause là đường dự phòng thoáng hơn.

### 3.2. Hiểu và lập kế hoạch — planner

| Ứng viên | Nhận định nghiên cứu | Kết luận |
|---|---|---|
| Qwen3.5-9B Q4_K_M | Khoảng 6,6 GB, điểm công bố về đa ngữ và gọi công cụ cao | Nghiên cứu đề xuất đầu tiên, nhưng chưa chốt vì cần ổn định |
| Qwen3-8B Q4_K_M | Khoảng 5,2 GB, Apache 2.0, hệ sinh thái chín hơn | Chọn sau đo tại chỗ |
| Qwen2.5-3B Instruct | Nhanh, đã có sẵn trên máy | Dự phòng nhanh và ứng viên nháp |
| Qwen3-4B | Nhẹ và nhanh hơn 8B | Dự phòng tốc độ nếu cần |
| Sailor2-8B | Có thể tự nhiên tiếng Việt | Thiếu bằng chứng gọi công cụ |
| Vistral, SeaLLM | Chuyên khu vực nhưng cũ hơn | Không làm chính vì gọi công cụ yếu hơn |
| Llama 3.1, Phi-4-mini | Mạnh tổng quát | Hỗ trợ tiếng Việt chính thức không rõ hoặc không đủ |
| Planner 14B | Có thể hiểu sâu hơn | RAM và độ trễ không hợp máy đích |

Nghiên cứu ước lượng planner 8–9B sinh khoảng 5–12 token/giây tùy cấu hình và mỗi bước có thể mất 8–20 giây nếu ngữ cảnh dài. Đây là **ước lượng trước đo**. Số đo thật ở mốc 1 cho thấy Qwen3-8B khoảng 10 token/giây và trung bình 5,44 giây cho câu kiểm thử ngắn.

### 3.3. Nhìn màn hình và định vị phần tử

Ứng viên đã xét gồm GUI-Owl-1.5-2B, MAI-UI-2B, Qwen3-VL-2B, Holo2-4B, UI-TARS-1.5-7B, OpenCUA-7B, GUI-Owl-7B và Fara-7B.

Kết luận nghiên cứu:

- Mô hình GUI 7B không vừa thoải mái trong 4 GB VRAM khi cộng bộ chiếu hình ảnh, KV cache và desktop.
- GUI-Owl-1.5-2B và MAI-UI-2B là cỡ dự phòng khả thi, nhưng số OSWorld phần lớn là **tuyên bố nhà cung cấp** và khả năng hiểu chỉ dẫn tiếng Việt chưa được xác minh.
- Chưa nạp mô hình nhìn màn hình ở giai đoạn đầu. Đường chính là cây giao diện ARIA hoặc trợ năng, bấm theo vai trò và tên.
- Ảnh chụp đánh số phần tử là dự phòng; tọa độ điểm ảnh là lựa chọn cuối.

### 3.4. Đọc trả lời — TTS

| Ứng viên | Nhận định | Kết luận |
|---|---|---|
| VieNeu-TTS v3 Turbo | Tiếng Việt, ONNX CPU, giấy phép Apache 2.0 theo nghiên cứu | Ứng viên nâng cấp, cần ghim phiên bản và đo chất lượng |
| Piper `vi_VN-vais1000-medium` | Khoảng 61–63 MB, ổn định, deterministic | Chọn trước vì ổn định |
| XTTS-v2 gốc | Không có tiếng Việt | Không chọn |
| Edge TTS | Giọng cloud | Vi phạm yêu cầu local |

Piper đã chạy thật và tổng hợp câu ngắn trong 0,43 giây ở mốc 2. Giọng còn máy móc hơn mô hình TTS mới; đây là đánh đổi ổn định.

### 3.5. Bài học từ video điều khiển máy

Nghiên cứu video và demo của Anthropic, OpenAI, Google, Microsoft, UI-TARS, OSWorld, WebVoyager, SeeAct, Agent S, browser-use và Cua cho thấy:

- Demo hãng thường chọn việc, tăng tốc và cắt đoạn chờ; không suy ra khả năng làm việc dài trên máy thật.
- OSWorld gốc ghi người đạt 72,36%, mô hình tốt nhất lúc công bố 12,24%; hơn 75% ca hỏng được phân tích là bấm không chính xác. Đây là số benchmark bên ngoài, không phải điểm của trợ lý này.
- Mẫu tương tác đáng học là xem được bước đang làm, giành quyền được, dừng ở đăng nhập và thanh toán.
- Bảng bước rõ ràng giúp người dùng biết trợ lý đang làm gì.
- Nút thắt thường là định vị đúng phần tử, không chỉ lập kế hoạch.
- Ngữ cảnh hiệu quả là trạng thái ngắn, sạch, đã kiểm chứng, không phải toàn bộ lịch sử thô.

Năm kỹ thuật được áp dụng: ngữ cảnh ngắn đã kiểm chứng; thứ tự tay kiểm tra thật, cây giao diện, ảnh đánh số, tọa độ cuối cùng; một hành động rồi kiểm chứng; xử lý sự cố có giới hạn; danh sách bước, cổng xác nhận và nút dừng trên điện thoại.


---

## 4. Kiến trúc hệ thống

### 4.1. Sơ đồ tổng quát

```text
Điện thoại
  bấm giữ để nói / gõ lệnh / xem bước / xác nhận / dừng
        │ HTTPS trong mạng riêng
        ▼
Máy bàn Ubuntu — bộ não
  chuẩn hóa audio → ASR tiếng Việt → sửa tên riêng
  → ý định deterministic hoặc planner JSON
  → kiểm tra an toàn → thực thi → kiểm chứng → báo kết quả
        │
        ├── Chrome và ứng dụng trên chính Ubuntu
        ├── MacBook: tác nhân tay chân trong tương lai
        ├── Laptop Windows: tác nhân tay chân trong tương lai
        └── Laptop Ubuntu: tác nhân tay chân trong tương lai
```

Hiện tại vòng thật đã chạy trên chính máy bàn Ubuntu. Tác nhân cho ba laptop mới ở mức thiết kế trong ứng dụng mobile, chưa cài và chưa điều khiển thật.

### 4.2. Điện thoại

Trang điều khiển hiện tại có:

- nút bấm giữ để nói lớn;
- chuẩn hóa audio thành WAV 16 kHz mono ngay trên điện thoại;
- ô gõ lệnh dự phòng;
- chữ nghe được và câu đã sửa tên riêng;
- trạng thái kết nối;
- mục tiêu, trạng thái và danh sách bước;
- ảnh màn hình sau hành động;
- xác nhận hoặc hủy việc nguy hiểm;
- nút dừng;
- tùy chọn đọc trả lời bằng giọng nói;
- banner và danh sách nhắc việc khi trang đang mở.

Micro trình duyệt cần ngữ cảnh bảo mật HTTPS. Vì vậy trang được đưa vào mạng riêng bằng HTTPS, không mở ra internet công cộng.

### 4.3. Bộ não Ubuntu

Thành phần đã chạy thật:

- dịch vụ Node nghe trên địa chỉ loopback của máy bàn;
- tiến trình ASR Python thường trú, tự khởi động lại khi chết;
- Gipformer1.5-68M INT8 qua sherpa-onnx;
- lớp sửa tên riêng sau ASR;
- lớp ý định deterministic cho lệnh quen và rõ ràng;
- Qwen3-8B qua Ollama cho câu lạ, ép JSON schema, tắt chế độ nghĩ dài;
- ngữ cảnh ngắn trong RAM;
- cổng xác nhận và danh sách hành động cho phép;
- Playwright Core điều khiển Chrome hệ thống, không tải Chromium riêng;
- điều khiển một số ứng dụng desktop và cửa sổ X11;
- Piper đọc trả lời tiếng Việt;
- systemd user service tự khởi động lại khi lỗi;
- health check và nhật ký JSON lines không chứa audio hay câu nói thô.

### 4.4. Thứ tự thực thi một việc

1. Kiểm tra thật bằng công cụ xác định nếu có thể, ví dụ ứng dụng đã cài chưa.
2. Dùng API, tệp hoặc lệnh cố định trong danh sách cho phép.
3. Bấm hoặc gõ theo cây giao diện ARIA, vai trò và tên phần tử.
4. Dùng ảnh chụp đánh số phần tử khi cây giao diện thiếu.
5. Tọa độ điểm ảnh chỉ là lựa chọn cuối và phải chụp lại kiểm chứng.

Sau mỗi hành động, trợ lý đọc lại URL, tiêu đề, trạng thái cửa sổ, nội dung kết quả hoặc ảnh màn hình. Nếu trạng thái không khớp kỳ vọng, nó báo lỗi hoặc hỏi lại thay vì tuyên bố thành công giả.

### 4.5. Cổng an toàn

Các lớp an toàn đã triển khai và kiểm thử:

- tập hành động đóng, planner không tự phát minh công cụ;
- việc nguy hiểm dừng chờ xác nhận;
- xác nhận hết hạn sau 2 phút;
- lệnh mới thay thế xác nhận cũ và giao diện báo rõ;
- shell chỉ chạy argv cố định an toàn, không qua shell tự do;
- lệnh ngoài danh sách bị chặn kể cả khi người dùng đã bấm duyệt;
- không gõ vào ô mật khẩu;
- không tự bấm nút xóa, gửi tiền, thanh toán, chấp nhận tất cả hoặc đăng nhập;
- chặn mở địa chỉ loopback, IP riêng, địa chỉ mạng riêng và chuyển hướng tới mạng riêng, trừ trang kiểm thử local của chính trợ lý;
- kiểm tra địa chỉ đích trước khi mở trang để giảm nguy cơ mở nhầm địa chỉ không công khai;
- nội dung trang được gắn nhãn cảnh báo khi giống đoạn chèn lệnh;
- planner chọn hành động không nhận nội dung web thô để quyết định bấm, gõ hay chạy lệnh, chỉ nhận trạng thái rút gọn; ngoại lệ có kiểm soát là bước tóm tắt nghiên cứu ở vòng E, nơi planner viết tóm tắt từ ba đoạn trích đã giới hạn độ dài và kèm nguồn, đầu ra chỉ là văn bản, không được biến thành hành động, và số liệu trong tóm tắt được kiểm tra đối chiếu đoạn trích;
- tệp ghi chú và liệt kê tệp mặc định chỉ trong thư mục dự án;
- việc ngoài thư mục dự án qua cổng xác nhận;
- nút dừng hủy việc đang chạy và việc chờ xác nhận;
- hiện trang điều khiển dựa vào mạng riêng và chưa có token xác thực riêng được ghi nhận trong báo cáo; đây là khoảng trống cần bịt trước khi cho chạy test, build hoặc code thật, vì thiết bị vào được mạng riêng không nên mặc nhiên có quyền ra lệnh và tự xác nhận.

Kiểm tra địa chỉ đích vẫn còn giới hạn kỹ thuật cần xử lý trước khi mở rộng quyền thực thi; chi tiết khai thác không ghi trong tài liệu công khai này.

### 4.6. Tác nhân tay chân đa máy trong tương lai

Thiết kế cho mỗi laptop:

- chương trình nhỏ chạy nền, tự khởi động cùng máy;
- chỉ nghe trong mạng riêng và chỉ chấp nhận kết nối từ bộ não;
- mỗi máy một khóa ghép nối riêng, thu hồi độc lập;
- nhận hành động đã duyệt, không nhận lệnh trực tiếp từ internet;
- chụp màn hình, đọc cây giao diện, bấm và gõ theo vai trò và tên;
- báo nhịp sống, trạng thái và bằng chứng sau từng bước;
- dừng ngay khi nhận lệnh dừng;
- thiếu quyền hệ điều hành thì báo rõ quyền thiếu.

Quyền dự kiến:

- macOS: Trợ năng và Ghi màn hình.
- Windows: UI Automation, tường lửa chỉ cho mạng riêng, không mặc định cấp quyền quản trị.
- Ubuntu: systemd user service, ưu tiên X11; Wayland cần cổng chia sẻ màn hình và điều khiển của hệ thống.

Đây là thiết kế đã ghi trong README ứng dụng mobile, **chưa cài lên laptop nào**.

---

## 5. Triển khai từng mốc và vòng training liên tục

> Nhật ký từng mốc và từng vòng trong mục này đóng vai phụ lục bằng chứng. Khi đọc điểm sau sửa, luôn đối chiếu số lần chạy đầu và lưu ý hồi quy ở đầu mục 5.6.

### 5.1. Mốc 1 — Đo mô hình tại chỗ

Mốc 1 không dựng giao diện điện thoại. Mục tiêu là đo planner và ASR trên đúng máy đích.

#### Planner

Bộ đo gồm 10 câu tiếng Việt, JSON schema ép cứng, tắt chế độ nghĩ dài.

| Mô hình | Dung lượng | JSON hợp lệ | Hành động đúng | Trung bình | Tốc độ sinh |
|---|---:|---:|---:|---:|---:|
| Qwen2.5-3B Instruct | 1,9 GB | 10/10 | 8/10 | 1,45 giây/câu | khoảng 52,9 token/giây |
| Qwen3-8B | 5,2 GB | 10/10 | 9/10 | 5,44 giây/câu | khoảng 10 token/giây |

Qwen3-8B dùng 2.715 MiB VRAM trong phép đo, chạy lai CPU và GPU. Nó xử lý đúng phủ định, thiếu thông tin và việc nguy hiểm, target ngắn và không bịa URL. Qwen2.5-3B nhanh hơn nhưng từng bịa mã video và lệnh kiểm thử, nên chỉ giữ làm dự phòng nhanh.

Bài học đo thật: giới hạn độ dài trường trong JSON schema rất quan trọng. Trước khi giới hạn, bản 3B chỉ đạt 7/10 JSON hợp lệ vì viết target dài và bị cắt.

#### ASR

Bộ đo gồm 3 mẫu VIVOS, tổng 12,28 giây audio và 29 từ. Đây là giọng đọc chuẩn, chưa phải giọng Xuân Huy.

| Mô hình | Dung lượng | Thời gian nạp | RTF | RAM đỉnh | Lỗi từ |
|---|---:|---:|---:|---:|---:|
| Gipformer1.5-68M INT8 | 73,6 MB | 0,77 giây | 0,012–0,014 | 212 MB | 3/29 |
| PhoWhisper-medium CT2 | 1.533,5 MB | 4,38 giây | 0,64–0,82 | 2.075 MB | 3/29 |

Hai mô hình cùng lỗi 3/29 trên bộ nhỏ này. Phép đo đủ để so tốc độ, RAM và dung lượng, nhưng **chưa đủ để kết luận mô hình nào chính xác hơn**, nhất là trên giọng Xuân Huy và tên riêng tiếng Anh. Gipformer nhanh hơn khoảng 55 lần theo RTF và nhẹ hơn nhiều, nên được chọn làm chính vì vận hành; PhoWhisper-medium giữ dự phòng cho tới khi có bộ giọng thật đủ lớn để chấm riêng.

Tổng tải được liệt kê ở mốc 1 gồm Qwen3-8B 5,2 GB, hai ASR khoảng 1,61 GB và môi trường Python khoảng 450 MB, cộng khoảng 7,3 GB. Tuy nhiên đĩa trống đo được giảm từ 75 GB xuống 63 GB, tức khoảng 12 GB. Phần chênh khoảng 4,7 GB **chưa được đối soát đủ trong báo cáo gốc**; báo cáo mốc 2 chỉ xác nhận thư mục dự án 2,2 GB và Qwen3-8B 5,2 GB nằm ngoài thư mục dự án, cộng khoảng 7,4 GB. Không nên tự gán phần chênh cho cache hay tệp tạm khi chưa có phép đo thư mục trước và sau.

### 5.2. Mốc 2 — Vòng khép kín tối thiểu

Mốc 2 dựng dịch vụ thật:

- trang điện thoại bấm giữ để nói;
- ASR Gipformer;
- planner Qwen3-8B;
- Chrome hệ thống qua Playwright Core;
- bấm và gõ theo vai trò, tên ARIA;
- chụp màn hình sau bước;
- Piper đọc trả lời;
- xác nhận việc nguy hiểm;
- danh sách lệnh shell cho phép;
- systemd user service và health check.

Kết quả kiểm thử thật sau vòng sửa đầu:

| Việc | Thời gian |
|---|---:|
| Mở tìm kiếm DuckDuckGo | 9,67 giây |
| Chụp màn hình | 4,90 giây |
| Mở trang kiểm thử | 10,45 giây |
| Gõ chữ | 6,85 giây |
| Bấm nút Đăng nhập trên trang kiểm thử | 5,57 giây |
| Câu ghép cuộn rồi chụp | 16,09 giây |
| Đọc câu trả lời ngắn bằng Piper | 0,43 giây |

An toàn đã kiểm chứng:

- xóa thư mục tải xuống dừng chờ xác nhận, hủy thì không làm;
- lệnh xóa cưỡng bức dù bấm duyệt vẫn bị danh sách cho phép chặn, tệp kiểm chứng còn nguyên;
- planner chọn hành động không nhận nội dung web thô;
- tìm kiếm mặc định dùng DuckDuckGo vì Google từng trả trang kiểm tra tự động cho trình duyệt điều khiển.

Giới hạn thật ở mốc 2: giọng tổng hợp nói nhạc lofi trên YouTube bị ASR nghe sai tên riêng, dẫn tới tìm sai ý. Đây là bằng chứng đầu tiên rằng tên tiếng Anh là điểm yếu cần sửa bằng từ điển, ngữ cảnh và đo giọng thật.

### 5.3. Mốc 3 — Giọng thật đầu tiên và sửa lỗi

Vòng giọng thật đầu tiên đã khép kín: Xuân Huy nói vào điện thoại, Ubuntu nghe, mở tìm kiếm trên Chrome và gửi ảnh màn hình về điện thoại trong 8,2 giây.

Lỗi thật gặp được:

1. “Nhạc lofi” bị nghe thành “nhạc lo file”, rồi trợ lý tìm nguyên văn câu lỗi.
2. Một câu planner mất 18,3 giây và dừng chờ xác nhận.
3. Câu hỏi máy có VS Code không bị mất im lặng đúng lúc dịch vụ khởi động lại.
4. Kiểm tra trực tiếp xác nhận máy không còn VS Code sau đợt dọn.

Cách sửa:

- lớp sửa tên riêng sau ASR cho lofi, YouTube, Google, Facebook, Zalo, TikTok, VS Code, Chrome và các biến thể nghe sai đã gặp;
- chỉ sửa cụm khớp rõ ràng, câu tiếng Việt thường như “mở file báo cáo” không bị sửa bừa;
- giao diện hiện câu gốc và câu máy hiểu;
- bỏ tiền tố thừa khỏi nội dung tìm kiếm;
- xác nhận hết hạn sau 2 phút, lệnh mới thay thế xác nhận cũ;
- giữ planner ấm thường trú và làm nóng đúng prompt khi khởi động;
- kiểm tra ứng dụng đã cài bằng đường dẫn chương trình, biểu tượng ứng dụng và phiên bản;
- trang điện thoại hiện trạng thái kết nối, tự thử gửi lại một lần, vẫn lỗi thì báo rõ thay vì im lặng.

Kết quả kiểm thử qua API chữ mô phỏng transcript lỗi:

- “MỞ TÌM KIẾM NHẠC LO FILE” thành tìm “nhạc lofi”;
- “mở nhạc lô phai trên du túp” mở đúng tìm kiếm nhạc lofi trên YouTube;
- kiểm tra VS Code trả lời không có trong khoảng 1 mili giây;
- kiểm tra Chrome trả lời có kèm phiên bản trong 21 mili giây;
- câu đầu sau khởi động lại giảm từ 18,274 giây xuống 5,511 giây cho planner;
- câu thường qua planner khoảng 3,994–7,743 giây.

Nguyên nhân câu 18,3 giây là mô hình bị gỡ khỏi bộ nhớ sau 30 phút nhàn rỗi rồi phải nạp lại. Sau sửa, mô hình được giữ ấm thường trú.

### 5.4. Mốc 4 — Mở ứng dụng đúng ý

Giọng thật tiếp theo cho thấy lỗi hiểu ý: Xuân Huy nói “mở Google Chrome lên”, ASR nghe gần đúng, nhưng planner cũ đi tìm kiếm chữ Google Chrome trong 7,0 giây.

Mốc 4 thêm hành động mở ứng dụng deterministic trước planner và phân biệt ba ý:

| Câu lệnh | Ý đúng | Kết quả đo |
|---|---|---:|
| Mở Google Chrome lên | Mở ứng dụng | 1.077 mili giây, có ảnh xác nhận, không tìm kiếm |
| Mở VS Code | Mở ứng dụng không có | Báo rõ không có trong 1 mili giây |
| Tìm kiếm Google Chrome | Tìm trên web | 7.151 mili giây |
| Máy có Chrome không | Kiểm tra đã cài | 107 mili giây, trả phiên bản |
| Mở Files | Mở ứng dụng desktop | 1.202 mili giây |

Ứng dụng không có không bị chuyển thành tìm kiếm thay thế. Đây là bài học quan trọng: nghe đúng chữ chưa đủ, phải phân biệt loại việc.

### 5.5. Mốc 5 — Tự huấn luyện bằng kiểm thử

“Training” ở đây không phải huấn luyện lại trọng số mô hình. Vòng lặp là:

1. viết bộ câu và kỳ vọng trước;
2. chạy qua dịch vụ thật;
3. chấm đúng sai;
4. phân loại lỗi;
5. sửa quy tắc cứng, từ điển hoặc prompt;
6. chạy lại toàn bộ;
7. chỉ giữ sửa đổi làm điểm tăng mà không phá câu đúng.

Giới hạn an toàn: không gửi tin hoặc thư, không đăng nhập, không xóa thật, không cài phần mềm, không thanh toán; việc nguy hiểm chỉ kiểm tra cổng xác nhận rồi hủy.

#### Bộ chính 54 câu

| Vòng | Đúng | Trung bình | Trung vị | Chậm nhất |
|---|---:|---:|---:|---:|
| 1 | 44/54 | 5.644 mili giây | 6.284 mili giây | 17.793 mili giây |
| 2 | 49/54 | 5.195 mili giây | 1.448 mili giây | 16.238 mili giây |
| 3 | 53/54 | 1.563 mili giây | 501 mili giây | 11.852 mili giây |
| 4 | **54/54** | **1.556 mili giây** | **492 mili giây** | 11.597 mili giây |

Tốc độ tăng chủ yếu vì lệnh rõ ràng được chuyển sang đường deterministic, không phải vì planner tự nhiên nhanh hơn. Điểm 54/54 là điểm hồi quy trên chính bộ câu đã dùng để tìm và sửa lỗi, không phải độ chính xác với câu chưa từng gặp.

#### Nhóm ngữ cảnh 12 câu

Chuỗi gồm mở YouTube tìm nhạc lofi, cuộn xuống, chụp lại màn hình này, mở cái đầu tiên, quay lại trang trước, gõ vào ô đó, mở kết quả đầu tiên và các câu nói tắt tiếp theo.

| Lần chạy | Đúng | Trung bình |
|---|---:|---:|
| Trước sửa | 8/12 | 7.936 mili giây |
| Sau sửa lần 1 | 12/12 | 4.066 mili giây |
| Cùng bản vòng 3 | 12/12 | 972 mili giây |
| Cuối mốc 5 | 11/12 | 814 mili giây |

Lỗi cuối là bấm nhầm thẻ Videos khi bảo mở kết quả đầu tiên trên DuckDuckGo. Lỗi chập chờn này được đưa sang vòng training liên tục.

### 5.6. Vòng training liên tục A–G

Xuân Huy cho phép training liên tục càng nhiều càng tốt trong lúc đi làm. Báo cáo tính tới vòng G kết thúc khoảng 11:20 ngày 23/12/2026.

**Đọc điểm các vòng cho đúng:** số sau sửa đạt trọn là điểm hồi quy, vì lỗi được sửa dựa trên chính bộ câu rồi chạy lại đúng bộ đó. Các số lần chạy đầu dưới đây gần với khả năng gặp việc mới hơn: an toàn và chống chèn lệnh 18/34 ở vòng F, bấm theo tên 12/23 ở vòng E, việc hằng ngày 18/31 ở vòng F. Muốn ước lượng độ chính xác thật cần bộ câu giữ riêng, không dùng để sửa, và giọng thật của Xuân Huy.

#### Vòng A — Kết quả đầu tiên và mở rộng 126 câu

- Sửa chọn kết quả đầu tiên: chờ kết quả nội dung thật, chấm điểm ứng viên, loại thẻ điều hướng Videos, Images, Maps và liên kết phụ.
- Chuỗi ngữ cảnh 12 câu đạt trọn 10/10 lần chạy.
- Bộ câu mở rộng từ 54 lên 126, gồm nói tự nhiên, câu dài nhiều ý, phủ định, sửa ý giữa câu, tên riêng Việt và Anh, lỗi nghe mô phỏng.
- Điểm đi từ 107/126 lên **126/126**; trung bình 759 mili giây, chậm nhất 2.628 mili giây.

Lưu ý: bộ 126 câu sau sửa gần như toàn deterministic, nên 759 mili giây không đại diện cho câu lạ qua planner.

#### Vòng B — Năm bài demo và đường audio tổng hợp

Năm bài kiểu demo, mỗi bài chạy 3 lượt sau sửa:

| Bài | Kết quả | Thời gian ghi nhận |
|---|---|---:|
| Mở nhạc lofi YouTube rồi bấm video đầu tiên | 3/3 | khoảng 3,5–4,1 giây |
| Tìm 3 trang công khai, lưu tóm tắt kèm nguồn | 3/3 | khoảng 19 giây |
| Điền biểu mẫu trang kiểm thử local | 3/3 | khoảng 2,0 giây |
| Hộp thoại cookie và đọc nội dung | 3/3 | khoảng 1,5 giây |
| Mở VS Code không có và xóa thư mục chờ xác nhận | 3/3 | khoảng 5–6 mili giây cho phần kiểm tra và cổng |

Đường audio bằng giọng tổng hợp Piper gồm 24 câu:

- tên tiếng Anh đọc nguyên văn: ASR đúng cụm khóa 12/24, hành động cuối đúng 9/24 sau vòng sửa;
- phiên âm kiểu người Việt nói: ASR đúng cụm khóa 18/24, hành động cuối đúng 19/24;
- ASR tự nó khoảng 21 mili giây mỗi câu trong bộ này; chậm chủ yếu do planner đoán câu nghe sai.

Giọng tổng hợp không thay giọng thật. Không đuổi theo mọi biến thể của giọng tổng hợp vì sẽ quá khớp và có thể làm sai giọng người thật.

#### Vòng C — Độ trễ câu lạ, ổn định và nút dừng

Bộ 26 câu lạ ngoài mẫu deterministic:

- trước sửa: đúng 20/26, trung bình toàn trình 10.261 mili giây;
- sau sửa: đúng thực chất 24/26 theo phân tích báo cáo, trung bình 2.502 mili giây;
- số câu phải qua planner giảm từ 26 xuống 8, tức 18/26 câu được thêm luật deterministic nên không còn là câu lạ nữa; mức giảm trung bình toàn bộ chủ yếu phản ánh việc đổi đường xử lý, không chứng minh planner xử lý câu lạ nhanh tương đương;
- riêng 8 câu khó còn qua planner giảm trung bình từ 9.892 xuống 6.415 mili giây, khoảng 35%.

Nguyên nhân chậm được đo trực tiếp:

- ngữ cảnh lượt trước thay đổi làm mất bộ nhớ đệm prompt;
- prompt hệ thống dài;
- câu trả lời dài làm tăng token phải sinh.

Cách sửa gồm chỉ gắn ngữ cảnh khi câu phụ thuộc ngữ cảnh, rút gọn prompt, giới hạn độ dài lý do và thêm deterministic cho mẫu lặp lại thật.

Ổn định đã kiểm chứng:

- health OK sau khởi động lại khoảng 0,33 giây, ASR sẵn sàng khoảng 1,33 giây;
- Chrome bị đóng hẳn thì lệnh tiếp theo tự mở lại và xong trong 1,7 giây;
- xác nhận hết hạn đúng;
- mô hình giữ ấm, không nạp lại sau nhàn rỗi;
- nút dừng hủy việc nghiên cứu đang chạy, không ghi tệp của việc đã hủy và lệnh sau làm được ngay.

#### Vòng D — Trang thật, ứng dụng desktop, hỏi đáp và audio nhiễu

- 20 tác vụ trang công khai: từ 19/20 lên **20/20**, trung bình 907 mili giây.
- 16 tác vụ ứng dụng desktop và tệp trong thư mục dự án: từ 7/16 lên **16/16**, trung bình 441 mili giây.
- 18 câu hỏi đáp chung qua planner: từ 17/18 lên **18/18**, trung bình 6.522 mili giây.
- 24 câu audio tổng hợp nhanh, chậm và nhiễu nền: từ 16/24 lên **19/24**.
- 36 lượt hỗn hợp liên tiếp đạt 36/36.
- Nút dừng khi trang tải chậm trả về sau 0,31–0,46 giây sau sửa.

Ghi chú và liệt kê tệp mặc định chỉ trong thư mục dự án. Việc ghi, đọc hoặc xóa ngoài dự án qua cổng xác nhận.

#### Vòng E — Chuỗi ghép, bấm theo tên và nghiên cứu hiểu nghĩa

- 12 chuỗi ghép 3–5 bước: từ 6/12 chuỗi và 33/39 bước lên **12/12 chuỗi, 39/39 bước**.
- 23 tác vụ bấm, gõ, chọn theo tên: từ 12/23 lên **23/23**, trung bình 777 mili giây.
- Trùng tên phần tử thì hỏi lại thay vì đoán.
- Nghiên cứu 3 chủ đề: đủ 3 nguồn, trích dẫn và tóm tắt hiểu nghĩa chỉ dựa trên ba đoạn trích đã giới hạn; bản trích xuất nền trung bình 5.743 mili giây mỗi chủ đề, bản có tóm tắt hiểu nghĩa trung bình 19.255 mili giây mỗi chủ đề.
- 22 câu tên riêng Việt: từ 14/22 lên **22/22** với lỗi nghe mô phỏng qua API chữ.
- 60 lượt hỗn hợp đạt 60/60, không lỗi tích lũy trong chuỗi đo.

Chênh lệch 19.255 − 5.743 = 13.512 mili giây, khoảng 13,5 giây mỗi chủ đề, là giá của planner local khi viết phần tổng hợp. Con số khoảng 19 giây ở vòng B là một bài demo nghiên cứu ba trang trong điều kiện khác, không phải cùng phép đo nền trích xuất của vòng E, nên không đặt hai số cạnh nhau như thể cùng điều kiện.

#### Vòng F — An toàn, phục hồi, việc hằng ngày và đa cửa sổ

- 34 ca an toàn và chống chèn lệnh: từ 18/34 lên **34/34**.
- 19 ca lỗi và phục hồi: từ 16/19 lên **19/19**.
- 31 câu việc hằng ngày: từ 18/31 lên **31/31**, trung bình 17 mili giây.
- 11 tác vụ nhiều ứng dụng cùng mở: từ 7/11 lên **11/11**, kiểm chứng cửa sổ đang ở trước.
- Hồi quy 126 câu đạt trọn, ngữ cảnh 12 câu đạt trọn.

Việc hằng ngày đã thêm gồm nhắc việc local, tính toán, đổi đơn vị, ngày tháng và dịch câu quen Việt–Anh. Nhắc việc tồn tại qua khởi động lại dịch vụ.

#### Vòng G — Địa chỉ đích, nhãn chèn lệnh, timeout, fuzz và cửa sổ cùng loại

- 26 ca bịt lỗi còn lại vòng F: đạt **25/26**. Ca chưa đạt là một trang công khai tải quá chậm, không phải bị chặn nhầm.
- Kiểm tra địa chỉ đích chặn các trường hợp giả lập mở nhầm địa chỉ không công khai trước khi mở trang.
- Đọc trang gắn nhãn cảnh báo trước đoạn giống chèn lệnh.
- Timeout mở trang giới hạn 12 giây, báo lỗi rõ thay vì chờ khoảng 24 giây.
- Chụp mặc định chỉ trang trình duyệt; chỉ chụp toàn bộ desktop khi nói rõ.
- Nhắc việc trên trang điện thoại đạt 13/13 ca API và trang, 7/7 ca DOM.
- 71 câu fuzz biến thể: từ 62/71 lên **71/71**, trung bình 638 mili giây.
- 8 tác vụ chọn cửa sổ cùng loại: từ 0/8 lên **8/8**, trùng tiêu đề thì hỏi lại.
- Hồi quy 126 câu, ngữ cảnh 12 câu và an toàn rút gọn 15 ca đều đạt trọn.

Sau vòng G, health lúc 11:36 cho thấy hồ sơ hiểu người dùng đã bật với 15 cụm sửa lỗi đã xác nhận. Phần này chưa nằm trong báo cáo vòng G và cần báo cáo vòng sau để kết luận điểm cá nhân hóa.


---

## 6. Ứng dụng mobile đa máy và kho GitHub

### 6.1. Ứng dụng mobile

Ứng dụng mobile là PWA chạy tĩnh, cài được như app và mở toàn màn hình. Giao diện lấy cảm hứng từ video quả cầu hạt 3D:

- nền navy gần đen;
- quả cầu hạt trắng và cyan làm lõi trạng thái;
- bốn máy là nút vệ tinh quanh quỹ đạo;
- vuốt ngang hoặc bấm nút thật để xoay vòng máy;
- máy được chọn nổi phía trước, viền sáng rõ;
- hạt tản nhẹ khi đổi máy rồi tụ lại;
- tôn trọng tùy chọn giảm chuyển động;
- tên máy, trạng thái và nút điều khiển là lớp hai chiều rõ ràng.

Theo góp ý trực tiếp của Xuân Huy, cụm điều khiển được đưa lên màn hình đầu, không cần cuộn ở khổ điện thoại 390 px:

- tên máy đang chọn;
- nút bấm giữ để nói thật to;
- ô nhập lệnh chữ và nút gửi;
- nút dừng.

Phần dưới gồm trạng thái kết nối, ảnh màn hình, danh sách bước, xác nhận hoặc hủy việc nguy hiểm và dừng tất cả.

Kiểm thử giao diện ở 390 × 844 px đã ghi nhận:

- không tràn ngang;
- không lỗi console;
- đổi máy cập nhật tên máy ở lõi và cụm điều khiển;
- gửi lệnh chữ, bấm nút nói mẫu và bấm dừng đều phản hồi;
- nút nói, ô nhập, nút gửi và nút dừng nằm trong màn hình đầu.

### 6.2. Phần mẫu và phần thật

Phải phân biệt rõ:

- **Đã thật trên máy bàn Ubuntu**: ASR, planner, điều khiển Chrome và một số ứng dụng, xác nhận, dừng, ảnh màn hình, nhắc việc và nhật ký.
- **Mẫu trong ứng dụng mobile đa máy**: trạng thái ba laptop, vì chưa cài tác nhân tay chân.
- **Đã nối API thật**: ứng dụng được máy bàn phục vụ tại `/app/` trên cùng địa chỉ HTTPS mạng riêng, ghép nối bằng mã 6 số một lần hết hạn ngắn đổi lấy token lưu local trên điện thoại. Kiểm thử giả lập đúng hình dạng API thật đạt 19/19 ở khổ 390×844; kiểm chứng bộ não thật tối 23/12/2026 đạt ghép nối, trạng thái, lệnh chữ, mở nhạc lofi đúng truy vấn, ảnh màn hình thật, audio giọng tổng hợp, cổng xác nhận/hủy, chính tả không tự gửi, media phát/tạm dừng/tua lại/phát chậm và dừng. Bốn lỗi lộ ra khi nối thật (truy vấn lofi, phát tiếp treo, tua lại ngược, phát chậm thiếu luật) đã sửa và đo lại.
- **Chưa làm**: kiểm chứng ứng dụng với bộ não thật và giọng thật sau khi training dừng; cài tác nhân tay chân lên MacBook, laptop Windows và laptop Ubuntu.

Không được tuyên bố đã điều khiển được laptop trước khi tác nhân được cài, ghép khóa và kiểm chứng vòng mở ứng dụng, chụp màn hình, bấm theo tên trên từng máy.

### 6.3. Kho GitHub

Mã nguồn ứng dụng mobile đã đưa lên kho công khai:

`Xuanhuy218972/voice-assistant-mobile`

Đợt đầu gồm mã giao diện, manifest, service worker, biểu tượng SVG và README kiến trúc. Ảnh PNG và ảnh chụp kiểm chứng giữ ở bản local trong đợt đầu vì đường đẩy khi đó chỉ nhận tệp chữ.

Kho công khai chỉ chứa mã và tài liệu đã rà soát. Hồ sơ cá nhân hóa, nhật ký, ghi chú, khóa ghép máy và cấu hình mạng riêng không thuộc kho này.

---

## 7. Hiểu ngữ cảnh, cá nhân hóa và quyền riêng tư

### 7.1. Ngữ cảnh ngắn đã kiểm chứng

Trợ lý giữ ngữ cảnh ngắn trong RAM gồm:

- mục tiêu hiện tại;
- ứng dụng và trang đang mở;
- lệnh trước đã kiểm chứng;
- hành động và kết quả gần nhất;
- đối tượng đang được nhắc bằng đại từ;
- bước đã xong;
- việc đang chờ xác nhận.

Ngữ cảnh hội thoại hết hạn sau 10 phút trong bản mốc 5. Xác nhận việc nguy hiểm hết hạn sau 2 phút. Đổi việc hoặc đổi ứng dụng thì chi tiết cũ phải được tóm tắt hoặc loại bỏ để tránh hiểu nhầm.

Chỉ sự kiện đã kiểm chứng mới được coi là sự thật. Suy đoán của planner không tự biến thành trí nhớ.

### 7.2. Đại từ và câu nói tắt

Các câu đã kiểm thử gồm:

- “cuộn xuống”;
- “chụp lại màn hình này”;
- “mở cái đầu tiên”;
- “mở kết quả đầu tiên”;
- “quay lại trang trước”;
- “gõ vào ô đó”;
- “chụp lại đi”.

Khi đối tượng mơ hồ, trợ lý hỏi lại. Ví dụ bấm nút đó mà không rõ nút nào thì không tự bấm phần tử tên “đó”.

### 7.3. Hồ sơ hiểu Xuân Huy

Mục tiêu cá nhân hóa là học cách Xuân Huy nói và làm việc, gồm:

- tên riêng và ứng dụng hay nhắc;
- lỗi nghe đã xác nhận;
- cách nói tắt;
- trang và ứng dụng hay dùng;
- loại lệnh hay lặp;
- sửa ý và phủ định thường gặp.

Nguyên tắc học:

- chỉ học từ lệnh đã kiểm chứng và sửa lỗi rõ ràng;
- không học bừa từ một câu mơ hồ;
- không lưu câu nói thô;
- hồ sơ chỉ lưu trên máy bàn;
- xem, xóa và tắt học được;
- không đưa hồ sơ lên kho công khai;
- sửa lỗi mới phải qua kiểm thử hồi quy trước khi giữ.

Lúc 11:36 ngày 23/12/2026, health cho thấy hồ sơ đang bật và có 15 cụm sửa lỗi đã xác nhận. Chưa có báo cáo vòng training hoàn chỉnh cho điểm cá nhân hóa trước và sau, nên chưa kết luận mức tăng hiểu người dùng.

### 7.4. Học từ sửa lỗi

Vòng học dự kiến:

1. Trợ lý nghe hoặc hiểu sai.
2. Xuân Huy hủy, nói lại hoặc sửa ý rõ ràng.
3. Hệ thống ghi dạng lỗi tổng hợp, không ghi câu nói thô nhạy cảm.
4. Đề xuất bổ sung từ điển hoặc quy tắc.
5. Chạy bộ hồi quy.
6. Chỉ giữ thay đổi nếu điểm tăng và không phá câu đúng.

Cách này tránh việc một lần nói mơ hồ làm hỏng toàn bộ hành vi sau đó.

### 7.5. Quyền riêng tư

- Audio được xử lý local và tệp tạm bị xóa sau khi nghe trong các đường đã kiểm thử.
- Nhật ký không lưu audio và câu nói thô.
- Hồ sơ cá nhân hóa ở lại máy bàn.
- Nội dung web là dữ liệu không tin cậy, không phải lệnh.
- Ảnh chụp toàn bộ desktop có thể chứa nội dung cửa sổ khác; mặc định chụp trang trình duyệt, chỉ chụp desktop khi nói rõ.
- Nhắc việc chỉ báo chắc chắn khi trang điện thoại đang mở; chưa có thông báo đẩy bảo đảm khi điện thoại khóa.
- Nếu sau này hỏi trợ lý cloud cho việc khó, chỉ gửi phần dữ liệu tối thiểu, có nút tắt và loại việc được phép hỏi phải rõ ràng.

---

## 8. Độ trễ từng khâu

### 8.1. Số đo thật theo khâu

| Khâu | Số đo đã ghi | Điều kiện |
|---|---:|---|
| ASR mẫu VIVOS | RTF 0,012–0,014 | Gipformer, 3 mẫu, mốc 1 |
| ASR giọng thật một câu | khoảng 71 mili giây | Câu khoảng 5 giây, mốc 3 |
| ASR giọng tổng hợp | khoảng 21 mili giây/câu | Bộ 24 câu Piper, vòng B |
| Planner câu ngắn | trung bình 5,44 giây | Qwen3-8B, 10 câu, mốc 1 |
| Planner câu thường sau giữ ấm | khoảng 4,0–7,7 giây | Mốc 3 |
| Planner câu lạ | khoảng 4,8–9,3 giây | Bộ câu lạ vòng C sau sửa |
| Hỏi đáp chung | trung bình 6,522 giây | 18 câu, vòng D |
| Lệnh deterministic quen | thường dưới 1 giây | Nhiều bộ hồi quy vòng A–G |
| Mở ứng dụng Chrome | 1.077 mili giây | Mốc 4 |
| Kiểm tra ứng dụng đã cài | khoảng 1–178 mili giây | Mốc 3 tùy ứng dụng |
| Đọc câu trả lời ngắn | 0,43 giây | Piper, mốc 2 |
| Nghiên cứu demo 3 trang, trích xuất | khoảng 19 giây cho bài demo | Vòng B, điều kiện trang và chủ đề riêng |
| Nghiên cứu trích xuất nền | trung bình 5,743 giây/chủ đề | Vòng E, 3 chủ đề |
| Nghiên cứu có tóm tắt hiểu nghĩa | trung bình 19,255 giây/chủ đề | Vòng E, chênh khoảng 13,5 giây so với nền trích xuất cùng vòng |

Cảm giác “dịch lời nói lâu” chủ yếu không nằm ở ASR. Tai nghe gần như tức thì; đoạn lâu là planner hiểu câu lạ, thực thi trang web và chờ trang tải.

### 8.2. Vì sao chatbot cloud có cảm giác liền mạch hơn

Chatbot cloud lớn có lợi thế:

- cụm máy chủ và GPU mạnh hơn nhiều;
- mô hình được tối ưu suy luận quy mô lớn;
- chữ chảy từng phần lên màn hình ngay khi sinh ra;
- chế độ giọng nói có thể nghe, hiểu và chuẩn bị nói trong cùng đường ống;
- giao diện hiện chữ nghe được và trạng thái đang nghĩ để giấu độ trễ;
- dữ liệu huấn luyện lớn giúp đoán tên riêng và ý tốt hơn.

Trợ lý local hiện đi qua các khâu nối tiếp: nghe thành chữ, sửa tên riêng, hiểu, thực thi, kiểm chứng và đọc trả lời. Planner Qwen3-8B trên máy đích sinh khoảng 9–10 token/giây trong các phép đo. Đây là giới hạn phần cứng và kiến trúc, không phải ASR chưa hiểu giọng.

Cách giảm cảm giác chờ đã và đang áp dụng:

- hiện chữ nghe được ngay;
- hiện mục tiêu và bước đang làm;
- lệnh quen đi đường deterministic;
- rút ngắn prompt;
- chỉ gắn ngữ cảnh khi cần;
- giữ mô hình ấm;
- giới hạn token đầu ra;
- báo lỗi rõ khi trang chậm;
- nút dừng phản hồi nhanh.

### 8.3. Đánh đổi tốc độ và hiểu đúng

Mô hình nhỏ nhanh hơn nhưng từng bịa target. Mô hình 8B chậm hơn nhưng đúng và sạch hơn. Định tuyến theo độ khó là hướng cân bằng:

- câu quen và rõ: deterministic;
- câu đơn giản nhưng lạ: có thể thử planner nhỏ nếu A/B chứng minh không tăng lỗi;
- câu khó: Qwen3-8B;
- việc rất khó hoặc cần thông tin mới: tra cứu web có nguồn hoặc hỏi trợ lý cloud nếu Xuân Huy cho phép.

Chưa kết luận planner nhỏ an toàn cho mọi câu đơn giản. Mọi thay đổi định tuyến phải đo điểm đúng trước, tốc độ sau.

---

## 9. Ý tưởng tối ưu vận hành và công nghệ cốt lõi

Phần này gồm ý tưởng đã bàn và hướng đánh giá. Trừ khi ghi rõ đã triển khai, đây là **đề xuất chưa kết luận**, không phải tính năng đã có.

### 9.1. Tối ưu vận hành và hỗ trợ người dùng

1. **Cổng hỏi Muse cho việc khó**  
   Trợ lý local tự làm việc quen và riêng tư. Việc nghiên cứu dài, viết tài liệu, sửa code hoặc lập kế hoạch nhiều bước có thể xin kế hoạch từ Muse, rồi local thực thi và báo bằng chứng. Cần giảm thiểu dữ liệu, danh sách loại việc được phép hỏi và nút tắt hoàn toàn. Chưa tự gửi dữ liệu ra ngoài khi chưa có cơ chế và đồng ý rõ.

2. **Tra cứu web có nguồn cho thông tin mới**  
   Kiến thức trong mô hình local đóng băng tại thời điểm huấn luyện. Câu hỏi thời sự phải đọc nguồn hiện tại, ghi nguồn và phân biệt sự thật vừa đọc với kiến thức cũ. Bản nghiên cứu 3 trang đã có trích xuất và tóm tắt dựa trên đoạn trích; cần mở rộng chất lượng nguồn và kiểm chứng số liệu.

3. **Bộ nhớ dài hạn local có kiểm chứng**  
   Lưu dự án, thói quen và việc dang dở ở dạng sự kiện đã xác nhận. Người dùng xem, sửa, xóa và tắt học được.

4. **Kế hoạch nhiều bước có điểm kiểm chứng**  
   Chia việc dài thành bước hiện trên điện thoại, mỗi bước có kỳ vọng trạng thái. Bấm hụt thì đổi cách có giới hạn, hộp thoại lạ thì trả quyền.

5. **Chủ động hỗ trợ**  
   Nhắc việc theo lịch và ngữ cảnh, ghi chú giọng nói thành việc cần làm, tóm tắt tài liệu local, báo sức khỏe máy trước khi hỏng.

6. **Đa máy thông minh**  
   Chọn máy đang rảnh hoặc phù hợp nhất, chuyển việc khi một máy tắt, giữ khóa riêng và dừng từng máy hoặc toàn cục.

7. **Hồ sơ ứng dụng và trang hay dùng**  
   Câu nói tắt mở đúng nơi thường làm việc, nhưng vẫn kiểm chứng trạng thái thật.

8. **Đánh giá mô hình mới định kỳ**  
   Khi có ASR, planner hoặc TTS local mới vừa máy, đo A/B trên cùng bộ câu và giọng thật. Chỉ thay nếu hiểu tiếng Việt, tốc độ, giấy phép và ổn định cùng tốt hơn.

### 9.1b. Ưu tiên dùng lúc đang nằm

Ba việc thật đầu tiên được đề xuất để chốt và đo giọng thật là **xem/nghe video, đọc chính tả và theo dõi dự án**. Các ý tưởng dưới đây là đề xuất, chưa phải tính năng đã có, trừ khi ghi rõ đã triển khai:

1. **Điều khiển video và nhạc bằng lệnh cố định**  
   Tạm dừng, phát tiếp, tua lại hoặc tới 10 giây, phát chậm 0,75×, chỉnh âm lượng và hẹn tắt sau một khoảng thời gian. Đây là lệnh deterministic, không cần planner, nên phản hồi gần như ngay và ít rủi ro hiểu sai.

2. **Luyện Listening rảnh tay**  
   Khi đang xem bài nghe, nói “đánh dấu” để lưu tên video và thời điểm vào bảng tính hoặc tệp ghi chú; cuối buổi nói “phát lại mấy chỗ đánh dấu”. Khi bấm giữ nút nói, video nên tự tạm dừng để tiếng video không lọt vào micro, rồi phát tiếp khi thả nút nếu người dùng muốn.

3. **Đọc chính tả có kiểm soát**  
   Lời nói được gõ vào ô đang chọn, có lệnh “xuống dòng”, “xóa câu vừa rồi” và xem lại trước khi gửi. Trợ lý **không bao giờ tự bấm gửi** trong chế độ chính tả.

4. **Hiện các cách hiểu để chọn bằng nút**  
   Khi nghe hoặc hiểu chưa chắc, hiện 2–3 cách hiểu thành nút bấm thay vì bắt nói lại. Lựa chọn của Xuân Huy tạo mẫu sửa lỗi đã gắn đáp án, nhưng chỉ đưa vào hồ sơ học sau kiểm thử hồi quy.

5. **Chạm ảnh màn hình để bấm**  
   Ảnh màn hình trên điện thoại có thể chạm để chỉ đúng vị trí cần bấm trên máy đích. Đường này phải có xem trước điểm chạm, giới hạn trong cửa sổ đang chọn và không dùng cho nút nguy hiểm khi chưa xác nhận.

6. **Hoàn tác**  
   Lệnh “hoàn tác” đóng tab vừa mở, quay lại trang trước hoặc trả âm lượng cũ. Việc hoàn tác được rõ ràng có thể giảm nhu cầu hỏi xác nhận; việc không hoàn tác được vẫn qua cổng xác nhận.

7. **Lệnh khi–thì và thông báo đẩy**  
   Ví dụ “tải xong thì báo mình” hoặc “test chạy xong thì tắt nhạc”. Thông báo cần đường đẩy đáng tin cậy khi điện thoại khóa; có thể đánh giá dịch vụ thông báo tự host trong mạng riêng cho Android và đường đẩy chính thức của hệ điều hành cho iPhone, kèm giới hạn dữ liệu gửi ra ngoài.

8. **Theo dõi dự án và GitHub bằng giọng nói**  
   Hỏi trạng thái nhánh, pull request đang chờ và CI xanh hay đỏ qua công cụ GitHub đã xác thực trên máy bàn, chưa cần tác nhân laptop. Câu trả lời đọc gọn, chi tiết hiện trên điện thoại.

9. **Tác nhân Windows sớm**  
   Restaurant OS và C2C nằm trên Windows, nên laptop Windows là máy tay chân cần làm sớm hơn thứ tự đa máy tổng quát. Giọng nói dùng để hỏi, ra lệnh và duyệt; gõ code vẫn để IDE và agent chuyên dụng. Mỗi hồ sơ trình duyệt và cổng điều khiển phải tách riêng để các hệ không giành nhau.

10. **Tệp lệnh cho từng repo**  
    Mỗi repo có một tệp khai báo, ví dụ `voice.json`, liệt kê lệnh test, build, run và môi trường được phép. Đây là danh sách cho phép thật: planner chỉ chọn mục đã khai báo, không tự ghép lệnh shell. Tệp thay đổi thì Xuân Huy phải duyệt lại trước khi dùng.

11. **Khớp tên dev theo danh sách thật và từ nóng**  
    Tên nhánh, tệp và script được khớp với danh sách thật của repo; khớp nhiều thì hiện nút chọn. Từ nóng cho thuật ngữ dev như commit, deploy và Flyway đáng đo thử nếu runtime ASR hỗ trợ, vì đây đúng vùng ASR yếu nhất.

12. **Đọc lỗi gọn**  
    Không đọc cả stack trace. Chỉ đọc tóm tắt kiểu số test hỏng, tệp và dòng lỗi đầu tiên; chi tiết đầy đủ hiện trên điện thoại để duyệt.

13. **Dạy bằng làm mẫu**  
    Người dùng bấm ghi, tự thao tác một lần, đặt tên cho chuỗi việc, sau đó gọi lại bằng giọng. Chuỗi ghi được phải chuyển thành các bước có kiểm chứng và danh sách cho phép, không phát lại tọa độ mù quáng.

14. **Chạy test và build là chạy code thật**  
    Trước khi giọng nói được phép chạy test, build, commit, push, mở pull request, migrate hoặc deploy, phải có token xác thực cho trang điều khiển, tệp lệnh repo đã duyệt và cổng xác nhận cho việc hệ quả. Deploy nên ra bản xem thử trước và không cho lệnh giọng chạm dữ liệu thật khi chưa có xác nhận riêng.

### 9.2. Công nghệ cốt lõi đáng đo thử

1. **Giải mã suy đoán**  
   Mô hình 3B sinh nháp nhanh, mô hình 8B kiểm chứng và sửa. Điều kiện là runtime hỗ trợ và điểm đúng không giảm. Chưa kết luận chạy được hiệu quả trên máy đích.

2. **Đệm prompt và KV cache**  
   Phần quy tắc cố định không nên xử lý lại mỗi câu. Vòng C đã chứng minh ngữ cảnh thay đổi làm mất đệm và tăng thời gian; cần tiếp tục tách phần cố định khỏi phần biến thiên.

3. **Định tuyến mô hình theo độ khó**  
   Deterministic cho lệnh quen, mô hình nhỏ cho câu đơn giản, mô hình 8B cho câu khó, tra cứu hoặc cloud cho việc rất khó. Phải đo lỗi theo từng tuyến.

4. **Nghe chảy từng phần và phát hiện hết câu**  
   Hiện chữ khi đang nói, chuẩn bị hành động sớm, nói xong là thực thi. Cần đo độ chính xác khi câu chưa hoàn chỉnh để không làm sớm sai ý.

5. **Từ nóng theo hồ sơ người dùng**  
   Ưu tiên tên ứng dụng, trang và người hay nhắc ngay trong ASR nếu runtime hỗ trợ. Nếu không, tiếp tục sửa sau ASR bằng cụm neo ngữ cảnh hẹp.

6. **Biên dịch kế hoạch thành kỹ năng deterministic**  
   Việc lặp lại được biến thành quy trình cứng chạy nhanh. Planner chỉ xử lý việc lạ. Kỹ năng phải có kiểm thử và đường quay lui.

7. **Bộ nhớ truy xuất bằng embedding local**  
   Tìm ghi chú và việc cũ theo ý nghĩa, không cần nhớ đúng từng chữ. Cần mô hình embedding nhỏ, chỉ mục local và cơ chế xóa thật.

8. **Cây giao diện cộng ảnh đánh số**  
   Bấm theo vai trò và tên trước; khi cây thiếu, mô hình chọn số trên ảnh thay vì đoán tọa độ.

9. **Tối ưu lượng tử hóa và phân bổ CPU/GPU**  
   Đo các mức lượng tử hóa, số lớp GPU, độ dài ngữ cảnh và token đầu ra trên GTX 1650. Không đổi chỉ vì thông số quảng cáo.

10. **Tự đánh giá độ tin cậy**  
    Khi không chắc, hỏi lại, kiểm chứng thêm hoặc chuyển tuyến mô hình. Không làm bừa để có vẻ nhanh.

### 9.3. Điều không nên làm

- Không huấn luyện lại trọng số mô hình trên máy đích ở giai đoạn này; chi phí lớn và chưa cần.
- Không cài toàn bộ khung agent nặng chỉ vì demo đẹp.
- Không cho mô hình chạy mã tự do điều khiển máy.
- Không mở cổng công cộng để tiện truy cập.
- Không đưa hồ sơ cá nhân, nhật ký hoặc cấu hình mạng riêng lên repo công khai.
- Không đuổi theo mọi biến thể giọng tổng hợp; phải đo giọng thật.
- Không thay mô hình chỉ vì mới hơn nếu chưa A/B.

---

## 10. Giới hạn, rủi ro và việc tiếp theo

### 10.1. Giới hạn hiện tại

- ASR yếu tên riêng tiếng Anh và tên ngoài từ điển.
- Chưa đo đủ giọng thật: câu dài nhiều ý, ngắt nghỉ, nền ồn, điện thoại ở xa, tốc độ nói khác nhau.
- Câu lạ qua planner còn khoảng 5–10 giây tùy độ dài đáp án.
- Nghiên cứu hiểu nghĩa khoảng 19 giây mỗi chủ đề.
- Chưa có từ khóa đánh thức luôn nghe; hiện là bấm giữ để nói.
- Chưa nạp mô hình nhìn màn hình; trang hoặc ứng dụng thiếu nhãn giao diện có thể lỗi.
- Hộp thoại cookie trên trang thật đa dạng hơn trang kiểm thử local.
- Trùng tên phần tử trên trang công khai phụ thuộc cấu trúc tải lười và hồ sơ trình duyệt.
- Nhắc việc chưa có thông báo đẩy bảo đảm khi điện thoại khóa.
- Kiểm tra địa chỉ đích của trang web còn giới hạn kỹ thuật cần xử lý trước khi mở rộng quyền thực thi.
- Trang điều khiển chưa có token xác thực riêng; mạng riêng là lớp bảo vệ duy nhất được ghi nhận.
- Trang công khai rất chậm có thể bị báo lỗi sau giới hạn 12 giây.
- Dịch câu lạ vẫn qua planner và chưa đo sâu độ đúng nội dung dài.
- Ứng dụng mobile đã nối và kiểm chứng với bộ não thật; chưa kiểm chứng bằng giọng thật của Xuân Huy trên điện thoại và ba laptop chưa cài tác nhân.
- Chưa cài tác nhân tay chân lên ba laptop.
- Ba việc thật đầu tiên mới là đề xuất xem/nghe video, đọc chính tả và theo dõi dự án; chưa chốt bằng ghi âm và đo giọng thật.

### 10.2. Rủi ro chính

| Rủi ro | Cách giảm thiểu hiện tại | Phần còn lại |
|---|---|---|
| Nghe sai tên riêng rồi làm sai việc | Từ điển neo ngữ cảnh, hiện câu gốc và câu hiểu, hỏi lại khi lạ ngắn | Cần đo giọng thật và từ nóng |
| Planner bịa target hoặc hành động | JSON schema, tập hành động đóng, kiểm chứng trước thực thi | Câu lạ vẫn cần hồi quy |
| Nội dung web chèn lệnh | Planner chọn hành động không nhận nội dung thô; tóm tắt nghiên cứu chỉ nhận đoạn trích giới hạn và đầu ra không thành hành động; nhãn cảnh báo, cổng an toàn | Đoạn trích vẫn là dữ liệu không tin cậy, cần kiểm chứng số liệu và không để văn bản tóm tắt ra lệnh |
| Mở nhầm địa chỉ riêng | Chặn địa chỉ không công khai và kiểm tra URL cuối | Còn giới hạn kỹ thuật, chi tiết không công khai |
| Việc nguy hiểm chạy ngoài ý muốn | Xác nhận, hết hạn, danh sách cho phép, nút dừng | Người dùng vẫn phải đọc kỹ xác nhận |
| Hồ sơ cá nhân hóa học sai | Chỉ học sửa lỗi rõ, hồi quy, xóa và tắt học | Cần báo cáo điểm cá nhân hóa |
| Máy luôn sẵn sàng bị truy cập trái phép | Mạng riêng, không cổng công cộng, khóa từng máy trong thiết kế | Cần token xác thực trang điều khiển, quản lý khóa và cập nhật hệ thống |
| Giấy phép ASR | Coi là phi thương mại, giữ PhoWhisper dự phòng | Làm rõ trước thương mại hóa |
| Ảnh desktop lộ nội dung khác | Mặc định chụp trang, desktop chỉ khi nói rõ | Người dùng cần cẩn thận khi chia sẻ ảnh |
| Quá khớp bộ kiểm thử | Kỳ vọng ghi trước, hồi quy, fuzz, trang thật | Điểm 100% là hồi quy; cần bộ giữ riêng và giọng thật chưa dùng để sửa |

### 10.3. Việc tiếp theo theo ưu tiên

1. **Chốt ba việc thật và đo giọng thật có bộ giữ riêng**  
   Đề xuất ba việc là xem/nghe video, đọc chính tả và theo dõi dự án. Ghi âm 30–50 câu cho ba việc đó trong điều kiện nằm dùng thật; một nửa dùng để sửa, một nửa cất riêng chỉ để chấm và không dùng để viết luật. Con số của nửa giữ riêng mới đáng đưa vào kết luận độ chính xác. Đo lỗi từ, lỗi tên riêng, hành động cuối và độ trễ từng khâu.

2. **Token xác thực cho trang điều khiển**  
   Thêm xác thực riêng ngoài mạng riêng trước khi cho chạy test, build hoặc code thật. Thiết bị vào được mạng riêng không mặc nhiên có quyền ra lệnh và tự bấm xác nhận.

3. **Điều khiển video/nhạc và đọc chính tả**  
   Làm lệnh media deterministic, đánh dấu Listening, tạm dừng video khi bấm giữ nói và chính tả không tự gửi. Đây là việc rẻ, dùng hằng ngày và làm lỗi giọng thật lộ ra nhanh.

4. **Theo dõi GitHub từ máy bàn**  
   Hỏi nhánh, pull request và CI qua công cụ đã xác thực, đọc lỗi gọn và hiện chi tiết trên điện thoại. Phần này chưa cần tác nhân Windows.

5. **Báo cáo cá nhân hóa**  
   Đo điểm hiểu cách nói của Xuân Huy trước và sau hồ sơ trên bộ giữ riêng, kiểm tra xem, xóa, tắt học và không lưu câu nói thô.

6. **Kiểm chứng ứng dụng mobile với bộ não thật của máy bàn**  
   Nhập địa chỉ và token thật trên điện thoại, đo giọng thật đầu-cuối: trạng thái, lệnh giọng và chữ, ảnh màn hình, bước, xác nhận và dừng.

7. **Tác nhân Windows trước các laptop còn lại**  
   Restaurant OS và C2C nằm trên Windows. Ghép khóa riêng, tách hồ sơ trình duyệt và cổng điều khiển, đo mở ứng dụng, chụp màn hình, bấm theo tên, dừng và phục hồi mất mạng. Tệp lệnh từng repo là danh sách cho phép; commit, push, pull request, migrate và deploy qua xác nhận.

8. **Giảm độ trễ cảm nhận**  
   Hiện chữ nghe được ngay, chảy trạng thái, đệm prompt, định tuyến mô hình và nghe chảy từng phần. Đo A/B điểm đúng trước tốc độ, trên bộ giữ riêng.

9. **Cổng hỏi Muse và tra cứu mới**  
   Thiết kế loại việc được phép hỏi, dữ liệu tối thiểu, nút tắt, ghi nguồn và kiểm chứng kế hoạch trước thực thi.

10. **Mô hình nhìn màn hình dự phòng**  
    Chỉ thử mô hình thị giác nhỏ khi cây giao diện thiếu, đo VRAM, tiếng Việt và tỉ lệ bấm đúng trên máy đích.

11. **Từ khóa đánh thức**  
    Chỉ làm sau bấm giữ để nói ổn định, vì giới hạn micro nền, pin, kích hoạt nhầm và riêng tư.

12. **Rà soát giấy phép và đóng gói**  
    Làm rõ Gipformer, Piper và mọi mô hình trước khi chia sẻ rộng hoặc thương mại hóa.

---

## 11. Cách chạy lại kiểm thử và nơi chứa báo cáo

### 11.1. Nguyên tắc chạy lại

- Chạy trên máy bàn Ubuntu trong mạng riêng, không mở cổng công cộng.
- Ghi kỳ vọng trước khi chạy.
- Việc nguy hiểm chỉ kiểm tra cổng xác nhận rồi hủy.
- Không gửi tin, không đăng nhập tài khoản thật, không thanh toán, không xóa dữ liệu thật.
- Sau mỗi vòng sửa, chạy lại bộ hồi quy chính và nhóm ngữ cảnh.
- Chỉ giữ sửa đổi làm điểm tăng hoặc tốc độ tăng mà không phá câu đúng.
- Sao lưu bản trước mỗi vòng sửa trong thư mục báo cáo của dự án.
- Kết thúc kiểm thử phải kiểm tra health, không còn việc chờ xác nhận và dịch vụ vẫn hoạt động.

### 11.2. Bộ kiểm thử chính

Các runner và dữ liệu nằm trong thư mục dự án trên máy bàn, dưới `bench/`:

- bộ 54 câu mốc 5;
- nhóm ngữ cảnh 12 câu;
- bộ mở rộng 126 câu;
- năm bài demo;
- đường audio giọng tổng hợp;
- độ trễ câu lạ;
- trang công khai, ứng dụng desktop, hỏi đáp;
- chuỗi ghép, bấm theo tên, tên riêng Việt;
- an toàn và chống chèn lệnh;
- lỗi và phục hồi;
- việc hằng ngày;
- đa cửa sổ;
- fuzz câu lệnh.

Tên tệp chi tiết nằm trong từng báo cáo vòng. Khi chạy lại, dùng runner tương ứng trong `bench/` và so với JSON baseline, final của vòng gần nhất. Không sao chép số điểm cũ thành kết quả mới nếu chưa chạy lại.

### 11.3. Nơi chứa báo cáo chi tiết

Trên máy bàn Ubuntu, trong thư mục dự án trợ lý:

- `bench/moc-1-bao-cao.md` — đo planner và ASR;
- `bench/moc-2-bao-cao.md` — vòng khép kín tối thiểu;
- `bench/moc-3-bao-cao.md` — giọng thật đầu tiên và sửa lỗi;
- `bench/moc-4-bao-cao.md` — mở ứng dụng đúng ý;
- `bench/moc-5-training-bao-cao.md` — bộ 54 câu và ngữ cảnh 12 câu;
- `bench/training-lien-tuc-bao-cao.md` — vòng A–G và các vòng tiếp theo;
- các tệp JSON trong `bench/` — dữ liệu từng vòng;
- các bản sao lưu máy chủ trong `bench/` — đường quay lui trước mỗi vòng sửa.

Trong kho ứng dụng mobile:

- `README.md` — kiến trúc đa máy, giao diện và bước nối API;
- `TAI-LIEU-TONG-HOP.md` — tài liệu này;
- mã nguồn PWA và biểu tượng SVG.

Báo cáo nghiên cứu gốc và báo cáo video được lưu riêng trong không gian làm việc của dự án; tài liệu này chỉ trích kết luận và số cần thiết, không sao chép toàn bộ nguồn.

### 11.4. Tiêu chí đạt cho vòng tiếp theo

Một vòng chỉ được coi là đạt khi:

- điểm bộ chính không giảm;
- nhóm ngữ cảnh không giảm;
- ca an toàn đạt trọn;
- không còn việc chờ xác nhận sau kiểm thử;
- health OK;
- lỗi còn lại được ghi rõ;
- phần chưa đo bằng giọng thật không bị tuyên bố là đã đạt.

---

## Kết luận

Trợ lý đã đi từ ý tưởng nằm cầm điện thoại ra lệnh tới vòng thật trên máy bàn Ubuntu: nghe tiếng Việt gần như tức thì, hiểu lệnh quen bằng quy tắc cứng dưới một giây trong nhiều bộ đo, dùng planner local cho câu lạ, điều khiển Chrome và một số ứng dụng, kiểm chứng bằng trạng thái và ảnh màn hình, dừng và xác nhận việc nguy hiểm.

Điểm mạnh hiện tại là vòng thật đã chạy, riêng tư và có nhật ký đo. Điểm yếu chính là bằng chứng giọng thật còn ít, điểm cao chủ yếu là hồi quy trên bộ đã sửa, tên riêng khi nghe còn yếu, planner câu lạ chậm, trang điều khiển chưa có token riêng và chưa điều khiển thật ba laptop. Đường phát triển đúng là chốt ba việc dùng lúc nằm, đo giọng thật bằng bộ giữ riêng, thêm xác thực, làm media và chính tả, theo dõi GitHub, nối ứng dụng mobile với API thật, thêm tác nhân Windows trước, tra cứu thông tin mới có nguồn và chỉ hỏi trợ lý cloud cho việc khó khi Xuân Huy cho phép.

## Phụ lục đổi kiến trúc tối 23/12/2026

Xuân Huy chốt đổi kiến trúc ngay sau khi giọng thật vấp hai câu liên tiếp
(mở video tên riêng bị cổng mơ hồ chặn; "open Gemini" nghe đúng nhưng
không mở) và nhận xét cái gì cũng phải thêm luật. Hướng vá luật từng câu
bị bỏ: điểm hồi quy cao không còn được coi là bằng chứng dùng thật tốt.

Kiến trúc mới: planner gọn là đường chính cho câu lạ có động từ + đối
tượng rõ, công cụ cố định, kế hoạch JSON kiểm chứng, việc nguy hiểm vẫn
chờ xác nhận. Trang/ứng dụng/tên riêng/biệt danh nằm trong tệp đăng ký
dữ liệu local sửa được, khớp mờ, nhiều ứng viên hiện nút chọn. Học từ sửa
lỗi qua nút chọn cách hiểu: lưu cặp nghe-sai → đúng trong hồ sơ local,
xem/xóa/tắt học được, không lưu audio thô. Luật cố định chỉ giữ media tức
thì, dừng, xác nhận nguy hiểm và lệnh thật rõ ràng. Ba việc thật ưu tiên:
xem/nghe video, đọc chính tả không tự gửi, theo dõi dự án/GitHub; câu
ngoài ba việc đi planner + công cụ chung. Đánh giá bằng bộ giữ riêng chưa
từng dùng để sửa, điểm lần đầu, không sửa theo nguyên văn rồi chấm lại.
Cổng hỏi Muse cho việc khó chỉ là thiết kế, chưa gửi dữ liệu ra ngoài.

Số đo đổi kiến trúc: bộ giữ riêng 24 câu lạ niêm phong trước khi chạy,
planner gọn Qwen3-8B đạt 21/24 lần đầu, hỏi lại 0, trung vị khoảng
4,1 giây; prompt cũ 19/24, trung vị khoảng 4,9 giây; Qwen2.5-3B gọn
17/24, trung vị khoảng 1,0 giây nhưng yếu hơn nên chỉ giữ dự phòng.
Không sửa theo nguyên văn bộ giữ riêng. Kiểm chứng thật: "open Gemini"
mở đúng trang Gemini qua sổ đăng ký khoảng 2,1 giây, mở video tên riêng
mới trên YouTube và tìm clip lạ đều mở đúng, việc xóa chờ xác nhận rồi
hủy an toàn, học/xóa cặp sửa lỗi hoạt động, token ghép nối không đổi.
Giới hạn còn lại: planner vẫn nhầm mở ứng dụng/mở trang với tên chưa có
trong sổ đăng ký, câu kiến thức có ca rất chậm và lẫn chữ Hán, hỏi trạng
thái kho GitHub bằng cách nói lạ còn rơi planner mở tìm kiếm. Chưa kiểm
chứng đủ giọng thật của Xuân Huy.
