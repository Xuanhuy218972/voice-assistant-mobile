// Máy chủ giả lập API bộ não để kiểm thử ứng dụng mobile tại local.
// Token giả lập chỉ dùng cho kiểm thử, không phải token thật.
import http from "node:http";

export const MOCK_TOKEN = "mock-token-for-tests";
// Ảnh PNG 1x1 trong suốt dạng data URL để kiểm tra hiển thị ảnh màn hình.
const PIXEL = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAwMCAO+ip1sAAAAASUVORK5CYII=";

export function createMockBrain() {
  const calls = [];
  const server = http.createServer((req, res) => {
    const send = (code, obj) => {
      res.writeHead(code, { "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "Authorization, Content-Type, X-Machine",
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS" });
      res.end(JSON.stringify(obj));
    };
    if (req.method === "OPTIONS") return send(204, {});
    let body = Buffer.alloc(0);
    req.on("data", (c) => body = Buffer.concat([body, c]));
    req.on("end", () => {
      const auth = req.headers.authorization || "";
      calls.push({ method: req.method, url: req.url, auth,
        contentType: req.headers["content-type"] || "", bytes: body.length,
        text: body.toString("utf8").slice(0, 500) });
      if (auth !== "Bearer " + MOCK_TOKEN)
        return send(401, { error: "unauthorized" });
      const path = req.url.split("?")[0];
      let json = {};
      try { json = JSON.parse(body.toString("utf8") || "{}"); } catch {}
      if (path === "/health") return send(200, { ok:true, asr_ready:true,
        planner_model:"mock-planner", busy:false, pending_confirmation:false,
        page:{ url:"https://example.invalid/", title:"Trang giả lập" } });
      if (path === "/reminders") return send(200, { reminders:[
        { text:"Uống nước", at:new Date(Date.now() + 3600e3).toISOString() }] });
      if (path === "/command") {
        if ((json.text || "").includes("xóa"))
          return send(200, { ok:true, understood: json.text,
            steps:["Việc nguy hiểm, chờ xác nhận"], pending_confirmation:"Xóa toàn bộ thư mục Downloads?" });
        if ((json.text || "").includes("lo file"))
          return send(200, { ok:true, transcript: json.text,
            alternatives:["mở nhạc lofi", "mở nhạc lo-fi trên YouTube"],
            steps:["Chưa chắc cách hiểu, chờ chọn"] });
        return send(200, { ok:true, understood: json.text,
          steps:[`Đã nhận lệnh: ${json.text}`, "Đã thực thi (giả lập)"],
          result:"Hoàn thành (giả lập)", screenshot: PIXEL });
      }
      if (path === "/audio") {
        const isWav = body.slice(0, 4).toString() === "RIFF";
        return send(200, { ok:true, transcript:"MỞ NHẠC LO FILE",
          understood:"mở nhạc lofi", wav_ok:isWav, bytes: body.length,
          steps:["Đã nghe giọng nói (giả lập)", "Đã mở nhạc lofi (giả lập)"],
          screenshot: PIXEL });
      }
      if (path === "/confirm") return send(200, { ok:true,
        steps:[json.approved ? "Đã xác nhận việc nguy hiểm (giả lập)" : "Đã hủy việc nguy hiểm"] });
      if (path === "/stop") return send(200, { ok:true,
        steps:[json.scope === "all" ? "ĐÃ DỪNG TẤT CẢ MÁY (giả lập)" : "Đã dừng máy này (giả lập)"] });
      if (path === "/screenshot") return send(200, { ok:true,
        result:"Đã chụp màn hình mới (giả lập)", screenshot: PIXEL });
      if (path === "/tap") return send(200, { ok:true,
        steps:[`Đã bấm tại ${(json.x*100).toFixed(0)}%, ${(json.y*100).toFixed(0)}% (giả lập)`],
        screenshot: PIXEL });
      return send(404, { error: "not found" });
    });
  });
  return { server, calls };
}
