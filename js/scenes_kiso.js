'use strict';

/* ===================== 物理：速度・グラフ基地（motion） ===================== */
function motionScene() {
  return {
    v0: 2, a: 2, tEnd: 4, t: 0, running: false, done: null, hist: [],
    vMax: 12, vMin: 0, tMax: 4, gate: null, gateRes: null, hideAns: null, label: '',
    vAt(t) { return this.v0 + this.a * t; },
    xAt(t) { return this.v0 * t + 0.5 * this.a * t * t; },
    set(o) {
      Object.assign(this, { v0: 2, a: 2, tEnd: 4, gate: null, gateRes: null, hideAns: null, label: '' }, o);
      this.t = 0; this.hist = [[0, this.v0]]; this.running = false;
      const v1 = this.vAt(this.tEnd);
      this.vMax = Math.max(4, Math.ceil(Math.max(this.v0, v1, 0) / 4) * 4);
      this.vMin = Math.min(0, Math.floor(Math.min(this.v0, v1, 0) / 4) * 4);
      this.tMax = Math.max(1, Math.ceil(this.tEnd));
    },
    play(o) {
      this.set(o);
      return new Promise(res => { this.running = true; this.done = res; });
    },
    read() {
      const aTxt = this.hideAns === 'a' ? '?' : this.a.toFixed(1);
      const xTxt = this.hideAns === 'x' ? '?' : this.xAt(this.t).toFixed(1);
      return `<b>初速度 v₀ = ${this.v0.toFixed(1)} m/s</b><span>加速度 a = ${aTxt} m/s²</span><span>t = ${this.t.toFixed(1)} s</span><span>v = ${this.vAt(this.t).toFixed(1)} m/s</span><span>変位 x = ${xTxt} m</span>` + (this.label ? `<span>${this.label}</span>` : '');
    },
    draw(dt) {
      const ctx = this.ctx;
      if (this.running) {
        this.t = Math.min(this.tEnd, this.t + dt);
        this.hist.push([this.t, this.vAt(this.t)]);
        if (this.gate && !this.gateRes && this.t >= this.tEnd) {
          this.gateRes = this.gate.ok ? 'ok' : 'ng';
          this.gate.ok ? SFX.ok() : SFX.ng();
        }
        if (this.t >= this.tEnd) finish(this, 500);
      }
      const now = performance.now() / 1000, PX = 5.2;
      const x = this.xAt(this.t), cam = Math.max(0, x - 14);
      sky(ctx, now, 0, 148); skyline(ctx, 148, cam * PX * 0.25); ground(ctx, 148, cam * PX);
      R(ctx, '#8b86c4', 0, 144, W, 2); R(ctx, '#5b54a8', 0, 146, W, 1);
      for (let mk = Math.floor(cam / 10) * 10; mk < cam + 65; mk += 10) {
        const sx = 34 + (mk - cam) * PX;
        if (sx < -14 || sx > W + 14) continue;
        R(ctx, '#c9c4f0', sx, 148, 1, 6);
        ptext(ctx, mk + 'm', sx - 5, 156, '#9f99d8');
      }
      if (this.gate) {
        const gx = 34 + (this.gate.x - cam) * PX;
        if (gx > -10 && gx < W + 10) {
          const col = this.gateRes === 'ok' ? '#8fe3c0' : this.gateRes === 'ng' ? '#ff7a7a' : '#ffd166';
          R(ctx, '#4c4690', gx - 1, 114, 3, 30); R(ctx, col, gx - 5, 110, 11, 5);
          ptext(ctx, this.gate.x + 'm', gx - 7, 102, col);
        }
      }
      const cx = 34 + (x - cam) * PX;
      spr(ctx, SPR.cart, cx - 12, 135);
      const v = this.vAt(this.t);
      if (Math.abs(v) > 0.2) arrow(ctx, '#8fe3c0', cx, 128, cx + Math.max(-28, Math.min(28, v * 2.2)), 128, 3);
      // v-t グラフ（面積を塗る）
      const gx0 = 166, gy0 = 8, gw = 148, gh = 86;
      const ox = gx0 + 18, pw = gw - 26, ph = gh - 24;
      const vSpan = Math.max(1, this.vMax - this.vMin);
      const oy = gy0 + 10 + (this.vMax / vSpan) * ph;
      const yOf = val => oy - (val / vSpan) * ph;
      R(ctx, '#0a0820e6', gx0, gy0, gw, gh);
      R(ctx, '#5b54a8', gx0, gy0, gw, 1); R(ctx, '#5b54a8', gx0, gy0 + gh - 1, gw, 1);
      R(ctx, '#5b54a8', gx0, gy0, 1, gh); R(ctx, '#5b54a8', gx0 + gw - 1, gy0, 1, gh);
      // 塗りつぶし面積
      if (this.hist.length > 1) {
        ctx.fillStyle = '#66d4ff38';
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        for (const [ht, hv] of this.hist) ctx.lineTo(ox + (ht / this.tMax) * pw, yOf(hv));
        const last = this.hist[this.hist.length - 1];
        ctx.lineTo(ox + (last[0] / this.tMax) * pw, oy);
        ctx.closePath();
        ctx.fill();
      }
      R(ctx, '#c9c4f0', ox, gy0 + 8, 1, ph + 2);
      R(ctx, '#c9c4f0', ox, oy, pw, 1);
      ptext(ctx, 'v', ox - 10, gy0 + 8, '#c9c4f0', 1, false);
      ptext(ctx, 't', ox + pw - 2, oy + 4, '#c9c4f0', 1, false);
      ptext(ctx, String(this.vMax), ox - 16, gy0 + 10, '#9f99d8', 1, false);
      ptext(ctx, String(this.tMax), ox + pw - 8, oy + 4, '#9f99d8', 1, false);
      for (let i = 1; i < this.hist.length; i++) {
        const [t0, v0] = this.hist[i - 1], [t1, v1] = this.hist[i];
        line(ctx, '#8fe3c0', ox + (t0 / this.tMax) * pw, yOf(v0), ox + (t1 / this.tMax) * pw, yOf(v1));
      }
      ptext(ctx, 't ' + this.t.toFixed(1) + 's', 6, 6, '#ffd166', 2);
      ptext(ctx, 'v ' + v.toFixed(1) + 'm/s', 6, 20, '#8fe3c0', 2);
      if (!this.hideAns) ptext(ctx, 'x ' + x.toFixed(1) + 'm', 6, 34, '#66d4ff', 2);
    }
  };
}

/* ===================== 物理：つり合いラボ（balance） ===================== */
function balanceScene() {
  return {
    mode: 'pair', m: 2.0, mu: 0.5, muK: 0.35, Fpull: 0, showAR: false,
    x: 0, v: 0, t: 0, running: false, done: null, hangT: null, hangOut: null, note: '',
    fmax() { return this.mu * this.m * G; },
    fNow() { return Math.min(this.Fpull, this.fmax()); },
    set(o) {
      Object.assign(this, { mode: 'pair', m: 2.0, mu: 0.5, muK: 0.35, Fpull: 0, showAR: false, x: 0, v: 0, t: 0, hangT: null, hangOut: null, note: '' }, o);
      this.running = false;
    },
    play(o) {
      this.set(o);
      return new Promise(res => { this.running = true; this.done = res; });
    },
    read() {
      const Wv = this.m * G;
      if (this.mode === 'hang') {
        return `<b>条件：2本のひもで対称につり下げ</b><span>質量 ${this.m.toFixed(1)} kg</span><span>重力 ${Wv.toFixed(1)} N</span><span>g = 9.8 m/s²</span>` + (this.note ? `<span>${this.note}</span>` : '');
      }
      if (this.mode === 'friction') {
        const f = this.Fpull <= this.fmax() ? this.Fpull : this.muK * Wv;
        const st = this.Fpull <= this.fmax() ? '静止（つり合い）' : 'すべり出し中';
        return `<b>質量 ${this.m.toFixed(1)} kg（μ = ${this.mu.toFixed(2)}）</b><span>引く力 ${this.Fpull.toFixed(1)} N</span><span>摩擦力 ${f.toFixed(1)} N</span><span>${st}</span>`;
      }
      return `<b>質量 ${this.m.toFixed(1)} kg</b><span>重力 W = ${Wv.toFixed(1)} N</span><span>垂直抗力 N = ${Wv.toFixed(1)} N</span><span>${this.showAR ? '表示：作用・反作用（箱と机）' : '表示：つり合い（箱にはたらく2力）'}</span>`;
    },
    draw(dt) {
      const ctx = this.ctx, now = performance.now() / 1000;
      sky(ctx, now, 0, 138);
      if (this.running) {
        this.t += dt;
        if (this.mode === 'friction') {
          if (this.Fpull > this.fmax()) {
            const a = (this.Fpull - this.muK * this.m * G) / this.m;
            this.v += a * dt; this.x += this.v * dt * 10;
          }
          if (this.t >= 2.6) finish(this, 350);
        } else if (this.mode === 'hang') {
          if (this.hangOut === 'low') { this.v += 28 * dt; this.x = Math.min(48, this.x + this.v * dt); }
          if (this.hangOut === 'high') { this.v += 22 * dt; this.x = Math.max(-34, this.x - this.v * dt); }
          if (this.t >= 1.8) finish(this, 300);
        } else {
          if (this.t >= 2.2) finish(this, 300);
        }
      }
      if (this.mode === 'hang') {
        R(ctx, '#4c4690', 40, 20, 240, 6);
        const by = 92 + this.x;
        // 2本のひも
        line(ctx, '#eef0ff', 124, 26, 124, by);
        line(ctx, '#eef0ff', 196, 26, 196, by);
        // 箱
        R(ctx, '#8b5a3c', 110, by, 100, 32); R(ctx, '#ffd166', 110, by, 100, 2);
        R(ctx, '#0a0820', 110, by + 30, 100, 2);
        // 重力矢印
        arrow(ctx, '#ff7a7a', 160, by + 16, 160, by + 56, 4);
        ptext(ctx, 'W', 164, by + 44, '#ff7a7a', 1, true);
        if (this.hangT !== null) {
          const len = Math.max(10, Math.min(50, this.hangT * 1.1));
          arrow(ctx, '#66d4ff', 124, by, 124, by - len, 4);
          arrow(ctx, '#66d4ff', 196, by, 196, by - len, 4);
          ptext(ctx, 'T', 112, by - len, '#66d4ff', 1, true);
          ptext(ctx, 'T', 202, by - len, '#66d4ff', 1, true);
        }
        R(ctx, '#272347', 0, 152, W, 28); R(ctx, '#3b3566', 0, 152, W, 2);
        return;
      }
      // 実験台
      R(ctx, '#272347', 0, 138, W, 42); R(ctx, '#5b54a8', 0, 138, W, 3);
      for (let i = 0; i < W; i += 14) R(ctx, '#3b3566', i, 146, 8, 2);
      const bx = 110 + Math.min(130, this.x), by = 104, bw = 46, bh = 34;
      R(ctx, '#8b5a3c', bx, by, bw, bh); R(ctx, '#c78c5d', bx + 2, by + 2, bw - 4, 4);
      R(ctx, '#0a0820', bx, by + bh - 2, bw, 2); R(ctx, '#0a0820', bx, by, 2, bh); R(ctx, '#0a0820', bx + bw - 2, by, 2, bh);
      // ばねばかり・引く力
      if (this.mode === 'friction') {
        line(ctx, '#d6daf0', bx + bw, by + 17, bx + bw + 34, by + 17);
        R(ctx, '#4c4690', bx + bw + 34, by + 11, 24, 12);
        R(ctx, '#8fe3c0', bx + bw + 38, by + 15, Math.min(16, this.Fpull * 0.9), 4);
        const fl = Math.max(6, Math.min(54, this.Fpull * 3.0));
        if (this.Fpull > 0) {
          arrow(ctx, '#8fe3c0', bx + bw, by + 17, bx + bw + fl, by + 17, 4);
          ptext(ctx, 'F', bx + bw + fl - 4, by + 4, '#8fe3c0', 1, true);
          const fr = this.Fpull <= this.fmax() ? this.Fpull : this.muK * this.m * G;
          const frl = Math.max(6, Math.min(54, fr * 3.0));
          arrow(ctx, '#ffd166', bx, by + bh - 4, bx - frl, by + bh - 4, 4);
          ptext(ctx, 'f', bx - frl - 4, by + bh - 16, '#ffd166', 1, true);
        }
      }
      const blink = Math.floor(now * 3) % 2 === 0;
      const cx = bx + bw / 2, cy = by + bh / 2;
      if (this.showAR) {
        // 作用・反作用：机→箱（上向き）と 箱→机（下向き）
        arrow(ctx, blink ? '#66d4ff' : '#9fe7ff', cx - 6, 138, cx - 6, 94, 4);
        ptext(ctx, 'N', cx - 18, 92, '#66d4ff', 1, true);
        arrow(ctx, blink ? '#ff9f43' : '#ffd166', cx + 6, 138, cx + 6, 174, 4);
        ptext(ctx, 'R', cx + 12, 160, '#ff9f43', 1, true);
      } else {
        // つり合い：箱にはたらく重力と垂直抗力
        arrow(ctx, '#ff7a7a', cx, cy, cx, cy + 44, 4);
        ptext(ctx, 'W', cx + 5, cy + 32, '#ff7a7a', 1, true);
        arrow(ctx, '#66d4ff', cx, 138, cx, 94, 4);
        ptext(ctx, 'N', cx - 12, 92, '#66d4ff', 1, true);
      }
    }
  };
}

/* ===================== 物理：エネルギーコースター（energy） ===================== */
function energyScene() {
  // 谷型コースター（s=0: h=h0, s=0.5: h=0, s=1: h=h0）．
  // 出発点が山の頂上（傾き0）だと静止したまま動かないため，坂の途中（傾きのある点）から始まる形にしている．
  const PE = 0.06, PN = 0.5 * (1 + Math.cos(2 * Math.PI * PE));
  const pathY = (s) => 0.5 * (1 + Math.cos(2 * Math.PI * (PE + (1 - 2 * PE) * s))) / PN;
  const pathD = (s) => -Math.PI * (1 - 2 * PE) * Math.sin(2 * Math.PI * (PE + (1 - 2 * PE) * s)) / PN; // d(pathY)/ds
  return {
    mode: 'pair', h0: 5.0, fricLoss: 0, s: 0, t: 0, v: 0, running: false, done: null,
    cars: [], E0: 0, Q: 0, K: 0, U: 0, stopX: 0, targetX: 5.0, brkOut: null,
    setPair(fricLoss = 0, h0 = 5.0, hideVal = null) {
      this.mode = 'pair'; this.h0 = h0; this.fricLoss = fricLoss; this.hideVal = hideVal; this.t = 0; this.running = false;
      this.cars = [
        { nm: '2.0 kg', m: 2.0, c: '#8fe3c0', s: 0, dir: 1, qFrac: 0, v: 0, h: h0 },
        { nm: '4.0 kg', m: 4.0, c: '#ff9f43', s: 0, dir: 1, qFrac: 0, v: 0, h: h0 }
      ];
      this.Q = 0; this.U = 1; this.K = 0;
    },
    playPair() {
      return new Promise(res => { this.t = 0; this.running = true; this.done = res; });
    },
    setBrake(v0, m, f, targetX) {
      this.mode = 'brake'; this.v0 = v0; this.m = m; this.f = f; this.targetX = targetX;
      this.x = 0; this.v = v0; this.t = 0; this.running = false; this.brkOut = null;
      this.E0 = 0.5 * m * v0 * v0; this.K = this.E0; this.Q = 0; this.U = 0;
    },
    playBrake(v0, m, f, targetX) {
      this.setBrake(v0, m, f, targetX);
      return new Promise(res => { this.running = true; this.done = res; });
    },
    read() {
      if (this.mode === 'brake') {
        const stopT = this.m * this.v0 / this.f;
        return `<b>条件：水平面（動摩擦力 ${this.f} N）</b><span>質量 ${this.m} kg</span><span>初速 ${this.v0} m/s</span><span>速さ ${this.v.toFixed(1)} m/s</span><span>進んだ距離 ${this.x.toFixed(1)} m</span>` + (this.t >= stopT ? `<span>停止</span>` : '');
      }
      const c0 = this.cars[0];
      const cond = this.fricLoss > 0 ? `<b>条件：摩擦あり（途中で${Math.round(this.fricLoss * 100)}%が熱へ）</b>` : '<b>条件：摩擦なし（保存則）</b>';
      const hTxt = this.hideVal === 'h' ? '?' : (c0 ? c0.h.toFixed(2) : this.h0.toFixed(2));
      const vTxt = this.hideVal === 'v' ? '?' : (c0 ? c0.v.toFixed(2) : '0.00');
      return `${cond}<span>t = ${this.t.toFixed(2)} s</span><span>高さ ${hTxt} m</span><span>速さ ${vTxt} m/s</span>`;
    },
    draw(dt) {
      const ctx = this.ctx, now = performance.now() / 1000;
      sky(ctx, now, 0, 150);
      if (this.mode === 'brake') {
        if (this.running) {
          const a = this.f / this.m;
          this.t += dt;
          const nv = Math.max(0, this.v0 - a * this.t);
          const tt = nv > 0 ? this.t : this.v0 / a;
          this.x = this.v0 * tt - 0.5 * a * tt * tt;
          this.v = nv;
          this.K = 0.5 * this.m * nv * nv;
          this.Q = this.E0 - this.K;
          if (nv <= 0 && this.t >= this.v0 / a + 0.7) finish(this, 300);
        }
        ground(ctx, 146, 0); R(ctx, '#ff9f43', 40, 144, 240, 3);
        const PX = 24;
        for (let mk = 0; mk <= 10; mk += 2) {
          const sx = 40 + mk * PX; R(ctx, '#c9c4f0', sx, 146, 1, 5); ptext(ctx, mk + 'm', sx - 4, 154, '#9f99d8');
        }
        const tx = Math.min(300, 40 + this.targetX * PX);
        R(ctx, '#ffd166', tx, 118, 2, 26); R(ctx, '#ffd166', tx + 2, 118, 8, 5); ptext(ctx, (this.targetX > 10 ? '>' : '') + Math.round(this.targetX * 10) / 10 + 'm', tx - 10, 108, '#ffd166');
        const cx = 40 + this.x * PX;
        spr(ctx, SPR.cart, cx - 12, 134);
        // 棒グラフ（K, Q）
        this._bars(ctx, this.K / this.E0, 0, this.Q / this.E0);
        return;
      }
      // コースター曲線（水平位置 u = x / L ∈ [0, 1]，L = 10 m）
      const x0 = 24, x1 = 226, yTop = 50, yBot = 148, L = 10.0;
      const sxOf = s => x0 + (x1 - x0) * s;
      const syOf = hNorm => yBot - (yBot - yTop) * hNorm;
      if (this.running) {
        const sub = 16, sdt = dt / sub;
        const fricLen = 0.30 * L;
        this.t += dt;
        const stepPhys = (c) => {
          for (let i = 0; i < sub; i++) {
            const u = c.s;
            const slope = (this.h0 / L) * pathD(u);
            const invHyp = 1 / Math.sqrt(1 + slope * slope);
            const sinT = slope * invHyp, cosT = invHyp;
            let a = -G * sinT;
            if (this.fricLoss > 0 && u >= 0.35 && u <= 0.65 && Math.abs(c.v) > 1e-4) {
              // 区間の弧長ではなく水平距離 dx に対して Q = fricLoss * mgh0 になるよう力 f = (fricLoss*mgh0/fricLen)*cosT
              const af = (this.fricLoss * G * this.h0 / fricLen) * cosT;
              a -= Math.sign(c.v) * af;
              c.qFrac = Math.min(1, c.qFrac + (af * Math.abs(c.v) * sdt) / (G * this.h0));
            }
            c.v += a * sdt;
            const du = (c.v * cosT * sdt) / L;
            c.s += du;
            if (c.s < 0) { c.s = 0; c.v = Math.max(0, c.v); }
            if (c.s > 1) { c.s = 1; c.v = Math.min(0, c.v); }
          }
          c.h = pathY(c.s) * this.h0;
        };
        this.cars.forEach(stepPhys);
        const c0 = this.cars[0];
        this.U = c0.h / this.h0; this.Q = c0.qFrac; this.K = Math.max(0, 1 - this.U - this.Q);
        const maxT = this.fricLoss > 0 ? 4.2 : 3.6;
        if (this.t >= maxT) finish(this, 350);
      }
      // 支柱とレール
      for (let i = 0; i <= 10; i++) {
        const s = i / 10, px = sxOf(s), py = syOf(pathY(s));
        R(ctx, '#3c3778', px, py, 2, 160 - py);
      }
      for (let px = x0; px <= x1; px++) {
        const s = (px - x0) / (x1 - x0), py = syOf(pathY(s));
        const col = (this.fricLoss > 0 && s >= 0.35 && s <= 0.65) ? '#ff9f43' : '#8b86c4';
        R(ctx, col, px, py, 1, 3);
      }
      // 高さ目盛り（h0 に合わせる）
      for (const f of [0, 0.5, 0.6, 1]) {
        const py = syOf(f);
        R(ctx, '#8f88d0', 14, py, 4, 1);
        if (f === 0 || (this.fricLoss > 0 && f === 0.6) || (this.fricLoss === 0 && f === 0.5) || f === 1) {
          const lb = this.hideVal === 'h' && f > 0 ? '?' : (this.h0 * f).toFixed(f === 0 ? 0 : 1) + 'm';
          ptext(ctx, lb, 0, py - 2, '#c9c4f0');
        }
      }
      // 台車
      this.cars.forEach((c, idx) => {
        const px = sxOf(c.s), py = syOf(pathY(c.s)) - 6 + (idx === 1 ? -9 : 0);
        disc(ctx, '#0a0820', px, py, 5);
        disc(ctx, c.c, px, py, 4);
      });
      ground(ctx, 160, 0);
      this._bars(ctx, this.K, this.U, this.Q);
    },
    _bars(ctx, k, u, q) {
      const bx = 238, by = 14, bw = 74, bh = 104;
      R(ctx, '#0a0820e6', bx, by, bw, bh);
      R(ctx, '#5b54a8', bx, by, bw, 1); R(ctx, '#5b54a8', bx, by + bh - 1, bw, 1);
      R(ctx, '#5b54a8', bx, by, 1, bh); R(ctx, '#5b54a8', bx + bw - 1, by, 1, bh);
      const base = by + bh - 14, mh = 72;
      const items = [['K', k, '#8fe3c0'], ['U', u, '#66d4ff'], ['Q', q, '#ff9f43']];
      items.forEach(([lb, frac, col], i) => {
        const x = bx + 10 + i * 20, h = Math.max(0, Math.min(mh, frac * mh));
        R(ctx, col, x, base - h, 12, h);
        ptext(ctx, lb, x + 3, base + 4, col, 1, false);
      });
      ptext(ctx, 'E', bx + 4, by + 4, '#eef0ff', 1, false);
    }
  };
}
