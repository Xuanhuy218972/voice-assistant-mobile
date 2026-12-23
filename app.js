"use strict";
/* Dữ liệu mẫu cho bản dựng đầu. Máy bàn Ubuntu sẽ nối API thật
   (trợ lý đang training) sau; laptop chưa cài tác nhân tay chân. */
const MACHINES = [
  { id:"desktop-ubuntu", name:"Máy bàn Ubuntu", short:"Máy bàn", icon:"🖥️", os:"Ubuntu",
    role:"Bộ não", state:"online", stateLabel:"Trực tuyến (mẫu)",
    job:"Nghe, hiểu và điều phối",
    meta:"Bộ não · Ubuntu · sẽ nối API thật sau khi training dừng" },
  { id:"macbook", name:"MacBook", short:"MacBook", icon:"💻", os:"macOS",
    role:"Tay chân", state:"offline", stateLabel:"Ngoại tuyến (mẫu)",
    job:"Chưa nối tác nhân",
    meta:"Tay chân · macOS · chưa cài tác nhân, dữ liệu mẫu" },
  { id:"laptop-windows", name:"Laptop Windows", short:"Windows", icon:"💻", os:"Windows",
    role:"Tay chân", state:"offline", stateLabel:"Ngoại tuyến (mẫu)",
    job:"Chưa nối tác nhân",
    meta:"Tay chân · Windows · chưa cài tác nhân, dữ liệu mẫu" },
  { id:"laptop-ubuntu", name:"Laptop Ubuntu", short:"Laptop Ubuntu", icon:"💻", os:"Ubuntu",
    role:"Tay chân", state:"pending", stateLabel:"Chưa cài tác nhân",
    job:"Có thể thêm sau",
    meta:"Tay chân · Ubuntu · có thể thêm sau, dữ liệu mẫu" },
];
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
let selected = 0;
let angle = 0, targetAngle = 0; // góc quỹ đạo, máy chọn ở phía trước (dưới)
const $ = (id) => document.getElementById(id);
const stage = $("stage"), satsEl = $("satellites"), dotsEl = $("dots");

const satButtons = MACHINES.map((m, i) => {
  const b = document.createElement("button");
  b.type = "button"; b.className = "satellite"; b.setAttribute("role", "option");
  b.innerHTML = `<span class="icon" aria-hidden="true">${m.icon}</span>` +
    `<span class="name">${m.short}</span>` +
    `<span class="state state-${m.state}"><span class="dot"></span>${m.stateLabel}</span>`;
  b.addEventListener("click", () => {
    if (i === selected) {
      $("controlPanel").scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    } else select(i);
  });
  satsEl.appendChild(b);
  const d = document.createElement("span"); dotsEl.appendChild(d);
  return b;
});

function layout() {
  const w = stage.clientWidth, h = stage.clientHeight;
  const cx = w / 2, cy = h * 0.47, rx = Math.min(w * 0.325, 124), ry = Math.min(h * 0.31, 80);
  MACHINES.forEach((m, i) => {
    const a = angle + i * (Math.PI / 2) + Math.PI / 2; // i=selected -> phía trước
    const x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry;
    const depth = (Math.sin(a) + 1) / 2; // 1 = trước nhất
    const b = satButtons[i];
    b.style.left = x + "px"; b.style.top = y + "px";
    b.style.transform = `scale(${0.78 + depth * 0.34})`;
    b.style.opacity = String(0.55 + depth * 0.45);
    b.style.zIndex = String(10 + Math.round(depth * 10));
    b.classList.toggle("is-selected", i === selected);
    b.setAttribute("aria-selected", i === selected ? "true" : "false");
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
  pulse = 1; // hạt tản nhẹ quanh điểm chọn rồi tụ lại
  renderPanel();
  layout();
}
$("prevBtn").addEventListener("click", () => select(selected - 1));
$("nextBtn").addEventListener("click", () => select(selected + 1));

/* Vuốt ngang xoay vòng máy */
let touchX = null;
stage.addEventListener("pointerdown", (e) => { touchX = e.clientX; });
stage.addEventListener("pointerup", (e) => {
  if (touchX === null) return;
  const dx = e.clientX - touchX; touchX = null;
  if (Math.abs(dx) > 42) select(selected + (dx < 0 ? 1 : -1));
});

/* Quả cầu hạt: điểm trên mặt cầu, chiếu 2D, nhẹ cho điện thoại tầm trung */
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
  const cos = Math.cos(rot), sin = Math.sin(rot);
  const disperse = pulse * 0.35;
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
  rot += 0.0035;
  pulse *= 0.94;
  layout(); drawParticles();
  requestAnimationFrame(tick);
}
sizeCanvas(); addEventListener("resize", () => { sizeCanvas(); layout(); drawParticles(); });
if (reduced) { layout(); drawParticles(); } else requestAnimationFrame(tick);

/* Bảng điều khiển */
function renderPanel() {
  const m = MACHINES[selected];
  $("controlTitle").textContent = m.name;
  $("quickTitle").textContent = m.name;
  $("machineMeta").textContent = m.meta;
  $("coreName").textContent = m.name;
  $("coreState").textContent = `${m.role} · ${m.stateLabel.toLowerCase()}`;
  const badge = $("machineBadge");
  badge.textContent = m.stateLabel;
  badge.className = "badge badge-" + m.state;
  $("screenTitle").textContent = "Màn hình " + m.name;
  $("screenSub").textContent = m.id === "desktop-ubuntu"
    ? "Ảnh mẫu — ảnh thật sẽ nối từ API trợ lý sau khi training dừng."
    : "Ảnh mẫu — máy này chưa cài tác nhân tay chân.";
  setSteps([`Đã chọn ${m.name} (mẫu)`, m.job]);
}
function setSteps(list, doingLast) {
  $("steps").innerHTML = list.map((s, i) =>
    `<li class="${doingLast && i === list.length - 1 ? "doing" : "done"}">${s}</li>`).join("");
}
let cmdSeq = 0;
function runCommand(text) {
  const seq = ++cmdSeq;
  const m = MACHINES[selected];
  $("transcript").textContent = `Bạn nói/gõ: ${text}`;
  if (m.state !== "online") {
    setSteps([`Đã nhận lệnh cho ${m.name}`, "Máy chưa trực tuyến (mẫu) — chưa thực thi"]);
    return;
  }
  setSteps([`Đã nhận lệnh: ${text}`, "Bộ não lập kế hoạch (mẫu)", "Đang thực thi trên máy đích (mẫu)"], true);
  setTimeout(() => { if (seq === cmdSeq) setSteps([`Đã nhận lệnh: ${text}`, "Bộ não lập kế hoạch (mẫu)", "Hoàn thành (mẫu) — chờ nối API thật"]); }, 1400);
}
$("cmdForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const v = $("cmdInput").value.trim(); if (!v) return;
  $("cmdInput").value = ""; runCommand(v);
});
const talkBtn = $("talkBtn");
let talkTimer = null;
talkBtn.addEventListener("pointerdown", () => {
  talkBtn.classList.add("listening"); talkBtn.setAttribute("aria-pressed", "true");
  $("talkLabel").textContent = "ĐANG NGHE… THẢ RA ĐỂ GỬI";
  $("transcript").textContent = "Đang nghe (mẫu — chưa nối micro thật)…";
});
const endTalk = () => {
  if (!talkBtn.classList.contains("listening")) return;
  talkBtn.classList.remove("listening"); talkBtn.setAttribute("aria-pressed", "false");
  $("talkLabel").textContent = "BẤM GIỮ ĐỂ NÓI";
  runCommand("mở nhạc lofi trên YouTube (câu mẫu)");
};
talkBtn.addEventListener("pointerup", endTalk);
talkBtn.addEventListener("pointerleave", endTalk);
talkBtn.addEventListener("pointercancel", endTalk);

$("dangerDemoBtn").addEventListener("click", () => { $("confirmCard").hidden = false; });
$("confirmYes").addEventListener("click", () => { cmdSeq++;
  $("confirmCard").hidden = true;
  setSteps(["Việc nguy hiểm đã được xác nhận (mẫu)", "Bản mẫu không xóa gì thật"]);
});
$("confirmNo").addEventListener("click", () => { cmdSeq++;
  $("confirmCard").hidden = true;
  setSteps(["Đã hủy việc nguy hiểm", "Không có gì bị thay đổi"]);
});
$("stopBtn").addEventListener("click", () => { cmdSeq++;
  $("confirmCard").hidden = true;
  setSteps([`Đã dừng ${MACHINES[selected].name} (mẫu)`, "Mọi bước đang chờ đã hủy"]);
  $("transcript").textContent = "Đã bấm dừng máy này.";
});
$("globalStop").addEventListener("click", () => { cmdSeq++;
  $("confirmCard").hidden = true;
  setSteps(["ĐÃ DỪNG TẤT CẢ MÁY (mẫu)", "Mọi bước đang chờ đã hủy"]);
  $("transcript").textContent = "Đã bấm dừng tất cả.";
});
renderPanel(); layout();

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}
