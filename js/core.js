'use strict';

const G = 9.8;
const $ = (s, r = document) => r.querySelector(s);
const app = $('#screen');
const W = 320, H = 180;

/* ===================== 保存 ===================== */
const KEY = 'astra-trainee-v1';
const fresh = () => ({ v: 1, name: '', intro: false, course: null, stages: {}, boss: { cleared: false, tries: 0, at: null }, mis: {}, calc: {}, sound: true });
let S = fresh();
function load() { try { const t = localStorage.getItem(KEY); if (t) S = Object.assign(fresh(), JSON.parse(t)); } catch (e) {} }
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
function rec(id) { return S.stages[id] || (S.stages[id] = { cleared: false, predict: null, explain: null, twist: null, missions: {}, at: null }); }
function noteMis(id) { if (!id) return; S.mis[id] = (S.mis[id] || 0) + 1; save(); }
function noteCalc(id) { if (!id) return; S.calc[id] = (S.calc[id] || 0) + 1; save(); }
function today() { const d = new Date(); return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`; }
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const activeCourse = () => (S.course && COURSE_MAP[S.course]) ? S.course : null;
const hubLabel = () => activeCourse() === 'butsuri' ? '一覧へ戻る' : activeCourse() === 'all' ? '統合物理へ戻る' : 'センターへ戻る';

/* 授業モード：URLの末尾に #open-drop-track（または ?open=drop,track）で指定した訓練だけ開く．
   ?course=kiso / butsuri / all（または #course-kiso など）でページ選択画面を飛ばして直接開く． */
function openList() {
  try {
    const h = location.hash || '';
    if (h.startsWith('#open-')) return h.slice(6).split('-');
    const q = new URLSearchParams(location.search).get('open');
    return q ? q.split(',') : null;
  } catch (e) { return null; }
}
function urlCourse() {
  try {
    const q = new URLSearchParams(location.search).get('course');
    if (q && COURSE_MAP[q]) return q;
    const h = location.hash || '';
    const m = h.match(/^#course-(kiso|butsuri|all)(?:$|-)/);
    return m ? m[1] : null;
  } catch (e) { return null; }
}

/* ===================== 音（その場で合成） ===================== */
let AC = null;
function audioInit() { try { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (e) {} }
function tone(f, d, type = 'square', vol = 0.05, when = 0) {
  if (!S.sound || !AC) return;
  try {
    const t = AC.currentTime + when, o = AC.createOscillator(), g = AC.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + d + 0.02);
  } catch (e) {}
}
const SFX = {
  tap: () => tone(660, 0.05, 'square', 0.04),
  blip: () => tone(1100, 0.02, 'square', 0.015),
  ok: () => { tone(784, 0.08); tone(1047, 0.14, 'square', 0.05, 0.08); },
  ng: () => { tone(220, 0.14, 'sawtooth', 0.04); tone(160, 0.2, 'sawtooth', 0.04, 0.12); },
  clear: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.14, 'square', 0.05, i * 0.1)),
  hit: () => { tone(140, 0.15, 'triangle', 0.09); tone(90, 0.2, 'square', 0.03, 0.05); },
  laser: () => { tone(1400, 0.05, 'square', 0.04); tone(900, 0.12, 'square', 0.04, 0.04); },
  drop: () => tone(300, 0.08, 'triangle', 0.06)
};

/* ===================== ドット絵 ===================== */
const PAL = {
  k: '#0a0820', w: '#eef0ff', g: '#9aa3d6', d: '#5f6799', C: '#66d4ff', y: '#ffd166', o: '#ff9f43', s: '#ffd3a8',
  p: '#ff8a9a', b: '#4a7cf0', m: '#6e7596', r: '#ff4d5e', n: '#8b5a3c', e: '#3a3f5c', a: '#ffe7a3'
};
const SPR = {
  nova: [
    '.......yy.......', '.......kk.......', '...kkkkkkkkkk...', '..kwwwwwwwwwwk..', '..kwkkkkkkkkwk..', '..kwkCCkkCCkwk..',
    '..kwkCCkkCCkwk..', '..kwkkkkkkkkwk..', '..kwwwwyywwwwk..', '...kkkkkkkkkk...', '.....kggggk.....', '...kkwwwwwwkk...',
    '..kgwwgggggwgk..', '..kgwgyyyygwgk..', '..kggwwwwwwggk..', '...kk......kk...'
  ],
  sora: [
    '....kkkkkkkk....', '...kooooooook...', '..kooyyooyyook..', '..kooooooooook..', '..kossssssssok..', '..kssksssskssk..',
    '..kssssssssssk..', '..ksspsssspssk..', '...ksssskksssk..', '....kkssssskk...', '...kbbbbbbbbk...', '..kbbwbbbbwbbk..',
    '..kbbbbyybbbbk..', '..ksbbbbbbbbsk..', '...kbbbkkbbbk...', '...kkkk..kkkk...'
  ],
  drone: [
    'kkkkk......kkkkk', '..gg...kk...gg..', '..kkkkkkkkkkkk..', '.....kmmmmk.....', '...kkmmmmmmkk...', '..kmmmmmmmmmmk..',
    '.kmmkkkkkkkkmmk.', '.kmkrrkkkkrrkmk.', '.kmkrrkkkkrrkmk.', '.kmmkkkkkkkkmmk.', '..kmmmmmmmmmmk..', '...kmyyyyyymk...',
    '....kmmmmmmk....', '.....k.kk.k.....', '....k..kk..k....', '...k........k...'
  ],
  cart: [
    '..........kkkkkk........', '.........kCCCCCCk.......', '.kkkkkkkkkkkkkkkkkkkkkk.', 'kgwwwwwwwwwwwwwwwwwwwwgk',
    'kgwbbbbbbbbbbbbbbbbbbwgk', 'kgwwwwwwwwwwwwwwwwwwwwgk', '.kkkkkkkkkkkkkkkkkkkkkk.', '...kddk..........kddk...',
    '...kddk..........kddk...', '....kk............kk....'
  ],
  capsule: ['..kkkk..', '.kwwwwk.', 'kwwCCwwk', 'kwwCCwwk', 'kwwwwwwk', 'kggggggk', 'kgyyyygk', 'kggggggk', '.kkkkkk.', '..k..k..'],
  ship: [
    '............kkkkkk..............', '..........kkwwwwwwkk............', '........kkwwwCCCCwwwkk..........',
    '..kkkkkkwwwwwwwwwwwwwwwkkkkk....', '.kggggwwwbwwbwwbwwbwwwwwwwyyok..', '.kggggwwwwwwwwwwwwwwwwwwwwyyook.',
    '..kkkkkkwwwwwwwwwwwwwwwkkkkk....', '........kkwwwwwwwwwwkk..........', '..........kkkkkkkkkk............'
  ],
  heart: ['.rr.rr.', 'rrrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'],
  heartE: ['.ee.ee.', 'eeeeeee', 'eeeeeee', '.eeeee.', '..eee..', '...e...']
};
function spr(ctx, s, x, y, sc = 1, flip = false) {
  x = Math.round(x); y = Math.round(y);
  for (let j = 0; j < s.length; j++) {
    const row = s[j];
    for (let i = 0; i < row.length; i++) {
      const c = row[i]; if (c === '.') continue;
      ctx.fillStyle = PAL[c];
      ctx.fillRect(x + (flip ? row.length - 1 - i : i) * sc, y + j * sc, sc, sc);
    }
  }
}
function sprCanvas(s, sc) {
  const c = document.createElement('canvas'); c.width = s[0].length * sc; c.height = s.length * sc;
  spr(c.getContext('2d'), s, 0, 0, sc); return c;
}
function R(ctx, c, x, y, w, h) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
function disc(ctx, c, cx, cy, r) {
  ctx.fillStyle = c; cx = Math.round(cx); cy = Math.round(cy);
  for (let dy = -r; dy <= r; dy++) { const dx = Math.floor(Math.sqrt(r * r - dy * dy) + 0.35); ctx.fillRect(cx - dx, cy + dy, dx * 2 + 1, 1); }
}
function line(ctx, c, x0, y0, x1, y1) {
  ctx.fillStyle = c; x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
  for (let n = 0; n < 2000; n++) { ctx.fillRect(x0, y0, 1, 1); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
}
/* 3×5 ドット数字 */
const DIG = {
  '0': ['111', '101', '101', '101', '111'], '1': ['010', '110', '010', '010', '111'], '2': ['111', '001', '111', '100', '111'],
  '3': ['111', '001', '111', '001', '111'], '4': ['101', '101', '111', '001', '001'], '5': ['111', '100', '111', '001', '111'],
  '6': ['111', '100', '111', '101', '111'], '7': ['111', '001', '001', '001', '001'], '8': ['111', '101', '111', '101', '111'],
  '9': ['111', '101', '111', '001', '111'], '.': ['0', '0', '0', '0', '1'], 'm': ['00000', '11110', '10101', '10101', '10101'],
  's': ['000', '111', '110', '011', '111'], '/': ['001', '001', '010', '100', '100'], '-': ['000', '000', '111', '000', '000'],
  'v': ['000', '101', '101', '101', '010'], 't': ['010', '111', '010', '010', '011'], 'N': ['1001', '1101', '1011', '1001', '1001'], ' ': ['00', '00', '00', '00', '00']
};
function ptext(ctx, str, x, y, col = '#eef0ff', sc = 1, shadow = true) {
  const draw = (ox, oy, c) => {
    ctx.fillStyle = c; let cx = x + ox;
    for (const ch of String(str)) {
      const g = DIG[ch]; if (!g) { cx += 3 * sc; continue; }
      for (let j = 0; j < 5; j++) for (let i = 0; i < g[j].length; i++) if (g[j][i] === '1') ctx.fillRect(Math.round(cx + i * sc), Math.round(y + oy + j * sc), sc, sc);
      cx += (g[0].length + 1) * sc;
    }
    return cx;
  };
  if (shadow) draw(sc, sc, '#0a0820');
  return draw(0, 0, col);
}
const STARS = Array.from({ length: 80 }, (_, i) => ({ x: (i * 97 + 13) % W, y: (i * 53 + 7) % 150, p: i % 7 }));
function sky(ctx, t, top, bottom) {
  const cols = ['#0e0b24', '#141033', '#1a1542', '#211b52', '#2a2263'];
  const bh = (bottom - top) / cols.length;
  cols.forEach((c, i) => R(ctx, c, 0, top + i * bh, W, Math.ceil(bh) + 1));
  for (const s of STARS) {
    if (s.y + top > bottom - 8) continue;
    const tw = ((t * 1.5 + s.p * 0.7) % 4) < 0.3;
    R(ctx, tw ? '#ffffff' : (s.p % 2 ? '#7f78c2' : '#c9c4f0'), s.x, s.y + top, 1, 1);
  }
}
const BLDS = [[0, 20, 26], [24, 14, 18], [40, 30, 12], [74, 18, 22], [96, 12, 34], [112, 24, 16], [140, 16, 28], [160, 34, 14], [198, 20, 20], [222, 12, 30], [238, 26, 18], [268, 18, 24], [290, 30, 16]];
function skyline(ctx, y, off = 0) {
  for (const [x, w, h] of BLDS) {
    const xx = (((x - off) % W) + W) % W;
    for (const sx of [xx, xx - W]) {
      R(ctx, '#181437', sx, y - h, w, h);
      for (let wy = y - h + 3; wy < y - 2; wy += 5) for (let wx = sx + 2; wx < sx + w - 2; wx += 4) if (((wx - sx) * 7 + wy * 3 + x) % 5 === 0) R(ctx, '#ffd16666', wx, wy, 1, 1);
    }
  }
}
function ground(ctx, y, off = 0) {
  R(ctx, '#272347', 0, y, W, H - y); R(ctx, '#3b3566', 0, y, W, 2);
  for (let x = -16; x < W + 16; x += 16) { const xx = x - (off % 16); R(ctx, '#1f1b3d', xx, y + 6, 8, 1); R(ctx, '#1f1b3d', xx + 8, y + 12, 8, 1); }
}
/* 共通の矢印（ベクトル）描画 */
function arrow(ctx, col, x0, y0, x1, y1, head = 4) {
  line(ctx, col, x0, y0, x1, y1);
  const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy);
  if (len < 2) return;
  const ux = dx / len, uy = dy / len, px = -uy, py = ux;
  line(ctx, col, x1, y1, x1 - ux * head + px * (head * 0.6), y1 - uy * head + py * (head * 0.6));
  line(ctx, col, x1, y1, x1 - ux * head - px * (head * 0.6), y1 - uy * head - py * (head * 0.6));
}
function pglyph(ctx, ch, x, y, col = '#eef0ff', sc = 1) { ptext(ctx, ch, x, y, col, sc, true); }
/* 3×5 ドット文字を追加拡張（矢印や物理記号） */
Object.assign(DIG, {
  '+': ['000', '010', '111', '010', '000'], '=': ['000', '111', '000', '111', '000'],
  'a': ['000', '011', '101', '101', '011'], 'x': ['000', '101', '010', '101', '000'],
  'y': ['000', '101', '101', '011', '110'], 'F': ['111', '100', '110', '100', '100'],
  'K': ['101', '101', '110', '101', '101'], 'U': ['101', '101', '101', '101', '111'],
  'Q': ['111', '101', '101', '111', '001'], 'E': ['111', '100', '110', '100', '111'],
  'p': ['000', '110', '101', '110', '100'], 'T': ['111', '010', '010', '010', '010'],
  'M': ['10001', '11011', '10101', '10001', '10001'], 'r': ['000', '110', '100', '100', '100'],
  'g': ['011', '101', '011', '001', '110'], 'h': ['100', '110', '101', '101', '101'],
  'k': ['100', '101', '110', '101', '101'], 'J': ['001', '001', '001', '101', '111'],
  'A': ['010', '101', '111', '101', '101'], 'B': ['110', '101', '110', '101', '110'],
  'R': ['110', '101', '110', '101', '101'], 'W': ['10001', '10001', '10101', '11011', '10001'],
  'e': ['000', '010', '111', '100', '011'], 'd': ['001', '011', '101', '101', '011']
});

/* ===================== 描画ループ ===================== */
let scene = null, lastT = 0, roCache = '';
function mount(sc) {
  scene = sc; roCache = '';
  const cv = $('#cv'); if (!cv) return;
  sc.ctx = cv.getContext('2d'); sc.ctx.imageSmoothingEnabled = false; sc.cv = cv;
}
function loop(t) {
  const dt = Math.min(0.05, (t - lastT) / 1000 || 0); lastT = t;
  if (scene && scene.ctx && document.body.contains(scene.cv)) {
    try {
      scene.draw(dt);
      if (scene.read) { const s = scene.read(); const ro = $('#ro'); if (ro && s !== roCache) { ro.innerHTML = s; roCache = s; } }
    } catch (e) { console.error(e); }
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
function finish(sc, wait = 450) { sc.running = false; const d = sc.done; sc.done = null; if (d) setTimeout(d, wait); }


/* ===================== 画面の組み立て ===================== */
let FLOW = 0;
const ABORT = 'abort';
function newFlow() { FLOW++; scene = null; document.onkeydown = null; return FLOW; }
function guard(tok) { if (tok !== FLOW) throw ABORT; }
const WHO = {
  nova: { name: 'ノヴァ教官', spr: SPR.nova, col: '#66d4ff' },
  sora: { name: 'ソラ（同期の見習い）', spr: SPR.sora, col: '#ff9f43' },
  you: { name: 'あなた', spr: null, col: '#8fe3c0' }
};
function setSpeaker(w) {
  const who = WHO[w], pt = $('#pt'), nm = $('#dnm');
  if (!pt || !nm) return;
  const ctx = pt.getContext('2d'); ctx.clearRect(0, 0, 16, 16); if (who.spr) spr(ctx, who.spr, 0, 0, 1);
  nm.textContent = who.name; nm.style.color = who.col;
}
function stageDOM(tagHTML, title) {
  updateCourseBtn();
  app.innerHTML = `<section class="stage">
    <div class="lcol">
      <div class="shead">${tagHTML}<h2>${title}</h2><button class="sm" id="back">${hubLabel()}</button></div>
      <div class="cvw" id="cvw"><canvas id="cv" class="pixel" width="${W}" height="${H}"></canvas></div>
      <div id="ro" class="ro"></div>
    </div>
    <div class="rcol">
      <div id="dlg" class="dlg" role="button" aria-label="つぎへ"><canvas id="pt" class="pixel pt" width="16" height="16"></canvas><div class="dbody"><div id="dnm" class="dnm"></div><p id="dtx" class="dtx" aria-live="polite"></p></div></div>
      <div id="ctrl" class="ctrl"></div>
    </div>
  </section>`;
  $('#back').onclick = () => { SFX.tap(); showHub(); };
}
const tag = (k, txt) => {
  const isBu = k === '物理' || k === 'butsuri';
  const isAl = k === '統合' || k === 'all';
  const cls = isAl ? 'al' : isBu ? 'bu' : 'ki';
  const lb = isAl ? '統合物理' : isBu ? '物理' : '物理基礎';
  return `<span class="tag ${cls}">${txt ? `${lb} ${txt}` : lb}</span>`;
};
const courseMatch = (k, c) => !c || c === 'all' || (k === '物理' || k === 'butsuri' ? c === 'butsuri' : c === 'kiso');
const tagRow = (tg, c) => tg.filter(([k]) => courseMatch(k, c)).map(([k, t]) => tag(k, t)).join('');
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

function talk(lines) {
  return new Promise(res => {
    const dlg = $('#dlg'), ctrl = $('#ctrl'); if (!dlg) return;
    ctrl.innerHTML = '<button class="next" id="nx">▶ つぎへ</button>';
    let i = 0, timer = null, full = '';
    const el = $('#dtx');
    const show = () => {
      const [w, txt] = lines[i]; setSpeaker(w); full = txt;
      if (REDUCED) { el.textContent = txt; return; }
      let n = 0; el.textContent = ''; clearInterval(timer);
      timer = setInterval(() => {
        if (!document.body.contains(el)) { clearInterval(timer); return; }
        n += 1; el.textContent = txt.slice(0, n); if (n % 3 === 0) SFX.blip();
        if (n >= txt.length) { clearInterval(timer); timer = null; }
      }, 26);
    };
    const adv = e => {
      if (e) e.stopPropagation();
      if (timer) { clearInterval(timer); timer = null; el.textContent = full; return; }
      SFX.tap(); i++;
      if (i >= lines.length) { dlg.onclick = null; document.onkeydown = null; res(); } else show();
    };
    $('#nx').onclick = adv; dlg.onclick = adv;
    document.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); adv(); } };
    show();
  });
}

function choose({ q, opts, mode }) {
  return new Promise(res => {
    const ctrl = $('#ctrl'), L = 'ABCD';
    ctrl.innerHTML = `<p class="q">${q}</p>` + opts.map((o, i) => `<button class="opt" data-i="${i}"><span class="k">${L[i]}</span><span>${o.t}</span></button>`).join('');
    const bs = [...ctrl.querySelectorAll('.opt')];
    bs.forEach(b => b.onclick = () => {
      const i = +b.dataset.i, o = opts[i];
      SFX.tap(); bs.forEach(x => x.disabled = true); b.classList.add('sel');
      if (mode === 'predict') { setTimeout(() => res({ i, ok: !!o.ok, opt: o }), 250); return; }
      bs.forEach((x, j) => { if (opts[j].ok) x.classList.add('right'); else if (j === i) x.classList.add('wrong'); });
      o.ok ? SFX.ok() : (SFX.ng(), noteMis(o.mis));
      const fb = document.createElement('div');
      fb.className = 'fb ' + (o.ok ? 'good' : 'bad');
      fb.innerHTML = `<b>${o.ok ? '○ 正解' : '× ざんねん'}</b>` +
        opts.map((x, j) => `<div class="why ${x.ok ? 'r' : ''} ${j === i ? 'me' : ''}"><span class="mk">${x.ok ? '○' : '×'} ${L[j]}</span>${x.why}</div>`).join('') +
        '<button class="next" id="fbn">▶ つぎへ</button>';
      ctrl.appendChild(fb);
      fb.scrollIntoView({ block: 'nearest', behavior: REDUCED ? 'auto' : 'smooth' });
      $('#fbn').onclick = e => { e.currentTarget.disabled = true; SFX.tap(); res({ i, ok: !!o.ok, opt: o }); };
    });
  });
}

/* ===================== 安全なミニ電卓パーサー（eval未使用） ===================== */
function evalCalcExpr(raw) {
  const src = String(raw || '').replace(/\s+/g, '').replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
  if (!src) return { empty: true };
  // 字句解析
  const rawToks = [];
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (/[0-9.]/.test(ch)) {
      let j = i, dot = 0;
      while (j < src.length && /[0-9.]/.test(src[j])) { if (src[j] === '.') dot++; j++; }
      if (dot > 1) return { err: '小数点の入力を確認しよう' };
      const num = parseFloat(src.slice(i, j));
      if (!isFinite(num)) return { err: '数値を確認しよう' };
      rawToks.push({ t: 'num', v: num }); i = j;
    } else if (ch === 'π') { rawToks.push({ t: 'pi', v: Math.PI }); i++; }
    else if (ch === '√') { rawToks.push({ t: 'sqrt' }); i++; }
    else if ('+-*/()'.includes(ch)) { rawToks.push({ t: ch }); i++; }
    else return { err: '使えない文字がある' };
  }
  // 暗黙のかけ算（2π, 2(3+4), )2, 2√4 など）を補完
  const toks = [];
  for (let k = 0; k < rawToks.length; k++) {
    const a = rawToks[k];
    if (toks.length) {
      const prev = toks[toks.length - 1];
      const prevVal = prev.t === 'num' || prev.t === 'pi' || prev.t === ')';
      const curStart = a.t === '(' || a.t === 'pi' || a.t === 'sqrt' || a.t === 'num';
      if (prevVal && curStart) toks.push({ t: '*' });
    }
    toks.push(a);
  }
  let pos = 0;
  const peek = () => toks[pos];
  const take = () => toks[pos++];
  function parseExpr() {
    let v = parseTerm();
    while (peek() && (peek().t === '+' || peek().t === '-')) {
      const op = take().t, r = parseTerm();
      v = op === '+' ? v + r : v - r;
    }
    return v;
  }
  function parseTerm() {
    let v = parseUnary();
    while (peek() && (peek().t === '*' || peek().t === '/')) {
      const op = take().t, r = parseUnary();
      if (op === '/') {
        if (Math.abs(r) < 1e-12) throw new Error('0ではわれない');
        v /= r;
      } else v *= r;
    }
    return v;
  }
  function parseUnary() {
    const tk = peek();
    if (!tk) throw new Error('式が途中になっている');
    if (tk.t === '+') { take(); return parseUnary(); }
    if (tk.t === '-') { take(); return -parseUnary(); }
    return parsePrimary();
  }
  function parsePrimary() {
    const tk = peek();
    if (!tk) throw new Error('式が途中になっている');
    if (tk.t === 'num' || tk.t === 'pi') { take(); return tk.v; }
    if (tk.t === 'sqrt') {
      take();
      const v = peek() && peek().t === '(' ? parsePrimary() : parseUnary();
      if (v < 0) throw new Error('負の数の√は計算できない');
      return Math.sqrt(v);
    }
    if (tk.t === '(') {
      take();
      const v = parseExpr();
      if (!peek() || peek().t !== ')') throw new Error('かっこ ) が足りない');
      take();
      return v;
    }
    throw new Error('式のつながりを確認しよう');
  }
  try {
    const v = parseExpr();
    if (pos !== toks.length) return { err: '式のつながりを確認しよう' };
    if (!isFinite(v)) return { err: '計算結果が大きすぎる' };
    return { v };
  } catch (e) { return { err: e.message || '計算できない式だ' }; }
}
function fmtCalcVal(v) {
  if (Math.abs(v) < 1e-10) return '0';
  const r = parseFloat(Number(v).toPrecision(5));
  const str = String(r);
  return str.includes('e') ? v.toFixed(4).replace(/\.?0+$/, '') : str;
}

function askNumber({ q, unit, help, note }) {
  return new Promise(res => {
    const ctrl = $('#ctrl'); let s = '', hi = 0, expr = '', calcOpen = false, lastCalc = null;
    const keys = ['7', '8', '9', '←', '4', '5', '6', 'C', '1', '2', '3', '±', '.', '0'];
    const ckeys = [
      ['(', 'op'], [')', 'op'], ['√', 'op'], ['C', 'op'],
      ['7', ''], ['8', ''], ['9', ''], ['÷', 'op'],
      ['4', ''], ['5', ''], ['6', ''], ['×', 'op'],
      ['1', ''], ['2', ''], ['3', ''], ['−', 'op'],
      ['0', ''], ['.', ''], ['π', 'op'], ['+', 'op'],
      ['←', 'op'], ['＝', 'op']
    ];
    const lbl = k => k === '←' ? '1文字消す' : k === 'C' ? '全部消す' : k === '±' ? 'プラス・マイナス切替' : k;
    const noteTxt = (note ? `${note}　` : '') + '有効数字は2〜3けた程度でOK（誤差許容あり）．四則演算や√は「電卓」も使える．';
    ctrl.innerHTML = `<p class="q">${q}</p>
      <div class="kpd"><div class="disp" id="disp"><span id="kv">　</span><span class="u">${unit}</span></div>
      <div class="keys">${keys.map(k => `<button class="key${k === '±' ? ' pm' : ''}" data-k="${k}" aria-label="${lbl(k)}">${k}</button>`).join('')}<button class="key go" data-k="ok">決定</button></div></div>
      <div class="help"><button class="sm" id="calcToggle">電卓をひらく</button>${help ? `<button class="sm" id="hb">ヒント</button>${help.solution ? `<button class="sm" id="sb" ${help.tries >= 2 ? '' : 'hidden'}>解き方を見る</button>` : ''}` : ''}<div id="hx" class="hx"></div></div>
      <div class="calc-box" id="calcBox" hidden>
        <div class="calc-disp"><div class="calc-expr" id="cExpr">　</div><div class="calc-res" id="cRes">式を入れると結果が出る（π≒3.14159）</div></div>
        <div class="calc-keys">${ckeys.map(([k, cls]) => `<button class="ckey ${cls}" data-ck="${k}" aria-label="${lbl(k)}">${k}</button>`).join('')}<button class="ckey use" data-ck="use" id="cUse" disabled>答えに入れる</button></div>
      </div>
      <p class="snote">※${noteTxt}</p>`;
    const kv = $('#kv'), disp = $('#disp'), cBox = $('#calcBox'), cExpr = $('#cExpr'), cRes = $('#cRes'), cUse = $('#cUse'), cTog = $('#calcToggle');
    const upd = () => { kv.textContent = s || '　'; };
    const updCalc = (showErr = false) => {
      cExpr.textContent = expr || '　';
      const r = evalCalcExpr(expr);
      if (r.empty) { lastCalc = null; cRes.textContent = '式を入れると結果が出る（π≒3.14159）'; cRes.className = 'calc-res'; cUse.disabled = true; return; }
      if (r.err) {
        lastCalc = null; cUse.disabled = true;
        cRes.textContent = showErr ? r.err : '…';
        cRes.className = 'calc-res' + (showErr ? ' err' : '');
        return;
      }
      lastCalc = r.v;
      cRes.textContent = '= ' + fmtCalcVal(r.v);
      cRes.className = 'calc-res';
      cUse.disabled = false;
    };
    const toggleSign = () => {
      if (!s) s = '-';
      else if (s === '-') s = '';
      else if (s.startsWith('-')) s = s.slice(1);
      else s = '-' + s;
    };
    ctrl.querySelectorAll('.key').forEach(b => b.onclick = () => {
      const k = b.dataset.k; SFX.tap();
      if (k === '←') s = s.slice(0, -1);
      else if (k === 'C') s = '';
      else if (k === '±') toggleSign();
      else if (k === '.') { if (!s.includes('.')) s = (s === '' || s === '-') ? s + '0.' : s + '.'; }
      else if (k === 'ok') {
        const v = parseFloat(s);
        if (!isFinite(v)) { disp.classList.remove('shake'); void disp.offsetWidth; disp.classList.add('shake'); SFX.ng(); return; }
        ctrl.querySelectorAll('button').forEach(x => x.disabled = true); document.onkeydown = null; res(v); return;
      } else if (s.length < 9) {
        if (s === '0') s = k;
        else if (s === '-0') s = '-' + k;
        else s += k;
      }
      upd();
    });
    cTog.onclick = () => {
      SFX.tap(); calcOpen = !calcOpen; cBox.hidden = !calcOpen;
      cTog.textContent = calcOpen ? '電卓をとじる' : '電卓をひらく';
      if (calcOpen) cBox.scrollIntoView({ block: 'nearest', behavior: REDUCED ? 'auto' : 'smooth' });
    };
    ctrl.querySelectorAll('.ckey').forEach(b => b.onclick = () => {
      const k = b.dataset.ck; SFX.tap();
      if (k === 'C') expr = '';
      else if (k === '←') expr = expr.slice(0, -1);
      else if (k === '＝') { updCalc(true); return; }
      else if (k === 'use') {
        if (lastCalc === null || !isFinite(lastCalc)) return;
        s = fmtCalcVal(lastCalc).slice(0, 9);
        upd();
        disp.scrollIntoView({ block: 'nearest', behavior: REDUCED ? 'auto' : 'smooth' });
        return;
      } else if (expr.length < 36) {
        expr += k === '√' ? '√(' : k;
      }
      updCalc(false);
    });
    document.onkeydown = e => {
      if (calcOpen) return;
      if (e.key === '-') { const b = ctrl.querySelector('[data-k="±"]'); if (b && !b.disabled) { e.preventDefault(); b.click(); } return; }
      const map = { Backspace: '←', Enter: 'ok', Escape: 'C' };
      const k = map[e.key] || (/^[0-9.]$/.test(e.key) ? e.key : null);
      if (!k) return; const b = ctrl.querySelector(`[data-k="${k}"]`);
      if (b && !b.disabled) { e.preventDefault(); b.click(); }
    };
    if (help) {
      const hb = $('#hb');
      hb.onclick = () => { SFX.tap(); if (hi < help.hints.length) { $('#hx').insertAdjacentHTML('beforeend', `<p>ヒント${hi + 1}：${help.hints[hi]}</p>`); hi++; } if (hi >= help.hints.length) hb.disabled = true; };
      const sb = $('#sb'); if (sb) sb.onclick = () => { SFX.tap(); $('#hx').insertAdjacentHTML('beforeend', `<p class="sol">解き方：${help.solution}</p>`); sb.disabled = true; };
    }
  });
}

async function mission(tok, sid, M) {
  const Rr = rec(sid); let tries = 0;
  M.setup && M.setup();
  await talk(M.brief); guard(tok);
  for (;;) {
    const v = await askNumber({ q: M.q, unit: M.unit, note: M.note, help: { hints: M.hints, solution: M.solution, tries } }); guard(tok);
    tries++;
    const r = M.check(v);
    if (r.run) { $('#ctrl').innerHTML = `<p class="q">入力した値：${v} ${M.unit}　装置を動かしています……</p>`; await r.run(); guard(tok); }
    if (r.ok) { SFX.ok(); Rr.missions[M.id] = { ok: true, tries }; save(); await talk([['nova', r.msg]]); guard(tok); return; }
    SFX.ng(); Rr.missions[M.id] = { ok: false, tries }; save();
    const d = (M.diag || []).find(d => Math.abs(v - d.v) <= Math.abs(d.v) * 0.03 + 0.001);
    if (d) noteCalc(d.calc);
    const lines = [['nova', r.msg]];
    if (d) { if (d.sora) lines.push(['sora', 'あ……それ，さっきのわたしの計算と同じだ．']); lines.push(['nova', d.msg]); }
    else lines.push(['nova', '使った式と計算を，もう一度見直そう．「ヒント」も使っていいぞ．']);
    if (tries >= 2) lines.push(['nova', '「解き方を見る」で，考え方を確かめることもできる．']);
    await talk(lines); guard(tok);
    M.setup && M.setup();
  }
}

function clearPanel(title, lines, extra = '') {
  SFX.clear();
  $('#ctrl').innerHTML = `<div class="panel clear"><h3>${title}</h3>${lines.map(l => `<p>${l}</p>`).join('')}${extra}<div class="row"><button class="go" id="toHub">${hubLabel()}</button><button id="toRec">訓練記録を見る</button></div></div>`;
  $('#toHub').onclick = () => { SFX.tap(); showHub(); };
  $('#toRec').onclick = () => { SFX.tap(); showRecord(); };
}
const mText = id => { const ms = Object.values(rec(id).missions); return `計算ミッション：${ms.filter(m => m.ok).length} / ${ms.length} 成功`; };

