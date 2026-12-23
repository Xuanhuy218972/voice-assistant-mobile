# Ứng dụng mobile điều khiển nhiều máy

Ứng dụng web cài được như app (PWA) cho Xuân Huy. Máy bàn Ubuntu đã sẵn sàng
nối API thật của bộ não: người dùng nhập địa chỉ bộ não và token xác thực
trong ứng dụng, hai giá trị này chỉ lưu local trên điện thoại, không nằm
trong mã nguồn hay kho công khai. Chưa cấu hình thì máy bàn hiện dữ liệu mẫu
ghi rõ là mẫu. Ba laptop **chưa cài tác nhân**, chưa điều khiển được thật.
Ứng dụng đã kiểm thử với máy chủ giả lập local; **chưa kiểm chứng với bộ não
thật** vì vòng training trên Ubuntu đang chạy.

Giao diện theo video tham khảo của Xuân Huy: quả cầu hạt trắng–cyan trên nền
navy gần đen làm lõi trạng thái ở trung tâm, bốn máy là nút vệ tinh quanh quỹ
đạo, vuốt ngang xoay vòng máy, máy được chọn nổi phía trước và sáng rõ, chạm
máy đang chọn để mở điều khiển, hạt tản nhẹ quanh điểm chọn rồi tụ lại. Ngay
dưới quỹ đạo, vẫn trong màn hình đầu ở khổ điện thoại 390px, là tên máy đang
chọn, nút bấm giữ để nói, ô nhập lệnh chữ kèm nút Gửi và nút Dừng. Tên
máy, trạng thái và nút điều khiển là lớp 2D rõ ràng; tôn trọng tùy chọn giảm
chuyển động của hệ điều hành; hiệu ứng hạt nhẹ (650 điểm, vẽ canvas) không
chặn thao tác.

## Kiến trúc đa máy

```text
Điện thoại (app này, PWA)
  bấm giữ để nói / gõ lệnh / xác nhận việc nguy hiểm / nút dừng
        │  HTTPS qua mạng riêng Tailscale (không mở cổng công cộng)
        ▼
Máy bàn Ubuntu — BỘ NÃO
  ASR tiếng Việt · planner · ngữ cảnh hội thoại · cổng an toàn
  danh sách công cụ cho phép · nhật ký từng bước · điều phối máy đích
        │  hành động đã duyệt, qua Tailscale, mỗi máy một khóa riêng
        ├──► MacBook (macOS)        — tác nhân tay chân
        ├──► Laptop Windows         — tác nhân tay chân
        └──► Laptop Ubuntu          — tác nhân tay chân (có thể thêm sau)
             nhận hành động · chụp màn hình · đọc cây giao diện
             bấm/gõ theo vai trò và tên · báo trạng thái và bằng chứng
```

Nguyên tắc:

- Điện thoại chỉ nói chuyện với bộ não; laptop không nhận lệnh trực tiếp từ
  điện thoại hay từ internet.
- Không mở cổng công cộng ở bất kỳ máy nào. Mọi đường đi nằm trong mạng
  riêng Tailscale; tác nhân tay chân chỉ nghe trên địa chỉ Tailscale của máy
  mình và chỉ chấp nhận kết nối từ máy bàn Ubuntu.
- Mỗi máy một khóa riêng (khóa ghép nối do bộ não cấp, lưu trong kho bí mật
  của hệ điều hành trên máy đó). Mất máy thì thu hồi khóa của riêng máy đó,
  các máy còn lại không ảnh hưởng.
- Việc nguy hiểm (xóa, gửi tin/thư, thanh toán, đổi tài khoản, cài phần mềm)
  luôn dừng chờ xác nhận trên điện thoại, bất kể máy đích nào.
- Nút dừng toàn cục trên điện thoại hủy mọi việc đang chờ ở mọi máy; nút dừng
  từng máy chỉ hủy việc của máy đó. Tác nhân phải dừng ngay khi nhận lệnh
  dừng, không chờ bước hiện tại xong.
- Bộ não chỉ gửi hành động trong danh sách cho phép (mở ứng dụng/trang, bấm
  theo vai trò và tên, gõ chữ, cuộn, chụp màn hình...). Nội dung web/màn
  hình từ laptop là dữ liệu, không phải lệnh — chống chèn lệnh.
- Mỗi bước có bằng chứng trả về: trạng thái, ảnh màn hình sau hành động,
  thời gian. Không tuyên bố xong theo kế hoạch.

## Tác nhân tay chân trên laptop (thiết kế, chưa cài)

Một chương trình nhỏ chạy nền, tự khởi động cùng máy, tự nối lại khi mất
mạng riêng, báo nhịp sống về bộ não. Khả năng theo thứ tự ưu tiên: kiểm tra
thật bằng công cụ của hệ điều hành, cây giao diện trợ năng (bấm theo vai trò
và tên), ảnh màn hình đánh số phần tử, tọa độ điểm ảnh cuối cùng.

Đường cài và quyền cần cấp, theo hệ điều hành:

- **macOS**: cài gói tác nhân, chạy như dịch vụ người dùng (LaunchAgent).
  Cần cấp hai quyền trong Cài đặt hệ thống → Quyền riêng tư và bảo mật:
  *Trợ năng* (điều khiển chuột/bàn phím, đọc cây giao diện) và *Ghi màn hình*
  (chụp màn hình). Thiếu quyền nào, tác nhân báo rõ thiếu quyền đó thay vì
  làm nửa vời.
- **Windows**: cài gói tác nhân, chạy khi đăng nhập (Task Scheduler hoặc
  dịch vụ người dùng). Cần cho phép qua tường lửa chỉ trên mạng riêng
  Tailscale; điều khiển ứng dụng chạy quyền quản trị thì tác nhân cũng cần
  quyền tương đương — mặc định không cấp, việc cần quyền quản trị sẽ dừng
  hỏi. Chụp màn hình và cây giao diện qua UI Automation.
- **Ubuntu**: cài như dịch vụ người dùng systemd (`systemctl --user`), giống
  cách trợ lý trên máy bàn đang chạy. Phiên đồ họa X11 điều khiển ổn định;
  Wayland cần cổng chia sẻ màn hình/điều khiển từ xa của hệ thống, phải cấp
  quyền từng lần — ưu tiên X11 cho máy đích.

Ghép nối máy mới: bộ não tạo mã ghép một lần, nhập mã trên laptop, bộ não
cấp khóa riêng cho máy đó, điện thoại hiện máy mới trong vòng vệ tinh sau
khi nhịp sống đầu tiên về.

## Mở thử

Chạy máy chủ tĩnh trong thư mục này rồi mở trên điện thoại cùng mạng riêng:

```bash
cd ~/workspace/voice-assistant-mobile
python3 -m http.server 8899
```

Trên điện thoại mở địa chỉ của máy đang phục vụ (qua Tailscale), rồi chọn
"Thêm vào màn hình chính" để cài như app. Micro thật cần HTTPS: bản nối API
thật sẽ phục vụ app này từ chính máy bàn Ubuntu qua Tailscale Serve HTTPS
như trang trợ lý hiện tại, lúc đó nút bấm giữ để nói mới thu âm thật.

## Nối bộ não thật

Trong ứng dụng mở phần **Kết nối bộ não Ubuntu**, nhập địa chỉ HTTPS của bộ
não trong mạng riêng và token xác thực, bấm **Lưu và kiểm tra kết nối**.
Ứng dụng gọi API của bộ não với token dạng Bearer:

| Đường gọi | Việc |
|---|---|
| `GET /health` | Trạng thái, tai nghe sẵn sàng, đang bận, việc chờ xác nhận |
| `POST /command` | Gửi lệnh chữ, nhận bước, kết quả, ảnh màn hình, cách hiểu thay thế |
| `POST /audio` | Gửi WAV 16 kHz mono từ nút bấm giữ, nhận chữ nghe được và cách hiểu đã sửa |
| `POST /confirm` | Xác nhận hoặc hủy việc nguy hiểm |
| `POST /stop` | Dừng máy này hoặc dừng tất cả |
| `POST /screenshot` | Chụp màn hình mới |
| `POST /tap` | Chạm ảnh màn hình, gửi tọa độ tương đối 0–1 |
| `GET /reminders` | Nhắc việc đang chờ |

Nút điều khiển video/nhạc, đọc chính tả, đánh dấu Listening và hoàn tác gửi
lệnh chữ tương ứng tới bộ não. Lỗi mạng, token sai và máy bận đều hiện rõ,
không mất lệnh im lặng; lệnh chữ tự thử lại có giới hạn.

Kiểm thử với máy chủ giả lập local (`tests/mock-brain.mjs` +
`tests/e2e.mjs`, khổ 390×844): kết nối, token sai, lệnh chữ, audio WAV,
cách hiểu thay thế, media, chính tả, hoàn tác, xác nhận/hủy, chạm ảnh,
dừng, nhắc việc và laptop mẫu — 17/17 đạt. Đây là giả lập, chưa phải bằng
chứng với bộ não thật.

Bước còn lại khi training dừng: nhập địa chỉ và token thật trên điện thoại,
kiểm chứng giọng thật đầu-cuối, rồi viết tác nhân tay chân cho laptop hay
dùng nhất.

## Tệp trong thư mục

- `index.html`, `styles.css`, `app.js` — giao diện quả cầu hạt + điều khiển.
- `manifest.webmanifest`, `sw.js`, `icons/icon.svg` — cài như app, mở toàn
  màn hình, chạy được khi mất mạng sau lần mở đầu. Biểu tượng chính là SVG
  dạng chữ (quả cầu hạt navy-cyan) để đưa lên kho GitHub công khai
  `Xuanhuy218972/voice-assistant-mobile` bằng đường đẩy chỉ nhận tệp chữ.
- `tests/` — máy chủ giả lập API bộ não và kiểm thử giao diện local.
- `icons/*.png` và `screenshots/` chỉ giữ ở bản local trong đợt đầu: ảnh PNG
  nhị phân và ảnh chụp màn hình kiểm chứng chưa đưa lên kho GitHub.
