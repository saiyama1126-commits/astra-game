'use strict';

/* ===================== 波（通信区画）の進行と計算ミッション =====================
   音速 V = 340 m/s．ドップラー効果は f′ = (V − u)/(V − v) × f（音源から観測者へ向かう向きを正）．
   予想 → 実験 → 説明 → 条件を変える，の流れは stages_heat.js の heatIntroFlow を共通で使う． */

/* ===================== 波形モニター室（wform） ===================== */
async function stageWform() {
  const tok = newFlow(), D = STAGE_DATA.wform;
  stageDOM(tag('基礎', '(2)(ｱ)㋐'), '波形モニター室');
  const sc = waveScene(); mount(sc);
  const P1 = { A: 14, lam: 64, v: 40, mark: 150, Am: 0.10, lamM: 0.80, vM: 0.50 };
  sc.set('travel', P1);
  const Rr = rec('wform');
  try {
    await heatIntroFlow(tok, D, Rr, () => sc.play('travel', P1, 6.0), () => sc.set('two', { A: 10, lam: 64, v: 40, Am: 0.10, vM: 0.50 }), () => sc.play('two', { A: 10, lam: 64, v: 40, Am: 0.10, vM: 0.50 }, 6.0), ['予想を記録した．ロープを振るぞ．', '予想を記録した．2本同時に振るぞ．']);
    await talk([['nova', 'ここからは計算ミッションだ．波の基本式 v = fλ を使う．']]); guard(tok);
    await mission(tok, 'wform', {
      id: 'wf1', unit: 'Hz',
      setup: () => sc.set('gen', { vM: 4.0, f: null, lamT: 0.5 }),
      brief: [['nova', '信号発生器で，ロープに波長 0.50 m の波を送りたい．このロープを伝わる波の速さは 4.0 m/s だ．'], ['sora', 'v = fλ だから，f = 4.0 × 0.50 = 2.0 Hz だね！'], ['nova', '式を f について正しく変形できているか，確かめよう．']],
      q: '振動数を何 Hz に設定すればよい？（v = 4.0 m/s，λ = 0.50 m）',
      check: v => {
        const ok = Math.abs(v - 8.0) <= 0.1;
        const msg = ok ? 'ミッション成功！ ぴったり 0.50 m の波長の信号を送れた．' : v > 0 ? `波長は ${(4.0 / v).toFixed(2)} m になった．目標は 0.50 m だ．` : 'その振動数では波を送れない．';
        return { ok, msg, run: v > 0 ? () => sc.play('gen', { vM: 4.0, f: v, lamT: 0.5 }, 3.0) : null };
      },
      diag: [
        { v: 2.0, calc: 'inverse', sora: true, msg: '2.0 は v × λ だ．v = fλ を f について解くと f = v ÷ λ になる．' },
        { v: 0.125, calc: 'inverse', msg: '0.125 は λ ÷ v だ．f = v ÷ λ だよ．' }
      ],
      hints: ['波の基本式 v = fλ．', 'f = v ÷ λ = 4.0 ÷ 0.50．'],
      solution: 'v = fλ より f = v ÷ λ = 4.0 ÷ 0.50 = 8.0 Hz．'
    });
    await mission(tok, 'wform', {
      id: 'wf2', unit: 'm/s',
      setup: () => sc.set('arrive', { lamM: 2.0, T: 0.4, dist: 10, vU: null }),
      brief: [['nova', '次は受信機への到着予報だ．周期 0.40 s，波長 2.0 m の波が，10 m 先の受信機へ向かう．'], ['nova', '波の速さを求めて，予報システムに入力しよう．黄色の印が，入力した速さで進む予報だ．']],
      q: '波の速さは何 m/s？（周期 T = 0.40 s，波長 λ = 2.0 m）',
      check: v => {
        const ok = Math.abs(v - 5.0) <= 0.1;
        return { ok, msg: ok ? 'ミッション成功！ 予報どおり，2.0 秒後に波が受信機へ届いた．' : '予報の印と，実際の波の先頭がずれてしまった．', run: () => sc.play('arrive', { lamM: 2.0, T: 0.4, dist: 10, vU: v }, 2.6) };
      },
      diag: [
        { v: 0.8, calc: 'inverse', msg: '0.8 は λ × T だ．1周期で1波長進むので，v = λ ÷ T だよ．' },
        { v: 0.2, calc: 'inverse', msg: '0.2 は T ÷ λ だ．v = λ ÷ T だよ．' },
        { v: 2.5, calc: 'other', msg: '2.5 は振動数 f = 1 ÷ T の値だ．さらに λ をかけよう．' }
      ],
      hints: ['振動数は f = 1 ÷ T．', 'v = fλ = λ ÷ T．'],
      solution: 'f = 1 ÷ 0.40 = 2.5 Hz．v = fλ = 2.5 × 2.0 = 5.0 m/s．'
    });
    await mission(tok, 'wform', {
      id: 'wf3', unit: 'm',
      setup: () => sc.set('stand', { L: 1.2, n: 3, lamU: null }),
      brief: [['nova', '最後は定常波だ．長さ 1.2 m のロープの両端を固定して，腹が3つの定常波を作りたい．'], ['nova', '両端は必ず節になる．となりの節と節の間は，半波長だ．']],
      q: '必要な波長は何 m？（長さ 1.2 m，両端固定，腹が3つ）',
      check: v => {
        const ok = Math.abs(v - 0.8) <= 0.01;
        return { ok, msg: ok ? 'ミッション成功！ 腹が3つのきれいな定常波ができた．' : '両端が節にならないか，腹が3つの定常波にならなかった．', run: v > 0 ? () => sc.play('stand', { L: 1.2, n: 3, lamU: v }, 3.0) : null };
      },
      diag: [
        { v: 0.4, calc: 'other', msg: '0.4 m は半波長（節と節の間）だ．波長はその2倍だよ．' },
        { v: 2.4, calc: 'other', msg: '2.4 m はロープの長さの2倍だ．腹が3つなら，ロープの長さに半波長が3つ入る．' },
        { v: 3.6, calc: 'other', msg: '半波長が3つ入るので，1.2 = 3 × (λ ÷ 2) だ．' }
      ],
      hints: ['両端固定の定常波では，ロープの長さに半波長がちょうど整数個入る．', '腹が3つなら 1.2 = 3 × (λ ÷ 2)．'],
      solution: '1.2 = 3 × (λ ÷ 2) より λ = 2 × 1.2 ÷ 3 = 0.80 m．'
    });
    Rr.cleared = true; Rr.at = today(); save();
    await talk(D.outro); guard(tok);
    clearPanel('波形モニター室 修了', [`予想（媒質の動き）：${Rr.predict ? '○' : '×'}　予想（振幅と速さ）：${Rr.twist ? '○' : '×'}　理由の説明：${Rr.explain ? '○' : '×'}`, mText('wform')]);
  } catch (err) { if (err !== ABORT) console.error(err); }
}

/* ===================== 音響調整室（sound） ===================== */
async function stageSound() {
  const tok = newFlow(), D = STAGE_DATA.sound;
  stageDOM(tag('基礎', '(2)(ｱ)㋑'), '音響調整室');
  const sc = soundScene(); mount(sc);
  sc.set('race', {});
  const Rr = rec('sound');
  try {
    await heatIntroFlow(tok, D, Rr, () => sc.play('race', {}, 3.0), () => sc.set('pipe', {}), () => sc.play('pipe', {}, 3.9), ['予想を記録した．2つの音を同時に出すぞ（スロー再生）．', '予想を記録した．閉管で共鳴する振動を順に見せる．']);
    await talk([['nova', 'ここからは計算ミッションだ．音速は 340 m/s，開口端補正は考えない．']]); guard(tok);
    await mission(tok, 'sound', {
      id: 'so1', unit: 'Hz',
      setup: () => sc.set('string', { L: 0.5, v: 200, fU: null }),
      brief: [['nova', '船内放送のスピーカーに使う弦を調整する．長さ 0.50 m の弦の両端を固定し，弦を伝わる波の速さは 200 m/s だ．'], ['sora', '基本振動なら，波長は弦の長さと同じ 0.50 m だから，f = 200 ÷ 0.50 = 400 Hz だね！'], ['nova', '基本振動では，弦の長さに半波長が1つ入る．']],
      q: '基本振動数は何 Hz？（長さ 0.50 m，両端固定，波の速さ 200 m/s）',
      check: v => {
        const ok = Math.abs(v - 200) <= 2;
        return { ok, msg: ok ? 'ミッション成功！ チューナーの表示がぴったり合った．' : 'チューナーの設定が，弦の基本振動数と合わなかった．', run: () => sc.play('string', { L: 0.5, v: 200, fU: v }, 2.6) };
      },
      diag: [
        { v: 400, calc: 'pipe_end', sora: true, msg: '基本振動の波長は，弦の長さの2倍（1.0 m）だ．λ = 2L を使おう．' },
        { v: 100, calc: 'pipe_end', msg: '100 Hz は λ = 4L として計算した値だ．両端固定の弦では λ = 2L だよ．' }
      ],
      hints: ['両端固定の弦の基本振動では，λ = 2L．', 'f = v ÷ λ = 200 ÷ 1.0．'],
      solution: 'λ = 2 × 0.50 = 1.0 m．f = v ÷ λ = 200 ÷ 1.0 = 200 Hz．'
    });
    await mission(tok, 'sound', {
      id: 'so2', unit: 'm',
      setup: () => sc.set('tube', { f: 425, LU: null }),
      brief: [['nova', '次は警報音用の閉管だ．振動数 425 Hz の音で，閉管の基本振動を共鳴させたい．'], ['nova', '音速は 340 m/s とし，開口端補正は考えない．']],
      q: '管の長さを何 m にすればよい？（425 Hz，閉管の基本振動，音速 340 m/s）',
      check: v => {
        const ok = Math.abs(v - 0.2) <= 0.005;
        return { ok, msg: ok ? 'ミッション成功！ 管が基本振動で大きく共鳴した．' : '基本振動での共鳴にはならなかった．', run: v > 0 ? () => sc.play('tube', { f: 425, LU: v }, 2.6) : null };
      },
      diag: [
        { v: 0.4, calc: 'pipe_end', msg: '0.40 m は半波長だ．閉管の基本振動では，管の長さは 1/4 波長になる．' },
        { v: 0.8, calc: 'other', msg: '0.80 m は波長そのものだ．閉管の基本振動では 1/4 波長だよ．' },
        { v: 0.6, calc: 'other', msg: '0.60 m でも共鳴するが，それは基本振動の3倍の振動だ．基本振動は 1/4 波長だよ．' },
        { v: 1.25, calc: 'inverse', msg: '1.25 は 425 ÷ 340 だ．波長は λ = V ÷ f だよ．' }
      ],
      hints: ['まず波長 λ = V ÷ f を求めよう．', '閉管の基本振動では，管の長さ L = λ ÷ 4．'],
      solution: 'λ = 340 ÷ 425 = 0.80 m．L = λ ÷ 4 = 0.20 m．'
    });
    await mission(tok, 'sound', {
      id: 'so3', unit: 'Hz',
      setup: () => sc.set('beat', { beat: 4, fU: null }),
      brief: [['nova', '最後はうなりだ．440 Hz のおんさAと，少し振動数のずれたおんさBを同時に鳴らすと，1秒間に4回のうなりが聞こえた．'], ['nova', 'おんさBのほうが高い音であることはわかっている．上のグラフが実際のうなり，下のグラフが入力した振動数から予想したうなりだ．']],
      q: 'おんさBの振動数は何 Hz？（A は 440 Hz，うなり 毎秒 4 回，B のほうが高い）',
      check: v => {
        const ok = Math.abs(v - 444) <= 0.5;
        return { ok, msg: ok ? 'ミッション成功！ うなりの回数がぴったり一致した．' : '入力した振動数だと，うなりの回数や音の高さが合わない．上と下のグラフを見比べよう．', run: () => sc.play('beat', { beat: 4, fU: v }, 2.4) };
      },
      diag: [
        { v: 436, calc: 'sign', msg: '436 Hz でも毎秒4回のうなりになるが，B のほうが高い音だ．' },
        { v: 4, calc: 'other', msg: '4 はうなりの回数だ．うなりの回数 = |f_A − f_B| から f_B を求めよう．' },
        { v: 880, calc: 'other', msg: '振動数を足すのではない．うなりの回数は2つの振動数の差になる．' }
      ],
      hints: ['1秒間のうなりの回数は，2つの振動数の差 |f_A − f_B| に等しい．'],
      solution: '|440 − f_B| = 4 で，B のほうが高いので f_B = 440 + 4 = 444 Hz．'
    });
    Rr.cleared = true; Rr.at = today(); save();
    await talk(D.outro); guard(tok);
    clearPanel('音響調整室 修了', [`予想（音の速さ）：${Rr.predict ? '○' : '×'}　予想（閉管の共鳴）：${Rr.twist ? '○' : '×'}　理由の説明：${Rr.explain ? '○' : '×'}`, mText('sound')]);
  } catch (err) { if (err !== ABORT) console.error(err); }
}

/* ===================== 干渉観測室（ripple） ===================== */
async function stageRipple() {
  const tok = newFlow(), D = STAGE_DATA.ripple;
  stageDOM(tag('物理', '(2)(ｱ)'), '干渉観測室');
  const sc = rippleScene(); mount(sc);
  const TWO = { s1: [140, 100], s2: [180, 100], lamPx: 20, P: [195, 42], r1: 4, r2: 3 };
  sc.set('two', TWO);
  const Rr = rec('ripple');
  try {
    await heatIntroFlow(tok, D, Rr, () => sc.play('two', TWO, 4.0), () => sc.set('slit', { lamPx: 20, w: 16 }), () => sc.play('slit', { lamPx: 20, w: 16 }, 4.0), ['予想を記録した．波源を振動させるぞ．', '予想を記録した．平面波を送るぞ．']);
    await talk([['nova', 'ここからは計算ミッションだ．2つの波源は同じ振動数・同じ位相で振動している．']]); guard(tok);
    await mission(tok, 'ripple', {
      id: 'ri1', unit: 'cm',
      setup: () => sc.set('line', { D: 10, lam: 2.0, kind: 'pos', xU: null }),
      brief: [['nova', '2つのアンテナ S₁，S₂ の間隔は 10 cm，波長は 2.0 cm だ．線分 S₁S₂ の真ん中は，経路差 0 なので強め合う．'], ['nova', '真ん中の次に強め合う点のうち，S₁ に近いほうに受信機を置きたい．'], ['sora', '1 波長ごとに強め合うから，真ん中から 2.0 cm ずらして 3.0 cm の位置だね！']],
      q: '受信機を S₁ から何 cm の位置に置けばよい？（間隔 10 cm，波長 2.0 cm）',
      check: v => {
        const ok = Math.abs(v - 4.0) <= 0.1;
        return { ok, msg: ok ? 'ミッション成功！ 受信機の位置で波が強め合った．' : '受信機の位置は，真ん中の次に強め合う点ではなかった．', run: () => sc.play('line', { D: 10, lam: 2.0, kind: 'pos', xU: v }, 2.6) };
      },
      diag: [
        { v: 3.0, calc: 'pd_half', sora: true, msg: '線分上では，S₁ に 1 cm 近づくと S₂ からは 1 cm 遠ざかり，経路差は 2 cm 変わる．強め合う点の間隔は半波長（1.0 cm）だ．' },
        { v: 6.0, calc: 'other', msg: '6.0 cm も強め合う点だが，S₂ に近いほうだ．S₁ に近いほうを答えよう．' }
      ],
      hints: ['S₁ から x cm の点の経路差は |x − (10 − x)| = |2x − 10|．', '真ん中の次に強め合うのは，経路差が 1 波長（2.0 cm）のとき．'],
      solution: '|2x − 10| = 2.0 で，S₁ に近いほうなので 10 − 2x = 2.0．x = 4.0 cm．'
    });
    await mission(tok, 'ripple', {
      id: 'ri2', unit: '',
      setup: () => sc.set('refr', { v1: 0.20, v2: 0.10, sU: null }),
      brief: [['nova', '次は屈折だ．水面波が，深い所（速さ 0.20 m/s）から浅い所（速さ 0.10 m/s）へ，入射角 30° で進む．'], ['nova', '屈折角の sin を求めよう．正しい値を入れると，境界で波面がなめらかにつながる．']],
      q: '屈折角の sin の値は？（v₁ = 0.20 m/s，v₂ = 0.10 m/s，入射角 30°）',
      check: v => {
        const ok = Math.abs(v - 0.25) <= 0.01;
        return { ok, msg: ok ? 'ミッション成功！ 境界で波面がなめらかにつながった．' : '境界で波面がずれてしまった．屈折の法則を見直そう．', run: () => sc.play('refr', { v1: 0.20, v2: 0.10, sU: v }, 3.0) };
      },
      diag: [
        { v: 1.0, calc: 'inverse', msg: '速さの比が逆になっていないかな．sin θ₁ ÷ sin θ₂ = v₁ ÷ v₂ だ．' },
        { v: 0.5, calc: 'other', msg: '0.5 は入射角 30° の sin そのものだ．速さが変わると，進む向きも変わる．' }
      ],
      hints: ['屈折の法則：sin θ₁ ÷ sin θ₂ = v₁ ÷ v₂．', 'sin θ₂ = sin 30° × (0.10 ÷ 0.20)．'],
      solution: 'sin θ₂ = sin 30° × v₂ ÷ v₁ = 0.50 × 0.10 ÷ 0.20 = 0.25．'
    });
    await mission(tok, 'ripple', {
      id: 'ri3', unit: '個',
      setup: () => sc.set('line', { D: 6, lam: 2.0, kind: 'count', cntU: null }),
      brief: [['nova', '最後は受信機の数だ．間隔 6.0 cm の2つの波源から，波長 2.0 cm の波が出ている．'], ['nova', '線分 S₁S₂ 上（両端の波源は除く）に，強め合う点はいくつあるか．その数だけ受信機を用意しよう．']],
      q: '線分 S₁S₂ 上（両端を除く）に強め合う点はいくつ？（間隔 6.0 cm，波長 2.0 cm）',
      check: v => {
        const ok = Math.abs(v - 5) < 0.01;
        return { ok, msg: ok ? 'ミッション成功！ 用意した受信機の数がぴったりだった．' : `強め合う点の数と，用意した ${v} 個が合わなかった．`, run: () => sc.play('line', { D: 6, lam: 2.0, kind: 'count', cntU: v }, 2.6) };
      },
      diag: [
        { v: 3, calc: 'pd_half', msg: '強め合う点の間隔は，波長ではなく半波長（1.0 cm）だ．' },
        { v: 2, calc: 'pd_half', msg: '強め合う点の間隔は半波長（1.0 cm）だ．真ん中も強め合う点に入る．' },
        { v: 7, calc: 'other', msg: '両端の波源は除いて数えよう．' }
      ],
      hints: ['経路差 |2x − 6| が 0，2.0，4.0 cm になる点を探そう（6.0 cm は両端）．', '強め合う点は，真ん中から半波長（1.0 cm）ごとに並ぶ．'],
      solution: '|2x − 6| = 0，2.0，4.0 より x = 1.0，2.0，3.0，4.0，5.0 cm．全部で 5 個．'
    });
    Rr.cleared = true; Rr.at = today(); save();
    await talk(D.outro); guard(tok);
    clearPanel('干渉観測室 修了', [`予想（干渉）：${Rr.predict ? '○' : '×'}　予想（回折）：${Rr.twist ? '○' : '×'}　理由の説明：${Rr.explain ? '○' : '×'}`, mText('ripple')]);
  } catch (err) { if (err !== ABORT) console.error(err); }
}

/* ===================== ドップラー管制室（doppler） ===================== */
async function stageDoppler() {
  const tok = newFlow(), D = STAGE_DATA.doppler;
  stageDOM(tag('物理', '(2)(ｲ)㋑'), 'ドップラー管制室');
  const sc = dopplerScene(); mount(sc);
  sc.set('src', { f: 680, vs: null });
  const Rr = rec('doppler');
  try {
    await heatIntroFlow(tok, D, Rr, () => sc.play('src', { f: 680, vs: 68 }, 4.0), () => sc.set('obs', { f: 680, u: -34, hide: true }), () => sc.play('obs', { f: 680, u: -34 }, 4.0), ['予想を記録した．探査機を発進させるぞ（スロー再生）．', '予想を記録した．ソラが音源に近づくぞ．']);
    await talk([['nova', 'ここからは計算ミッションだ．V = 340 m/s，f′ = (V − u)/(V − v) × f（u：観測者，v：音源の速度．音源から観測者へ向かう向きを正）を使う．']]); guard(tok);
    await mission(tok, 'doppler', {
      id: 'dp1', unit: 'Hz',
      setup: () => sc.set('src', { f: 500, vs: null }),
      brief: [['nova', '振動数 500 Hz のサイレンを鳴らす探査機が，40 m/s で，静止した観測者に近づく．'], ['sora', '近づくんだから，(340 + 40) ÷ 340 × 500 かな？'], ['nova', 'それは観測者が動くときの形だ．動いているのはどちらか，確かめよう．']],
      q: '観測者が聞く振動数は何 Hz？（音源 500 Hz，音源が 40 m/s で近づく，V = 340 m/s）',
      check: v => {
        const ok = Math.abs(v - 340 / 300 * 500) <= 2;
        return { ok, msg: ok ? 'ミッション成功！ 受信周波数計の値とぴったり一致した．' : '受信周波数計の値と合わなかった．', run: () => sc.play('src', { f: 500, vs: 40 }, 3.0) };
      },
      diag: [
        { v: 558.8, calc: 'source_observer_swap', sora: true, msg: '動いているのは音源なので，分母を変える．f′ = V ÷ (V − v) × f だ．' },
        { v: 447.4, calc: 'sign', msg: '近づく音源は高く聞こえる．音源の速度は v = +40 m/s なので，分母は V − v（340 − 40）だ．' }
      ],
      hints: ['音源が観測者へ近づくとき，v は正．f′ = V ÷ (V − v) × f．', 'f′ = 340 ÷ (340 − 40) × 500．'],
      solution: 'f′ = 340 ÷ (340 − 40) × 500 = 340 ÷ 300 × 500 ≒ 567 Hz．'
    });
    await mission(tok, 'doppler', {
      id: 'dp2', unit: 'Hz',
      setup: () => sc.set('obs', { f: 600, u: 34, hide: true }),
      brief: [['nova', '次は，静止した 600 Hz の音源から，観測者が 34 m/s で遠ざかる．'], ['nova', '音源から観測者へ向かう向きを正とすると，遠ざかる観測者の速度は u = +34 m/s だ．']],
      q: '観測者に聞こえる振動数は何 Hz？（音源 600 Hz で静止，観測者が 34 m/s で遠ざかる）',
      check: v => {
        const ok = Math.abs(v - 540) <= 2;
        return { ok, msg: ok ? 'ミッション成功！ 遠ざかると低く聞こえることを確かめた．' : '聞こえた振動数と合わなかった．', run: () => sc.play('obs', { f: 600, u: 34 }, 3.0) };
      },
      diag: [
        { v: 660, calc: 'sign', msg: '遠ざかるので，1秒間に出会う波面の数は減る．f′ = (V − u) ÷ V × f で u = +34 だ．' },
        { v: 545.5, calc: 'source_observer_swap', msg: '動いているのは観測者なので，分子を変える．' }
      ],
      hints: ['観測者が動くときは分子が変わる．f′ = (V − u) ÷ V × f．', 'f′ = (340 − 34) ÷ 340 × 600．'],
      solution: 'f′ = (340 − 34) ÷ 340 × 600 = 306 ÷ 340 × 600 = 540 Hz．'
    });
    await mission(tok, 'doppler', {
      id: 'dp3', unit: 'm/s',
      setup: () => sc.set('src', { f: 1000, vs: null, fObs: 1250 }),
      brief: [['nova', '最後は速度の計測だ．1000 Hz の信号音を出す探査機が，まっすぐ近づいてくる．観測された振動数は 1250 Hz だった．'], ['nova', '探査機の速さを求めよう．入力した速さで音源を動かして，観測値と一致すれば成功だ．']],
      q: '探査機の速さは何 m/s？（音源 1000 Hz，観測 1250 Hz，V = 340 m/s）',
      check: v => {
        if (v >= 340) return { ok: false, msg: '音速以上の速さは，この式では扱えない．' };
        const fp = 340 / (340 - v) * 1000, ok = Math.abs(v - 68) <= 0.7;
        return { ok, msg: ok ? 'ミッション成功！ 計算した速さで，観測値 1250 Hz を再現できた．' : `その速さだと，前方では ${fp.toFixed(0)} Hz に聞こえる．観測値 1250 Hz と合わない．`, run: () => sc.play('src', { f: 1000, vs: v, fObs: 1250 }, 3.0) };
      },
      diag: [
        { v: 85, calc: 'source_observer_swap', msg: '85 m/s は，観測者が動くとして計算した値だ．動いているのは音源（探査機）なので，分母を使う．' },
        { v: 250, calc: 'other', msg: '振動数の差を，そのまま速さにしてはいけない．f′ = V ÷ (V − v) × f を v について解こう．' }
      ],
      hints: ['1250 = 340 ÷ (340 − v) × 1000．', '340 − v = 340 × 1000 ÷ 1250 = 272．'],
      solution: '1250 = 340 ÷ (340 − v) × 1000 より 340 − v = 272．v = 68 m/s．'
    });
    Rr.cleared = true; Rr.at = today(); save();
    await talk(D.outro); guard(tok);
    clearPanel('ドップラー管制室 修了', [`予想（音源が動く）：${Rr.predict ? '○' : '×'}　予想（観測者が動く）：${Rr.twist ? '○' : '×'}　理由の説明：${Rr.explain ? '○' : '×'}`, mText('doppler')]);
  } catch (err) { if (err !== ABORT) console.error(err); }
}

/* ===================== 光ファイバー室（fiber） ===================== */
async function stageFiber() {
  const tok = newFlow(), D = STAGE_DATA.fiber;
  stageDOM(tag('物理', '(2)(ｳ)㋐'), '光ファイバー室');
  const sc = opticsScene(); mount(sc);
  const P1 = { n1: 1.0, n2: 1.33, th1: Math.PI / 4 };
  sc.set('refr', P1);
  const Rr = rec('fiber');
  try {
    await heatIntroFlow(tok, D, Rr, () => sc.play('refr', P1, 3.0), () => sc.set('tir', { n1: 1.33, n2: 1.0 }), () => sc.play('tir', { n1: 1.33, n2: 1.0 }, 3.6), ['予想を記録した．光を入れるぞ．', '予想を記録した．入射角を大きくしていくぞ．']);
    await talk([['nova', 'ここからは計算ミッションだ．屈折の法則 n₁ sin θ₁ = n₂ sin θ₂ を使う．']]); guard(tok);
    await mission(tok, 'fiber', {
      id: 'fb1', unit: '',
      setup: () => sc.set('refr', { n1: 1.0, n2: 1.5, th1: Math.PI / 6, sU: null }),
      brief: [['nova', '空気（屈折率 1.0）からガラス（屈折率 1.5）へ，入射角 30° で光を入れる．'], ['nova', '屈折角の sin の値を求めて，受光器の向きを設定しよう．黄色の点線が，設定した向きだ．']],
      q: '屈折角の sin の値は？（n₁ = 1.0，n₂ = 1.5，入射角 30°）',
      check: v => {
        const ok = Math.abs(v - 1 / 3) <= 0.01;
        return { ok, msg: ok ? 'ミッション成功！ 受光器の向きが，屈折光とぴったり重なった．' : '受光器の向き（点線）と屈折光がずれてしまった．', run: () => sc.play('refr', { n1: 1.0, n2: 1.5, th1: Math.PI / 6, sU: v }, 3.0) };
      },
      diag: [
        { v: 0.75, calc: 'inverse', msg: '屈折率の比が逆になっていないかな．n₁ sin θ₁ = n₂ sin θ₂ だ．' },
        { v: 0.5, calc: 'other', msg: '0.5 は入射角の sin だ．ガラスに入ると角度は変わる．' }
      ],
      hints: ['屈折の法則 n₁ sin θ₁ = n₂ sin θ₂．', '1.0 × 0.50 = 1.5 × sin θ₂．'],
      solution: '1.0 × sin 30° = 1.5 × sin θ₂ より sin θ₂ = 0.50 ÷ 1.5 ≒ 0.33．'
    });
    await mission(tok, 'fiber', {
      id: 'fb2', unit: '',
      setup: () => sc.set('fiber', { n1: 1.5, n2: 1.2, sU: null }),
      brief: [['nova', '次は光ファイバーの設計だ．コアの屈折率は 1.5，クラッドの屈折率は 1.2 だ．'], ['sora', '臨界角だから，sin θc = 1 ÷ 1.5 かな？'], ['nova', 'それは外側が空気のときの式だ．外側がクラッドのときを考えよう．']],
      q: 'コアとクラッドの境界での臨界角の sin の値は？（コア 1.5，クラッド 1.2）',
      check: v => {
        if (v >= 1) return { ok: false, msg: 'sin の値は 1 をこえない．この値では設計が成り立たない．' };
        const ok = Math.abs(v - 0.8) <= 0.01;
        return { ok, msg: ok ? 'ミッション成功！ 光が全反射をくり返して，ファイバーの先まで届いた．' : '設計した角度では，光がクラッドへもれてしまうか，臨界角と合わない．', run: () => sc.play('fiber', { n1: 1.5, n2: 1.2, sU: v }, 3.0) };
      },
      diag: [
        { v: 0.667, calc: 'other', sora: true, msg: '1 ÷ 1.5 は外側が空気（屈折率 1.0）のときだ．n₁ sin θc = n₂ sin 90° で，n₂ = 1.2 を使おう．' },
        { v: 1.25, calc: 'inverse', msg: 'sin の値は 1 より大きくならない．比が逆になっていないかな．' }
      ],
      hints: ['臨界角では屈折角が 90° になる．n₁ sin θc = n₂ sin 90°．', 'sin θc = n₂ ÷ n₁ = 1.2 ÷ 1.5．'],
      solution: 'n₁ sin θc = n₂ より sin θc = 1.2 ÷ 1.5 = 0.80．'
    });
    await mission(tok, 'fiber', {
      id: 'fb3', unit: '×10⁸ m/s',
      setup: () => sc.set('speed', { n: 1.5, vU: null }),
      brief: [['nova', '最後は通信の遅れの計算だ．真空中の光の速さは 3.0 × 10⁸ m/s だ．'], ['nova', '屈折率 1.5 のガラスファイバーの中を進む光の速さを求めよう．黄色の印が，入力した速さで進む．']],
      q: 'ガラス中の光の速さは何 × 10⁸ m/s？（真空 3.0 × 10⁸ m/s，屈折率 1.5）',
      check: v => {
        const ok = Math.abs(v - 2.0) <= 0.05;
        return { ok, msg: ok ? 'ミッション成功！ 予想した速さの印が，光の先頭とそろって進んだ．' : '予想の印と，ガラス中の光の先頭がずれてしまった．', run: () => sc.play('speed', { n: 1.5, vU: v }, 2.8) };
      },
      diag: [{ v: 4.5, calc: 'inverse', msg: '屈折率をかけていないかな．物質中では光は遅くなる．v = c ÷ n だ．' }],
      hints: ['屈折率 n の物質中の光の速さは v = c ÷ n．'],
      solution: 'v = c ÷ n = 3.0 × 10⁸ ÷ 1.5 = 2.0 × 10⁸ m/s．入力する値は 2.0．'
    });
    Rr.cleared = true; Rr.at = today(); save();
    await talk(D.outro); guard(tok);
    clearPanel('光ファイバー室 修了', [`予想（屈折）：${Rr.predict ? '○' : '×'}　予想（全反射）：${Rr.twist ? '○' : '×'}　理由の説明：${Rr.explain ? '○' : '×'}`, mText('fiber')]);
  } catch (err) { if (err !== ABORT) console.error(err); }
}

/* ===================== 干渉計室（young） ===================== */
async function stageYoung() {
  const tok = newFlow(), D = STAGE_DATA.young;
  stageDOM(tag('物理', '(2)(ｳ)㋑'), '干渉計室');
  const sc = youngScene(); mount(sc);
  sc.set('double', { lam: 600, d: 0.30, L: 1.0 });
  const Rr = rec('young');
  try {
    await heatIntroFlow(tok, D, Rr,
      async () => { await sc.play('double', { lam: 600, d: 0.30, L: 1.0 }, 2.0); await sc.play('double', { lam: 600, d: 0.15, L: 1.0 }, 2.6); },
      () => sc.set('double', { lam: 650, d: 0.30, L: 1.0 }),
      async () => { await sc.play('double', { lam: 650, d: 0.30, L: 1.0 }, 2.0); await sc.play('double', { lam: 450, d: 0.30, L: 1.0 }, 2.6); },
      ['予想を記録した．まず d = 0.30 mm，次に d = 0.15 mm で光を通すぞ．', '予想を記録した．まず赤，次に青の光を通すぞ．']);
    await talk([['nova', 'ここからは計算ミッションだ．1 nm = 10⁻⁹ m，1 mm = 10⁻³ m だ．']]); guard(tok);
    await mission(tok, 'young', {
      id: 'yg1', unit: 'nm', note: 'mm や nm は m に直して計算しよう．',
      setup: () => sc.set('double', { lam: 600, d: 0.5, L: 1.0, hideLam: true, meas: 1.2 }),
      brief: [['nova', 'スリット間隔 0.50 mm，スクリーンまでの距離 1.0 m の装置で，明線の間隔が 1.2 mm だった．'], ['nova', 'このレーザーの波長を求めて，波長計に入力しよう．入力した波長でしま模様を再現する．']],
      q: 'レーザーの波長は何 nm？（d = 0.50 mm，L = 1.0 m，Δx = 1.2 mm）',
      check: v => {
        const ok = Math.abs(v - 600) <= 6;
        return { ok, msg: ok ? 'ミッション成功！ 入力した波長で，測定したしまの間隔が再現できた．' : '入力した波長だと，明線の間隔が測定値 1.2 mm と合わない．', run: () => sc.play('double', { lam: Math.max(100, Math.min(3000, v)), d: 0.5, L: 1.0, meas: 1.2 }, 2.6) };
      },
      diag: [
        { v: 6000, calc: 'exp', msg: '10 の累乗の計算を見直そう．0.50 × 10⁻³ × 1.2 × 10⁻³ ÷ 1.0 = 6.0 × 10⁻⁷ m = 600 nm だ．' },
        { v: 60, calc: 'exp', msg: '10 の累乗の計算を見直そう．6.0 × 10⁻⁷ m は 600 nm だ．' },
        { v: 2.4, calc: 'inverse', msg: '式の変形を見直そう．Δx = λL/d より λ = dΔx/L だ．' }
      ],
      hints: ['明線の間隔 Δx = λL/d を λ について解くと λ = dΔx/L．', 'λ = 0.50 × 10⁻³ × 1.2 × 10⁻³ ÷ 1.0 を計算し，nm に直そう．'],
      solution: 'λ = dΔx ÷ L = (0.50 × 10⁻³) × (1.2 × 10⁻³) ÷ 1.0 = 6.0 × 10⁻⁷ m = 600 nm．'
    });
    await mission(tok, 'young', {
      id: 'yg2', unit: '',
      setup: () => sc.set('grating', { dg: 2.0e-6, lam: 500, sU: null }),
      brief: [['nova', '次は回折格子だ．1 mm あたり 500 本の線が引かれた回折格子（格子定数 d = 2.0 × 10⁻⁶ m）に，波長 500 nm の光を当てる．'], ['nova', '1次の回折光の向きの sin θ を求めて，受光器（黄色の印）を設定しよう．']],
      q: '1次の回折光の sin θ の値は？（d = 2.0 × 10⁻⁶ m，λ = 500 nm）',
      check: v => {
        const ok = Math.abs(v - 0.25) <= 0.01;
        return { ok, msg: ok ? 'ミッション成功！ 受光器が1次の回折光をとらえた．' : '受光器（黄色の印）が，1次の回折光からずれてしまった．', run: () => sc.play('grating', { dg: 2.0e-6, lam: 500, sU: v }, 2.6) };
      },
      diag: [
        { v: 4, calc: 'inverse', msg: 'sin の値は 1 をこえない．d sin θ = mλ より sin θ = λ ÷ d だ．' },
        { v: 0.5, calc: 'other', msg: '0.5 は2次（m = 2）の値だ．1次は m = 1 だよ．' },
        { v: 250, calc: 'exp', msg: '単位をそろえよう．500 nm = 5.0 × 10⁻⁷ m だ．' }
      ],
      hints: ['回折格子で強め合う条件 d sin θ = mλ．', 'sin θ = 5.0 × 10⁻⁷ ÷ (2.0 × 10⁻⁶)．'],
      solution: 'd sin θ = λ より sin θ = 5.0 × 10⁻⁷ ÷ (2.0 × 10⁻⁶) = 0.25．'
    });
    await mission(tok, 'young', {
      id: 'yg3', unit: 'nm',
      setup: () => sc.set('film', { n: 1.5, lam: 600, dU: null }),
      brief: [['nova', '最後は窓のコーティング（薄膜）だ．屈折率 1.5 の薄膜（両側は空気）を，波長 600 nm の光で真上から見たとき，反射光が強め合うようにしたい．'], ['nova', '膜の上面での反射では位相が反転し，下面での反射では反転しない．']],
      q: '反射光が強め合う最小の膜の厚さは何 nm？（n = 1.5，λ = 600 nm）',
      check: v => {
        const ok = Math.abs(v - 100) <= 2;
        return { ok, msg: ok ? 'ミッション成功！ 反射光がいちばん明るくなった．' : '反射光が最も明るくなる厚さではなかった．', run: () => sc.play('film', { n: 1.5, lam: 600, dU: v }, 2.4) };
      },
      diag: [
        { v: 200, calc: 'phase_flip', msg: '200 nm は位相の反転を考えないときの値だ．上面で反転するので，2nd = (m + ½)λ になる．' },
        { v: 150, calc: 'other', msg: '膜の中では波長が 1/n になる．屈折率 1.5 も使おう．' },
        { v: 300, calc: 'other', msg: '光は膜の中を往復する．行きと帰りで 2d 進むことを考えよう．' }
      ],
      hints: ['2つの反射光の経路差は 2nd．上面だけ位相が反転するので，強め合う条件は 2nd = (m + ½)λ．', '最小なので m = 0：2 × 1.5 × d = 300．'],
      solution: '2nd = (0 + ½)λ より 2 × 1.5 × d = 300．d = 100 nm．'
    });
    Rr.cleared = true; Rr.at = today(); save();
    await talk(D.outro); guard(tok);
    clearPanel('干渉計室 修了', [`予想（スリット間隔）：${Rr.predict ? '○' : '×'}　予想（光の色）：${Rr.twist ? '○' : '×'}　理由の説明：${Rr.explain ? '○' : '×'}`, mText('young')]);
  } catch (err) { if (err !== ABORT) console.error(err); }
}
