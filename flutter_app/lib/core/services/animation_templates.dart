class AnimationTemplates {
  static Map<String, String>? match(String query) {
    final q = query.toLowerCase();

    if (q.contains('internet') || q.contains('http') || q.contains('web') || q.contains('browser') || q.contains('dns')) {
      return {
        'id': 'how-the-internet-works',
        'name': 'How the Internet Works',
        'html': internetHtml,
      };
    }

    if (q.contains('database') || q.contains('sql') || q.contains('table') || q.contains('btree') || q.contains('join')) {
      return {
        'id': 'how-databases-work',
        'name': 'How Databases Work',
        'html': databaseHtml,
      };
    }

    if (q.contains('loop') || q.contains('for loop') || q.contains('while') || q.contains('iteration')) {
      return {
        'id': 'how-loops-work',
        'name': 'How Loops Work in Code',
        'html': loopHtml,
      };
    }

    if (q.contains('array') || q.contains('memory') || q.contains('contiguous') || q.contains('ram')) {
      return {
        'id': 'how-arrays-work',
        'name': 'How Arrays Work in Memory',
        'html': arrayHtml,
      };
    }

    if (q.contains('train') || q.contains('rail') || q.contains('track') || q.contains('locomotive')) {
      return {
        'id': 'train-moving-tracks',
        'name': 'Train Moving Along Tracks',
        'html': trainHtml,
      };
    }

    if (q.contains('cat') || q.contains('laser') || q.contains('kitten') || q.contains('feline')) {
      return {
        'id': 'cat-chasing-laser',
        'name': 'Cartoon Cat Chasing Laser',
        'html': catHtml,
      };
    }

    if (q.contains('binary search') || q.contains('search') || q.contains('pointer') || q.contains('divide and conquer')) {
      return {
        'id': 'binary-search',
        'name': 'Binary Search Algorithm',
        'html': binarySearchHtml,
      };
    }

    return null;
  }

  static const String internetHtml = '''<!DOCTYPE html>
<html><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<style>
* { box-sizing: border-box; margin: 0; padding: 0; }
body { background: #09090b; color: #f4f4f5; font-family: ui-sans-serif, system-ui, sans-serif; overflow: hidden; display: flex; flex-direction: column; height: 100vh; }
#stage { flex: 1; position: relative; }
canvas { display: block; width: 100%; height: 100%; }
.hud { position: absolute; top: 12px; left: 16px; font-size: 11px; letter-spacing: 0.1em; color: #38bdf8; font-weight: 700; text-transform: uppercase; background: rgba(24,24,27,0.7); padding: 4px 10px; border-radius: 6px; border: 1px solid rgba(56,189,248,0.2); }
.caption { position: absolute; bottom: 12px; left: 0; right: 0; text-align: center; font-size: 13px; color: #a1a1aa; background: rgba(9,9,11,0.8); padding: 6px 16px; backdrop-filter: blur(4px); }
</style></head>
<body>
<div id="stage">
  <div class="hud" id="hud">01 · DNS LOOKUP</div>
  <canvas id="c"></canvas>
  <div class="caption" id="cap">Browser queries DNS for IP address of api.example.com</div>
</div>
<script>
const c = document.getElementById('c'), ctx = c.getContext('2d');
const hud = document.getElementById('hud'), cap = document.getElementById('cap');
let W, H, t = 0;
function resize() { W = c.width = window.innerWidth; H = c.height = window.innerHeight; }
window.addEventListener('resize', resize); resize();

const stages = [
  { hud: "01 · DNS LOOKUP", cap: "1. Client Browser queries recursive DNS server for IP address", src: 0, dst: 1, pCol: "#38bdf8" },
  { hud: "02 · TCP 3-WAY HANDSHAKE", cap: "2. SYN -> SYN-ACK -> ACK establishes secure connection", src: 0, dst: 2, pCol: "#a78bfa" },
  { hud: "03 · TLS 1.3 NEGOTIATION", cap: "3. Cryptographic key exchange and certificate verification", src: 0, dst: 2, pCol: "#f472b6" },
  { hud: "04 · HTTP/2 GET REQUEST", cap: "4. Encrypted binary HTTP request dispatched across internet routers", src: 0, dst: 2, pCol: "#34d399" },
  { hud: "05 · DATABASE QUERY", cap: "5. Web server queries replicated SQLite/PostgreSQL database", src: 2, dst: 3, pCol: "#fbbf24" },
  { hud: "06 · STREAMING RESPONSE", cap: "6. Server streams compressed response chunks back to browser", src: 2, dst: 0, pCol: "#38bdf8" }
];

function drawNode(x, y, label, sub, icon, col) {
  ctx.save();
  ctx.fillStyle = "#18181b";
  ctx.strokeStyle = col;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x - 55, y - 35, 110, 70, 10); ctx.fill(); ctx.stroke();
  ctx.fillStyle = col; ctx.font = "bold 13px sans-serif"; ctx.textAlign = "center";
  ctx.fillText(label, x, y - 6);
  ctx.fillStyle = "#a1a1aa"; ctx.font = "10px sans-serif";
  ctx.fillText(sub, x, y + 14);
  ctx.restore();
}

function frame() {
  t += 0.016;
  ctx.fillStyle = "#09090b"; ctx.fillRect(0, 0, W, H);
  const nodes = [
    { x: W * 0.16, y: H * 0.5, l: "Browser", s: "Client UI", c: "#38bdf8" },
    { x: W * 0.42, y: H * 0.22, l: "DNS Server", s: "8.8.8.8", c: "#a78bfa" },
    { x: W * 0.58, y: H * 0.5, l: "Web Server", s: "FastAPI / Next", c: "#34d399" },
    { x: W * 0.84, y: H * 0.5, l: "Database", s: "PostgreSQL", c: "#fbbf24" }
  ];

  // Draw cables
  ctx.strokeStyle = "#27272a"; ctx.lineWidth = 2; ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(nodes[0].x, nodes[0].y); ctx.lineTo(nodes[1].x, nodes[1].y);
  ctx.moveTo(nodes[0].x, nodes[0].y); ctx.lineTo(nodes[2].x, nodes[2].y);
  ctx.moveTo(nodes[2].x, nodes[2].y); ctx.lineTo(nodes[3].x, nodes[3].y);
  ctx.stroke(); ctx.setLineDash([]);

  const stageIdx = Math.floor(t / 3) % stages.length;
  const stage = stages[stageIdx];
  const progress = (t % 3) / 3;
  hud.textContent = stage.hud; cap.textContent = stage.cap;

  const nA = nodes[stage.src], nB = nodes[stage.dst];
  const px = nA.x + (nB.x - nA.x) * progress;
  const py = nA.y + (nB.y - nA.y) * progress;

  // Draw nodes
  nodes.forEach(n => drawNode(n.x, n.y, n.l, n.s, "", n.c));

  // Draw packet
  ctx.save();
  ctx.fillStyle = stage.pCol;
  ctx.shadowColor = stage.pCol; ctx.shadowBlur = 15;
  ctx.beginPath(); ctx.arc(px, py, 7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
</script></body></html>''';

  static const String databaseHtml = '''<!DOCTYPE html>
<html><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<style>
* { box-sizing: border-box; margin: 0; padding: 0; }
body { background: #09090b; color: #f4f4f5; font-family: ui-sans-serif, system-ui, sans-serif; overflow: hidden; display: flex; flex-direction: column; height: 100vh; }
#stage { flex: 1; position: relative; }
canvas { display: block; width: 100%; height: 100%; }
.hud { position: absolute; top: 12px; left: 16px; font-size: 11px; letter-spacing: 0.1em; color: #34d399; font-weight: 700; text-transform: uppercase; background: rgba(24,24,27,0.7); padding: 4px 10px; border-radius: 6px; border: 1px solid rgba(52,211,153,0.2); }
.caption { position: absolute; bottom: 12px; left: 0; right: 0; text-align: center; font-size: 13px; color: #a1a1aa; background: rgba(9,9,11,0.8); padding: 6px 16px; backdrop-filter: blur(4px); }
</style></head>
<body>
<div id="stage">
  <div class="hud" id="hud">01 · B-TREE INDEX SCAN</div>
  <canvas id="c"></canvas>
  <div class="caption" id="cap">Database engine traverses B-tree index to locate rows in O(log N) time</div>
</div>
<script>
const c = document.getElementById('c'), ctx = c.getContext('2d');
const hud = document.getElementById('hud'), cap = document.getElementById('cap');
let W, H, t = 0;
function resize() { W = c.width = window.innerWidth; H = c.height = window.innerHeight; }
window.addEventListener('resize', resize); resize();

const stages = [
  { hud: "01 · B-TREE INDEX LOOKUP", cap: "Traversing B-Tree index O(log N): root node -> child pointer -> leaf" },
  { hud: "02 · BUFFER POOL CACHE HIT", cap: "Requested page found directly in RAM buffer pool; zero disk I/O required" },
  { hud: "03 · HASH JOIN EXECUTION", cap: "Joining 'users' and 'orders' on user_id via in-memory hash table" },
  { hud: "04 · WRITE-AHEAD LOG (WAL)", cap: "ACID commit recorded sequentially to WAL before flushing dirty pages" }
];

function frame() {
  t += 0.016;
  ctx.fillStyle = "#09090b"; ctx.fillRect(0, 0, W, H);
  const sIdx = Math.floor(t / 3.5) % stages.length;
  hud.textContent = stages[sIdx].hud; cap.textContent = stages[sIdx].cap;

  const cx = W / 2, cy = H / 2;

  // Draw Tables Representation
  const users = [
    { id: 1, name: "Ada Lovelace", role: "Admin" },
    { id: 2, name: "Alan Turing", role: "Dev" },
    { id: 3, name: "Grace Hopper", role: "Architect" },
    { id: 4, name: "Linus Torvalds", role: "Core" }
  ];

  ctx.fillStyle = "#18181b"; ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(W * 0.1, cy - 80, W * 0.35, 160, 10); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#38bdf8"; ctx.font = "bold 13px sans-serif"; ctx.fillText("TABLE: users", W * 0.1 + 14, cy - 58);

  const activeRow = Math.floor((t * 1.5) % users.length);

  users.forEach((u, i) => {
    const y = cy - 35 + i * 26;
    if (i === activeRow) {
      ctx.fillStyle = "rgba(56,189,248,0.2)";
      ctx.fillRect(W * 0.1 + 4, y - 14, W * 0.35 - 8, 22);
    }
    ctx.fillStyle = i === activeRow ? "#38bdf8" : "#f4f4f5";
    ctx.font = "12px monospace";
    ctx.fillText(u.id + " | " + u.name + " (" + u.role + ")", W * 0.1 + 14, y);
  });

  // Draw Orders Table
  ctx.fillStyle = "#18181b"; ctx.strokeStyle = "#34d399";
  ctx.beginPath(); ctx.roundRect(W * 0.55, cy - 80, W * 0.35, 160, 10); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#34d399"; ctx.font = "bold 13px sans-serif"; ctx.fillText("TABLE: orders", W * 0.55 + 14, cy - 58);

  const orders = [
    { id: 101, uid: 1, item: "Server Cluster" },
    { id: 102, uid: 2, item: "Enigma Machine" },
    { id: 103, uid: 1, item: "Compiler Rig" },
    { id: 104, uid: 4, item: "Git Repository" }
  ];

  orders.forEach((o, i) => {
    const y = cy - 35 + i * 26;
    if (o.uid === users[activeRow].id) {
      ctx.fillStyle = "rgba(52,211,153,0.2)";
      ctx.fillRect(W * 0.55 + 4, y - 14, W * 0.35 - 8, 22);
    }
    ctx.fillStyle = o.uid === users[activeRow].id ? "#34d399" : "#f4f4f5";
    ctx.font = "12px monospace";
    ctx.fillText("#" + o.id + " | user_id:" + o.uid + " -> " + o.item, W * 0.55 + 14, y);
  });

  // Connecting Join Line
  ctx.save();
  ctx.strokeStyle = "#818cf8"; ctx.lineWidth = 2; ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(W * 0.45, cy - 35 + activeRow * 26);
  ctx.lineTo(W * 0.55, cy - 35 + activeRow * 26);
  ctx.stroke();
  ctx.restore();

  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
</script></body></html>''';

  static const String loopHtml = '''<!DOCTYPE html>
<html><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<style>
* { box-sizing: border-box; margin: 0; padding: 0; }
body { background: #09090b; color: #f4f4f5; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; overflow: hidden; display: flex; flex-direction: column; height: 100vh; }
#stage { flex: 1; position: relative; }
canvas { display: block; width: 100%; height: 100%; }
.hud { position: absolute; top: 12px; left: 16px; font-size: 11px; letter-spacing: 0.1em; color: #fbbf24; font-weight: 700; text-transform: uppercase; background: rgba(24,24,27,0.7); padding: 4px 10px; border-radius: 6px; border: 1px solid rgba(251,191,36,0.2); }
.caption { position: absolute; bottom: 12px; left: 0; right: 0; text-align: center; font-size: 13px; color: #a1a1aa; background: rgba(9,9,11,0.8); padding: 6px 16px; backdrop-filter: blur(4px); }
</style></head>
<body>
<div id="stage">
  <div class="hud" id="hud">REGISTER: i = 0</div>
  <canvas id="c"></canvas>
  <div class="caption" id="cap">Evaluating condition (i < 5): TRUE -> Executing loop body</div>
</div>
<script>
const c = document.getElementById('c'), ctx = c.getContext('2d');
const hud = document.getElementById('hud'), cap = document.getElementById('cap');
let W, H, t = 0;
function resize() { W = c.width = window.innerWidth; H = c.height = window.innerHeight; }
window.addEventListener('resize', resize); resize();

const lines = [
  "1: let total = 0;",
  "2: for (let i = 0; i < 5; i++) {",
  "3:     total += i * 2;",
  "4:     console.log(`Step \${i}: total = \${total}`);",
  "5: }",
  "6: return total;"
];

function frame() {
  t += 0.016;
  ctx.fillStyle = "#09090b"; ctx.fillRect(0, 0, W, H);

  const step = Math.floor(t * 1.8);
  const i = step % 5;
  const total = i * (i + 1);
  hud.textContent = `ITERATION: i = \${i} | TOTAL = \${total}`;
  cap.textContent = `Executing line 3: total += \${i} * 2 -> total is now \${total}`;

  const startY = H * 0.25;

  lines.forEach((l, idx) => {
    const isCurrent = idx === 2 || (idx === 1 && i === 0);
    const y = startY + idx * 30;

    if (isCurrent) {
      ctx.fillStyle = "rgba(56,189,248,0.18)";
      ctx.fillRect(W * 0.1, y - 20, W * 0.8, 28);
      ctx.fillStyle = "#38bdf8";
      ctx.fillText("▶", W * 0.06, y - 2);
    }

    ctx.fillStyle = isCurrent ? "#38bdf8" : "#a1a1aa";
    ctx.font = "14px monospace";
    ctx.fillText(l, W * 0.12, y - 2);
  });

  // Array Visualizer below
  const arrY = startY + lines.length * 30 + 35;
  for (let box = 0; box < 5; box++) {
    const bx = W * 0.12 + box * 55;
    ctx.strokeStyle = box === i ? "#fbbf24" : "#3f3f46";
    ctx.lineWidth = box === i ? 2 : 1;
    ctx.fillStyle = box <= i ? "rgba(251,191,36,0.15)" : "#18181b";
    ctx.beginPath(); ctx.roundRect(bx, arrY, 45, 45, 8); ctx.fill(); ctx.stroke();

    ctx.fillStyle = box <= i ? "#fbbf24" : "#71717a";
    ctx.font = "bold 13px monospace";
    ctx.fillText(`\${box * 2}`, bx + 16, arrY + 28);

    ctx.fillStyle = "#71717a"; ctx.font = "10px monospace";
    ctx.fillText(`i=\${box}`, bx + 14, arrY + 58);
  }

  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
</script></body></html>''';

  static const String arrayHtml = '''<!DOCTYPE html>
<html><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<style>
* { box-sizing: border-box; margin: 0; padding: 0; }
body { background: #09090b; color: #f4f4f5; font-family: ui-monospace, monospace; overflow: hidden; display: flex; flex-direction: column; height: 100vh; }
#stage { flex: 1; position: relative; }
canvas { display: block; width: 100%; height: 100%; }
.hud { position: absolute; top: 12px; left: 16px; font-size: 11px; letter-spacing: 0.1em; color: #c084fc; font-weight: 700; text-transform: uppercase; background: rgba(24,24,27,0.7); padding: 4px 10px; border-radius: 6px; border: 1px solid rgba(192,132,252,0.2); }
.caption { position: absolute; bottom: 12px; left: 0; right: 0; text-align: center; font-size: 13px; color: #a1a1aa; background: rgba(9,9,11,0.8); padding: 6px 16px; backdrop-filter: blur(4px); }
</style></head>
<body>
<div id="stage">
  <div class="hud" id="hud">O(1) RANDOM ACCESS: arr[2]</div>
  <canvas id="c"></canvas>
  <div class="caption" id="cap">Pointer arithmetic: address = base_ptr + (index * sizeof(int))</div>
</div>
<script>
const c = document.getElementById('c'), ctx = c.getContext('2d');
const hud = document.getElementById('hud'), cap = document.getElementById('cap');
let W, H, t = 0;
function resize() { W = c.width = window.innerWidth; H = c.height = window.innerHeight; }
window.addEventListener('resize', resize); resize();

const items = [12, 45, 78, 23, 90, 61];

function frame() {
  t += 0.016;
  ctx.fillStyle = "#09090b"; ctx.fillRect(0, 0, W, H);
  const activeIdx = Math.floor(t * 1.2) % items.length;
  const addr = "0x7FFEE4 + " + (activeIdx * 4) + " = 0x" + (0x7FFEE4 + activeIdx * 4).toString(16).toUpperCase();
  hud.textContent = "O(1) ACCESS: arr[" + activeIdx + "] = " + items[activeIdx];
  cap.textContent = "Direct offset memory calculation: " + addr;

  const boxW = Math.min(65, (W - 40) / items.length);
  const startX = (W - (boxW * items.length + 10 * (items.length - 1))) / 2;
  const cy = H / 2 - 20;

  for (let i = 0; i < items.length; i++) {
    const x = startX + i * (boxW + 10);
    const isSel = i === activeIdx;

    ctx.fillStyle = isSel ? "rgba(192,132,252,0.2)" : "#18181b";
    ctx.strokeStyle = isSel ? "#c084fc" : "#3f3f46";
    ctx.lineWidth = isSel ? 2 : 1;
    ctx.beginPath(); ctx.roundRect(x, cy, boxW, 60, 8); ctx.fill(); ctx.stroke();

    ctx.fillStyle = isSel ? "#c084fc" : "#f4f4f5";
    ctx.font = "bold 16px monospace"; ctx.textAlign = "center";
    ctx.fillText(items[i], x + boxW / 2, cy + 36);

    ctx.fillStyle = "#71717a"; ctx.font = "11px monospace";
    ctx.fillText("[" + i + "]", x + boxW / 2, cy + 80);
    ctx.fillText("+" + (i * 4) + "B", x + boxW / 2, cy - 12);
  }

  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
</script></body></html>''';

  static const String trainHtml = '''<!DOCTYPE html>
<html><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<style>
* { box-sizing: border-box; margin: 0; padding: 0; }
body { background: #0b1020; overflow: hidden; display: flex; flex-direction: column; height: 100vh; }
canvas { display: block; width: 100%; height: 100%; }
</style></head>
<body>
<canvas id="c"></canvas>
<script>
const c = document.getElementById('c'), ctx = c.getContext('2d');
let W, H, t = 0;
function resize() { W = c.width = window.innerWidth; H = c.height = window.innerHeight; }
window.addEventListener('resize', resize); resize();

function frame() {
  t += 0.03;
  ctx.fillStyle = "#090d1a"; ctx.fillRect(0, 0, W, H);
  const railY = H * 0.65;

  // Mountains in background
  ctx.fillStyle = "#121b2f";
  ctx.beginPath(); ctx.moveTo(0, railY);
  ctx.lineTo(W * 0.25, railY - 120); ctx.lineTo(W * 0.5, railY);
  ctx.lineTo(W * 0.75, railY - 160); ctx.lineTo(W, railY);
  ctx.fill();

  // Tracks
  ctx.strokeStyle = "#475569"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, railY); ctx.lineTo(W, railY); ctx.stroke();
  for (let x = 0; x < W; x += 22) {
    ctx.fillStyle = "#334155"; ctx.fillRect(x, railY, 8, 8);
  }

  // Locomotive train position
  const trainW = 200;
  const trainX = ((t * 90) % (W + trainW + 100)) - trainW;

  // Steam puffs
  ctx.fillStyle = "rgba(241,245,249,0.3)";
  for (let s = 0; s < 4; s++) {
    const sx = trainX + 30 - s * 25 - ((t * 15) % 30);
    const sy = railY - 110 - s * 16;
    ctx.beginPath(); ctx.arc(sx, sy, 12 + s * 8, 0, Math.PI * 2); ctx.fill();
  }

  // Locomotive Body
  ctx.fillStyle = "#ef4444";
  ctx.beginPath(); ctx.roundRect(trainX, railY - 60, trainW, 50, [12, 4, 4, 4]); ctx.fill();
  // Cabin
  ctx.fillStyle = "#1e293b"; ctx.fillRect(trainX + trainW - 60, railY - 95, 55, 40);
  ctx.fillStyle = "#38bdf8"; ctx.fillRect(trainX + trainW - 50, railY - 85, 35, 20); // Window
  // Chimney
  ctx.fillStyle = "#334155"; ctx.fillRect(trainX + 25, railY - 90, 20, 35);

  // Wheels
  const wheelRadius = 16;
  const wheelCenters = [trainX + 35, trainX + 85, trainX + 135, trainX + 175];
  wheelCenters.forEach(wx => {
    ctx.save();
    ctx.translate(wx, railY - wheelRadius + 2);
    ctx.rotate(t * 4);
    ctx.fillStyle = "#f59e0b"; ctx.beginPath(); ctx.arc(0, 0, wheelRadius, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#1e293b"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, wheelRadius - 3, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-wheelRadius, 0); ctx.lineTo(wheelRadius, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -wheelRadius); ctx.lineTo(0, wheelRadius); ctx.stroke();
    ctx.restore();
  });

  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
</script></body></html>''';

  static const String catHtml = '''<!DOCTYPE html>
<html><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<style>
* { box-sizing: border-box; margin: 0; padding: 0; }
body { background: #09090b; overflow: hidden; height: 100vh; }
canvas { display: block; width: 100%; height: 100%; }
</style></head>
<body>
<canvas id="c"></canvas>
<script>
const c = document.getElementById('c'), ctx = c.getContext('2d');
let W, H, t = 0;
function resize() { W = c.width = window.innerWidth; H = c.height = window.innerHeight; }
window.addEventListener('resize', resize); resize();

let catX = 150, catY = 200;

function frame() {
  t += 0.02;
  ctx.fillStyle = "#09090b"; ctx.fillRect(0, 0, W, H);

  // Laser target moving erratically
  const lx = W / 2 + Math.cos(t * 2) * (W * 0.35) + Math.sin(t * 5) * 40;
  const ly = H / 2 + Math.sin(t * 1.5) * (H * 0.3) + Math.cos(t * 4) * 30;

  // Draw glowing red laser dot
  ctx.save();
  ctx.fillStyle = "#ef4444"; ctx.shadowColor = "#f87171"; ctx.shadowBlur = 20;
  ctx.beginPath(); ctx.arc(lx, ly, 7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Cat chases laser
  catX += (lx - catX) * 0.05;
  catY += (ly - catY) * 0.05;

  // Cat Body (Ginger Cat)
  ctx.save();
  ctx.translate(catX - 35, catY);
  ctx.fillStyle = "#f97316";
  ctx.beginPath(); ctx.ellipse(0, 0, 42, 28, 0, 0, Math.PI * 2); ctx.fill();

  // Cat Head
  ctx.beginPath(); ctx.arc(38, -12, 24, 0, Math.PI * 2); ctx.fill();
  // Ears
  ctx.beginPath(); ctx.moveTo(25, -30); ctx.lineTo(35, -46); ctx.lineTo(44, -30); ctx.fill();
  ctx.beginPath(); ctx.moveTo(42, -30); ctx.lineTo(52, -46); ctx.lineTo(60, -30); ctx.fill();

  // Eyes tracking laser
  const angle = Math.atan2(ly - (catY - 12), lx - (catX + 38));
  const eyeDx = Math.cos(angle) * 3, eyeDy = Math.sin(angle) * 3;

  ctx.fillStyle = "#fef08a";
  ctx.beginPath(); ctx.arc(32, -15, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(46, -15, 6, 0, Math.PI * 2); ctx.fill();

  // Pupils
  ctx.fillStyle = "#09090b";
  ctx.beginPath(); ctx.arc(32 + eyeDx, -15 + eyeDy, 3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(46 + eyeDx, -15 + eyeDy, 3, 0, Math.PI * 2); ctx.fill();

  // Paws
  ctx.fillStyle = "#ea580c";
  ctx.beginPath(); ctx.arc(28 + Math.cos(t * 8) * 6, 26, 8, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(-20, 26, 8, 0, Math.PI * 2); ctx.fill();

  // Tail
  ctx.strokeStyle = "#f97316"; ctx.lineWidth = 7; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-40, 5);
  ctx.quadraticCurveTo(-70, -20 + Math.sin(t * 6) * 15, -60, -40);
  ctx.stroke();

  ctx.restore();

  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
</script></body></html>''';

  static const String binarySearchHtml = '''<!DOCTYPE html>
<html><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<style>
* { box-sizing: border-box; margin: 0; padding: 0; }
body { background: #09090b; color: #f4f4f5; font-family: ui-monospace, monospace; overflow: hidden; display: flex; flex-direction: column; height: 100vh; }
#stage { flex: 1; position: relative; }
canvas { display: block; width: 100%; height: 100%; }
.hud { position: absolute; top: 12px; left: 16px; font-size: 11px; letter-spacing: 0.1em; color: #38bdf8; font-weight: 700; text-transform: uppercase; background: rgba(24,24,27,0.7); padding: 4px 10px; border-radius: 6px; border: 1px solid rgba(56,189,248,0.2); }
.caption { position: absolute; bottom: 12px; left: 0; right: 0; text-align: center; font-size: 13px; color: #a1a1aa; background: rgba(9,9,11,0.8); padding: 6px 16px; backdrop-filter: blur(4px); }
</style></head>
<body>
<div id="stage">
  <div class="hud" id="hud">TARGET: 42 · STEP 1</div>
  <canvas id="c"></canvas>
  <div class="caption" id="cap">Examining mid element: arr[mid] vs target</div>
</div>
<script>
const c = document.getElementById('c'), ctx = c.getContext('2d');
const hud = document.getElementById('hud'), cap = document.getElementById('cap');
let W, H, t = 0;
function resize() { W = c.width = window.innerWidth; H = c.height = window.innerHeight; }
window.addEventListener('resize', resize); resize();

const arr = [3, 9, 14, 21, 28, 35, 42, 56, 68, 79, 85, 93];
const target = 42;
const steps = [
  { L: 0, R: 11, M: 5, txt: "Mid = 35. 35 < 42 -> Discard left half, L = mid + 1" },
  { L: 6, R: 11, M: 8, txt: "Mid = 68. 68 > 42 -> Discard right half, R = mid - 1" },
  { L: 6, R: 7, M: 6, txt: "Mid = 42. Match found! arr[6] == 42 in O(log N) operations" }
];

function frame() {
  t += 0.016;
  ctx.fillStyle = "#09090b"; ctx.fillRect(0, 0, W, H);
  const sIdx = Math.floor(t * 0.7) % steps.length;
  const s = steps[sIdx];
  hud.textContent = "SEARCH TARGET: " + target + " · STEP " + (sIdx + 1);
  cap.textContent = s.txt;

  const boxW = Math.min(36, (W - 30) / arr.length);
  const startX = (W - (boxW * arr.length + 6 * (arr.length - 1))) / 2;
  const cy = H / 2;

  for (let i = 0; i < arr.length; i++) {
    const x = startX + i * (boxW + 6);
    const inRange = i >= s.L && i <= s.R;
    const isMid = i === s.M;

    ctx.fillStyle = isMid ? "rgba(56,189,248,0.25)" : (inRange ? "#18181b" : "rgba(39,39,42,0.4)");
    ctx.strokeStyle = isMid ? "#38bdf8" : (inRange ? "#71717a" : "#27272a");
    ctx.lineWidth = isMid ? 2 : 1;
    ctx.beginPath(); ctx.roundRect(x, cy - 25, boxW, 50, 6); ctx.fill(); ctx.stroke();

    ctx.fillStyle = isMid ? "#38bdf8" : (inRange ? "#f4f4f5" : "#52525b");
    ctx.font = "bold 13px monospace"; ctx.textAlign = "center";
    ctx.fillText(arr[i], x + boxW / 2, cy + 5);

    if (i === s.L && inRange) {
      ctx.fillStyle = "#34d399"; ctx.font = "10px monospace";
      ctx.fillText("L", x + boxW / 2, cy + 42);
    }
    if (i === s.R && inRange) {
      ctx.fillStyle = "#f472b6"; ctx.font = "10px monospace";
      ctx.fillText("R", x + boxW / 2, cy + 56);
    }
    if (isMid) {
      ctx.fillStyle = "#38bdf8"; ctx.font = "bold 11px monospace";
      ctx.fillText("▲ MID", x + boxW / 2, cy - 35);
    }
  }

  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
</script></body></html>''';
}

