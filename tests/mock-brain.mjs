// Máy chủ giả lập đúng hình dạng API thật của bộ não Ubuntu.
// Token/mã giả lập chỉ dùng cho kiểm thử, không phải giá trị thật.
import http from "node:http";

export const MOCK_TOKEN = "mock-token-for-tests";
export const MOCK_PAIR_CODE = "123456";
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
      const path = req.url.split("?")[0];
      let json = {};
      try { json = JSON.parse(body.toString("utf8") || "{}"); } catch {}
      if (path === "/api/pair") {
        if (String(json.code) === MOCK_PAIR_CODE)
          return send(200, { status:"done", token: MOCK_TOKEN, message:"Đã ghép nối (giả lập)" });
        return send(401, { status:"error", message:"Mã ghép nối sai hoặc đã hết hạn." });
      }
      if (auth !== "Bearer " + MOCK_TOKEN)
        return send(401, { status:"unauthorized", message:"Thiếu hoặc sai token điều khiển." });
      if (path === "/health") return send(200, { ok:true, asr_ready:true,
        planner_model:"mock-planner", busy:false, pending_confirmation:false, reminders_pending:1 });
      if (path === "/api/status") return send(200, { ok:true, asr_ready:true,
        planner_model:"mock-planner", busy:false, pending_confirmation:false, pending:null,
        reminders:[{ id:"r1", text:"Uống nước", at:Date.now() + 3600e3 }],
        page:{ url:"https://example.invalid/", title:"Trang giả lập" } });
      if (path === "/api/command") {
        const text = json.text || "";
        if (text.includes("xóa"))
          return send(200, { status:"awaiting_confirmation", transcript:text,
            message:"Việc nguy hiểm: " + text + ". Bạn xác nhận chứ?", steps:[] });
        if (text.includes("lo file"))
          return send(200, { status:"ask_user", transcript:text,
            message:"Chưa chắc cách hiểu, bạn chọn giúp mình nhé.",
            options:[{ label:"Mở nhạc lofi", command:"mở nhạc lofi" },
                     { label:"Mở nhạc lo-fi trên YouTube", command:"mở nhạc lofi trên YouTube" }],
            steps:[{ action:"ask_user", target:"", result:"Chờ chọn cách hiểu" }] });
        return send(200, { status:"done", transcript:text,
          message:"Đã thực thi (giả lập): " + text,
          steps:[{ action:"quick_exec", target:text, result:"Đã thực thi" }],
          screenshot_url: PIXEL });
      }
      if (path === "/api/audio") {
        const isWav = body.slice(0, 4).toString() === "RIFF";
        return send(200, { status:"done", raw_transcript:"MỞ NHẠC LO FILE",
          transcript:"mở nhạc lofi", asr:{ text:"MỞ NHẠC LO FILE", ms:60, audio_s:1 },
          wav_ok:isWav, bytes: body.length,
          message:"Đã mở nhạc lofi (giả lập)",
          steps:[{ action:"open_url", target:"nhạc lofi", result:"Đã mở" }],
          screenshot_url: PIXEL });
      }
      if (path === "/api/confirm") return send(200, { status: json.approve ? "done" : "cancelled",
        message: json.approve ? "Đã xác nhận việc nguy hiểm (giả lập)" : "Đã hủy việc nguy hiểm", steps:[] });
      if (path === "/api/stop") return send(200, { status:"idle",
        message:"Hiện không có việc nào đang chạy.", steps:[] });
      if (path === "/api/tap") return send(200, { status:"done",
        message:`Đã bấm tại ${Math.round(json.x_ratio*100)}%, ${Math.round(json.y_ratio*100)}% (giả lập)`,
        steps:[], screenshot_url: PIXEL });
      if (path === "/api/choice") return send(200, { status:"done", message:"Đã ghi lựa chọn (giả lập)" });
      if (path === "/api/media/pause") return send(200, { status:"done", paused:true, message:"Đã tạm dừng (giả lập)" });
      if (path === "/api/tts") {
        res.writeHead(200, { "Content-Type":"audio/wav", "Access-Control-Allow-Origin":"*" });
        return res.end(Buffer.from("RIFF....WAVEfmt "));
      }
      return send(404, { status:"error", message:"not found" });
    });
  });
  return { server, calls };
}
