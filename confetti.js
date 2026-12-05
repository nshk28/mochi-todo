// Tiny dependency-free confetti: two side cannons, a pop from the note, and a gentle rain.
const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
const dpr = window.devicePixelRatio || 1;
let W, H;
function resize() {
  W = innerWidth; H = innerHeight;
  canvas.width = W * dpr; canvas.height = H * dpr;
  canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
resize();

const q = new URLSearchParams(location.search);
const origin = { x: +q.get('x') || W / 2, y: +q.get('y') || H / 3 };
const COLORS = ['#ff6f9c', '#ffb35e', '#ffd84d', '#7ee0a8', '#5fb0ff', '#a98bff', '#ff9ad5', '#ffffff'];
const rand = (a, b) => a + Math.random() * (b - a);
const parts = [];

function spawn(x, y, angleDeg, spreadDeg, power, n) {
  for (let i = 0; i < n; i++) {
    const a = ((angleDeg + rand(-spreadDeg, spreadDeg)) * Math.PI) / 180;
    const v = power * rand(0.55, 1.1);
    parts.push({
      x, y,
      vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      w: rand(7, 13), h: rand(4, 8),
      shape: Math.random() < 0.2 ? 'circle' : Math.random() < 0.3 ? 'ribbon' : 'rect',
      color: COLORS[(Math.random() * COLORS.length) | 0],
      rot: rand(0, Math.PI * 2), vr: rand(-8, 8),
      tilt: rand(0, Math.PI * 2), vt: rand(4, 10),
      drag: rand(0.6, 1.1),
    });
  }
}

// bottom-left & bottom-right cannons
spawn(0, H, -62, 16, 1500, 110);
spawn(W, H, -118, 16, 1500, 110);
// a pop from the note itself
setTimeout(() => spawn(origin.x, origin.y, -90, 75, 850, 90), 120);
// gentle rain from the top
let rained = 0;
const rain = setInterval(() => {
  for (let i = 0; i < 6; i++) spawn(rand(0, W), -20, 90, 20, 120, 1);
  if (++rained > 22) clearInterval(rain);
}, 70);
setTimeout(() => { spawn(W * 0.15, H, -70, 14, 1350, 60); spawn(W * 0.85, H, -110, 14, 1350, 60); }, 650);

const G = 1100;
let last = performance.now();
const started = last;

function frame(t) {
  const dt = Math.min(0.033, (t - last) / 1000);
  last = t;
  ctx.clearRect(0, 0, W, H);
  let alive = 0;
  for (const p of parts) {
    if (p.dead) continue;
    p.vx *= Math.pow(0.35, dt * p.drag);
    p.vy = p.vy * Math.pow(0.35, dt * p.drag) + G * dt * 0.55;
    p.vy = Math.min(p.vy, 260 + p.w * 6); // terminal velocity: it flutters down
    p.x += (p.vx + Math.sin(p.tilt) * 30) * dt;
    p.y += p.vy * dt;
    p.rot += p.vr * dt;
    p.tilt += p.vt * dt;
    if (p.y > H + 30) { p.dead = true; continue; }
    alive++;

    const age = (t - started) / 1000;
    ctx.globalAlpha = age > 6 ? Math.max(0, 1 - (age - 6)) : 1;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.scale(1, Math.cos(p.tilt));
    ctx.fillStyle = p.color;
    if (p.shape === 'circle') {
      ctx.beginPath(); ctx.arc(0, 0, p.h * 0.7, 0, Math.PI * 2); ctx.fill();
    } else if (p.shape === 'ribbon') {
      ctx.fillRect(-p.w, -1.5, p.w * 2, 3);
    } else {
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    }
    ctx.restore();
  }
  if ((alive === 0 && rained > 22) || t - started > 7000) {
    ctx.clearRect(0, 0, W, H);
    window.mochi.send('confetti:done');
    return;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
