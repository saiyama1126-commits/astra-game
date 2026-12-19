'use strict';

/* ===================== 波（通信区画）：共通の部品 =====================
   音速は 340 m/s で固定．ドップラー効果は f′ = (V − u)/(V − v) × f（音源から観測者へ向かう向きを正）． */
const V_SOUND = 340, C_LIGHT = 3.0e8;
Object.assign(DIG, { 'S': ['011', '100', '010', '001', '110'], 'f': ['011', '100', '110', '100', '100'], 'O': ['111', '101', '101', '101', '111'], 'θ': ['010', '101', '111', '101', '010'], '×': ['000', '101', '010', '101', '000'], 'λ': ['100', '010', '010', '101', '101'], 'z': ['000', '111', '001', '010', '111'], 'H': ['101', '101', '111', '101', '101'], '?': ['111', '001', '011', '000', '010'], '=': ['000', '111', '000', '111', '000'] });
function waveBg(ctx, now, floor = true) { sky(ctx, now, 0, H); if (floor) { R(ctx, '#272347', 0, 150, W, 30); R(ctx, '#3b3566', 0, 150, W, 2); } }
/* −1〜1 の値を水面の色に変える */
function wcol(v) {
  const k = Math.max(-1, Math.min(1, v)), a = (k + 1) / 2;
  return `rgb(${Math.round(20 + 200 * a * a)},${Math.round(40 + 190 * a)},${Math.round(110 + 140 * a)})`;
}
function dashLine(ctx, col, x0, y0, x1, y1, step = 4) {
  const len = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.floor(len / step));
  for (let i = 0; i < n; i += 2) { const a = i / n, b = Math.min(1, (i + 1) / n); line(ctx, col, x0 + (x1 - x0) * a, y0 + (y1 - y0) * a, x0 + (x1 - x0) * b, y0 + (y1 - y0) * b); }
}
function ring(ctx, col, cx, cy, r) {
  const n = Math.max(12, Math.floor(r * 2.2));
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r; if (x >= 0 && x < W && y >= 0 && y < H) R(ctx, col, x, y, 1, 1); }
}
/* 共通：mode と p（設定値）を持ち，play で再生する */
function baseScene(extra) {
  return Object.assign({
    mode: '', p: {}, t: 0, running: false, done: null, dur: 4,
    set(mode, p) { this.mode = mode; this.p = Object.assign({}, p); this.t = 0; this.running = false; this.hist = []; this.init && this.init(); },
    play(mode, p, dur = 4) { this.set(mode, p); this.dur = dur; return new Promise(res => { this.running = true; this.done = res; }); },
    tick(dt) { if (this.running) { this.t += dt; if (this.t >= this.dur) finish(this, 300); } }
  }, extra);
}

/* ===================== 波形モニター室（波の性質） ===================== */
function waveScene() {
  const X0 = 24, X1 = 300;
  const yAt = (x, t, A, lam, v) => { const T = lam / v, d = x - X0; return d < v * t ? A * Math.sin(2 * Math.PI * (t - d / v) / T) : 0; };
  return baseScene({
    read() {
      const p = this.p;
      if (this.mode === 'travel') return `<b>ロープを伝わる横波</b><span>振幅 ${p.Am} m</span><span>波長 ${p.lamM} m</span><span>速さ ${p.vM} m/s</span><span>赤い印は媒質の1点</span>`;
      if (this.mode === 'two') return `<b>振幅だけがちがう2つの波（同じロープ）</b><span>上：振幅 ${p.Am} m</span><span>下：振幅 ${p.Am * 2} m</span><span>速さ どちらも ${p.vM} m/s</span>`;
      if (this.mode === 'gen') return `<b>信号発生器</b><span>波の速さ ${p.vM} m/s</span><span>振動数 ${p.f ?? '?'} Hz</span><span>波長 ${p.f ? (p.vM / p.f).toFixed(3) + ' m' : '?'}</span><span>目標の波長 ${p.lamT} m</span><span>表示はスロー再生</span>`;
      if (this.mode === 'arrive') return `<b>受信機までの到着予報</b><span>波長 ${p.lamM} m</span><span>周期 ${p.T} s</span><span>受信機まで ${p.dist} m</span><span>予報の速さ ${p.vU ?? '?'} m/s</span><span>t = ${this.t.toFixed(2)} s</span>`;
      return `<b>両端を固定したロープ（長さ ${p.L} m）</b><span>腹の数 ${p.n} 個にしたい</span><span>波長 ${p.lamU ?? '?'} m</span>`;
    },
    draw(dt) {
      this.tick(dt);
      const ctx = this.ctx, now = performance.now() / 1000, p = this.p, t = this.t;
      waveBg(ctx, now);
      if (this.mode === 'travel' || this.mode === 'two') {
        const ropes = this.mode === 'travel' ? [[92, 1]] : [[62, 1], [124, 2]];
        ropes.forEach(([yc, k]) => {
          R(ctx, '#5f6799', X0 - 6, yc - 22, 4, 44);
          for (let x = X0; x <= X1; x++) R(ctx, '#c9c4f0', x, yc - yAt(x, t, p.A * k, p.lam, p.v), 1, 2);
          const fx = Math.min(X1, X0 + p.v * t); if (t > 0) R(ctx, '#ffd16688', fx, yc - 26, 1, 52);
        });
        if (this.mode === 'travel') {
          const ym = yAt(p.mark, t, p.A, p.lam, p.v); disc(ctx, '#ff4d5e', p.mark, 92 - ym, 3);
          if (this.running) this.hist.push([t, ym]);
          arrow(ctx, '#8fe3c0', 40, 40, 90, 40, 4); ptext(ctx, 'v', 62, 30, '#8fe3c0', 1, true);
          const gb = graphBox(ctx, 214, 112, 102, 46, 'y', 't');
          let px = null, py = null; for (const [ht, hy] of this.hist) { const qx = gb.ox + ht / this.dur * gb.pw, qy = gb.oy - gb.ph / 2 - hy / p.A * gb.ph / 2.4; if (px !== null) line(ctx, '#ff4d5e', px, py, qx, qy); px = qx; py = qy; }
        } else { ptext(ctx, 'A', 6, 58, '#c9c4f0', 1, true); ptext(ctx, '2A', 4, 120, '#c9c4f0', 1, true); }
      } else if (this.mode === 'gen') {
        const yc = 92, ppm = 100, lamPx = p.f ? p.vM / p.f * ppm : null, vVis = 40;
        R(ctx, '#5f6799', X0 - 6, yc - 22, 4, 44);
        if (lamPx) for (let x = X0; x <= X1; x++) R(ctx, '#c9c4f0', x, yc - yAt(x, t, 16, lamPx, vVis), 1, 2); else R(ctx, '#c9c4f0', X0, yc, X1 - X0, 2);
        const tx = 180, tw = p.lamT * ppm; dashLine(ctx, '#ffd166', tx, 50, tx, 134); dashLine(ctx, '#ffd166', tx + tw, 50, tx + tw, 134);
        line(ctx, '#ffd166', tx, 46, tx + tw, 46); ptext(ctx, 'λ', tx + tw / 2 - 2, 36, '#ffd166', 1, true);
        ptext(ctx, '0.5m', 20, 140, '#9f99d8', 1, false); R(ctx, '#9f99d8', 20, 136, 50, 1);
      } else if (this.mode === 'arrive') {
        const yc = 92, ppm = 26, lamPx = p.lamM * ppm, vPx = p.lamM / p.T * ppm, rx = X0 + p.dist * ppm;
        R(ctx, '#5f6799', X0 - 6, yc - 22, 4, 44);
        for (let x = X0; x <= rx; x++) R(ctx, '#c9c4f0', x, yc - yAt(x, t, 14, lamPx, vPx), 1, 2);
        R(ctx, '#9aa3d6', rx, yc - 30, 3, 60); R(ctx, '#66d4ff', rx + 3, yc - 6, 8, 12);
        if (p.vU) { const gx = Math.min(rx, X0 + p.vU * ppm * t); R(ctx, '#ffd166', gx - 1, yc - 34, 3, 8); arrow(ctx, '#ffd166', gx, yc - 26, gx, yc - 18, 3); }
        const fx = Math.min(rx, X0 + vPx * t); if (t > 0) R(ctx, '#8fe3c088', fx, yc + 22, 1, 10);
        ptext(ctx, p.dist + 'm', rx - 10, yc + 36, '#9f99d8', 1, false);
      } else if (this.mode === 'stand') {
        const yc = 92, ppm = 200, Lpx = p.L * ppm, x0 = 40, x1 = x0 + Lpx, om = 2 * Math.PI * 1.1;
        R(ctx, '#5f6799', x0 - 4, yc - 30, 4, 60); R(ctx, '#5f6799', x1, yc - 30, 4, 60);
        if (p.lamU) {
          const k = 2 * Math.PI / (p.lamU * ppm), amp = 22 * Math.cos(om * t), nFit = 2 * p.L / p.lamU, fit = Math.abs(nFit - Math.round(nFit)) < 0.03;
          for (let x = x0; x <= x1; x++) R(ctx, fit ? '#c9c4f0' : '#ff9aa6', x, yc - amp * Math.sin(k * (x - x0)), 1, 2);
          for (let x = x0; x <= x1 + 0.5; x += p.lamU * ppm / 2) disc(ctx, '#ffd166', x, yc, 2);
          if (!fit) { line(ctx, '#ff4d5e', x1 - 6, yc - 6, x1 + 6, yc + 6); line(ctx, '#ff4d5e', x1 + 6, yc - 6, x1 - 6, yc + 6); }
        } else R(ctx, '#c9c4f0', x0, yc, Lpx, 2);
        ptext(ctx, p.L + 'm', (x0 + x1) / 2 - 8, yc + 40, '#9f99d8', 1, false);
      }
    }
  });
}

/* ===================== 音響調整室（音と振動） ===================== */
function soundScene() {
  const N = 64, X0 = 30, X1 = 290;
  return baseScene({
    read() {
      const p = this.p;
      if (this.mode === 'race') return `<b>空気中を伝わる音（縦波）</b><span>上：高い音（振動数大）</span><span>下：低い音（振動数小）</span><span>音速 ${V_SOUND} m/s</span><span>表示はスロー再生</span>`;
      if (this.mode === 'pipe') { const n = this.pipeN(); return `<b>閉管（左端が閉じ，右端が開いている）</b><span>いま見ている振動：基本振動の ${n} 倍</span><span>閉じた端は節，開いた端は腹</span>`; }
      if (this.mode === 'string') return `<b>両端を固定した弦</b><span>長さ ${p.L} m</span><span>弦を伝わる波の速さ ${p.v} m/s</span><span>チューナーの設定 ${p.fU ?? '?'} Hz</span>`;
      if (this.mode === 'tube') return `<b>閉管の共鳴</b><span>音の振動数 ${p.f} Hz</span><span>音速 ${V_SOUND} m/s</span><span>管の長さ ${p.LU ?? '?'} m</span>`;
      return `<b>うなり</b><span>おんさA 440 Hz</span><span>おんさB ${p.fU ?? '?'} Hz</span><span>聞こえたうなり 毎秒 ${p.beat} 回</span><span>上（緑）：実際の音　下（黄）：入力した振動数で鳴らした音</span>`;
    },
    pipeN() { return [1, 3, 5][Math.min(2, Math.floor(this.t / 1.3))]; },
    draw(dt) {
      this.tick(dt);
      const ctx = this.ctx, now = performance.now() / 1000, p = this.p, t = this.t;
      waveBg(ctx, now);
      if (this.mode === 'race') {
        const V = 120, len = 70;
        [[62, 10, '#ff9f43'], [128, 26, '#66d4ff']].forEach(([yc, lam, col]) => {
          for (let i = 0; i < N; i++) {
            const x = X0 + (X1 - X0) * i / (N - 1), d = V * t - (x - X0), s = d > 0 && d < len ? 3 * Math.sin(2 * Math.PI * d / lam) : 0;
            R(ctx, col, x + s, yc - 14, 1, 28);
          }
          R(ctx, '#5f6799', X0 - 10, yc - 10, 6, 20);
        });
        R(ctx, '#9aa3d6', X1 + 6, 40, 3, 110); disc(ctx, '#c9c4f0', X1 + 14, 62, 4); disc(ctx, '#c9c4f0', X1 + 14, 128, 4);
      } else if (this.mode === 'pipe') {
        const x0 = 40, x1 = 280, yc = 92, L = x1 - x0, n = this.pipeN(), om = 2 * Math.PI * 1.5;
        R(ctx, '#9aa3d6', x0 - 4, yc - 26, 4, 52); R(ctx, '#9aa3d6', x0, yc - 26, L, 2); R(ctx, '#9aa3d6', x0, yc + 24, L, 2);
        for (let i = 0; i < 48; i++) {
          const xe = x0 + 4 + (L - 8) * i / 47, S = Math.sin(n * Math.PI * (xe - x0) / (2 * L));
          R(ctx, '#c9c4f0', xe + 4 * S * Math.cos(om * t), yc - 20, 1, 40);
        }
        for (let x = x0; x <= x1; x++) { const S = Math.abs(Math.sin(n * Math.PI * (x - x0) / (2 * L))); R(ctx, '#ffd166', x, yc - 32 - S * 12, 1, 1); }
        ptext(ctx, n + '×f', x0 + 2, 30, '#ffd166', 2, true);
      } else if (this.mode === 'string') {
        const x0 = 60, x1 = 260, yc = 92, om = 2 * Math.PI * 1.2;
        R(ctx, '#5f6799', x0 - 4, yc - 20, 4, 40); R(ctx, '#5f6799', x1, yc - 20, 4, 40);
        const amp = this.running || t > 0 ? 18 * Math.cos(om * t) : 0;
        for (let x = x0; x <= x1; x++) R(ctx, '#c9c4f0', x, yc - amp * Math.sin(Math.PI * (x - x0) / (x1 - x0)), 1, 2);
        const fT = p.v / (2 * p.L), ok = p.fU && Math.abs(p.fU - fT) <= 2;
        R(ctx, '#0a0820', 120, 128, 80, 18); R(ctx, ok ? '#2f7f63' : '#3a3f5c', 121, 129, 78, 16);
        { const st = (p.fU ?? '?') + 'Hz'; ptext(ctx, st, 160 - st.length * 2, 134, '#eef0ff', 1, false); }
      } else if (this.mode === 'tube') {
        const x0 = 40, yc = 92, ppm = 300, lam = V_SOUND / p.f, LU = p.LU ? Math.min(0.85, p.LU) : 0.2, L = LU * ppm, x1 = x0 + L;
        R(ctx, '#9aa3d6', x0 - 4, yc - 22, 4, 44); R(ctx, '#9aa3d6', x0, yc - 22, L, 2); R(ctx, '#9aa3d6', x0, yc + 20, L, 2);
        const q = 4 * LU / lam, res = p.LU && Math.abs(q - Math.round(q)) < 0.06 && Math.round(q) % 2 === 1;
        const om = 2 * Math.PI * 1.5, A = res ? 4 : 1;
        if (this.running || t > 0) for (let i = 0; i < 40; i++) { const xe = x0 + 3 + (L - 6) * i / 39, S = Math.sin(2 * Math.PI * (xe - x0) / (lam * ppm)); R(ctx, '#c9c4f0', xe + A * S * Math.cos(om * t), yc - 16, 1, 32); }
        R(ctx, '#5f6799', x1 + 10, yc - 12, 10, 24); R(ctx, '#ff9f43', x1 + 6, yc - 6, 4, 12);
        const lv = res ? 1 : 0.15, bx = 286;
        R(ctx, '#0a0820', bx, 30, 14, 110); R(ctx, res ? '#8fe3c0' : '#5f6799', bx + 2, 138 - 106 * lv * Math.min(1, t / 1.2), 10, 106 * lv * Math.min(1, t / 1.2));
        ptext(ctx, p.LU ? p.LU + 'm' : '?m', x0 + 2, yc + 30, '#9f99d8', 1, false);
      } else {
        // うなり：2つの音を重ねたときの振幅の変化（毎秒 |f1 − f2| 回）
        const draw = (yc, df, col) => { const f = tt => Math.cos(Math.PI * df * tt) * Math.sin(2 * Math.PI * 14 * tt) * 16; for (let x = 20; x < 300; x++) { const a = f((x - 20) / 280 * 2.0), b = f((x - 19) / 280 * 2.0), lo = Math.min(a, b), hi = Math.max(a, b); R(ctx, col, x, yc - hi, 1, Math.max(1, hi - lo)); } };
        const k = Math.min(1, t / 1.0);
        ptext(ctx, '2.0s', 280, 146, '#9f99d8', 1, false);
        draw(56, p.beat, '#8fe3c0'); if (p.fU !== null && p.fU !== undefined && k > 0) draw(118, Math.abs(p.fU - 440), '#ffd166');
      }
    }
  });
}

/* ===================== 干渉観測室（干渉・回折・屈折） ===================== */
function rippleScene() {
  const CS = 4, GW = W / CS, GH = 150 / CS;
  return baseScene({
    read() {
      const p = this.p;
      if (this.mode === 'two') return `<b>同じ位相で振動する2つの波源</b><span>点 P：S₁ から ${p.r1} λ，S₂ から ${p.r2} λ</span><span>明るい・暗い所が強め合い，灰色が弱め合い</span>`;
      if (this.mode === 'slit') return `<b>すき間を通る平面波</b><span>すき間の幅 ≒ 波長</span>`;
      if (this.mode === 'line') return `<b>波源 S₁S₂ を結ぶ線分上（間隔 ${p.D} cm，波長 ${p.lam} cm）</b><span>${p.kind === 'pos' ? '受信機の位置 S₁ から ' + (p.xU ?? '?') + ' cm' : '強め合う点の数の予想 ' + (p.cntU ?? '?') + ' 個'}</span>`;
      return `<b>深さのちがう水面（左：速さ ${p.v1} m/s，右：速さ ${p.v2} m/s）</b><span>入射角 30°</span><span>屈折角の sin の設定 ${p.sU ?? '?'}</span>`;
    },
    draw(dt) {
      this.tick(dt);
      const ctx = this.ctx, now = performance.now() / 1000, p = this.p, t = this.t, om = 2 * Math.PI * 0.8;
      sky(ctx, now, 0, H); R(ctx, '#272347', 0, 150, W, 30);
      if (this.mode === 'two' || this.mode === 'slit' || this.mode === 'refr') {
        for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
          const x = i * CS + 2, y = j * CS + 2; let v = 0;
          if (this.mode === 'two') { const k = 2 * Math.PI / p.lamPx, r1 = Math.hypot(x - p.s1[0], y - p.s1[1]), r2 = Math.hypot(x - p.s2[0], y - p.s2[1]); v = (Math.sin(k * r1 - om * t) + Math.sin(k * r2 - om * t)) / 2; }
          else if (this.mode === 'slit') {
            const k = 2 * Math.PI / p.lamPx, bx = 120;
            if (x < bx) v = Math.sin(k * x - om * t);
            else if (x < bx + 4) v = -2;
            else { let s = 0; const n = 5; for (let m = 0; m < n; m++) { const yy = 75 - p.w / 2 + p.w * m / (n - 1), r = Math.hypot(x - bx, y - yy); s += Math.sin(k * (r + bx) - om * t); } v = s / n * Math.min(1, 40 / Math.max(10, Math.hypot(x - bx, y - 75))); }
          } else {
            const k1 = 2 * Math.PI / 24, bx = 160, th1 = Math.PI / 6;
            if (x < bx) v = Math.sin(k1 * (x * Math.cos(th1) + y * Math.sin(th1)) - om * t);
            else if (p.sU === null || p.sU === undefined) v = 0;
            else { const s2 = Math.max(-0.99, Math.min(0.99, p.sU)), th2 = Math.asin(s2), k2 = k1 * p.v1 / p.v2; v = Math.sin(k2 * ((x - bx) * Math.cos(th2) + y * Math.sin(th2)) + k1 * bx * Math.cos(th1) - om * t); }
          }
          ctx.fillStyle = v < -1.5 ? '#9aa3d6' : wcol(v); ctx.fillRect(i * CS, j * CS, CS, CS);
        }
        if (this.mode === 'two') {
          disc(ctx, '#ffd166', p.s1[0], p.s1[1], 3); disc(ctx, '#ffd166', p.s2[0], p.s2[1], 3);
          ring(ctx, '#ff4d5e', p.P[0], p.P[1], 5); ring(ctx, '#ff4d5e', p.P[0], p.P[1], 6); ptext(ctx, 'P', p.P[0] + 8, p.P[1] - 3, '#ff4d5e', 1, true);
        }
        if (this.mode === 'slit') { R(ctx, '#9aa3d6', 120, 0, 4, 75 - p.w / 2); R(ctx, '#9aa3d6', 120, 75 + p.w / 2, 4, 75 - p.w / 2); }
        if (this.mode === 'refr') { dashLine(ctx, '#eef0ff', 160, 0, 160, 150, 3); ptext(ctx, p.v1 + 'm/s', 20, 6, '#eef0ff', 1, true); ptext(ctx, p.v2 + 'm/s', 260, 6, '#eef0ff', 1, true); }
      } else if (this.mode === 'line') {
        const x0 = 60, x1 = 260, yc = 92, ppc = (x1 - x0) / p.D, envAt = x => { const r1 = (x - x0) / ppc, r2 = (x1 - x) / ppc; return Math.abs(Math.cos(Math.PI * (r1 - r2) / p.lam)); };
        R(ctx, '#3a3f5c', x0, yc, x1 - x0, 1);
        for (let x = x0; x <= x1; x++) { const e = envAt(x); R(ctx, '#66d4ff', x, yc - e * 26 * Math.cos(om * 2 * t), 1, 2); R(ctx, '#66d4ff44', x, yc - e * 26, 1, 1); R(ctx, '#66d4ff44', x, yc + e * 26, 1, 1); }
        disc(ctx, '#ffd166', x0, yc, 4); disc(ctx, '#ffd166', x1, yc, 4); ptext(ctx, 'S1', x0 - 6, yc + 10, '#ffd166', 1, true); ptext(ctx, 'S2', x1 - 4, yc + 10, '#ffd166', 1, true);
        for (let c = 0; c <= p.D; c++) R(ctx, '#9f99d8', x0 + c * ppc, yc + 30, 1, 3);
        ptext(ctx, '0', x0 - 1, yc + 36, '#9f99d8', 1, false); ptext(ctx, p.D + 'cm', x1 - 10, yc + 36, '#9f99d8', 1, false);
        if (p.kind === 'pos' && p.xU !== null && p.xU !== undefined) {
          const ax = x0 + p.xU * ppc, e = envAt(Math.max(x0, Math.min(x1, ax)));
          R(ctx, '#ff4d5e', ax - 1, yc - 46, 3, 12); arrow(ctx, '#ff4d5e', ax, yc - 34, ax, yc - 28, 3);
          R(ctx, '#0a0820', 286, 30, 14, 100); R(ctx, e > 0.95 ? '#8fe3c0' : '#ff9f43', 288, 128 - 96 * e, 10, 96 * e);
        }
        if (p.kind === 'count' && t > 0.6) {
          let cnt = 0; const step = p.lam / 2; for (let r = p.D / 2 % step; r < p.D; r += step) { if (r <= 0.001) continue; cnt++; disc(ctx, '#8fe3c0', x0 + r * ppc, yc - 34, 3); }
          ptext(ctx, String(cnt), 290, 30, '#8fe3c0', 2, true);
        }
      }
    }
  });
}

/* ===================== ドップラー管制室 ===================== */
function dopplerScene() {
  const SC = 60 / V_SOUND; // 表示：音速 340 m/s を 60 px/s として描く（スロー再生）
  return baseScene({
    init() { this.fronts = []; this.nextE = 0; },
    read() {
      const p = this.p;
      if (this.mode === 'src') {
        const fa = V_SOUND / (V_SOUND - p.vs) * p.f, fb = V_SOUND / (V_SOUND + p.vs) * p.f;
        return `<b>音源が動く（音源 ${p.f} Hz，速さ ${p.vs ?? '?'} m/s）</b>` + (p.vs !== null && p.vs !== undefined ? `<span>前方の観測者：${fa.toFixed(1)} Hz</span><span>後方の観測者：${fb.toFixed(1)} Hz</span>` : '') + (p.fObs ? `<span>観測された振動数 ${p.fObs} Hz</span>` : '') + '<span>音速 340 m/s（表示はスロー）</span>';
      }
      const fo = (V_SOUND - p.u) / V_SOUND * p.f;
      return `<b>観測者が動く（音源 ${p.f} Hz は静止）</b><span>観測者の速度 u = ${p.u} m/s（音源→観測者の向きが正）</span><span>聞こえる振動数 ${p.hide ? '?' : fo.toFixed(1) + ' Hz'}</span>`;
    },
    draw(dt) {
      this.tick(dt);
      const ctx = this.ctx, now = performance.now() / 1000, p = this.p, t = this.t, Te = 0.28;
      waveBg(ctx, now);
      const yc = 84;
      if (this.mode === 'src') {
        const vs = (p.vs ?? 0) * SC, sx = 70 + vs * t;
        if (this.running) while (this.nextE <= t) { this.fronts.push([70 + vs * this.nextE, this.nextE]); this.nextE += Te; }
        for (const [fx, te] of this.fronts) { const r = 60 * (t - te); if (r > 0 && r < 320) ring(ctx, '#66d4ff', fx, yc, r); }
        disc(ctx, '#ffd166', sx, yc, 5); R(ctx, '#ff4d5e', sx - 2, yc - 9, 4, 3);
        if (vs > 0) arrow(ctx, '#ffd166', sx + 8, yc + 14, sx + 26, yc + 14, 3);
        spr(ctx, SPR.sora, 290, yc - 8, 1); spr(ctx, SPR.nova, 6, yc - 8, 1);
      } else {
        const u = p.u * SC, ox = 280 + u * t;
        if (this.running) while (this.nextE <= t) { this.fronts.push([70, this.nextE]); this.nextE += Te; }
        for (const [fx, te] of this.fronts) { const r = 60 * (t - te); if (r > 0 && r < 320) ring(ctx, '#66d4ff', fx, yc, r); }
        disc(ctx, '#ffd166', 70, yc, 5);
        spr(ctx, SPR.sora, ox - 8, yc - 8, 1); arrow(ctx, '#8fe3c0', ox, yc + 14, ox + (u < 0 ? -18 : 18), yc + 14, 3);
      }
      R(ctx, '#0a0820', 0, 150, W, 30); R(ctx, '#3b3566', 0, 150, W, 1);
    }
  });
}

/* ===================== 光ファイバー室（屈折・全反射） ===================== */
const nfmt = n => Number.isInteger(n) ? n.toFixed(1) : String(n);
function opticsScene() {
  const deg = a => a * 180 / Math.PI;
  return baseScene({
    read() {
      const p = this.p;
      if (this.mode === 'refr') { const s2 = Math.sin(p.th1) * p.n1 / p.n2; return `<b>光の屈折（上：屈折率 ${p.n1}，下：屈折率 ${p.n2}）</b><span>入射角 ${deg(p.th1).toFixed(0)}°</span><span>屈折角 ${deg(Math.asin(s2)).toFixed(1)}°</span>` + (p.sU !== undefined && p.sU !== null ? `<span>設定した sin ${p.sU}</span>` : ''); }
      if (this.mode === 'tir') { const th = this.tirAng(), s2 = Math.sin(th) * p.n1 / p.n2; return `<b>水中から空気へ（水の屈折率 ${p.n1}）</b><span>入射角 ${deg(th).toFixed(1)}°</span><span>${s2 < 1 ? '屈折角 ' + deg(Math.asin(s2)).toFixed(1) + '°' : '全反射'}</span><span>臨界角 ${deg(Math.asin(p.n2 / p.n1)).toFixed(1)}°</span>`; }
      if (this.mode === 'fiber') return `<b>光ファイバー（コア ${p.n1}，クラッド ${p.n2}）</b><span>臨界角の sin の設計値 ${p.sU ?? '?'}</span>`;
      return `<b>光の速さ（真空とガラス）</b><span>真空 3.0 × 10⁸ m/s</span><span>ガラスの屈折率 ${p.n}</span><span>予想 ${p.vU ?? '?'} × 10⁸ m/s</span>`;
    },
    tirAng() { return (20 + Math.min(1, this.t / 3) * 50) * Math.PI / 180; },
    draw(dt) {
      this.tick(dt);
      const ctx = this.ctx, now = performance.now() / 1000, p = this.p, t = this.t;
      sky(ctx, now, 0, H);
      if (this.mode === 'refr' || this.mode === 'tir') {
        const oy = 90, ox = 160, Lr = 110;
        R(ctx, this.mode === 'refr' ? '#1d2a6e' : '#141033', 0, oy, W, H - oy); R(ctx, '#66d4ff55', 0, oy, W, 1);
        dashLine(ctx, '#c9c4f0', ox, 10, ox, 170, 3);
        if (this.mode === 'refr') {
          const k1 = Math.min(1, t / 1.2), k2 = Math.max(0, Math.min(1, (t - 1.2) / 1.2));
          const sx = ox - Math.sin(p.th1) * Lr, sy = oy - Math.cos(p.th1) * Lr;
          line(ctx, '#ff4d5e', sx, sy, sx + (ox - sx) * k1, sy + (oy - sy) * k1);
          if (k2 > 0) {
            const th2 = Math.asin(Math.sin(p.th1) * p.n1 / p.n2);
            line(ctx, '#ff4d5e', ox, oy, ox + Math.sin(th2) * Lr * k2, oy + Math.cos(th2) * Lr * k2);
            line(ctx, '#ff4d5e55', ox, oy, ox + Math.sin(p.th1) * Lr * k2, oy - Math.cos(p.th1) * Lr * k2);
            ptext(ctx, deg(th2).toFixed(0) + '°', ox + 8, oy + 30, '#ffd166', 1, true);
            if (p.sU !== undefined && p.sU !== null && p.sU < 1) { const tu = Math.asin(Math.max(0, p.sU)); dashLine(ctx, '#ffd166', ox, oy, ox + Math.sin(tu) * Lr, oy + Math.cos(tu) * Lr, 3); }
          }
          ptext(ctx, deg(p.th1).toFixed(0) + '°', ox - 26, oy - 34, '#ffd166', 1, true);
          ptext(ctx, 'n=' + nfmt(p.n1), 8, 8, '#eef0ff', 1, true); ptext(ctx, 'n=' + nfmt(p.n2), 8, oy + 8, '#eef0ff', 1, true);
        } else {
          // 下（水）から上（空気）へ：入射角を少しずつ大きくする
          const th = this.tirAng(), s2 = Math.sin(th) * p.n1 / p.n2;
          const sx = ox - Math.sin(th) * Lr, sy = oy + Math.cos(th) * Lr;
          line(ctx, '#ff4d5e', sx, sy, ox, oy);
          const refl = s2 >= 1 ? '#ff4d5e' : '#ff4d5e66'; line(ctx, refl, ox, oy, ox + Math.sin(th) * Lr, oy + Math.cos(th) * Lr);
          if (s2 < 1) { const th2 = Math.asin(s2); line(ctx, '#ff4d5e', ox, oy, ox + Math.sin(th2) * Lr, oy - Math.cos(th2) * Lr); }
          ptext(ctx, deg(th).toFixed(0) + '°', ox - 30, oy + 30, '#ffd166', 1, true);
          ptext(ctx, 'n=1.0', 8, 8, '#eef0ff', 1, true); ptext(ctx, 'n=' + nfmt(p.n1), 8, oy + 8, '#eef0ff', 1, true);
        }
      } else if (this.mode === 'fiber') {
        const y0 = 64, y1 = 112;
        R(ctx, '#2c1f4d', 0, y0 - 16, W, y1 - y0 + 32); R(ctx, '#1d2a6e', 0, y0, W, y1 - y0); R(ctx, '#66d4ff55', 0, y0, W, 1); R(ctx, '#66d4ff55', 0, y1, W, 1);
        const thc = Math.asin(p.n2 / p.n1);
        if (p.sU !== null && p.sU !== undefined) {
          const alpha = (p.sU < 1 ? Math.asin(Math.max(0.05, p.sU)) : Math.PI / 2 - 0.05) + 0.04;
          const ok = alpha >= thc, prog = Math.min(1, t / 2.6) * 340;
          let x = 0, y = (y0 + y1) / 2, dir = 1, len = 0, leaked = false;
          const dx = Math.tan(alpha), stepLen = Math.hypot(dx, 1);
          while (len < prog && x < W) {
            const ny = dir > 0 ? y1 : y0, dy = Math.abs(ny - y), nx = x + dy * dx, seg = Math.hypot(nx - x, dy);
            const k = Math.min(1, (prog - len) / seg); line(ctx, '#ff4d5e', x, y, x + (nx - x) * k, y + (ny - y) * k); len += seg; if (k < 1) break;
            x = nx; y = ny;
            if (!ok) { const s2 = Math.sin(alpha) * p.n1 / p.n2, th2 = Math.asin(Math.min(1, s2)); line(ctx, '#ff9f43', x, y, x + Math.sin(th2) * 30, y + dir * Math.cos(th2) * 30); leaked = true; break; }
            dir = -dir;
          }
          ptext(ctx, leaked ? '×' : '', 300, 20, '#ff7a7a', 3, true);
        }
        ptext(ctx, 'n=' + nfmt(p.n1), 8, y0 + 4, '#eef0ff', 1, true); ptext(ctx, 'n=' + nfmt(p.n2), 8, y0 - 12, '#eef0ff', 1, true);
      } else {
        const c = 120, k = 1 / p.n;
        [[50, c, '#eef0ff'], [110, c * k, '#66d4ff']].forEach(([yc, v, col]) => { R(ctx, '#3a3f5c', 20, yc, 280, 1); const x = Math.min(300, 20 + v * t); R(ctx, col, x - 6, yc - 2, 6, 5); });
        R(ctx, '#1d2a6e66', 20, 92, 280, 36);
        if (p.vU) { const x = Math.min(300, 20 + p.vU / 3.0 * c * t); R(ctx, '#ffd166', x - 1, 96, 2, 28); }
        ptext(ctx, '3.0', 4, 40, '#eef0ff', 1, true); ptext(ctx, 'n=' + nfmt(p.n), 4, 76, '#eef0ff', 1, true);
      }
    }
  });
}

/* ===================== 干渉計室（ヤングの実験・回折格子・薄膜） ===================== */
function youngScene() {
  const lamCol = nm => nm >= 620 ? '#ff4d5e' : nm >= 570 ? '#ff9f43' : nm >= 495 ? '#8fe3c0' : '#4a7cf0';
  return baseScene({
    read() {
      const p = this.p;
      if (this.mode === 'double') { const dx = p.lam * 1e-9 * p.L / (p.d * 1e-3) * 1e3; return `<b>ヤングの実験</b><span>波長 ${p.hideLam ? '?' : p.lam + ' nm'}</span><span>スリット間隔 ${p.d} mm</span><span>スクリーンまで ${p.L} m</span><span>明線の間隔 ${p.hideLam ? '?' : dx.toFixed(2) + ' mm'}</span>` + (p.meas ? `<span>測定した明線の間隔 ${p.meas} mm</span>` : ''); }
      if (this.mode === 'grating') return `<b>回折格子（格子定数 ${p.dg} m）</b><span>波長 ${p.lam} nm</span><span>1次の回折光の sin θ の予想 ${p.sU ?? '?'}</span>`;
      return `<b>薄膜（屈折率 ${p.n}，空気中）</b><span>光の波長 ${p.lam} nm</span><span>膜の厚さ ${p.dU ?? '?'} nm</span>`;
    },
    draw(dt) {
      this.tick(dt);
      const ctx = this.ctx, now = performance.now() / 1000, p = this.p, t = this.t;
      sky(ctx, now, 0, H);
      const k = Math.min(1, t / 1.0);
      if (this.mode === 'double') {
        const sxL = 100, scX = 236, yc = 84, mmPerPx = 0.1, col = lamCol(p.lam);
        R(ctx, '#5f6799', 10, yc - 4, 16, 8); line(ctx, col, 26, yc, sxL, yc);
        const gap = Math.max(4, p.d * 40);
        R(ctx, '#9aa3d6', sxL, 10, 3, yc - gap / 2 - 2 - 10); R(ctx, '#9aa3d6', sxL, yc - gap / 2 + 2, 3, gap - 4); R(ctx, '#9aa3d6', sxL, yc + gap / 2 + 2, 3, 150 - yc - gap / 2 - 2);
        for (let i = 0; i < 6; i++) { const a = (i - 2.5) * 0.12; line(ctx, col + '55', sxL + 3, yc, scX, yc + Math.tan(a) * (scX - sxL) * k); }
        R(ctx, '#0a0820', scX, 8, 10, 146);
        const gx = 252, gw = 62;
        for (let y = 8; y < 154; y++) {
          const xmm = (y - yc) * mmPerPx, I = Math.pow(Math.cos(Math.PI * (p.d * 1e-3) * (xmm * 1e-3) / (p.lam * 1e-9 * p.L)), 2) * k;
          ctx.globalAlpha = I; R(ctx, col, scX + 1, y, 8, 1); ctx.globalAlpha = 1;
          R(ctx, col, gx, y, Math.max(0, I * gw), 1);
        }
        if (p.meas) for (let m = -8; m <= 8; m++) { const y = yc + m * p.meas / mmPerPx; if (y > 8 && y < 154) R(ctx, '#ffd166', scX - 5, y, 4, 1); }
        ptext(ctx, '1mm', 214, 150, '#9f99d8', 1, false); R(ctx, '#9f99d8', 228, yc - 5, 1, 10);
      } else if (this.mode === 'grating') {
        const gxL = 90, scX = 260, yc = 84, D = scX - gxL, col = lamCol(p.lam), sT = p.lam * 1e-9 / p.dg;
        R(ctx, '#5f6799', 10, yc - 4, 16, 8); line(ctx, col, 26, yc, gxL, yc);
        for (let y = 20; y < 150; y += 4) R(ctx, '#9aa3d6', gxL, y, 3, 2);
        R(ctx, '#0a0820', scX, 8, 8, 146);
        const mark = (s, c) => { if (Math.abs(s) >= 1) return; const a = Math.asin(s), y = yc - Math.tan(a) * D; if (y < 6 || y > 156) return; line(ctx, c + '88', gxL + 3, yc, scX, yc + (y - yc) * k); disc(ctx, c, scX + 4, y, 3); };
        mark(0, col); if (k > 0) { mark(sT, col); mark(-sT, col); }
        if (p.sU !== null && p.sU !== undefined && Math.abs(p.sU) < 1) { [1, -1].forEach(sg => { const y = yc - Math.tan(Math.asin(p.sU)) * D * sg; R(ctx, '#ffd166', scX + 10, y - 1, 8, 2); }); }
        if (k > 0) ptext(ctx, 'm=1', scX - 30, yc - Math.tan(Math.asin(sT)) * D - 10, '#eef0ff', 1, true);
      } else {
        const y0 = 96, n = p.n, dU = p.dU ?? 0, th = Math.max(6, Math.min(40, dU / 6)), col = lamCol(p.lam);
        R(ctx, '#2c1f4d', 40, y0, 240, th); R(ctx, '#cfa8ff55', 40, y0, 240, 1); R(ctx, '#cfa8ff55', 40, y0 + th, 240, 1);
        line(ctx, col, 100, 20, 140, y0); line(ctx, col, 140, y0, 180, 20); line(ctx, col, 140, y0, 160, y0 + th); line(ctx, col + 'aa', 160, y0 + th, 180, y0); line(ctx, col + 'aa', 180, y0, 220, 20);
        ptext(ctx, '1', 176, 26, '#eef0ff', 1, true); ptext(ctx, '2', 216, 26, '#eef0ff', 1, true);
        // 上面の反射で位相が反転し，下面では反転しない：反射光の強さは sin²(2πnd/λ) に比例
        const Rf = p.dU !== null && p.dU !== undefined ? Math.pow(Math.sin(2 * Math.PI * n * dU / p.lam), 2) * k : 0;
        R(ctx, '#0a0820', 286, 24, 14, 110); R(ctx, Rf > 0.97 ? '#8fe3c0' : '#ff9f43', 288, 132 - 106 * Rf, 10, 106 * Rf);
        ctx.globalAlpha = Rf; R(ctx, col, 250, 30, 24, 24); ctx.globalAlpha = 1; R(ctx, '#5f6799', 250, 30, 24, 1);
        ptext(ctx, (p.dU ?? '?') + 'nm', 120, y0 + th + 8, '#9f99d8', 1, false);
      }
    }
  });
}
