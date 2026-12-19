'use strict';

/* ===================== 物理：落下 ===================== */
const TOWER = 45;                 // 塔の高さ [m]
const DYG = 160;                  // 地面のy座標
const PPM = (DYG - 30) / TOWER;   // 1 mあたりの画素数
const BALL = { A: Math.PI * 0.055 * 0.055, rho: 1.2, Cd: 0.47 };
function fall(h, m, air) {
  const k = air ? 0.5 * BALL.rho * BALL.Cd * BALL.A / m : 0;
  const tr = { h, k, pts: [[0, 0]], tL: 0 };
  if (k === 0) { tr.tL = Math.sqrt(2 * h / G); return tr; }
  let t = 0, y = 0, v = 0; const dt = 0.0005, acc = u => G - k * u * Math.abs(u);
  while (t < 40) {
    const a1 = acc(v), a2 = acc(v + a1 * dt / 2), a3 = acc(v + a2 * dt / 2), a4 = acc(v + a3 * dt);
    const nv = v + dt * (a1 + 2 * a2 + 2 * a3 + a4) / 6;
    const ny = y + dt * (v + 2 * (v + a1 * dt / 2) + 2 * (v + a2 * dt / 2) + (v + a3 * dt)) / 6;
    if (ny >= h) { const f = (h - y) / (ny - y); tr.tL = t + dt * f; tr.pts.push([tr.tL, h]); break; }
    t += dt; y = ny; v = nv; tr.pts.push([t, y]);
  }
  return tr;
}
function yAt(tr, t) {
  if (tr.k === 0) return Math.min(0.5 * G * t * t, tr.h);
  if (t >= tr.tL) return tr.h;
  const p = tr.pts; let lo = 0, hi = p.length - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (p[mid][0] <= t) lo = mid; else hi = mid; }
  const a = p[lo], b = p[hi], f = (t - a[0]) / ((b[0] - a[0]) || 1);
  return a[1] + (b[1] - a[1]) * f;
}

function dropScene() {
  const AIRP = Array.from({ length: 34 }, (_, i) => ({ x: 128 + (i * 37) % 86, y: 18 + (i * 61) % 140, s: 4 + (i % 5) }));
  return {
    mode: 'pair', air: false, t: 0, running: false, done: null, balls: [], strobe: [], nextStrobe: 0, cap: null, hideTime: false, landFx: [],
    setPair(air) {
      this.mode = 'pair'; this.air = air; this.t = 0; this.running = false; this.strobe = []; this.landFx = []; this.hideTime = false;
      this.balls = [
        { nm: '鉄球', m: 5.5, x: 150, c: '#7b82a3', hi: '#d6daf0', tr: fall(TOWER, 5.5, air), landed: false },
        { nm: 'プラスチック球', m: 0.1, x: 194, c: '#ff8fb0', hi: '#ffe0ea', tr: fall(TOWER, 0.1, air), landed: false }
      ];
    },
    playPair() {
      return new Promise(res => { this.t = 0; this.strobe = []; this.nextStrobe = 0.2; this.landFx = []; this.balls.forEach(b => b.landed = false); this.running = true; this.done = res; SFX.drop(); });
    },
    setCatch(h, T) { this.mode = 'catch'; this.air = false; this.t = 0; this.running = false; this.cap = { h, T, out: null, tL: Math.sqrt(2 * h / G) }; this.landFx = []; },
    playCatch(h, T, out) {
      this.setCatch(h, T); this.cap.out = out; this.hideTime = true;
      return new Promise(res => { this.running = true; this.done = res; SFX.drop(); });
    },
    read() {
      if (this.mode === 'pair') {
        const cond = this.air ? '<b>条件：空気あり</b>' : '<b>条件：真空（空気抵抗なし）</b>';
        const bs = this.balls.map(b => {
          const st = b.landed ? `着地 ${b.tr.tL.toFixed(2)} s` : (this.running ? '落下中' : '待機');
          return `<span><i class="dot" style="background:${b.c}"></i>${b.nm}（${b.m} kg）：${st}</span>`;
        }).join('');
        return `${cond}<span>時間 t = ${this.t.toFixed(2)} s</span>${bs}`;
      }
      if (!this.cap) return '';
      const c = this.cap;
      let s = `<b>条件：真空</b><span>放す高さ ${c.h} m</span><span>アームを閉じる時刻 ${c.T} s</span>`;
      if (!this.running && c.out) s += `<span>カプセルが届いた時刻 ${c.tL.toFixed(2)} s</span>`;
      return s;
    },
    draw(dt) {
      const ctx = this.ctx;
      if (this.running) {
        this.t += dt;
        if (this.mode === 'pair') {
          if (this.t >= this.nextStrobe) { this.strobe.push(this.balls.map(b => ({ x: b.x, y: yAt(b.tr, this.nextStrobe), c: b.c }))); this.nextStrobe += 0.2; }
          for (const b of this.balls) if (!b.landed && this.t >= b.tr.tL) { b.landed = true; SFX.hit(); this.landFx.push({ x: b.x, t: this.t }); }
          if (this.balls.every(b => b.landed) && this.t > Math.max(...this.balls.map(b => b.tr.tL)) + 0.7) finish(this);
        } else {
          const c = this.cap, end = Math.min(Math.max(c.T, c.tL) + 1.1, c.tL + 2.2);
          if (!c.fx && this.t >= c.tL) { c.fx = true; if (c.out === 'ok') SFX.ok(); else SFX.hit(); this.landFx.push({ x: 170, t: this.t }); }
          if (this.t >= end) { this.hideTime = false; finish(this, 300); }
        }
      }
      const t = performance.now() / 1000;
      sky(ctx, t, 0, DYG); skyline(ctx, DYG, 0); ground(ctx, DYG);
      // 高さ目盛り
      for (let hm = 0; hm <= TOWER; hm += 15) { const y = DYG - hm * PPM; R(ctx, '#8f88d0', 18, y, 4, 1); ptext(ctx, hm + 'm', 1, y - 2, '#c9c4f0'); }
      // 塔
      const topY = 12, armY = 15;
      R(ctx, '#4c4690', 26, topY, 2, DYG - topY); R(ctx, '#4c4690', 44, topY, 2, DYG - topY);
      for (let y = topY; y < DYG - 8; y += 12) { line(ctx, '#3c3778', 27, y, 44, y + 12); line(ctx, '#3c3778', 44, y, 27, y + 12); R(ctx, '#4c4690', 26, y, 20, 1); }
      R(ctx, '#6a63b8', 22, topY - 4, 28, 4); R(ctx, '#ff4d5e', 35, topY - 7, 2, 3);
      // アーム
      R(ctx, '#9aa3d6', 46, armY, 168, 3); R(ctx, '#5f6799', 46, armY + 3, 168, 1);
      // 真空チャンバー
      if (!this.air) {
        R(ctx, '#66d4ff14', 124, armY + 4, 92, DYG - armY - 4);
        R(ctx, '#66d4ff88', 124, armY + 4, 1, DYG - armY - 4); R(ctx, '#66d4ff88', 215, armY + 4, 1, DYG - armY - 4);
        for (let y = armY + 14; y < DYG - 4; y += 22) R(ctx, '#66d4ff33', 128, y, 2, 8);
      } else {
        for (const p of AIRP) { const x = 124 + (((p.x - 124 + t * p.s) % 92) + 92) % 92; R(ctx, '#c9c4f044', x, p.y + Math.sin(t + p.s) * 2, 1, 1); }
      }
      const R0 = 4, yOf = m => DYG - (TOWER - m) * PPM; // m=落下距離
      if (this.mode === 'pair') {
        for (const b of this.balls) R(ctx, '#d6daf0', b.x - 1, armY + 3, 3, 3);
        for (const row of this.strobe) for (const s of row) disc(ctx, s.c + '55', s.x, yOf(s.y) - R0 - 1, R0);
        for (const b of this.balls) {
          const y = yOf(yAt(b.tr, this.running || b.landed ? this.t : 0)) - R0 - 1;
          disc(ctx, '#0a0820', b.x, y, R0 + 1); disc(ctx, b.c, b.x, y, R0); R(ctx, b.hi, b.x - 2, y - 2, 2, 1);
        }
      } else if (this.cap) {
        const c = this.cap, cx = 170, catchY = DYG - 4;
        const closeK = Math.max(0, Math.min(1, (this.t - c.T) / 0.12));
        const closed = this.running || c.out ? closeK : 0;
        // カプセル位置
        const hasH = typeof c.h === 'number';
        const startBottom = hasH ? catchY - c.h * PPM : 0;
        let by = startBottom + 0.5 * G * this.t * this.t * PPM, bx = cx, broken = false;
        if (c.out === 'ok' && this.t >= c.tL) by = catchY;
        if (c.out === 'late' && this.t >= c.tL) { by = catchY; broken = true; }
        if (c.out === 'early') {
          const cageY = catchY - 14;
          const tHit = Math.sqrt(2 * Math.max(0, cageY - startBottom) / PPM / G);
          const tC = c.T < tHit ? tHit : c.T;
          if (this.t >= tC) {
            const u = this.t - tC, yC = startBottom + 0.5 * G * tC * tC * PPM, v0 = G * tC * PPM;
            bx = cx + Math.min(36, u * 46); by = yC - v0 * 0.25 * u + 0.5 * G * PPM * u * u;
            if (!c.bounced) { c.bounced = true; SFX.hit(); }
          }
        }
        if (by > catchY + 2) by = catchY + 2;
        if (!this.running && !c.out) by = startBottom;
        if (hasH) {
          if (!this.running && !c.out) R(ctx, '#d6daf0', cx, armY + 3, 1, Math.max(1, by - 10 - armY - 3));
          spr(ctx, SPR.capsule, bx - 4, by - 10);
        }
        if (broken) { for (let i = 0; i < 6; i++) R(ctx, i % 2 ? '#ff4d5e' : '#ffd166', cx - 8 + i * 3, by - 3 - (i % 3) * 3, 2, 2); }
        // 回収アーム
        R(ctx, '#5f6799', cx - 14, DYG - 4, 28, 4); R(ctx, '#9aa3d6', cx - 14, DYG - 4, 28, 1);
        const open = 1 - closed, lx = cx - 8 - open * 6, rx = cx + 7 + open * 6;
        R(ctx, '#c9c4f0', lx, DYG - 18, 2, 14); R(ctx, '#c9c4f0', rx, DYG - 18, 2, 14);
        R(ctx, '#c9c4f0', lx, DYG - 18, 5 - open * 3, 2); R(ctx, '#c9c4f0', rx - 3 + open * 3, DYG - 18, 5 - open * 3, 2);
        if (!this.running && c.out) {
          const col = c.out === 'ok' ? '#8fe3c0' : '#ff7a7a';
          if (c.out === 'ok') { for (let a = 0; a < 40; a++) { const th = a / 40 * Math.PI * 2; R(ctx, col, 250 + Math.cos(th) * 18, 70 + Math.sin(th) * 18, 2, 2); } }
          else { line(ctx, col, 234, 54, 266, 86); line(ctx, col, 235, 54, 267, 86); line(ctx, col, 266, 54, 234, 86); line(ctx, col, 267, 54, 235, 86); }
        }
      }
      for (const f of this.landFx) { const u = (this.running ? this.t : f.t + 1) - f.t; if (u < 0.5) for (let i = -3; i <= 3; i++) R(ctx, '#c9c4f0', f.x + i * 3 * (1 + u * 3), DYG - 1 - Math.abs(i) * u * 4, 1, 1); }
      if (!this.hideTime) ptext(ctx, 't ' + this.t.toFixed(2) + 's', 244, 6, '#ffd166', 2);
    }
  };
}

/* ===================== 物理：推進トラック ===================== */
function trackScene() {
  return {
    m: 200, F: 400, tOff: Infinity, tEnd: 5, t: 0, running: false, done: null, hist: [], vMax: 15, tMax: 5,
    gate: null, target: null, info: '', speedK: 1,
    a() { return this.F / this.m; },
    vAt(t) { return this.a() * Math.min(t, this.tOff); },
    xAt(t) { const a = this.a(); return t <= this.tOff ? 0.5 * a * t * t : 0.5 * a * this.tOff * this.tOff + a * this.tOff * (t - this.tOff); },
    set(o) {
      Object.assign(this, { m: 200, F: 400, tOff: Infinity, tEnd: 5, gate: null, target: null, gateRes: null, askF: false }, o);
      this.t = 0; this.hist = [[0, 0]]; this.running = false;
      const vp = this.vAt(this.tEnd); this.vMax = Math.max(5, Math.ceil(Math.max(vp, this.target || 0) * 1.15 / 5) * 5); this.tMax = Math.ceil(this.tEnd);
      this.speedK = this.tEnd > 10 ? this.tEnd / 8 : 1;
    },
    play(o) { this.set(o); return new Promise(res => { this.running = true; this.done = res; }); },
    read() {
      const thr = this.running && this.t < this.tOff ? '噴射中' : (this.t > 0 && this.t >= this.tOff ? '停止' : '待機');
      return `<b>質量 ${this.m} kg</b><span>推進機の力 ${this.askF ? '?' : this.F} N（${thr}）</span><span>t = ${this.t.toFixed(1)} s</span><span>v = ${this.vAt(this.t).toFixed(1)} m/s</span>` + (this.info ? `<span>${this.info}</span>` : '');
    },
    draw(dt) {
      const ctx = this.ctx;
      if (this.running) {
        this.t = Math.min(this.tEnd, this.t + dt * this.speedK);
        this.hist.push([this.t, this.vAt(this.t)]);
        if (this.gate && !this.gateRes && this.xAt(this.t) >= this.gate.x) { this.gateRes = this.gate.ok ? 'ok' : 'ng'; this.gate.ok ? SFX.ok() : SFX.ng(); }
        if (this.t >= this.tEnd) finish(this);
      }
      const t = performance.now() / 1000, PX = 6;
      const x = this.xAt(this.t), cam = Math.max(0, x - 10);
      sky(ctx, t, 0, 150); skyline(ctx, 150, cam * PX * 0.3); ground(ctx, 150, cam * PX);
      // レール
      R(ctx, '#8b86c4', 0, 146, W, 2); R(ctx, '#5b54a8', 0, 148, W, 1);
      // 目盛り（5 mごと）
      for (let mk = Math.floor(cam / 5) * 5; mk < cam + 60; mk += 5) {
        const sx = 40 + (mk - cam) * PX; if (sx < -10 || sx > W + 10) continue;
        R(ctx, '#c9c4f0', sx, 150, 1, 5); ptext(ctx, mk + 'm', sx - 4, 158, '#9f99d8');
      }
      // 速度ゲート
      if (this.gate) {
        const gx = 40 + (this.gate.x - cam) * PX;
        if (gx > -10 && gx < W + 10) {
          const col = this.gateRes === 'ok' ? '#8fe3c0' : this.gateRes === 'ng' ? '#ff7a7a' : '#6a63b8';
          R(ctx, '#4c4690', gx - 1, 112, 3, 34); R(ctx, '#4c4690', gx + 23, 112, 3, 34); R(ctx, col, gx - 1, 110, 27, 4);
        }
      }
      // 台車
      const cx = 40 + (x - cam) * PX;
      spr(ctx, SPR.cart, cx - 12, 137);
      if (this.running && this.t < this.tOff) {
        const fl = Math.floor(t * 20) % 3;
        R(ctx, '#ff9f43', cx - 18 - fl, 141, 6 + fl, 3); R(ctx, '#ffd166', cx - 15, 142, 3, 1); R(ctx, '#ff4d5e', cx - 21 - fl * 2, 142, 3, 1);
      }
      // v-tグラフ
      const gx0 = 196, gy0 = 6, gw = 120, gh = 76, ox = gx0 + 14, oy = gy0 + gh - 10, pw = gw - 22, ph = gh - 20;
      R(ctx, '#0a0820dd', gx0, gy0, gw, gh); R(ctx, '#5b54a8', gx0, gy0, gw, 1); R(ctx, '#5b54a8', gx0, gy0 + gh - 1, gw, 1); R(ctx, '#5b54a8', gx0, gy0, 1, gh); R(ctx, '#5b54a8', gx0 + gw - 1, gy0, 1, gh);
      R(ctx, '#c9c4f0', ox, oy - ph, 1, ph + 1); R(ctx, '#c9c4f0', ox, oy, pw, 1);
      ptext(ctx, 'v', ox - 10, oy - ph - 1, '#c9c4f0', 1, false); ptext(ctx, 't', ox + pw - 3, oy + 3, '#c9c4f0', 1, false);
      ptext(ctx, String(this.vMax), ox + 3, oy - ph - 1, '#9f99d8', 1, false); ptext(ctx, String(this.tMax), ox + pw - 14, oy + 3, '#9f99d8', 1, false);
      if (this.target) { const ty = oy - this.target / this.vMax * ph; for (let i = 0; i < pw; i += 4) R(ctx, '#ffd16699', ox + i, ty, 2, 1); }
      let px = null, py = null;
      for (const [ht, hv] of this.hist) {
        const qx = ox + ht / this.tMax * pw, qy = oy - hv / this.vMax * ph;
        if (px !== null) line(ctx, '#8fe3c0', px, py, qx, qy);
        px = qx; py = qy;
      }
      ptext(ctx, 't ' + this.t.toFixed(1) + 's', 6, 6, '#ffd166', 2);
      ptext(ctx, 'v ' + this.vAt(this.t).toFixed(1) + 'm/s', 6, 20, '#8fe3c0', 2);
    }
  };
}

/* ===================== ボス戦 ===================== */
function bossScene() {
  return {
    hp: 100, maxHp: 100, hearts: 3, anim: null, t: 0,
    read() { return `<b>訓練用ドローン</b><span>残りHP ${this.hp} / ${this.maxHp}</span><span>ライフ ${'●'.repeat(this.hearts)}${'○'.repeat(3 - this.hearts)}</span>`; },
    fx(kind) { return new Promise(res => { this.anim = { kind, t: 0, res }; kind === 'atk' ? SFX.laser() : SFX.hit(); }); },
    draw(dt) {
      const ctx = this.ctx; this.t += dt; const t = this.t;
      let sx = 0, sy = 0;
      if (this.anim) {
        this.anim.t += dt;
        if (this.anim.kind === 'hit' && this.anim.t > 0.3 && this.anim.t < 0.6) { sx = (Math.random() - 0.5) * 6; sy = (Math.random() - 0.5) * 4; }
      }
      ctx.save(); ctx.translate(Math.round(sx), Math.round(sy));
      sky(ctx, t, 0, 150);
      R(ctx, '#211b52', 0, 150, W, 30); for (let x = 0; x < W; x += 20) R(ctx, '#2a2263', x, 150, 1, 30); for (let y = 156; y < H; y += 8) R(ctx, '#2a2263', 0, y, W, 1);
      const dx = 128 + Math.sin(t * 1.3) * 22, dy = 34 + Math.sin(t * 2.1) * 5;
      const flash = this.anim && this.anim.kind === 'atk' && this.anim.t > 0.15 && this.anim.t < 0.45 && Math.floor(this.anim.t * 30) % 2;
      if (this.hp > 0 || (this.anim && this.anim.kind === 'atk')) {
        if (flash) { ctx.globalAlpha = 0.4; }
        spr(ctx, SPR.drone, dx, dy, 4);
        ctx.globalAlpha = 1;
      }
      // 砲台
      R(ctx, '#5f6799', 148, 150, 24, 8); R(ctx, '#9aa3d6', 156, 140, 8, 12); R(ctx, '#66d4ff', 158, 138, 4, 3);
      if (this.anim) {
        const a = this.anim;
        if (a.kind === 'atk' && a.t < 0.4) { const ex = dx + 32, ey = dy + 34; line(ctx, '#66d4ff', 160, 138, ex, ey); line(ctx, '#eef0ff', 161, 138, ex + 1, ey); line(ctx, '#66d4ff', 162, 138, ex + 2, ey); }
        if (a.kind === 'atk' && a.t > 0.2 && a.t < 0.6) for (let i = 0; i < 8; i++) R(ctx, i % 2 ? '#ffd166' : '#ff9f43', dx + 32 + Math.cos(i) * a.t * 60, dy + 34 + Math.sin(i * 1.7) * a.t * 40, 2, 2);
        if (a.kind === 'hit' && a.t < 0.35) { const k = a.t / 0.35, bx = dx + 32 + (160 - dx - 32) * k, by = dy + 50 + (140 - dy - 50) * k; R(ctx, '#ff4d5e', bx - 2, by - 2, 5, 5); R(ctx, '#ffd166', bx - 1, by - 1, 3, 3); }
        if (a.kind === 'hit' && a.t > 0.3 && a.t < 0.6) R(ctx, '#ff4d5e33', 0, 0, W, H);
        if (a.t > 0.8) { const r = a.res; this.anim = null; r(); }
      }
      ctx.restore();
      // HPバー
      R(ctx, '#0a0820', 88, 6, 144, 10); R(ctx, '#3a3f5c', 90, 8, 140, 6); R(ctx, '#ff4d5e', 90, 8, 140 * this.hp / this.maxHp, 6); R(ctx, '#ffd16688', 90, 8, 140 * this.hp / this.maxHp, 1);
      for (let i = 0; i < 3; i++) spr(ctx, i < this.hearts ? SPR.heart : SPR.heartE, 8 + i * 18, 162, 2);
    }
  };
}

/* ===================== タイトル・ハブの背景 ===================== */
function titleScene() {
  return {
    draw() {
      const ctx = this.ctx, t = performance.now() / 1000;
      sky(ctx, t, 0, H);
      disc(ctx, '#2b2366', 160, 360, 220); disc(ctx, '#332a78', 160, 366, 214);
      for (let i = 0; i < 6; i++) R(ctx, '#3d338a', 0, 160 + i * 5 + (i * 3) % 4, W, 1);
      const y = 70 + Math.sin(t * 1.5) * 3;
      spr(ctx, SPR.ship, 112, y, 3);
      const fl = Math.floor(t * 16) % 3;
      R(ctx, '#ff9f43', 112 + 96, y + 12 + fl, 10 + fl * 3, 3); R(ctx, '#ffd166', 112 + 96, y + 13, 6, 1);
    }
  };
}
function hubScene() {
  return {
    draw() {
      const ctx = this.ctx, t = performance.now() / 1000, h = this.cv.height;
      sky(ctx, t, 0, h);
      const sx = W + 40 - ((t * 10) % (W + 140));
      spr(ctx, SPR.ship, sx, 16, 1); R(ctx, '#ff9f43', sx + 32, 20, 3 + Math.floor(t * 12) % 2, 1);
      skyline(ctx, h - 26, t * 2);
      R(ctx, '#272347', 0, h - 26, W, 26); R(ctx, '#3b3566', 0, h - 26, W, 2);
      // 落下試験塔
      R(ctx, '#4c4690', 36, h - 90, 2, 64); R(ctx, '#4c4690', 48, h - 90, 2, 64);
      for (let y = h - 90; y < h - 30; y += 10) { line(ctx, '#3c3778', 37, y, 48, y + 10); R(ctx, '#4c4690', 36, y, 14, 1); }
      R(ctx, '#6a63b8', 32, h - 94, 22, 4); if (Math.floor(t * 2) % 2) R(ctx, '#ff4d5e', 42, h - 97, 2, 2);
      // 本部ドーム
      disc(ctx, '#3d3580', 160, h - 26, 34); R(ctx, '#272347', 120, h - 26, 80, 30);
      R(ctx, '#2f2868', 116, h - 30, 88, 4);
      for (let i = 0; i < 6; i++) R(ctx, Math.floor(t + i) % 4 ? '#ffd16699' : '#ffd166', 134 + i * 9, h - 44, 4, 3);
      R(ctx, '#66d4ff', 158, h - 62, 4, 4);
      // トラック
      R(ctx, '#8b86c4', 220, h - 30, 96, 2);
      const cx = 220 + ((t * 26) % 100);
      spr(ctx, SPR.cart, cx - 12, h - 40);
    }
  };
}

