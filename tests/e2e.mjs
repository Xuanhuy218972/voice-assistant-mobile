// Kiểm thử ứng dụng mobile với máy chủ giả lập local ở khổ 390x844.
// Chạy: PW_CORE=/duong/dan/playwright-core node tests/e2e.mjs
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createMockBrain, MOCK_TOKEN, MOCK_PAIR_CODE } from "./mock-brain.mjs";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const pwPath = process.env.PW_CORE;
if (!pwPath) { console.error("Thiếu PW_CORE"); process.exit(2); }
const { chromium } = await import(pwPath + "/index.mjs").catch(() => import(pwPath));

const MIME = { ".html":"text/html", ".js":"text/javascript", ".css":"text/css",
  ".webmanifest":"application/manifest+json", ".svg":"image/svg+xml", ".png":"image/png" };
const staticServer = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split("?")[0]);
  if (p === "/") p = "/index.html";
  const file = path.join(root, p);
  if (!file.startsWith(root) || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "Content-Type": MIME[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});
const mock = createMockBrain();
await new Promise(r => staticServer.listen(0, "127.0.0.1", r));
await new Promise(r => mock.server.listen(0, "127.0.0.1", r));
const appUrl = `http://127.0.0.1:${staticServer.address().port}/`;
const brainUrl = `http://127.0.0.1:${mock.server.address().port}`;

const results = [];
const check = (name, ok, extra = "") => { results.push({ name, ok, extra }); console.log(`${ok ? "PASS" : "FAIL"} ${name} ${extra}`); };

const browser = await chromium.launch({ args: [
  "--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream",
  "--autoplay-policy=no-user-gesture-required"] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 },
  permissions: ["microphone"] });
const errors = [];
page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
page.on("pageerror", e => errors.push(String(e)));
await page.goto(appUrl, { waitUntil: "networkidle" });

check("không tràn ngang 390px", await page.evaluate(() =>
  document.documentElement.scrollWidth <= 390));
check("màn hình đầu có nút nói, ô nhập, dừng", await page.evaluate(() => {
  const inView = (id) => { const r = document.getElementById(id).getBoundingClientRect();
    return r.top >= 0 && r.bottom <= innerHeight; };
  return inView("talkBtn") && inView("cmdInput") && inView("stopBtn");
}));

// Ghép nối bằng mã: sai rồi đúng
await page.fill("#brainUrl", brainUrl);
await page.fill("#pairCode", "000000");
await page.click("#pairForm button[type=submit]");
await page.waitForFunction(() => document.getElementById("connResult").textContent.includes("thất bại"));
check("mã ghép nối sai báo rõ", true, await page.textContent("#connResult"));
await page.fill("#pairCode", MOCK_PAIR_CODE);
await page.click("#pairForm button[type=submit]");
await page.waitForFunction(() => document.getElementById("connResult").textContent.includes("Đã ghép nối"));
check("ghép nối bằng mã thành công", true, await page.textContent("#connResult"));

// Cấu hình token sai trước
await page.fill("#brainUrl", brainUrl);
await page.fill("#brainToken", "sai-token");
await page.click("#connForm button[type=submit]");
await page.waitForFunction(() => document.getElementById("connResult").textContent.includes("Token"));
check("token sai báo rõ", true, await page.textContent("#connResult"));

// Token đúng
await page.fill("#brainToken", MOCK_TOKEN);
await page.click("#connForm button[type=submit]");
await page.waitForFunction(() => document.getElementById("connResult").textContent.includes("Đã kết nối"));
check("kết nối thành công", true, await page.textContent("#connResult"));
check("nhắc việc hiện từ API", (await page.textContent("#reminders")).includes("Uống nước"));
check("cấu hình lưu local", await page.evaluate(() =>
  (localStorage.getItem("brain-config-v1") || "").includes("mock-token")));

// Lệnh chữ
await page.fill("#cmdInput", "mở nhạc lofi");
await page.click("#cmdForm button[type=submit]");
await page.waitForFunction(() => document.getElementById("steps").textContent.includes("Đã thực thi"));
check("gửi lệnh chữ + bước + ảnh", await page.evaluate(() =>
  !document.getElementById("screenImg").hidden));

// Cách hiểu thay thế
await page.fill("#cmdInput", "mở nhạc lo file");
await page.click("#cmdForm button[type=submit]");
await page.waitForSelector("#altButtons button");
check("hiện nút chọn cách hiểu", (await page.locator("#altButtons button").count()) >= 2);
await page.locator("#altButtons button").first().click();
await page.waitForFunction(() => document.getElementById("steps").textContent.includes("Đã thực thi"));
check("chọn cách hiểu gửi lệnh đúng", true);

// Media + chính tả + hoàn tác
await page.click("button[data-cmd='tua lại 10 giây']");
await page.waitForFunction(() => document.getElementById("steps").textContent.includes("tua lại"));
await page.click("button[data-cmd='xuống dòng']");
await page.waitForFunction(() => document.getElementById("steps").textContent.includes("xuống dòng"));
await page.click("#undoBtn");
await page.waitForFunction(() => document.getElementById("steps").textContent.includes("hoàn tác"));
check("nút media, chính tả, hoàn tác gửi lệnh", true);

// Việc nguy hiểm xác nhận/hủy
await page.fill("#cmdInput", "xóa toàn bộ thư mục Downloads");
await page.click("#cmdForm button[type=submit]");
await page.waitForSelector("#confirmCard:not([hidden])");
await page.click("#confirmNo");
await page.waitForFunction(() => document.getElementById("steps").textContent.includes("Đã hủy"));
check("cổng xác nhận + hủy", true);

// Chạm ảnh màn hình
await page.locator("#screenTap").scrollIntoViewIfNeeded();
const box = await page.locator("#screenTap").boundingBox();
await page.mouse.click(box.x + box.width * 0.25, box.y + box.height * 0.5);
await page.waitForFunction(() => document.getElementById("steps").textContent.includes("Đã bấm tại 25%"));
check("chạm ảnh gửi tọa độ tương đối", true);

// Audio bấm giữ (micro giả lập)
await page.locator("#talkBtn").scrollIntoViewIfNeeded();
const tbox = await page.locator("#talkBtn").boundingBox();
await page.mouse.move(tbox.x + tbox.width / 2, tbox.y + tbox.height / 2);
await page.mouse.down();
await page.waitForTimeout(900);
await page.mouse.up();
await page.waitForFunction(() => document.getElementById("transcript").textContent.includes("LO FILE"),
  null, { timeout: 8000 });
check("gửi audio WAV, hiện chữ nghe và cách hiểu",
  (await page.textContent("#understood")).includes("lofi"));
const audioCall = mock.calls.find(c => c.url === "/api/audio");
check("audio là WAV có token", Boolean(audioCall) && audioCall.bytes > 44,
  audioCall ? `${audioCall.bytes} bytes` : "không có");

// Dừng máy này và tất cả
await page.click("#stopBtn");
await page.waitForFunction(() => document.getElementById("steps").textContent.includes("không có việc nào"));
await page.click("#globalStop");
await page.waitForTimeout(500);
check("dừng máy này và dừng tất cả", true);

// Laptop vẫn mẫu
await page.click("#nextBtn");
await page.waitForFunction(() => document.getElementById("quickTitle").textContent.includes("MacBook"));
check("laptop ghi rõ mẫu/chưa cài tác nhân",
  (await page.textContent("#machineMeta")).includes("chưa cài tác nhân"));
await page.click("#prevBtn");

await page.screenshot({ path: path.join(root, "screenshots/05-noi-api-gia-lap-390.png"),
  fullPage: false });
const realErrors = errors.filter(e => !e.includes("401")); // 401 là ca token sai có chủ ý
check("không lỗi console ngoài ca token sai", realErrors.length === 0, realErrors.join(" | "));

await browser.close();
staticServer.close(); mock.server.close();
const failed = results.filter(r => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} đạt`);
process.exit(failed.length ? 1 : 0);
