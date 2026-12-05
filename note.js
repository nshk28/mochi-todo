const THEMES = ['dark', 'graphite', 'light'];
const $ = (id) => document.getElementById(id);
const list = $('list'), titleEl = $('title'), newTask = $('newTask');

let tasks = [];
let theme = 'peach';
let saveTimer;

const uid = () => Math.random().toString(36).slice(2, 10);

function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    window.mochi.send('state:save', { title: titleEl.textContent.trim() || 'Today ✨', tasks, theme });
  }, 200);
}

// ---------- rendering ----------
function taskEl(t) {
  const li = document.createElement('li');
  li.className = 'task' + (t.done ? ' done' : '');
  li.dataset.id = t.id;
  li.innerHTML = `
    <button class="check" title="Mark done"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></button>
    <div class="text" contenteditable="plaintext-only" spellcheck="false"></div>
    <button class="del" title="Delete"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`;
  li.querySelector('.text').textContent = t.text;
  return li;
}

function render() {
  list.replaceChildren(...tasks.map(taskEl));
  updateMeta();
}

const HINTS = {
  empty: 'No goals = no progress. Add one.',
  none: '0 done. Someone else already started.',
  some: (l) => `${l} left. They aren’t stopping either.`,
  one: 'One left. Don’t you dare quit now.',
  all: 'Done. Rest — then go again tomorrow 🔥',
};

function updateMeta() {
  const total = tasks.length, done = tasks.filter((t) => t.done).length;
  $('fill').style.width = total ? `${(done / total) * 100}%` : '0%';
  $('count').textContent = `${done}/${total}`;
  document.body.classList.toggle('is-empty', total === 0);
  document.body.classList.toggle('all-done', total > 0 && done === total);
  $('clearBtn').hidden = done === 0;
  const left = total - done;
  $('hint').textContent = total === 0 ? HINTS.empty : done === 0 ? HINTS.none : left === 0 ? HINTS.all : left === 1 ? HINTS.one : HINTS.some(left);
  window.mochi.send('stats', { total, done });
  return { total, done };
}

// ---------- actions ----------
function addTask(text, afterId) {
  const t = { id: uid(), text, done: false };
  const i = afterId ? tasks.findIndex((x) => x.id === afterId) + 1 : tasks.length;
  tasks.splice(i, 0, t);
  const el = taskEl(t);
  const ref = list.children[i] || null;
  list.insertBefore(el, ref);
  updateMeta();
  save();
  return el;
}

function removeTask(id, focusPrev) {
  const i = tasks.findIndex((t) => t.id === id);
  if (i < 0) return;
  tasks.splice(i, 1);
  const li = list.querySelector(`[data-id="${id}"]`);
  const prev = li && li.previousElementSibling;
  if (li) {
    li.style.maxHeight = li.offsetHeight + 'px';
    requestAnimationFrame(() => li.classList.add('leaving'));
    setTimeout(() => li.remove(), 300);
  }
  if (focusPrev && prev) placeCaretAtEnd(prev.querySelector('.text'));
  updateMeta();
  save();
}

function toggleTask(id) {
  const t = tasks.find((x) => x.id === id);
  if (!t) return;
  t.done = !t.done;
  list.querySelector(`[data-id="${id}"]`).classList.toggle('done', t.done);
  const { total, done } = updateMeta();
  save();
  if (t.done) {
    if (total > 0 && done === total) window.mochi.send('celebrate');
    else window.mochi.send('task-done');
  }
}

function placeCaretAtEnd(el) {
  el.focus();
  const r = document.createRange();
  r.selectNodeContents(el);
  r.collapse(false);
  const s = getSelection();
  s.removeAllRanges();
  s.addRange(r);
}

let toastTimer;
function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

function setTheme(name) {
  document.body.classList.remove(...THEMES.map((t) => 'theme-' + t));
  document.body.classList.add('theme-' + name);
  theme = name;
}

// ---------- events ----------
list.addEventListener('click', (e) => {
  const li = e.target.closest('.task');
  if (!li) return;
  if (e.target.closest('.check')) toggleTask(li.dataset.id);
  else if (e.target.closest('.del')) removeTask(li.dataset.id);
});

list.addEventListener('input', (e) => {
  const li = e.target.closest('.task');
  const t = li && tasks.find((x) => x.id === li.dataset.id);
  if (!t) return;
  t.text = e.target.textContent;
  save();
});

list.addEventListener('keydown', (e) => {
  const textEl = e.target.closest('.text');
  if (!textEl) return;
  const li = textEl.closest('.task');
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    placeCaretAtEnd(addTask('', li.dataset.id).querySelector('.text'));
  } else if (e.key === 'Backspace' && textEl.textContent === '') {
    e.preventDefault();
    removeTask(li.dataset.id, true);
  } else if (e.key === 'Escape') {
    textEl.blur();
  } else if (e.key === 'ArrowUp' && li.previousElementSibling) {
    e.preventDefault();
    placeCaretAtEnd(li.previousElementSibling.querySelector('.text'));
  } else if (e.key === 'ArrowDown') {
    e.preventDefault();
    if (li.nextElementSibling) placeCaretAtEnd(li.nextElementSibling.querySelector('.text'));
    else newTask.focus();
  }
});

// empty tasks left behind after editing get tidied up
list.addEventListener('focusout', (e) => {
  const textEl = e.target.closest('.text');
  if (!textEl) return;
  const li = textEl.closest('.task');
  setTimeout(() => {
    if (li.isConnected && textEl.textContent.trim() === '' && !li.contains(document.activeElement)) removeTask(li.dataset.id);
  }, 120);
});

newTask.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && newTask.value.trim()) {
    addTask(newTask.value.trim());
    newTask.value = '';
    list.scrollTop = list.scrollHeight;
  } else if (e.key === 'ArrowUp' && list.lastElementChild) {
    e.preventDefault();
    placeCaretAtEnd(list.lastElementChild.querySelector('.text'));
  } else if (e.key === 'Escape') {
    newTask.blur();
  }
});

titleEl.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); titleEl.blur(); }
});
titleEl.addEventListener('input', save);
titleEl.addEventListener('blur', () => {
  if (!titleEl.textContent.trim()) titleEl.textContent = 'Today ✨';
  titleEl.scrollLeft = 0;
  save();
});

$('themeBtn').addEventListener('click', () => {
  setTheme(THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length]);
  save();
});

$('pinBtn').addEventListener('click', () => window.mochi.send('mode:toggle'));
$('hideBtn').addEventListener('click', () => window.mochi.send('note:hide'));

$('clearBtn').addEventListener('click', () => {
  tasks.filter((t) => t.done).forEach((t) => removeTask(t.id));
});

let firstMode = true;
window.mochi.on('mode', (mode) => {
  document.body.classList.toggle('mode-top', mode === 'top');
  document.body.classList.toggle('mode-desktop', mode === 'desktop');
  $('pinBtn').title = mode === 'top'
    ? 'Pinned on top — click to sit on the desktop'
    : 'Sitting on the desktop — click to pin on top';
  if (!firstMode) toast(mode === 'top' ? '📌 Pinned on top of everything' : '🖥 Sitting on your desktop');
  firstMode = false;
});

window.mochi.on('glass', (ok) => document.body.classList.toggle('noblur', !ok));

// ---------- quote card ----------
function showQuote(animate) {
  const q = window.pickQuote();
  const apply = () => {
    $('quoteText').textContent = q.q;
    $('quoteBy').textContent = window.citeOf(q);
    $('quote').classList.remove('swap');
  };
  if (!animate) return apply();
  $('quote').classList.add('swap');
  setTimeout(apply, 300);
}
$('quote').addEventListener('click', () => showQuote(true));
showQuote(false);
setInterval(() => showQuote(true), 20 * 60 * 1000);

// ---------- Mochi settings panel ----------
let buddy = { on: true, every: 10, nextAt: null };
const pop = $('mochiPop');

function fmtMin(m) {
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60), r = m % 60;
  return r ? `${h} hr ${r} min` : `${h} hr`;
}

function renderBuddy() {
  document.body.classList.toggle('mochi-on', buddy.on);
  document.body.classList.toggle('mochi-off', !buddy.on);
  $('mochiSwitch').setAttribute('aria-checked', String(buddy.on));
  let preset = false;
  for (const b of $('chips').children) {
    const on = +b.dataset.min === buddy.every;
    b.classList.toggle('on', on);
    preset = preset || on;
  }
  const custom = $('customMin');
  custom.classList.toggle('on', !preset);
  if (!preset && document.activeElement !== custom) custom.value = buddy.every;
  if (preset && document.activeElement !== custom) custom.value = '';
  $('mochiBtn').title = buddy.on ? `Mochi visits every ${fmtMin(buddy.every)}` : 'Mochi is off (click to change)';
  renderNextVisit();
}

function renderNextVisit() {
  const el = $('nextVisit');
  if (!buddy.on) { el.textContent = 'Off — Mochi won’t disturb you'; return; }
  if (!buddy.nextAt) { el.textContent = `Every ${fmtMin(buddy.every)}`; return; }
  const s = Math.max(0, Math.round((buddy.nextAt - Date.now()) / 1000));
  const mm = Math.floor(s / 60), ss = s % 60;
  el.textContent = `Next visit in ${mm >= 60 ? fmtMin(Math.ceil(s / 60)) : `${mm}:${String(ss).padStart(2, '0')}`}`;
}

let popTimer;
function togglePop(open = pop.hidden) {
  pop.hidden = !open;
  $('mochiBtn').classList.toggle('open', open);
  clearInterval(popTimer);
  if (open) popTimer = setInterval(renderNextVisit, 1000);
}

function setBuddy(patch) {
  Object.assign(buddy, patch);
  renderBuddy();
  window.mochi.send('buddy:settings', { on: buddy.on, every: buddy.every });
}

$('mochiBtn').addEventListener('click', (e) => { e.stopPropagation(); togglePop(); });
$('mochiSwitch').addEventListener('click', () => {
  setBuddy({ on: !buddy.on });
  toast(buddy.on ? `🐾 Mochi will visit every ${fmtMin(buddy.every)}` : '🔕 Mochi is off. Focus mode.');
});
$('chips').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  setBuddy({ on: true, every: +b.dataset.min }); // picking a time also turns Mochi on
});
function applyCustom() {
  const v = Math.round(+$('customMin').value);
  if (!v || v < 1) return;
  setBuddy({ on: true, every: Math.min(240, v) });
  $('customMin').blur();
}
$('customSet').addEventListener('click', (e) => { e.preventDefault(); applyCustom(); });
$('customMin').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') applyCustom();
  if (e.key === 'Escape') togglePop(false);
});
$('callNow').addEventListener('click', () => { window.mochi.send('buddy:summon'); togglePop(false); });

document.addEventListener('click', (e) => {
  if (!pop.hidden && !pop.contains(e.target) && !e.target.closest('#mochiBtn')) togglePop(false);
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !pop.hidden) togglePop(false); });

window.mochi.on('buddy-settings', (s) => { buddy = s; renderBuddy(); });

// ---------- resize grip ----------
const grip = $('grip');
let resizing = null;
grip.addEventListener('pointerdown', (e) => {
  grip.setPointerCapture(e.pointerId);
  resizing = { x: e.screenX, y: e.screenY, w: window.outerWidth, h: window.outerHeight };
});
grip.addEventListener('pointermove', (e) => {
  if (!resizing) return;
  window.mochi.send('note:resize', {
    w: Math.round(resizing.w + e.screenX - resizing.x),
    h: Math.round(resizing.h + e.screenY - resizing.y),
  });
});
grip.addEventListener('pointerup', () => { resizing = null; });

// ---------- boot ----------
window.mochi.invoke('state:get').then((s) => {
  tasks = s.tasks || [];
  titleEl.textContent = s.title || 'Today ✨';
  // older colour themes (peach, lavender, night…) were retired: fall back to dark glass
  setTheme(THEMES.includes(s.theme) ? s.theme : 'dark');
  if (s.theme !== theme) save();
  if (s.buddySettings) { buddy = s.buddySettings; renderBuddy(); }
  render();
});
