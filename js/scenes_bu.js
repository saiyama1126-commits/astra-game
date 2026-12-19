'use strict';

/* ===================== 物理：投射レンジ（proj） ===================== */
function projScene() {
  return {
    mode: 'horiz', h: 19.6, v0: 10, t: 0, running: false, done: null,
    targetX: null, hitRes: null, shots: [], strobe: [], nextS: 0, hideVal: null,
    setHoriz(h, v0, targetX = null, hideVal = null) {
      this.mode = 'horiz'; this.h = h; this.v0 = v0; this.targetX = targetX; this.hideVal = hideVal;
      this.t = 0; this.running = false; this.hitRes = null; this.strobe = []; this.nextS = 0.25;
      this.tL = Math.sqrt(2 * h / G);
    },
    playHoriz(h, v0, targetX = null, hideVal = null) {
      this.setHoriz(h, v0, targetX, hideVal);
      return new Promise(res => { this.running = true; this.done = res; SFX.drop(); });
    },
    setOblique(v0, degs = [30, 45, 60], hideVal = null) {
      this.mode = 'oblique'; this.v0 = v0; this.hideVal = hideVal;
      this.t = 0; this.running = false; this.hitRes = null;
      const cols = ['#ff9f43', '#8fe3c0', '#cfa8ff'];
      this.shots = degs.map((deg, i) => {
        const th = deg * Math.PI / 180;
        const vx = v0 * Math.cos(th), vy = v0 * Math.sin(th);
        const tL = 2 * vy / G;
        return { deg, vx, vy, tL, col: cols[i % cols.length], pts: [[0, 0]], landed: false };
      });
    },
    playOblique(v0, degs = [30, 45, 60], hideVal = null) {
      this.setOblique(v0, degs, hideVal);
      return new Promise(res => { this.running = true; this.done = res; SFX.drop(); });
    },
    read() {
      if (this.mode === 'horiz') {
        const x = this.v0 * Math.min(this.t, this.tL);
        const vTxt = this.hideVal === 'v0' ? '?' : this.v0.toFixed(1);
        return `<b>条件：真空（g = 9.8 m/s²）水平投射</b><span>高さ ${this.h.toFixed(1)} m</span><span>初速 v₀ = ${vTxt} m/s</span><span>t = ${this.t.toFixed(2)} s</span><span>水平 x = ${x.toFixed(1)} m</span>`;
      }
      const info = this.shots.map(s => {
        const tt = Math.min(this.t, s.tL);
        const tx = this.hideVal ? '?' : (s.vx * tt).toFixed(1);
        return `<span><i class="dot" style="background:${s.col}"></i>${s.deg}°：x=${tx}m</span>`;
      }).join('');
      return `<b>条件：真空（v₀ = ${this.v0.toFixed(1)} m/s）</b><span>t = ${this.t.toFixed(2)} s</span>${info}`;
    },
    draw(dt) {
      const ctx = this.ctx, now = performance.now() / 1000;
      sky(ctx, now, 0, 152); ground(ctx, 152, 0);
      if (this.mode === 'horiz') {
        const ox = 36, yG = 152, PX = 6.2, PY = 5.4;
        const yTop = yG - this.h * PY;
        if (this.running) {
          this.t += dt;
          if (this.t >= this.nextS && this.nextS <= this.tL) {
            this.strobe.push([this.nextS, this.v0 * this.nextS, 0.5 * G * this.nextS * this.nextS]);
            this.nextS += 0.25;
          }
          if (this.t >= this.tL && !this.hitRes) {
            const xL = this.v0 * this.tL;
            const ok = this.targetX === null || Math.abs(xL - this.targetX) <= 1.2;
            this.hitRes = ok ? 'ok' : 'ng';
            ok ? SFX.ok() : SFX.hit();
          }
          if (this.t >= this.tL + 0.9) finish(this, 300);
        }
        // 台
        R(ctx, '#4c4690', 6, yTop, 30, yG - yTop); R(ctx, '#8b86c4', 6, yTop, 30, 3);
        for (let xm = 0; xm <= 40; xm += 10) { const sx = ox + xm * PX; R(ctx, '#c9c4f0', sx, yG, 1, 5); ptext(ctx, xm + 'm', sx - 5, yG + 7, '#9f99d8'); }
        if (this.targetX !== null) {
          const tx = ox + this.targetX * PX;
          const col = this.hitRes === 'ok' ? '#8fe3c0' : this.hitRes === 'ng' ? '#ff7a7a' : '#ffd166';
          R(ctx, col, tx - 8, yG - 4, 16, 4); R(ctx, col, tx - 1, yG - 16, 2, 12);
        }
        // ストロボ
        for (const [, sx, sy] of this.strobe) {
          disc(ctx, '#66d4ff55', ox, yTop + sy * PY, 3);
          disc(ctx, '#8fe3c055', ox + sx * PX, yTop + sy * PY, 3);
        }
        const tt = Math.min(this.t, this.tL);
        const yF = 0.5 * G * tt * tt;
        const xP = this.v0 * tt;
        // 自由落下球（青）
        disc(ctx, '#0a0820', ox, yTop + yF * PY, 5); disc(ctx, '#66d4ff', ox, yTop + yF * PY, 4);
        // 水平投射球（緑）
        const px = ox + xP * PX, py = yTop + yF * PY;
        disc(ctx, '#0a0820', px, py, 5); disc(ctx, '#8fe3c0', px, py, 4);
        if (tt < this.tL && this.running) {
          arrow(ctx, '#ffd166', px, py, px + Math.min(20, this.v0 * 1.1), py, 3);
          arrow(ctx, '#ff7a7a', px, py, px, py + Math.min(22, G * tt * 1.1), 3);
        }
        ptext(ctx, 't ' + tt.toFixed(2) + 's', 238, 6, '#ffd166', 2);
      } else {
        const ox = 24, yG = 152, PX = 6.2, PY = 5.4;
        if (this.running) {
          this.t += dt;
          for (const s of this.shots) {
            if (this.t < s.tL) s.pts.push([s.vx * this.t, s.vy * this.t - 0.5 * G * this.t * this.t]);
            else if (!s.landed) { s.landed = true; s.pts.push([s.vx * s.tL, 0]); SFX.hit(); }
          }
          if (this.shots.every(s => s.landed) && this.t >= Math.max(...this.shots.map(s => s.tL)) + 0.8) finish(this, 300);
        }
        for (let xm = 0; xm <= 45; xm += 10) { const sx = ox + xm * PX; R(ctx, '#c9c4f0', sx, yG, 1, 5); ptext(ctx, xm + 'm', sx - 5, yG + 7, '#9f99d8'); }
        for (const s of this.shots) {
          for (let i = 1; i < s.pts.length; i++) {
            line(ctx, s.col, ox + s.pts[i - 1][0] * PX, yG - s.pts[i - 1][1] * PY, ox + s.pts[i][0] * PX, yG - s.pts[i][1] * PY);
          }
          const last = s.pts[s.pts.length - 1];
          disc(ctx, '#0a0820', ox + last[0] * PX, yG - last[1] * PY, 4);
          disc(ctx, s.col, ox + last[0] * PX, yG - last[1] * PY, 3);
        }
        ptext(ctx, 't ' + this.t.toFixed(2) + 's', 238, 6, '#ffd166', 2);
      }
    }
  };
}

/* ===================== 物理：構造バランス室（rigid） ===================== */
function rigidScene() {
  return {
    mode: 'seesaw', pivot: 2.0, barW: 0, loads: [], supports: null, angle: 0, angV: 0,
    t: 0, running: false, done: null, hideVal: null,
    netMoment() {
      // 反時計回り（左下がり）を正とする
      let m = 0;
      if (this.barW > 0) m += this.barW * (this.pivot - 2.0);
      for (const l of this.loads) m += l.F * (this.pivot - l.pos);
      return m;
    },
    set(o) {
      Object.assign(this, { mode: 'seesaw', pivot: 2.0, barW: 0, loads: [], supports: null, angle: 0, angV: 0, t: 0, hideVal: null }, o);
      this.running = false;
    },
    play(o) {
      this.set(o);
      return new Promise(res => { this.running = true; this.done = res; });
    },
    read() {
      if (this.mode === 'two') {
        const na = this.hideVal === 'na' ? '?' : (this.supports ? this.supports.A.toFixed(1) : '?');
        const nb = this.hideVal === 'nb' ? '?' : (this.supports ? this.supports.B.toFixed(1) : '?');
        return `<b>条件：長さ 4.0 m の軽い棒（両端 A・B 支持）</b><span>Aの反力 N_A = ${na} N</span><span>Bの反力 N_B = ${nb} N</span>`;
      }
      const net = this.netMoment();
      const bal = Math.abs(net) < 0.8 ? '水平につり合い' : (net > 0 ? '反時計回りに傾く' : '時計回りに傾く');
      return `<b>棒の長さ 4.0 m（支点 ${this.pivot.toFixed(1)} m）</b><span>棒の重さ ${this.barW} N</span><span>状態：${this.hideVal ? '確認中' : bal}</span>`;
    },
    draw(dt) {
      const ctx = this.ctx, now = performance.now() / 1000;
      sky(ctx, now, 0, 152); ground(ctx, 152, 0);
      const scale = 60, yBase = 96;
      if (this.mode === 'two') {
        const xA = 40, xB = xA + 4 * scale;
        // 支台A, B
        R(ctx, '#5f6799', xA - 6, yBase + 4, 12, 52); R(ctx, '#5f6799', xB - 6, yBase + 4, 12, 52);
        R(ctx, '#9aa3d6', xA, yBase - 3, 4 * scale, 7);
        for (let m = 0; m <= 4; m++) { R(ctx, '#0a0820', xA + m * scale, yBase - 3, 1, 7); ptext(ctx, m + 'm', xA + m * scale - 4, yBase - 14, '#c9c4f0'); }
        for (const l of this.loads) {
          const lx = xA + l.pos * scale;
          R(ctx, '#ff9f43', lx - 12, yBase - 23, 24, 20);
          arrow(ctx, '#ff7a7a', lx, yBase + 2, lx, yBase + 38, 4);
          ptext(ctx, l.F + 'N', lx + 5, yBase + 24, '#ff7a7a');
        }
        if (this.supports && !this.hideVal) {
          arrow(ctx, '#8fe3c0', xA, yBase + 4, xA, yBase - 36, 4);
          ptext(ctx, 'A', xA - 12, yBase - 26, '#8fe3c0');
          arrow(ctx, '#66d4ff', xB, yBase + 4, xB, yBase - 36, 4);
          ptext(ctx, 'B', xB + 6, yBase - 26, '#66d4ff');
        }
        if (this.running) {
          this.t += dt;
          if (this.t >= 2.0) finish(this, 300);
        }
        return;
      }
      if (this.running) {
        this.t += dt;
        const net = this.netMoment();
        const target = Math.abs(net) < 0.8 ? 0 : (net > 0 ? -0.32 : 0.32);
        this.angV += (target - this.angle) * 14 * dt - this.angV * 4.5 * dt;
        this.angle += this.angV * dt;
        if (this.t >= 2.2) finish(this, 300);
      }
      const px = 40 + this.pivot * scale;
      // 支点の三角台
      for (let i = 0; i < 18; i++) R(ctx, '#5f6799', px - i * 0.7, yBase + 4 + i * 2.8, i * 1.4, 3);
      ctx.save();
      ctx.translate(px, yBase);
      ctx.rotate(this.angle);
      const xStart = -this.pivot * scale;
      R(ctx, '#9aa3d6', xStart, -3, 4 * scale, 6);
      for (let m = 0; m <= 4; m++) {
        R(ctx, '#0a0820', xStart + m * scale, -3, 1, 6);
        ptext(ctx, m + 'm', xStart + m * scale - 4, -14, '#c9c4f0');
      }
      // 棒の重心
      if (this.barW > 0) {
        const gx = (2.0 - this.pivot) * scale;
        disc(ctx, '#ffd166', gx, 0, 3);
        arrow(ctx, '#ffd166', gx, 4, gx, 30, 3);
        ptext(ctx, 'W', gx + 4, 22, '#ffd166');
      }
      // おもり
      for (const l of this.loads) {
        const lx = (l.pos - this.pivot) * scale;
        line(ctx, '#eef0ff', lx, 3, lx, 22);
        R(ctx, '#ff8fb0', lx - 9, 22, 18, 16);
        ptext(ctx, Math.round(l.F) + 'N', lx - 8, 42, '#ff8fb0');
      }
      ctx.restore();
    }
  };
}

/* ===================== 物理：ドッキングドック（mom） ===================== */
function momScene() {
  return {
    mode: 'coll', mA: 2, mB: 4, vA: 6, vB: 0, e: 0, xA: 6, xB: 18,
    hit: false, t: 0, running: false, done: null, hideVal: null, vAp: 0, vBp: 0,
    pTot0: 0, kTot0: 0,
    set(o) {
      Object.assign(this, { mode: 'coll', mA: 2, mB: 4, vA: 6, vB: 0, e: 0, xA: 6, xB: 18, hit: false, t: 0, hideVal: null }, o);
      this.running = false;
      this.pTot0 = this.mA * this.vA + this.mB * this.vB;
      this.kTot0 = 0.5 * this.mA * this.vA * this.vA + 0.5 * this.mB * this.vB * this.vB;
      this.vAp = this.vA; this.vBp = this.vB;
    },
    play(o) {
      this.set(o);
      return new Promise(res => { this.running = true; this.done = res; });
    },
    read() {
      if (this.mode === 'wall') {
        const vTxt = this.hideVal ? '?' : this.vAp.toFixed(1);
        return `<b>条件：壁との衝突（反発係数 e = ${this.e.toFixed(2)}）</b><span>質量 ${this.mA} kg</span><span>v = ${vTxt} m/s</span><span>運動量 p = ${this.hideVal ? '?' : (this.mA * this.vAp).toFixed(1)}</span>`;
      }
      const pNow = this.mA * this.vAp + this.mB * this.vBp;
      const kNow = 0.5 * this.mA * this.vAp * this.vAp + 0.5 * this.mB * this.vBp * this.vBp;
      return `<b>条件：無重力（外力なし，e = ${this.e.toFixed(2)}）</b><span>合計運動量 p = ${this.hideVal ? '?' : pNow.toFixed(1)}</span><span>運動E = ${kNow.toFixed(1)} J</span>`;
    },
    draw(dt) {
      const ctx = this.ctx, now = performance.now() / 1000;
      sky(ctx, now, 0, H);
      const yRail = 128, PX = 10;
      R(ctx, '#3b3566', 0, yRail, W, 2);
      if (this.mode === 'wall') {
        const wx = 216;
        R(ctx, '#6a63b8', wx, 74, 14, 70);
        if (this.running) {
          this.t += dt;
          if (!this.hit) {
            this.xA += this.vAp * dt * 2.2;
            if (this.xA * PX >= wx - 16) {
              this.hit = true;
              this.vAp = -this.e * Math.abs(this.vA);
              SFX.hit();
            }
          } else {
            this.xA += this.vAp * dt * 2.2;
          }
          if (this.t >= 3.2) finish(this, 300);
        }
        const ax = Math.max(20, this.xA * PX);
        R(ctx, '#8fe3c0', ax - 14, yRail - 22, 28, 20);
        if (Math.abs(this.vAp) > 0.2 && !this.hideVal) arrow(ctx, '#ffd166', ax, yRail - 30, ax + this.vAp * 5, yRail - 30, 3);
        ptext(ctx, 'A', ax - 2, yRail - 15, '#0a0820', 1, false);
        return;
      }
      if (this.running) {
        this.t += dt;
        this.xA += this.vAp * dt * 1.4;
        this.xB += this.vBp * dt * 1.4;
        if (!this.hit && this.xA + 2.6 >= this.xB) {
          this.hit = true; SFX.hit();
          const m1 = this.mA, m2 = this.mB, u1 = this.vA, u2 = this.vB, e = this.e;
          this.vAp = (m1 * u1 + m2 * u2 - m2 * e * (u1 - u2)) / (m1 + m2);
          this.vBp = (m1 * u1 + m2 * u2 + m1 * e * (u1 - u2)) / (m1 + m2);
        }
        if (this.t >= 3.6) finish(this, 300);
      }
      const ax = this.xA * PX, bx = this.xB * PX;
      R(ctx, '#8fe3c0', ax - 13, yRail - 22, 26, 20); ptext(ctx, 'A', ax - 2, yRail - 15, '#0a0820', 1, false);
      R(ctx, '#ff9f43', bx - 13, yRail - 24, 26, 22); ptext(ctx, 'B', bx - 2, yRail - 16, '#0a0820', 1, false);
      if (Math.abs(this.vAp) > 0.1) arrow(ctx, '#8fe3c0', ax, yRail - 30, ax + this.vAp * 4, yRail - 30, 3);
      if (Math.abs(this.vBp) > 0.1) arrow(ctx, '#ff9f43', bx, yRail - 36, bx + this.vBp * 4, yRail - 36, 3);
      // 運動量棒グラフ（pA, pB, 合計）
      const gx = 190, gy = 10, gw = 120, gh = 78, base = gy + gh - 14, mh = 50;
      const pMax = Math.max(12, Math.abs(this.pTot0) * 1.2);
      R(ctx, '#0a0820e6', gx, gy, gw, gh);
      R(ctx, '#5b54a8', gx, gy, gw, 1); R(ctx, '#5b54a8', gx, gy + gh - 1, gw, 1);
      R(ctx, '#5b54a8', gx, gy, 1, gh); R(ctx, '#5b54a8', gx + gw - 1, gy, 1, gh);
      const pA = this.mA * this.vAp, pB = this.mB * this.vBp, pT = pA + pB;
      if (!this.hideVal) {
        [['A', pA, '#8fe3c0'], ['B', pB, '#ff9f43'], ['p', pT, '#66d4ff']].forEach(([lb, val, col], i) => {
          const x = gx + 14 + i * 32, h = Math.max(0, Math.min(mh, (Math.abs(val) / pMax) * mh));
          R(ctx, col, x, base - h, 18, h);
          ptext(ctx, lb, x + 6, base + 3, col, 1, false);
        });
      }
      ptext(ctx, 'p', gx + 4, gy + 4, '#eef0ff', 1, false);
    }
  };
}

/* ===================== 物理：遠心リング（circ） ===================== */
function circScene() {
  return {
    mode: 'cut', r: 2, v: 4, m: 3, cutAt: 1.5, t: 0, ang: 0, running: false, done: null,
    flyX: 0, flyY: 0, flyVx: 0, flyVy: 0, cutDone: false, trail: [],
    set(o) {
      Object.assign(this, { mode: 'cut', r: 2, v: 4, m: 3, cutAt: 1.5, dur: null, t: 0, ang: 0, cutDone: false, trail: [] }, o);
      this.running = false;
    },
    play(o) {
      this.set(o);
      return new Promise(res => { this.running = true; this.done = res; });
    },
    read() {
      if (this.mode === 'cmp') {
        const f1 = this.m * this.v * this.v / this.r;
        const f2 = this.m * (this.v * 2) * (this.v * 2) / this.r;
        return `<b>比較：速さ v と 2v（r = ${this.r} m, m = ${this.m} kg）</b><span>v：F = ${f1.toFixed(1)} N</span><span>2v：F = ${f2.toFixed(1)} N（4倍）</span>`;
      }
      return `<b>条件：等速円運動（真上視点）</b><span>半径 ${this.r} m</span><span>速さ ${this.v.toFixed(1)} m/s</span><span>t = ${this.t.toFixed(2)} s</span>`;
    },
    draw(dt) {
      const ctx = this.ctx, now = performance.now() / 1000;
      sky(ctx, now, 0, H);
      if (this.mode === 'cmp') {
        const centers = [[88, 92, 1, '#8fe3c0'], [232, 92, 2, '#ff9f43']];
        const rad = 46;
        if (this.running) {
          this.t += dt;
          this.ang += (this.v / this.r) * dt * 0.7;
          if (this.t >= 3.2) finish(this, 300);
        }
        centers.forEach(([cx, cy, mult, col]) => {
          for (let a = 0; a < 64; a++) { const th = a / 64 * Math.PI * 2; R(ctx, '#4c4690', cx + Math.cos(th) * rad, cy + Math.sin(th) * rad, 1, 1); }
          disc(ctx, '#5f6799', cx, cy, 3);
          const th = this.ang * mult;
          const bx = cx + Math.cos(th) * rad, by = cy + Math.sin(th) * rad;
          line(ctx, '#c9c4f0', cx, cy, bx, by);
          // 向心力矢印（mult=2 で 4倍の長さ）
          const fLen = mult === 1 ? 10 : 40;
          arrow(ctx, '#66d4ff', bx, by, bx - Math.cos(th) * fLen, by - Math.sin(th) * fLen, 4);
          // 速度矢印（接線）
          const vLen = mult === 1 ? 14 : 28;
          arrow(ctx, col, bx, by, bx - Math.sin(th) * vLen, by + Math.cos(th) * vLen, 3);
          disc(ctx, col, bx, by, 5);
          ptext(ctx, mult === 1 ? 'v' : '2v', cx - 6, cy + 56, col, 1, true);
        });
        return;
      }
      const cx = 148, cy = 92, rad = 52;
      if (this.running) {
        this.t += dt;
        const omega = this.v / this.r * 0.85;
        if (!this.cutDone) {
          this.ang += omega * dt;
          if (this.t >= this.cutAt) {
            this.cutDone = true;
            this.flyX = cx + Math.cos(this.ang) * rad;
            this.flyY = cy + Math.sin(this.ang) * rad;
            const sp = omega * rad;
            this.flyVx = -Math.sin(this.ang) * sp;
            this.flyVy = Math.cos(this.ang) * sp;
            SFX.drop();
          }
        } else {
          this.flyX += this.flyVx * dt;
          this.flyY += this.flyVy * dt;
          this.trail.push([this.flyX, this.flyY]);
        }
        if (this.t >= Math.min(this.cutAt + 1.5, this.dur || Infinity)) finish(this, 300);
      }
      for (let a = 0; a < 72; a++) { const th = a / 72 * Math.PI * 2; R(ctx, '#4c4690', cx + Math.cos(th) * rad, cy + Math.sin(th) * rad, 1, 1); }
      disc(ctx, '#6a63b8', cx, cy, 4);
      if (!this.cutDone) {
        const bx = cx + Math.cos(this.ang) * rad, by = cy + Math.sin(this.ang) * rad;
        line(ctx, '#eef0ff', cx, cy, bx, by);
        arrow(ctx, '#66d4ff', bx, by, bx - Math.cos(this.ang) * 24, by - Math.sin(this.ang) * 24, 4);
        arrow(ctx, '#8fe3c0', bx, by, bx - Math.sin(this.ang) * 24, by + Math.cos(this.ang) * 24, 3);
        disc(ctx, '#8fe3c0', bx, by, 5);
      } else {
        for (const [tx, ty] of this.trail) R(ctx, '#8fe3c088', tx, ty, 2, 2);
        disc(ctx, '#8fe3c0', this.flyX, this.flyY, 5);
      }
    }
  };
}

/* ===================== 物理：サスペンション室（shm） ===================== */
function shmScene() {
  return {
    mode: 'spring', k: 16, m: 4, A: 0.4, l: 1.0, t: 0, running: false, done: null, hist: [],
    set(o) {
      Object.assign(this, { mode: 'spring', k: 16, m: 4, A: 0.4, l: 1.0, t: 0, hist: [] }, o);
      this.running = false;
    },
    play(o) {
      this.set(o);
      return new Promise(res => { this.running = true; this.done = res; });
    },
    read() {
      if (this.mode === 'pend') {
        const T = 2 * Math.PI * Math.sqrt(this.l / G);
        return `<b>条件：単振り子（小角近似，l = ${this.l.toFixed(1)} m）</b><span>0.5 kg と 2.0 kg を比較</span><span>周期 T = ${T.toFixed(2)} s</span><span>t = ${this.t.toFixed(2)} s</span>`;
      }
      const T = 2 * Math.PI * Math.sqrt(this.m / this.k);
      return `<b>条件：ばね振り子（k = ${this.k} N/m, m = ${this.m} kg）</b><span>周期 T = ${T.toFixed(2)} s</span><span>t = ${this.t.toFixed(2)} s</span>`;
    },
    draw(dt) {
      const ctx = this.ctx, now = performance.now() / 1000;
      sky(ctx, now, 0, H);
      if (this.mode === 'pend') {
        const om = Math.sqrt(G / this.l);
        if (this.running) {
          this.t += dt;
          if (this.t >= 4.1) finish(this, 300);
        }
        const th = 0.42 * Math.cos(om * this.t);
        const pends = [[92, '#8fe3c0', 6], [228, '#ff9f43', 10]];
        R(ctx, '#5f6799', 40, 22, 240, 6);
        pends.forEach(([ox, col, rad]) => {
          const len = 94;
          const bx = ox + Math.sin(th) * len, by = 28 + Math.cos(th) * len;
          line(ctx, '#eef0ff', ox, 28, bx, by);
          disc(ctx, '#0a0820', bx, by, rad + 1);
          disc(ctx, col, bx, by, rad);
        });
        ptext(ctx, 't ' + this.t.toFixed(2) + 's', 10, 6, '#ffd166', 2);
        return;
      }
      const om = Math.sqrt(this.k / this.m);
      if (this.running) {
        this.t += dt;
        this.hist.push([this.t, Math.cos(om * this.t)]);
        if (this.t >= 3.4) finish(this, 300);
      }
      // 上：小振幅 A=0.20，下：大振幅 A=0.40（同時に往復！）
      const rows = [[56, 26, '#8fe3c0', 0.2], [118, 52, '#ff9f43', 0.4]];
      const eqX = 118;
      R(ctx, '#5f6799', 24, 28, 6, 114);
      R(ctx, '#5b54a8', eqX, 28, 1, 114);
      rows.forEach(([ry, ampPx, col]) => {
        const bx = eqX + ampPx * Math.cos(om * this.t);
        // ばね（ジグザグ）
        const n = 10, sx = 30;
        for (let i = 0; i < n; i++) {
          const x0 = sx + (bx - 10 - sx) * (i / n);
          const x1 = sx + (bx - 10 - sx) * ((i + 1) / n);
          line(ctx, '#c9c4f0', x0, ry + (i % 2 ? -6 : 6), x1, ry + (i % 2 ? 6 : -6));
        }
        R(ctx, col, bx - 10, ry - 10, 20, 20);
      });
      // x-t グラフ
      const gx = 196, gy = 18, gw = 116, gh = 84, oy = gy + gh / 2;
      R(ctx, '#0a0820e6', gx, gy, gw, gh);
      R(ctx, '#5b54a8', gx, gy, gw, 1); R(ctx, '#5b54a8', gx, gy + gh - 1, gw, 1);
      R(ctx, '#5b54a8', gx, gy, 1, gh); R(ctx, '#5b54a8', gx + gw - 1, gy, 1, gh);
      R(ctx, '#c9c4f055', gx + 4, oy, gw - 8, 1);
      for (let i = 1; i < this.hist.length; i++) {
        const [t0, y0] = this.hist[i - 1], [t1, y1] = this.hist[i];
        line(ctx, '#8fe3c0', gx + 4 + (t0 / 3.4) * (gw - 8), oy - y0 * 14, gx + 4 + (t1 / 3.4) * (gw - 8), oy - y1 * 14);
        line(ctx, '#ff9f43', gx + 4 + (t0 / 3.4) * (gw - 8), oy - y0 * 28, gx + 4 + (t1 / 3.4) * (gw - 8), oy - y1 * 28);
      }
      ptext(ctx, 't ' + this.t.toFixed(2) + 's', 196, 112, '#ffd166', 2);
    }
  };
}

/* ===================== 物理：軌道管制室（grav） ===================== */
function gravScene() {
  return {
    mode: 'circle', rNorm: 1.0, t: 0, ang: 0, running: false, done: null,
    sectors: [], lastSecT: 0, secPts: [],
    set(o) {
      Object.assign(this, { mode: 'circle', rNorm: 1.0, t: 0, ang: 0, sectors: [], lastSecT: 0, secPts: [] }, o);
      this.running = false;
    },
    play(o) {
      this.set(o);
      return new Promise(res => { this.running = true; this.done = res; });
    },
    read() {
      if (this.mode === 'ellipse') {
        return '<b>条件：楕円軌道（ケプラーの第2法則）</b><span>同じ時間に掃く面積が等しい</span>';
      }
      const ratio = 1 / (this.rNorm * this.rNorm);
      return `<b>条件：円軌道（r = ${this.rNorm.toFixed(1)} R）</b><span>重力（万有引力）は地表の ${Math.round(ratio * 100)}%</span><span>t = ${this.t.toFixed(2)} s</span>`;
    },
    draw(dt) {
      const ctx = this.ctx, now = performance.now() / 1000;
      sky(ctx, now, 0, H);
      if (this.mode === 'ellipse') {
        const fx = 192, fy = 90, a = 84, ecc = 0.55, p = a * (1 - ecc * ecc);
        const hArea = 60; // r^2 * dtheta/dt = const（面積速度一定！）
        if (this.running) {
          this.t += dt;
          const sub = 12, sdt = dt / sub;
          for (let i = 0; i < sub; i++) {
            const rr = p / (1 + ecc * Math.cos(this.ang));
            // 画素単位に比例して厳密な面積速度一定
            const rUnit = rr / 35;
            this.ang += (hArea / (rUnit * rUnit)) * sdt * 0.015;
          }
          const rr = p / (1 + ecc * Math.cos(this.ang));
          const sx = fx + rr * Math.cos(this.ang), sy = fy + rr * Math.sin(this.ang);
          this.secPts.push([sx, sy]);
          if (this.t - this.lastSecT >= 0.45) {
            this.sectors.push(this.secPts.slice());
            this.secPts = [[sx, sy]];
            this.lastSecT = this.t;
          }
          if (this.t >= 4.2) finish(this, 300);
        }
        // 塗りつぶし扇形（交互に色分け）
        this.sectors.forEach((pts, idx) => {
          if (pts.length < 2) return;
          ctx.fillStyle = idx % 2 ? '#66d4ff40' : '#ff9f4340';
          ctx.beginPath(); ctx.moveTo(fx, fy);
          pts.forEach(([x, y]) => ctx.lineTo(x, y));
          ctx.closePath(); ctx.fill();
        });
        // 楕円軌道
        for (let i = 0; i < 120; i++) {
          const th = i / 120 * Math.PI * 2, rr = p / (1 + ecc * Math.cos(th));
          R(ctx, '#4c4690', fx + rr * Math.cos(th), fy + rr * Math.sin(th), 1, 1);
        }
        disc(ctx, '#4a7cf0', fx, fy, 12); disc(ctx, '#8fe3c0', fx - 4, fy - 4, 4);
        const rr = p / (1 + ecc * Math.cos(this.ang));
        const sx = fx + rr * Math.cos(this.ang), sy = fy + rr * Math.sin(this.ang);
        arrow(ctx, '#ff7a7a', sx, sy, sx + (fx - sx) * 0.35, sy + (fy - sy) * 0.35, 3);
        disc(ctx, '#eef0ff', sx, sy, 4);
        return;
      }
      const cx = 160, cy = 90, rad = Math.min(72, 42 * this.rNorm);
      if (this.running) {
        this.t += dt;
        // ケプラー第3法則 ω ∝ r^(-3/2)
        this.ang += (1.6 / Math.pow(this.rNorm, 1.5)) * dt;
        if (this.t >= 3.6) finish(this, 300);
      }
      for (let i = 0; i < 90; i++) { const th = i / 90 * Math.PI * 2; R(ctx, '#4c4690', cx + Math.cos(th) * rad, cy + Math.sin(th) * rad, 1, 1); }
      disc(ctx, '#4a7cf0', cx, cy, 24); disc(ctx, '#8fe3c0', cx - 6, cy - 8, 7); disc(ctx, '#8fe3c0', cx + 8, cy + 5, 5);
      const sx = cx + Math.cos(this.ang) * rad, sy = cy + Math.sin(this.ang) * rad;
      const gLen = Math.max(8, 22 / (this.rNorm * this.rNorm));
      arrow(ctx, '#ff7a7a', sx, sy, sx - Math.cos(this.ang) * gLen, sy - Math.sin(this.ang) * gLen, 4);
      arrow(ctx, '#8fe3c0', sx, sy, sx - Math.sin(this.ang) * 20, sy + Math.cos(this.ang) * 20, 3);
      spr(ctx, SPR.capsule, sx - 4, sy - 5);
    }
  };
}
