"use strict";
/* Ứng dụng điều khiển đa máy.
   Máy bàn Ubuntu: dùng API thật của bộ não khi người dùng đã nhập địa chỉ
   và token (lưu local trên điện thoại, không có trong mã nguồn).
   Ba laptop: trạng thái mẫu, chưa cài tác nhân — ghi rõ là mẫu. */
const MACHINES = [
  { id:"desktop-ubuntu", name:"Máy bàn Ubuntu", short:"Máy bàn", icon:"🖥️", os:"Ubuntu",
    role:"Bộ não", real:true },
  { id:"macbook", name:"MacBook", short:"MacBook", icon:"💻", os:"macOS",
    role:"Tay chân", real:false, stateLabel:"Ngoại tuyến (mẫu)",
    meta:"Tay chân · macOS · chưa cài tác nhân, dữ liệu mẫu" },
  { id:"laptop-windows", name:"Laptop Windows", short:"Windows", icon:"💻", os:"Windows",
    role:"Tay chân", real:false, stateLabel:"Ngoại tuyến (mẫu)",
    meta:"Tay chân · Windows · chưa cài tác nhân, dữ liệu mẫu" },
  { id:"laptop-ubuntu", name:"Laptop Ubuntu", short:"Laptop Ubuntu", icon:"💻", os:"Ubuntu",
    role:"Tay chân", real:false, stateLabel:"Chưa cài tác nhân",
    meta:"Tay chân · Ubuntu · có thể thêm sau, dữ liệu mẫu" },
];
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
let selected = 0;
let angle = 0, targetAngle = 0;
const $ = (id) => document.getElementById(id);
const stage = $("stage"), satsEl = $("satellites"), dotsEl = $("dots");

/* ---------- Cấu hình kết nối (chỉ lưu trên điện thoại) ---------- */
const CFG_KEY = "brain-config-v1";
let cfg = { url: location.protocol.startsWith("http") ? location.origin : "", token:"" };
try { cfg = { ...cfg, ...JSON.parse(localStorage.getItem(CFG_KEY) || "{}") }; } catch {}
let brainOnline = false, brainBusy = false, lastHealth = null;

function saveCfg() {
  localStorage.setItem(CFG_KEY, JSON.stringify(cfg));
  if (cfg.token) document.cookie = "va_token=" + encodeURIComponent(cfg.token) +
    "; path=/; SameSite=Strict" + (location.protocol === "https:" ? "; Secure" : "");
}
function brainConfigured() { return Boolean(cfg.url && cfg.token); }

async function api(path, options = {}, retries = 1) {
  if (!brainConfigured()) throw new Error("Chưa cấu hình địa chỉ bộ não.");
  const url = cfg.url.replace(/\/+$/, "") + path;
  let lastErr = null;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        ...options,
        headers: {
          ...(options.body && typeof options.body === "string"
            ? { "Content-Type": "application/json" } : {}),
          ...(cfg.token ? { "Authorization": "Bearer " + cfg.token } : {}),
          ...(options.headers || {}),
        },
      });
      let data = null;
      try { data = await res.json(); } catch {}
      if (res.status === 401 || res.status === 403)
        throw Object.assign(new Error("Token xác thực sai hoặc đã hết hạn. Nhập lại token trong phần Kết nối bộ não."), { noRetry:true });
      if (res.status === 409)
        throw Object.assign(new Error("Bộ não đang bận làm việc khác. Chờ một lát rồi gửi lại, lệnh chưa bị mất."), { noRetry:true });
      if (!res.ok)
        throw new Error((data && (data.error || data.message)) || `Bộ não trả lỗi ${res.status}.`);
      return data || {};
    } catch (e) {
      lastErr = e;
      if (e.noRetry || attempt === retries) break;
      await new Promise(r => setTimeout(r, 1200)); // thử lại có giới hạn
    }
  }
  if (lastErr && lastErr.name === "TypeError")
    throw new Error("Không tới được bộ não. Kiểm tra mạng riêng đã bật và địa chỉ đúng chưa. Lệnh chưa được gửi.");
  throw lastErr;
}

/* ---------- Quỹ đạo máy ---------- */
const satButtons = MACHINES.map((m, i) => {
  const b = document.createElement("button");
  b.type = "button"; b.className = "satellite"; b.setAttribute("role", "option");
  b.innerHTML = `<span class="icon" aria-hidden="true">${m.icon}</span>` +
    `<span class="name">${m.short}</span>` +
    `<span class="state"><span class="dot"></span><span class="state-text"></span></span>`;
  b.addEventListener("click", () => {
    if (i === selected) $("controlPanel").scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    else select(i);
  });
  satsEl.appendChild(b);
  dotsEl.appendChild(document.createElement("span"));
  return b;
});
function machineState(m) {
  if (!m.real) return { cls: m.id === "laptop-ubuntu" ? "pending" : "offline", label: m.stateLabel };
  if (!brainConfigured()) return { cls:"pending", label:"Chưa kết nối" };
  if (brainOnline) return { cls:"online", label: brainBusy ? "Đang làm việc" : "Trực tuyến" };
  return { cls:"offline", label:"Không tới được" };
}
function layout() {
  const w = stage.clientWidth, h = stage.clientHeight;
  const cx = w / 2, cy = h * 0.47, rx = Math.min(w * 0.325, 124), ry = Math.min(h * 0.31, 80);
  MACHINES.forEach((m, i) => {
    const a = angle + i * (Math.PI / 2) + Math.PI / 2;
    const x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry;
    const depth = (Math.sin(a) + 1) / 2;
    const b = satButtons[i], st = machineState(m);
    b.style.left = x + "px"; b.style.top = y + "px";
    b.style.transform = `scale(${0.78 + depth * 0.34})`;
    b.style.opacity = String(0.55 + depth * 0.45);
    b.style.zIndex = String(10 + Math.round(depth * 10));
    b.classList.toggle("is-selected", i === selected);
    b.setAttribute("aria-selected", i === selected ? "true" : "false");
    b.querySelector(".state").className = "state state-" + st.cls;
    b.querySelector(".state-text").textContent = st.label;
  });
  [...dotsEl.children].forEach((d, i) => d.classList.toggle("on", i === selected));
}
function select(i) {
  const prev = selected;
  selected = (i + MACHINES.length) % MACHINES.length;
  let diff = prev - selected;
  if (diff > 2) diff -= MACHINES.length;
  if (diff < -2) diff += MACHINES.length;
  targetAngle += diff * (Math.PI / 2);
  if (reduced) angle = targetAngle;
  pulse = 1;
  renderPanel(); layout();
}
$("prevBtn").addEventListener("click", () => select(selected - 1));
$("nextBtn").addEventListener("click", () => select(selected + 1));
let touchX = null;
stage.addEventListener("pointerdown", (e) => { touchX = e.clientX; });
stage.addEventListener("pointerup", (e) => {
  if (touchX === null) return;
  const dx = e.clientX - touchX; touchX = null;
  if (Math.abs(dx) > 42) select(selected + (dx < 0 ? 1 : -1));
});

/* ---------- Quả cầu hạt ---------- */
const canvas = $("particles"), ctx = canvas.getContext("2d");
const N = 650, pts = [];
for (let i = 0; i < N; i++) {
  const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), t = i * 2.399963;
  pts.push({ x: Math.cos(t) * r, y, z: Math.sin(t) * r, s: Math.random() });
}
let pulse = 0, rot = 0;
function sizeCanvas() {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = stage.clientWidth * dpr; canvas.height = stage.clientHeight * dpr;
}
function drawParticles() {
  const w = canvas.width, h = canvas.height, cx = w / 2, cy = h * 0.47;
  const R = Math.min(w, h) * 0.30;
  ctx.clearRect(0, 0, w, h);
  const cos = Math.cos(rot), sin = Math.sin(rot), disperse = pulse * 0.35;
  for (const p of pts) {
    const x = p.x * cos + p.z * sin, z = -p.x * sin + p.z * cos;
    const spread = 1 + disperse * p.s;
    const px = cx + x * R * spread, py = cy + p.y * R * 0.92 * spread;
    const depth = (z + 1) / 2;
    ctx.globalAlpha = 0.25 + depth * 0.75;
    ctx.fillStyle = p.s > 0.82 ? "#ffffff" : "#7fe3ff";
    const size = (0.8 + depth * 1.7) * (w / stage.clientWidth || 1);
    ctx.fillRect(px, py, size, size);
  }
  ctx.globalAlpha = 1;
}
function tick() {
  angle += (targetAngle - angle) * 0.12;
  if (Math.abs(targetAngle - angle) < 0.001) angle = targetAngle;
  rot += 0.0035; pulse *= 0.94;
  layout(); drawParticles();
  requestAnimationFrame(tick);
}
sizeCanvas(); addEventListener("resize", () => { sizeCanvas(); layout(); drawParticles(); });
if (reduced) { layout(); drawParticles(); } else requestAnimationFrame(tick);

/* ---------- Bảng điều khiển ---------- */
function setSteps(list, doingLast) {
  $("steps").innerHTML = list.map((s, i) =>
    `<li class="${doingLast && i === list.length - 1 ? "doing" : "done"}"></li>`).join("");
  [...$("steps").children].forEach((li, i) => li.textContent = list[i]);
}
function renderPanel() {
  const m = MACHINES[selected], st = machineState(m);
  $("controlTitle").textContent = m.name;
  $("quickTitle").textContent = m.name;
  $("coreName").textContent = m.name;
  $("coreState").textContent = `${m.role} · ${st.label.toLowerCase()}`;
  const badge = $("machineBadge");
  badge.textContent = st.label;
  badge.className = "badge badge-" + st.cls;
  if (m.real) {
    $("machineMeta").textContent = !brainConfigured()
      ? "Bộ não · Ubuntu · chưa cấu hình kết nối, đang hiện mẫu"
      : brainOnline
        ? `Bộ não · Ubuntu · đã kết nối${lastHealth && lastHealth.planner_model ? " · " + lastHealth.planner_model : ""}`
        : "Bộ não · Ubuntu · không tới được, kiểm tra mạng riêng";
    $("screenTitle").textContent = "Màn hình máy bàn Ubuntu";
    if ($("screenImg").hidden)
      $("screenSub").textContent = brainOnline
        ? "Đã kết nối. Bấm Chụp màn hình mới để lấy ảnh thật."
        : "Chưa có ảnh thật. Cấu hình bộ não để nhận ảnh màn hình.";
  } else {
    $("machineMeta").textContent = m.meta;
    $("screenTitle").textContent = "Màn hình " + m.name;
    $("screenSub").textContent = "Ảnh mẫu — máy này chưa cài tác nhân tay chân.";
    $("screenImg").hidden = true; $("screenMock").hidden = false;
  }
  const conn = $("connStatus");
  conn.innerHTML = "";
  const dot = document.createElement("span");
  dot.className = "dot " + (brainOnline ? "dot-ok" : "dot-warn");
  conn.append(dot, document.createTextNode(
    brainOnline ? " Đã kết nối bộ não Ubuntu"
    : brainConfigured() ? " Chưa tới được bộ não"
    : " Chưa cấu hình bộ não — máy bàn đang là mẫu"));
}
function showScreenshot(src) {
  if (!src) return;
  const img = $("screenImg");
  img.src = src.startsWith("data:") || src.startsWith("http")
    ? src : cfg.url.replace(/\/+$/, "") + (src.startsWith("/") ? src : "/" + src);
  img.hidden = false; $("screenMock").hidden = true;
  $("screenCaption").textContent = "Ảnh màn hình thật — chạm vào ảnh để bấm đúng chỗ đó";
}
function showAlternatives(list) {
  const box = $("alternatives"), btns = $("altButtons");
  btns.innerHTML = "";
  if (!list || !list.length) { box.hidden = true; return; }
  list.slice(0, 3).forEach((alt) => {
    const label = typeof alt === "string" ? alt : (alt.label || alt.text || "");
    const command = typeof alt === "string" ? alt : (alt.command || alt.text || alt.label || "");
    if (!label || !command) return;
    const b = document.createElement("button");
    b.type = "button"; b.className = "btn btn-alt"; b.textContent = label;
    b.addEventListener("click", async () => {
      box.hidden = true;
      try { await api("/api/choice", { method:"POST", body: JSON.stringify(
        { original: lastTranscript, chosen: command, label }) }, 0); } catch {}
      runCommand(command);
    });
    btns.appendChild(b);
  });
  box.hidden = btns.children.length === 0;
}
let lastTranscript = "";
function applyResult(data, fallbackText) {
  const heard = data.raw_transcript || (data.asr && data.asr.text) || "";
  const transcript = data.transcript || fallbackText || "";
  lastTranscript = heard || transcript;
  if (heard && transcript && heard !== transcript) {
    $("transcript").textContent = "Bạn nói: " + heard;
    $("understood").hidden = false;
    $("understood").textContent = "Hiểu là: " + transcript;
  } else {
    if (transcript) $("transcript").textContent = "Bạn nói/gõ: " + transcript;
    $("understood").hidden = true;
  }
  showAlternatives(data.options || data.alternatives || data.choices);
  const steps = data.steps && data.steps.length ? data.steps
    : [data.message || data.result || "Bộ não đã nhận lệnh"];
  const lines = steps.map(s => typeof s === "string" ? s
    : [s.action, s.target, s.result].filter(Boolean).join(" — ") || s.text || s.label || "");
  if (data.message && data.steps && data.steps.length) lines.push(data.message);
  setSteps(lines);
  if (data.screenshot_url || data.screenshot) showScreenshot(data.screenshot_url || data.screenshot);
  if (data.status === "awaiting_confirmation" || data.pending_confirmation) {
    $("confirmText").textContent = data.message ||
      (typeof data.pending_confirmation === "string" ? data.pending_confirmation : "Việc nguy hiểm đang chờ xác nhận");
    $("confirmCard").hidden = false;
  } else $("confirmCard").hidden = true;
  if (data.reminders) renderReminders(data.reminders);
  if (data.message) speak(data.message);
}
let speakAudio = null;
async function speak(text) {
  const t = $("speakToggle");
  if (!t || !t.checked || !brainConfigured()) return;
  try {
    const res = await fetch(cfg.url.replace(/\/+$/, "") + "/api/tts", {
      method:"POST", headers:{ "Content-Type":"application/json",
        "Authorization":"Bearer " + cfg.token },
      body: JSON.stringify({ text: String(text).slice(0, 300) }) });
    if (!res.ok) return;
    const blob = await res.blob();
    if (speakAudio) speakAudio.pause();
    speakAudio = new Audio(URL.createObjectURL(blob));
    await speakAudio.play().catch(() => {});
  } catch {}
}
function renderReminders(list) {
  const ul = $("reminders"); ul.innerHTML = "";
  if (!list || !list.length) { ul.innerHTML = "<li>Không có nhắc việc đang chờ.</li>"; return; }
  list.forEach(r => {
    const li = document.createElement("li");
    li.textContent = typeof r === "string" ? r : `${r.text || ""}${r.at ? " — " + new Date(r.at).toLocaleString("vi-VN") : ""}`;
    ul.appendChild(li);
  });
}
function failSteps(prefix, e) {
  setSteps([prefix, "Lỗi: " + e.message]);
  $("transcript").textContent = "Chưa làm được: " + e.message;
}

async function runCommand(text) {
  const m = MACHINES[selected];
  $("transcript").textContent = "Bạn nói/gõ: " + text;
  showAlternatives(null);
  if (!m.real) { setSteps([`Đã nhận lệnh cho ${m.name}`, "Máy chưa cài tác nhân (mẫu) — chưa thực thi"]); return; }
  if (!brainConfigured()) {
    setSteps([`Đã nhận lệnh: ${text}`, "Chưa cấu hình bộ não — mở phần Kết nối bộ não để nhập địa chỉ và token"]);
    $("connPanel").open = true;
    return;
  }
  setSteps([`Đã gửi lệnh: ${text}`, "Bộ não đang xử lý…"], true);
  try {
    const data = await api("/api/command", { method:"POST",
      body: JSON.stringify({ text, machine: m.id }) });
    applyResult(data, text);
    refreshHealth();
  } catch (e) { failSteps(`Lệnh chưa thực thi: ${text}`, e); }
}
$("cmdForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const v = $("cmdInput").value.trim(); if (!v) return;
  $("cmdInput").value = ""; runCommand(v);
});
document.querySelectorAll("[data-cmd]").forEach(b =>
  b.addEventListener("click", () => runCommand(b.dataset.cmd)));
$("undoBtn").addEventListener("click", () => runCommand("hoàn tác"));

/* ---------- Ghi âm bấm giữ -> WAV 16kHz mono ---------- */
const talkBtn = $("talkBtn");
let mediaStream = null, audioCtx = null, processor = null, chunks = [], recording = false;
function encodeWav16k(samples, sampleRate) {
  const ratio = sampleRate / 16000, outLen = Math.floor(samples.length / ratio);
  const buf = new ArrayBuffer(44 + outLen * 2), v = new DataView(buf);
  const wstr = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  wstr(0, "RIFF"); v.setUint32(4, 36 + outLen * 2, true); wstr(8, "WAVEfmt ");
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, 16000, true); v.setUint32(28, 32000, true);
  v.setUint16(32, 2, true); v.setUint16(34, 16, true); wstr(36, "data");
  v.setUint32(40, outLen * 2, true);
  for (let i = 0; i < outLen; i++) {
    const s = Math.max(-1, Math.min(1, samples[Math.floor(i * ratio)]));
    v.setInt16(44 + i * 2, s * 32767, true);
  }
  return new Blob([buf], { type: "audio/wav" });
}
async function startTalk() {
  if (recording) return;
  const m = MACHINES[selected];
  if (!m.real) { setSteps([`Đã bấm nói cho ${m.name}`, "Máy chưa cài tác nhân (mẫu) — chưa thực thi"]); return; }
  if (!brainConfigured()) {
    setSteps(["Chưa cấu hình bộ não", "Mở phần Kết nối bộ não để nhập địa chỉ và token"]);
    $("connPanel").open = true; return;
  }
  api("/api/media/pause", { method:"POST", body:"{}" }, 0).catch(() => {});
  try {
    mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch {
    $("transcript").textContent = "Không mở được micro. Cấp quyền micro cho trang này rồi thử lại.";
    return;
  }
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  const src = audioCtx.createMediaStreamSource(mediaStream);
  processor = audioCtx.createScriptProcessor(4096, 1, 1);
  chunks = [];
  processor.onaudioprocess = (e) => chunks.push(new Float32Array(e.inputBuffer.getChannelData(0)));
  src.connect(processor); processor.connect(audioCtx.destination);
  recording = true;
  talkBtn.classList.add("listening"); talkBtn.setAttribute("aria-pressed", "true");
  $("talkLabel").textContent = "ĐANG NGHE… THẢ RA ĐỂ GỬI";
  $("transcript").textContent = "Đang nghe…";
}
async function endTalk() {
  if (!recording) return;
  recording = false;
  talkBtn.classList.remove("listening"); talkBtn.setAttribute("aria-pressed", "false");
  $("talkLabel").textContent = "BẤM GIỮ ĐỂ NÓI";
  const rate = audioCtx.sampleRate;
  processor.disconnect(); mediaStream.getTracks().forEach(t => t.stop());
  await audioCtx.close();
  const total = chunks.reduce((n, c) => n + c.length, 0);
  const samples = new Float32Array(total);
  let off = 0; chunks.forEach(c => { samples.set(c, off); off += c.length; });
  if (total < rate * 0.25) { $("transcript").textContent = "Đoạn nói quá ngắn, bấm giữ lâu hơn rồi nói lại."; return; }
  const wav = encodeWav16k(samples, rate);
  $("transcript").textContent = "Đã ghi xong, đang gửi bộ não nhận dạng…";
  setSteps(["Đã gửi giọng nói", "Bộ não đang nghe và xử lý…"], true);
  try {
    const data = await api("/api/audio", { method:"POST", body: wav,
      headers: { "Content-Type": "audio/wav", "X-Machine": MACHINES[selected].id } }, 0);
    applyResult(data);
    refreshHealth();
  } catch (e) { failSteps("Giọng nói chưa được xử lý", e); }
}
talkBtn.addEventListener("pointerdown", (e) => { e.preventDefault(); startTalk(); });
talkBtn.addEventListener("pointerup", endTalk);
talkBtn.addEventListener("pointerleave", endTalk);
talkBtn.addEventListener("pointercancel", endTalk);

/* ---------- Xác nhận, dừng, chạm ảnh, chụp màn hình ---------- */
async function confirmAction(approved) {
  $("confirmCard").hidden = true;
  if (!brainConfigured()) { setSteps([approved ? "Đã xác nhận (mẫu)" : "Đã hủy", "Chưa cấu hình bộ não"]); return; }
  try {
    const data = await api("/api/confirm", { method:"POST",
      body: JSON.stringify({ approve: approved }) }, 0);
    applyResult(data);
  } catch (e) { failSteps(approved ? "Xác nhận chưa gửi được" : "Hủy chưa gửi được", e); }
}
$("confirmYes").addEventListener("click", () => confirmAction(true));
$("confirmNo").addEventListener("click", () => confirmAction(false));
async function stopAction(scope) {
  $("confirmCard").hidden = true;
  const label = scope === "all" ? "ĐÃ DỪNG TẤT CẢ MÁY" : `Đã dừng ${MACHINES[selected].name}`;
  if (!brainConfigured()) { setSteps([label + " (mẫu)", "Chưa cấu hình bộ não"]); return; }
  try {
    const data = await api("/api/stop", { method:"POST", body: "{}" }, 0);
    applyResult(data); if (!data.steps) setSteps([label]);
    refreshHealth();
  } catch (e) { failSteps("Lệnh dừng chưa gửi được — kiểm tra kết nối ngay", e); }
}
$("stopBtn").addEventListener("click", () => stopAction("machine"));
$("globalStop").addEventListener("click", () => stopAction("all"));
$("shotBtn").addEventListener("click", async () => {
  if (!MACHINES[selected].real) { setSteps(["Máy chưa cài tác nhân (mẫu) — chưa chụp thật được"]); return; }
  if (!brainConfigured()) { setSteps(["Chưa cấu hình bộ não", "Mở phần Kết nối bộ não để nhập địa chỉ và token"]); $("connPanel").open = true; return; }
  try {
    const data = await api("/api/command", { method:"POST",
      body: JSON.stringify({ text: "chụp màn hình" }) });
    applyResult(data, "chụp màn hình");
  } catch (e) { failSteps("Chưa chụp được màn hình", e); }
});
$("screenTap").addEventListener("click", async (e) => {
  const rect = e.currentTarget.getBoundingClientRect();
  const x = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
  const y = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
  if (!MACHINES[selected].real || !brainConfigured()) {
    setSteps([`Đã chạm ảnh tại ${(x*100).toFixed(0)}%, ${(y*100).toFixed(0)}%`,
      "Chưa nối bộ não thật nên chưa bấm trên máy đích"]);
    return;
  }
  try {
    const data = await api("/api/tap", { method:"POST",
      body: JSON.stringify({ x_ratio: x, y_ratio: y }) }, 0);
    applyResult(data);
  } catch (err) { failSteps("Chạm ảnh chưa gửi được", err); }
});

/* ---------- Kết nối và sức khỏe bộ não ---------- */
async function refreshHealth() {
  if (!brainConfigured()) { brainOnline = false; renderPanel(); layout(); return false; }
  try {
    const h = await api("/api/status", { method:"GET" }, 0);
    lastHealth = h; brainOnline = h.ok !== false; brainBusy = Boolean(h.busy);
    if (h.pending_confirmation) {
      $("confirmText").textContent = (h.pending && h.pending.text) || "Việc nguy hiểm đang chờ xác nhận";
      $("confirmCard").hidden = false;
    }
    if (h.reminders) renderReminders(h.reminders);
    renderPanel(); layout();
    return brainOnline;
  } catch { brainOnline = false; renderPanel(); layout(); return false; }
}
async function refreshReminders() {
  if (!brainConfigured() || !brainOnline) return;
  try { const d = await api("/api/status", { method:"GET" }, 0); renderReminders(d.reminders || []); }
  catch { /* nhắc việc không chặn điều khiển */ }
}
$("brainUrl").value = cfg.url; $("brainToken").value = cfg.token;
$("connForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  cfg.url = $("brainUrl").value.trim(); cfg.token = $("brainToken").value.trim();
  saveCfg();
  $("connResult").textContent = "Đang kiểm tra kết nối…";
  try {
    const h = await api("/api/status", { method:"GET" }, 0);
    lastHealth = h; brainOnline = h.ok !== false; brainBusy = Boolean(h.busy);
    $("connResult").textContent = brainOnline
      ? `Đã kết nối bộ não${h.planner_model ? " · " + h.planner_model : ""}${h.asr_ready ? " · tai nghe sẵn sàng" : ""}${h.busy ? " · đang bận" : ""}.`
      : "Bộ não trả lời nhưng chưa sẵn sàng.";
    await refreshReminders();
  } catch (err) {
    brainOnline = false;
    $("connResult").textContent = "Kết nối thất bại: " + err.message;
  }
  renderPanel(); layout();
});
$("connClear").addEventListener("click", () => {
  cfg = { url: location.protocol.startsWith("http") ? location.origin : "", token:"" };
  localStorage.setItem(CFG_KEY, JSON.stringify(cfg));
  document.cookie = "va_token=; path=/; Max-Age=0; SameSite=Strict";
  $("brainUrl").value = cfg.url; $("brainToken").value = "";
  brainOnline = false; lastHealth = null;
  $("connResult").textContent = "Đã xóa cấu hình trên điện thoại này. Máy bàn trở lại dữ liệu mẫu.";
  renderPanel(); layout();
});
$("pairForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const code = $("pairCode").value.trim();
  if (!code) return;
  cfg.url = ($("brainUrl").value.trim() || location.origin).replace(/\/+$/, "");
  $("connResult").textContent = "Đang ghép nối…";
  try {
    const res = await fetch(cfg.url + "/api/pair", { method:"POST",
      headers:{ "Content-Type":"application/json" }, body: JSON.stringify({ code }) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.token) throw new Error(data.message || "Mã ghép nối sai hoặc đã hết hạn.");
    cfg.token = data.token; saveCfg();
    $("brainUrl").value = cfg.url; $("brainToken").value = cfg.token; $("pairCode").value = "";
    const ok = await refreshHealth();
    $("connResult").textContent = ok
      ? "Đã ghép nối với bộ não Ubuntu. Điện thoại này đã nhớ token, lần sau mở là dùng."
      : "Đã nhận token nhưng chưa kiểm tra được trạng thái bộ não.";
  } catch (err) {
    $("connResult").textContent = "Ghép nối thất bại: " + err.message;
  }
  renderPanel(); layout();
});
if (cfg.token) saveCfg(); // đặt cookie để ảnh màn hình tải được
renderPanel(); layout();
if (brainConfigured()) refreshHealth().then(refreshReminders);
else $("connPanel").open = true;
setInterval(() => { if (brainConfigured()) refreshHealth(); }, 15000);

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
