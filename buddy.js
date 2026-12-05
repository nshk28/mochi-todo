// Mochi: walks in along the taskbar, pushes you (tough love + a real quote), walks off.
const catEl = document.getElementById('mochi');
const flip = document.getElementById('flip');
const bubble = document.getElementById('bubble');
const sayEl = document.getElementById('say');
const bq = document.getElementById('bq');

const CAT_W = 112;
const STALL_MIN = 30; // minutes without ticking anything off = tough love

// Mochi's own short jabs. The quotes themselves are real ones (quotes.js).
const JABS = {
  firstHello: ['Hi, I’m Mochi. I’ll check on you, and I won’t go easy on you. 🔥'],
  empty: [
    'No tasks? No plan, no progress. Write one down.',
    'An empty list is how a wasted day starts.',
  ],
  notStarted: [
    'Somewhere, someone with your exact dream is grinding right now.',
    'Still scrolling? Someone who wants it more is already working.',
    'Nobody is coming to do this for you.',
    'Comfort feels nice. It also keeps you exactly where you are.',
  ],
  stalled: [
    '{mins} min and nothing ticked off. Your competition isn’t waiting.',
    '{mins} minutes. Zero progress. Someone else just finished theirs.',
  ],
  some: [
    '{done} done, {left} to go. Good — but they’re still working. Are you?',
    '{pct}% there. “Almost” never won anything.',
    'Don’t slow down now. This is where most people quit.',
  ],
  one: [
    'ONE left. Finishing is what separates you from everyone who almost did.',
    'One left. Don’t you dare quit now.',
  ],
  all: [
    'Everything’s done. Rest — then go again tomorrow 🔥',
    'List cleared. That’s how it’s done. Same again tomorrow.',
  ],
  celebrate: [
    'YOU DID IT!! 🎉 Every single one!',
    'ALL DONE! I’m doing my happy dance! 💃',
    'Clean sweep! THAT’s the work ethic 🥳',
  ],
  progress: [
    'One down. Don’t get comfortable — {left} left.',
    'Good. Now do the next one before the feeling wears off.',
    'That’s one. Champions don’t stop at one. {left} left.',
  ],
};

let last = '';
function pick(arr, stats) {
  let line = arr[Math.floor(Math.random() * arr.length)];
  if (arr.length > 1 && line === last) line = arr[(arr.indexOf(line) + 1) % arr.length];
  last = line;
  const left = stats.total - stats.done;
  return line
    .replace('{done}', stats.done)
    .replace('{left}', left)
    .replace('{mins}', minsSince(stats))
    .replace('{pct}', stats.total ? Math.round((stats.done / stats.total) * 100) : 0);
}

const minsSince = (s) => Math.max(1, Math.round((Date.now() - (s.lastDoneAt || Date.now())) / 60000));

/** -> { text, quote|null, tough } */
function lineFor(kind, stats, firstTime) {
  const left = stats.total - stats.done;
  if (kind === 'celebrate') return { text: pick(JABS.celebrate, stats), quote: null, tough: false };
  if (kind === 'progress' && left > 0) {
    return { text: pick(left === 1 ? JABS.one : JABS.progress, stats), quote: null, tough: left === 1 };
  }
  const quote = window.pickQuote();
  if (kind === 'hello' && firstTime) return { text: JABS.firstHello[0], quote, tough: true };
  if (stats.total === 0) return { text: pick(JABS.empty, stats), quote, tough: true };
  if (left === 0) return { text: pick(JABS.all, stats), quote, tough: false };
  if (minsSince(stats) >= STALL_MIN) return { text: pick(JABS.stalled, stats), quote, tough: true };
  if (stats.done === 0) return { text: pick(JABS.notStarted, stats), quote, tough: true };
  if (left === 1) return { text: pick(JABS.one, stats), quote, tough: true };
  return { text: pick(JABS.some, stats), quote, tough: true };
}
// ---------- movement ----------
let phase = 'off'; // off | in | talk | out
let x = -200, dir = 1, targetX = 0, speed = 90;
let stats = { total: 0, done: 0, lastDoneAt: Date.now() };
let kind = 'idle';
let raf = 0, lastT = 0;
let talkToken = 0;

const W = () => window.innerWidth;

function setX(v) {
  x = v;
  catEl.style.transform = `translateX(${x}px)`;
  if (bubble.classList.contains('show')) placeBubble();
}

function face(d) {
  dir = d;
  flip.classList.toggle('left', d < 0);
}

function setGait(mode) {
  catEl.classList.toggle('walking', mode !== 'stand');
  catEl.classList.toggle('running', mode === 'run');
}

function tick(t) {
  const dt = Math.min(0.05, (t - lastT) / 1000 || 0);
  lastT = t;
  if (phase === 'in') {
    setX(x + dir * speed * dt);
    if ((dir > 0 && x >= targetX) || (dir < 0 && x <= targetX)) arrive();
  } else if (phase === 'out') {
    setX(x + dir * speed * dt);
    if (x > W() + 40 || x < -CAT_W - 40) return finish();
  }
  raf = requestAnimationFrame(tick);
}

function startLoop() {
  cancelAnimationFrame(raf);
  lastT = performance.now();
  raf = requestAnimationFrame(tick);
}

function enter(d, run) {
  document.body.classList.remove('away');
  face(d);
  setX(d > 0 ? -CAT_W - 10 : W() + 10);
  targetX = W() * (0.3 + Math.random() * 0.4);
  speed = run ? 300 : 90;
  setGait(run ? 'run' : 'walk');
  phase = 'in';
  startLoop();
}

function arrive() {
  phase = 'talk';
  setGait('stand');
  if (kind === 'celebrate') {
    catEl.classList.add('jump', 'happy');
    document.body.classList.add('partying');
    burstSparkles();
    setTimeout(burstSparkles, 600);
    setTimeout(burstSparkles, 1200);
    setTimeout(() => {
      catEl.classList.remove('jump');
      document.body.classList.remove('partying');
    }, 1850);
  }
  talk(lineFor(kind, stats, firstTime), leave);
}

function leave() {
  catEl.classList.remove('happy');
  phase = 'out';
  speed = kind === 'celebrate' ? 150 : 90;
  setGait(kind === 'celebrate' ? 'run' : 'walk');
}

function finish() {
  phase = 'off';
  cancelAnimationFrame(raf);
  hideBubble();
  catEl.classList.remove('walking', 'running', 'happy', 'jump', 'talking', 'stern');
  document.body.classList.remove('partying');
  document.body.classList.add('away');
  setHover(false);
  window.mochi.send('buddy:done');
}

// ---------- talking ----------
function talk(line, then) {
  const token = ++talkToken;
  const { text, quote, tough } = line;
  catEl.classList.toggle('stern', tough);
  bubble.classList.toggle('tough', tough);
  document.getElementById('who').textContent = tough ? 'Mochi · tough love' : 'Mochi';
  // the quote is laid out (invisible) from the start so the bubble doesn't jump in size
  bubble.classList.toggle('has-quote', !!quote);
  bq.classList.remove('show');
  if (quote) {
    document.getElementById('bqText').textContent = `“${quote.q}”`;
    document.getElementById('bqBy').textContent = window.citeOf(quote);
  }
  sayEl.textContent = '';
  showBubble();
  catEl.classList.add('talking');
  let i = 0;
  const chars = Array.from(text);
  const readMs = Math.min(15000, 2600 + (chars.length + (quote ? quote.q.length : 0)) * 45);
  const type = () => {
    if (token !== talkToken) return;
    sayEl.textContent = chars.slice(0, ++i).join('');
    placeBubble();
    if (i < chars.length) return setTimeout(type, 26);
    catEl.classList.remove('talking');
    if (quote) setTimeout(() => token === talkToken && bq.classList.add('show'), 350);
    setTimeout(() => {
      if (token !== talkToken) return;
      hideBubble();
      setTimeout(() => token === talkToken && then && then(), 250);
    }, readMs);
  };
  type();
}

function showBubble() { bubble.classList.add('show'); placeBubble(); }
function hideBubble() { bubble.classList.remove('show'); catEl.classList.remove('talking'); }

function placeBubble() {
  const bw = bubble.offsetWidth;
  const catCenter = x + CAT_W / 2;
  const left = Math.max(8, Math.min(W() - bw - 8, catCenter - bw / 2));
  bubble.style.left = left + 'px';
  bubble.style.setProperty('--tail', Math.max(18, Math.min(bw - 18, catCenter - left)) + 'px');
}

function burstSparkles() {
  const glyphs = ['✦', '✧', '♥', '★', '✿'];
  const colors = ['#f3c54b', '#ffffff', '#f3c54b', '#ececee', '#f3c54b'];
  for (let i = 0; i < 9; i++) {
    const s = document.createElement('span');
    s.className = 'spark';
    s.textContent = glyphs[i % glyphs.length];
    s.style.color = colors[i % colors.length];
    s.style.left = x + CAT_W / 2 - 8 + 'px';
    s.style.bottom = 60 + 'px';
    const a = (Math.PI * 2 * i) / 9 + Math.random() * 0.4;
    s.style.setProperty('--dx', Math.cos(a) * (60 + Math.random() * 40) + 'px');
    s.style.setProperty('--dy', Math.sin(a) * (40 + Math.random() * 30) - 30 + 'px');
    document.body.appendChild(s);
    setTimeout(() => s.remove(), 1150);
  }
}

// ---------- visits from the main process ----------
let firstTime = false;
window.mochi.on('visit', (v) => {
  stats = v.stats;
  document.body.classList.toggle('dark', !!v.dark);
  firstTime = v.firstTime;
  if (v.kind === 'celebrate') {
    kind = 'celebrate';
    talkToken++;
    hideBubble();
    if (phase === 'off') enter(Math.random() < 0.5 ? 1 : -1, true);
    else {
      // already on screen: dash to the middle and party
      face(W() / 2 > x ? 1 : -1);
      targetX = W() * 0.5;
      speed = 300;
      setGait('run');
      phase = 'in';
      startLoop();
    }
    return;
  }
  if (phase !== 'off') return;
  kind = v.kind;
  enter(Math.random() < 0.5 ? 1 : -1, false);
});

// switched off mid-visit: stop talking and scurry off screen
window.mochi.on('dismiss', () => {
  if (phase === 'off' || kind === 'celebrate') return;
  talkToken++;
  hideBubble();
  catEl.classList.remove('stern', 'happy', 'jump');
  kind = 'idle';
  phase = 'out';
  speed = 340;
  setGait('run');
  startLoop();
});

// ---------- poke Mochi ----------
let hovering = false;
function setHover(on) {
  if (on === hovering) return;
  hovering = on;
  window.mochi.send('buddy:ignore', !on);
}
document.addEventListener('mousemove', (e) => {
  if (phase === 'off') return setHover(false);
  const over = (el) => {
    const r = el.getBoundingClientRect();
    return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
  };
  setHover(over(catEl) || (bubble.classList.contains('show') && over(bubble)));
});
document.addEventListener('mouseleave', () => setHover(false));

function poke() {
  if (phase === 'off') return;
  catEl.classList.remove('hop');
  void catEl.offsetWidth;
  catEl.classList.add('hop');
  if (kind === 'celebrate' && phase !== 'out') return;
  kind = 'idle';
  phase = 'talk';
  setGait('stand');
  talk(lineFor('idle', stats, false), leave);
}
catEl.addEventListener('click', poke);
bubble.addEventListener('click', poke);
window.addEventListener('resize', () => { if (bubble.classList.contains('show')) placeBubble(); });
