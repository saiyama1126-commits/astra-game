'use strict';

/* ===================== 投射レンジ（proj） ===================== */
async function stageProj() {
  const tok = newFlow(), D = STAGE_DATA.proj;
  stageDOM(tag('物理', '(1)(ｱ)'), '投射レンジ');
  const sc = projScene(); mount(sc); sc.setHoriz(19.6, 10);
  const Rr = rec('proj');
  try {
    await talk(D.intro); guard(tok);
    const p = await choose({ mode: 'predict', q: D.predictQ, opts: D.predictOpts }); guard(tok);
    Rr.predict = p.ok; save(); if (!p.ok) noteMis(p.opt.mis);
    await talk([['nova', '予想を記録した．2つの球を同時に放す．']]); guard(tok);
    await sc.playHoriz(19.6, 10); guard(tok);
    await talk(D.afterDemo1); guard(tok);
    const e = await choose({ mode: 'quiz', q: D.explainQ, opts: D.explainOpts }); guard(tok);
    Rr.explain = e.ok; save();
    await talk(D.twistIntro); guard(tok);
    sc.setOblique(20, [30, 45, 60]);
    const tw = await choose({ mode: 'predict', q: D.twistQ, opts: D.twistOpts }); guard(tok);
    Rr.twist = tw.ok; save(); if (!tw.ok) noteMis(tw.opt.mis);
    await talk([['nova', '予想を記録した．3つの角度で同時に発射する．']]); guard(tok);
    await sc.playOblique(20, [30, 45, 60]); guard(tok);
    await talk(D.afterDemo2); guard(tok);

    await talk([['nova', 'ここからは計算ミッションだ．空気抵抗はなく，g = 9.8 m/s² とする．']]); guard(tok);
    await mission(tok, 'proj', {
      id: 'p1', unit: 'm/s',
      setup: () => sc.setHoriz(19.6, 0, 30.0, 'v0'),
      brief: [['nova', '高さ 19.6 m の台から水平にプローブを撃ち出し，30.0 m 先の目標コンテナに当てたい．'], ['sora', '時間は 19.6 ÷ 9.8 × 2 = 4.0 秒……だから 30.0 ÷ 4.0 = 7.5 m/s だね！'], ['nova', '落下時間の √ を取り忘れていないか確かめよう．']],
      q: '必要な水平初速度は何 m/s？（高さ 19.6 m，水平距離 30.0 m，g = 9.8 m/s²）',
      check: v => {
        const xL = v * Math.sqrt(2 * 19.6 / G), ok = Math.abs(v - 15.0) <= 0.4;
        return { ok, msg: ok ? 'ミッション成功！ ぴったり 30.0 m のコンテナに届いた．' : `到達した水平距離は ${xL.toFixed(1)} m だった．目標は 30.0 m だ．`, run: () => sc.playHoriz(19.6, v, 30.0) };
      },
      diag: [
        { v: 7.5, calc: 'sqrt', sora: true, msg: '7.5 は t² = 4.0 でわった値だ．t = √4.0 = 2.0 s を使おう．' },
        { v: 60, calc: 'inverse', msg: '30.0 × 2.0 になっていないかな．速さ = 距離 ÷ 時間 だよ．' },
        { v: 21.2, calc: 'half', msg: '½ の扱いを見直そう．y = ½gt² から t = 2.0 s を求めよう．' }
      ],
      hints: ['まず高さ 19.6 m から落ちる時間 t を y = ½gt² で求めよう．', 't = 2.0 s．水平は等速なので v₀ = 30.0 ÷ t．'],
      solution: '19.6 = 4.9t² より t² = 4.0，t = 2.0 s．よって v₀ = 30.0 ÷ 2.0 = 15.0 m/s．'
    });
    await mission(tok, 'proj', {
      id: 'p2', unit: 's',
      setup: () => sc.setOblique(19.6, [30], 'x'),
      brief: [['nova', '次は斜方投射だ．地面から初速度 19.6 m/s，角度 30° で発射する．'], ['nova', 'まず最高点に達するまでの時間を求めよう．']],
      q: '最高点に達するまでの時間は何 s？（v₀ = 19.6 m/s，θ = 30°，g = 9.8 m/s²）',
      check: v => {
        const ok = Math.abs(v - 1.0) <= 0.05;
        return { ok, msg: ok ? 'ミッション成功！ 1.0 秒後に最高点（vᵧ = 0）へ達した．' : `計算した ${v.toFixed(2)} s は最高点の時刻と合わない．`, run: () => sc.playOblique(19.6, [30]) };
      },
      diag: [
        { v: 2.0, calc: 'other', msg: '2.0 s は地面に戻ってくるまでの全滞空時間だ．最高点はその半分だよ．' },
        { v: 1.73, calc: 'trig', msg: 'cos 30° を使っていないかな．鉛直成分は v₀ sin 30° = 9.8 m/s だ．' },
        { v: 9.8, calc: 'speed', msg: '9.8 は鉛直方向の初速度（m/s）だ．g = 9.8 でわって時間を求めよう．' }
      ],
      hints: ['鉛直方向の初速度 v₀ᵧ = v₀ sin 30° = 19.6 × ½ = 9.8 m/s．', '最高点では vᵧ = 0 なので 0 = v₀ᵧ − gt を解こう．'],
      solution: 'v₀ᵧ = 19.6 × 0.5 = 9.8 m/s．0 = 9.8 − 9.8t より t = 1.0 s．'
    });
    await mission(tok, 'proj', {
      id: 'p3', unit: 'm',
      note: '√3 ≒ 1.73 を使ってOK．',
      setup: () => sc.setOblique(19.6, [30], 'x'),
      brief: [['nova', '同じ発射（v₀ = 19.6 m/s，角度 30°）で，地面に戻るまでの水平到達距離を求めよう．'], ['nova', '最高点まで 1.0 s だったので，滞空時間は合計 2.0 s だ．']],
      q: '水平到達距離は何 m？（v₀ = 19.6 m/s，θ = 30°，g = 9.8 m/s²）',
      check: v => {
        const ans = 19.6 * Math.sqrt(3), ok = Math.abs(v - ans) <= 0.8;
        return { ok, msg: ok ? 'ミッション成功！ 約 33.9 m 先にぴったり着弾した．' : `計算した ${v.toFixed(1)} m では目標（約 33.9 m）とずれてしまった．`, run: () => sc.playOblique(19.6, [30]) };
      },
      diag: [
        { v: 16.97, calc: 'half', msg: '約 17.0 m は最高点までの水平距離だ．滞空時間はその2倍の 2.0 s だよ．' },
        { v: 19.6, calc: 'trig', msg: 'sin 30° と cos 30° が逆になっていないかな．水平成分は v₀ cos 30° だよ．' },
        { v: 39.2, calc: 'trig', msg: '39.2 は 19.6 × 2.0 だ．水平成分にするため cos 30°（≒ 0.866）をかけよう．' }
      ],
      hints: ['水平方向の速さ v₀ₓ = v₀ cos 30° = 19.6 × (√3 ÷ 2) ≒ 16.97 m/s．', '水平は等速なので x = v₀ₓ × 2.0．'],
      solution: 'v₀ₓ = 19.6 × (√3 ÷ 2) = 9.8√3．x = 9.8√3 × 2.0 = 19.6√3 ≒ 33.9 m．'
    });
    Rr.cleared = true; Rr.at = today(); save();
    await talk(D.outro); guard(tok);
    clearPanel('投射レンジ 修了', [`予想（水平投射）：${Rr.predict ? '○' : '×'}　予想（斜方投射）：${Rr.twist ? '○' : '×'}　理由の説明：${Rr.explain ? '○' : '×'}`, mText('proj')]);
  } catch (err) { if (err !== ABORT) console.error(err); }
}

/* ===================== 構造バランス室（rigid） ===================== */
async function stageRigid() {
  const tok = newFlow(), D = STAGE_DATA.rigid;
  stageDOM(tag('物理', '(1)(ｱ)'), '構造バランス室');
  const sc = rigidScene(); mount(sc); sc.set({ mode: 'seesaw', pivot: 2.0, barW: 0, loads: [{ pos: 1.0, F: 40 }, { pos: 3.0, F: 20 }] });
  const Rr = rec('rigid');
  try {
    await talk(D.intro); guard(tok);
    const p = await choose({ mode: 'predict', q: D.predictQ, opts: D.predictOpts }); guard(tok);
    Rr.predict = p.ok; save(); if (!p.ok) noteMis(p.opt.mis);
    await talk([['nova', '予想を記録した．右 2.0 m（座標 4.0 m）に 20 N を掛けて確かめよう．']]); guard(tok);
    await sc.play({ mode: 'seesaw', pivot: 2.0, barW: 0, loads: [{ pos: 1.0, F: 40 }, { pos: 4.0, F: 20 }] }); guard(tok);
    await talk(D.afterDemo1); guard(tok);
    const e = await choose({ mode: 'quiz', q: D.explainQ, opts: D.explainOpts }); guard(tok);
    Rr.explain = e.ok; save();
    await talk(D.twistIntro); guard(tok);
    sc.set({ mode: 'seesaw', pivot: 1.0, barW: 20, loads: [] });
    const tw = await choose({ mode: 'predict', q: D.twistQ, opts: D.twistOpts }); guard(tok);
    Rr.twist = tw.ok; save(); if (!tw.ok) noteMis(tw.opt.mis);
    await talk([['nova', '予想を記録した．支点で放してみよう．']]); guard(tok);
    await sc.play({ mode: 'seesaw', pivot: 1.0, barW: 20, loads: [] }); guard(tok);
    await talk(D.afterDemo2); guard(tok);

    await talk([['nova', 'ここからは計算ミッションだ．入力したおもりや反力でバランスを試す．']]); guard(tok);
    await mission(tok, 'rigid', {
      id: 'r1', unit: 'N',
      setup: () => sc.set({ mode: 'seesaw', pivot: 2.0, barW: 0, loads: [{ pos: 0.5, F: 40 }], hideVal: true }),
      brief: [['nova', '軽い棒の中央（2.0 m）が支点だ．支点から左 1.5 m に 40 N のおもりを掛けた．'], ['sora', '同じ 40 N を右に掛ければいいんでしょ？'], ['nova', '右の掛け位置は支点から 2.0 m だ．うでの長さが違うぞ．']],
      q: '右 2.0 m（端）に何 N のおもりを掛ければ水平につり合う？',
      check: v => {
        const ok = Math.abs(v - 30.0) <= 0.5;
        return { ok, msg: ok ? 'ミッション成功！ 40 × 1.5 = 30 × 2.0 でぴったりつり合った．' : 'モーメントがつり合わず，棒が傾いてしまった．', run: () => sc.play({ mode: 'seesaw', pivot: 2.0, barW: 0, loads: [{ pos: 0.5, F: 40 }, { pos: 4.0, F: v }] }) };
      },
      diag: [
        { v: 40, calc: 'moment_arm', sora: true, msg: '40 は左のおもりと同じ力だ．うでの長さが 1.5 m と 2.0 m で違うよ．' },
        { v: 53.3, calc: 'inverse', msg: '40 × 2.0 ÷ 1.5 になっていないかな．F × 2.0 = 40 × 1.5 を解こう．' },
        { v: 60, calc: 'other', msg: '60 はモーメント（N·m）そのものだ．うでの長さ 2.0 m でわろう．' }
      ],
      hints: ['支点のまわりのモーメントのつり合い：左のモーメント = 右のモーメント．', '40 × 1.5 = F × 2.0 を F について解こう．'],
      solution: '40 × 1.5 = 60 = F × 2.0 より F = 30.0 N．'
    });
    await mission(tok, 'rigid', {
      id: 'r2', unit: 'N',
      setup: () => sc.set({ mode: 'seesaw', pivot: 1.0, barW: 30, loads: [], hideVal: true }),
      brief: [['nova', '長さ 4.0 m，重さ 30 N の一様な棒を左端から 1.0 m の支点で支える．'], ['nova', '棒の重心は中央（2.0 m の位置）にある．左端（0 m）におもりを掛けて水平にしよう．']],
      q: '左端（支点から左 1.0 m）に何 N のおもりを掛ければ水平につり合う？',
      check: v => {
        const ok = Math.abs(v - 30.0) <= 0.5;
        return { ok, msg: ok ? 'ミッション成功！ 重心のモーメント 30 × 1.0 とぴったりのつり合いだ．' : '棒が傾いてしまった．棒の重心と支点の距離を確かめよう．', run: () => sc.play({ mode: 'seesaw', pivot: 1.0, barW: 30, loads: [{ pos: 0, F: v }] }) };
      },
      diag: [
        { v: 0, calc: 'moment_arm', msg: '棒自身の重さ 30 N のモーメントを打ち消す必要があるよ．' },
        { v: 60, calc: 'moment_arm', msg: '重心の位置は 2.0 m だが，支点は 1.0 m なので，うでの長さは 1.0 m だよ．' },
        { v: 90, calc: 'moment_arm', msg: '重さは右端（3.0 m 先）ではなく中央の重心（1.0 m 先）にはたらくよ．' }
      ],
      hints: ['一様な棒の重心は 2.0 m の位置．支点（1.0 m）からの距離は 1.0 m．', 'F × 1.0 = 30 × 1.0 を解こう．'],
      solution: '重心のうでの長さは 2.0 − 1.0 = 1.0 m．よって F × 1.0 = 30 × 1.0 より F = 30.0 N．'
    });
    await mission(tok, 'rigid', {
      id: 'r3', unit: 'N',
      setup: () => sc.set({ mode: 'two', barW: 0, loads: [{ pos: 3.0, F: 80 }], supports: { A: 20, B: 60 }, hideVal: 'na' }),
      brief: [['nova', '最後は両端 A（0 m）・B（4.0 m）で支えた軽い棒だ．'], ['nova', 'A から 3.0 m（B から 1.0 m）の位置に 80 N の荷物を置いた．A が支える力を求めよう．']],
      q: '左端 A が支える垂直抗力 N_A は何 N？（棒の長さ 4.0 m，80 N は A から 3.0 m）',
      check: v => {
        const ok = Math.abs(v - 20.0) <= 0.5;
        return { ok, msg: ok ? 'ミッション成功！ N_A = 20.0 N，N_B = 60.0 N だ．' : '値が合わない．右端 B のまわりのモーメントで式を立ててみよう．', run: () => sc.play({ mode: 'two', barW: 0, loads: [{ pos: 3.0, F: 80 }], supports: { A: 20, B: 60 } }) };
      },
      diag: [
        { v: 60, calc: 'moment_arm', msg: '60 N は荷物に近いほう（右端 B）が支える力だ．左端 A は 20 N だよ．' },
        { v: 40, calc: 'half', msg: '荷物が中央ではなく B 寄りなので，半分ずつにはならないよ．' },
        { v: 80, calc: 'other', msg: '80 N は A と B の2つで分担する合計の力だ．' }
      ],
      hints: ['右端 B のまわりのモーメントをつり合わせると，N_B の項が消える．', 'N_A × 4.0 = 80 × 1.0 を解こう．'],
      solution: 'B のまわりのモーメント：N_A × 4.0 = 80 × (4.0 − 3.0) = 80．よって N_A = 20.0 N．'
    });
    Rr.cleared = true; Rr.at = today(); save();
    await talk(D.outro); guard(tok);
    clearPanel('構造バランス室 修了', [`予想（モーメント）：${Rr.predict ? '○' : '×'}　予想（棒の重心）：${Rr.twist ? '○' : '×'}　理由の説明：${Rr.explain ? '○' : '×'}`, mText('rigid')]);
  } catch (err) { if (err !== ABORT) console.error(err); }
}

/* ===================== ドッキングドック（mom） ===================== */
async function stageMom() {
  const tok = newFlow(), D = STAGE_DATA.mom;
  stageDOM(tag('物理', '(1)(ｲ)'), 'ドッキングドック');
  const sc = momScene(); mount(sc); sc.set({ mode: 'coll', mA: 2, mB: 4, vA: 6, vB: 0, e: 0 });
  const Rr = rec('mom');
  try {
    await talk(D.intro); guard(tok);
    const p = await choose({ mode: 'predict', q: D.predictQ, opts: D.predictOpts }); guard(tok);
    Rr.predict = p.ok; save(); if (!p.ok) noteMis(p.opt.mis);
    await talk([['nova', '予想を記録した．ドッキング実験を開始する．']]); guard(tok);
    await sc.play({ mode: 'coll', mA: 2, mB: 4, vA: 6, vB: 0, e: 0 }); guard(tok);
    await talk(D.afterDemo1); guard(tok);
    const e = await choose({ mode: 'quiz', q: D.explainQ, opts: D.explainOpts }); guard(tok);
    Rr.explain = e.ok; save();
    await talk(D.twistIntro); guard(tok);
    sc.set({ mode: 'coll', mA: 2, mB: 2, vA: 6, vB: 0, e: 0.5 });
    const tw = await choose({ mode: 'predict', q: D.twistQ, opts: D.twistOpts }); guard(tok);
    Rr.twist = tw.ok; save(); if (!tw.ok) noteMis(tw.opt.mis);
    await talk([['nova', '予想を記録した．反発係数 e = 0.50 で衝突させよう．']]); guard(tok);
    await sc.play({ mode: 'coll', mA: 2, mB: 2, vA: 6, vB: 0, e: 0.5 }); guard(tok);
    await talk(D.afterDemo2); guard(tok);

    await talk([['nova', 'ここからは計算ミッションだ．すべて右向きを正（＋）として答えよう．']]); guard(tok);
    await mission(tok, 'mom', {
      id: 'mom1', unit: 'm/s',
      setup: () => sc.set({ mode: 'coll', mA: 2, mB: 4, vA: 6, vB: 0, e: 0, hideVal: true }),
      brief: [['nova', '質量 2.0 kg のシャトル A（右向き 6.0 m/s）が静止する 4.0 kg の B と合体する．'], ['sora', '6.0 m/s で質量が2倍の B にぶつかるから 3.0 m/s かな？'], ['nova', '合計の質量が 2.0 + 4.0 = 6.0 kg になることに注意しよう．']],
      q: '合体後の速さは何 m/s？（m_A = 2.0 kg，v_A = 6.0 m/s，m_B = 4.0 kg，v_B = 0）',
      check: v => {
        const ok = Math.abs(v - 2.0) <= 0.1;
        return { ok, msg: ok ? 'ミッション成功！ 合体後の速度は 2.0 m/s だ．' : '運動量保存則 m_A v_A = (m_A + m_B) V をもう一度確かめよう．', run: () => sc.play({ mode: 'coll', mA: 2, mB: 4, vA: 6, vB: 0, e: 0 }) };
      },
      diag: [
        { v: 3.0, calc: 'half', sora: true, msg: '3.0 は 4.0 kg だけでわった値だ．合体後は合計 6.0 kg だよ．' },
        { v: 12, calc: 'momentum', msg: '12 は運動量の合計（kg·m/s）だ．合計質量 6.0 kg でわって速さを求めよう．' },
        { v: Math.sqrt(12), calc: 'ke_vs_p', msg: '運動エネルギー保存と取り違えていないかな．合体では運動量保存則を使うよ．' }
      ],
      hints: ['衝突前の運動量の合計は 2.0 × 6.0 + 4.0 × 0 = 12．', '合体後の質量は 2.0 + 4.0 = 6.0 kg．12 = 6.0 × V．'],
      solution: '2.0 × 6.0 = (2.0 + 4.0) V より V = 12 ÷ 6.0 = 2.0 m/s．'
    });
    await mission(tok, 'mom', {
      id: 'mom2', unit: 'm/s',
      note: '右向きを正（＋）とし，左向きならテンキーの「±」で負号を付けよう．',
      setup: () => sc.set({ mode: 'wall', mA: 3, vA: 4, e: 0.5, hideVal: true }),
      brief: [['nova', '質量 3.0 kg の物体が右向き 4.0 m/s で壁にぶつかり，反発係数 e = 0.50 ではね返った．'], ['nova', 'はね返り後の「速度」を符号付きで入力しよう．']],
      q: 'はね返り後の速度は何 m/s？（右向きを正，v = 4.0 m/s，e = 0.50）',
      check: v => {
        const ok = Math.abs(v - (-2.0)) <= 0.1;
        return { ok, msg: ok ? 'ミッション成功！ 左向きなので −2.0 m/s だ．' : '反発係数は e = −v\' ÷ v．向き（符号）と大きさを確認しよう．', run: () => sc.play({ mode: 'wall', mA: 3, vA: 4, e: 0.5 }) };
      },
      diag: [
        { v: 2.0, calc: 'sign', msg: '速さ 2.0 は合っている．ただし左向きにはね返るので，符号はマイナス（−）だよ．' },
        { v: -4.0, calc: 'other', msg: 'e = 1 ではなく e = 0.50 なので速さは半分になるよ．' },
        { v: -6.0, calc: 'inverse', msg: '速さを e でわっていないかな．−e × v を計算しよう．' }
      ],
      hints: ['はね返りの速さは元の速さの e 倍（0.50 × 4.0）．', '向きが右から左に逆転するのでマイナス符号を付ける．'],
      solution: "v' = −e v = −0.50 × 4.0 = −2.0 m/s．"
    });
    await mission(tok, 'mom', {
      id: 'mom3', unit: 'N·s',
      note: '右向きを正（＋）とし，符号も入力しよう．',
      setup: () => sc.set({ mode: 'wall', mA: 3, vA: 4, e: 0.5, hideVal: true }),
      brief: [['nova', '同じ 3.0 kg の物体が，右向き 4.0 m/s から左向き −2.0 m/s に変わった．'], ['nova', '壁から受けた力積 I = mv\' − mv を求めよう．']],
      q: '物体が壁から受けた力積は何 N·s？（右向きを正，m = 3.0 kg，4.0 → −2.0 m/s）',
      check: v => {
        const ok = Math.abs(v - (-18.0)) <= 0.5;
        return { ok, msg: ok ? 'ミッション成功！ 左向きに −18 N·s の力積を受けた．' : '力積 = 後の運動量 − 初めの運動量 を符号に気をつけて計算しよう．', run: () => sc.play({ mode: 'wall', mA: 3, vA: 4, e: 0.5 }) };
      },
      diag: [
        { v: 18.0, calc: 'sign', msg: '大きさ 18 は合っている．壁が左向きに押し返したので符号はマイナス（−）だよ．' },
        { v: -6.0, calc: 'momentum', msg: '−6.0 は速度の変化だけ（または足し算 4−2）になっていないかな．m × (v\' − v) = 3 × (−2 − 4) だ．' },
        { v: 6.0, calc: 'sign', msg: '符号と「後の運動量 − 初めの運動量」の引き算を見直そう．' }
      ],
      hints: ['力積 I = 後の運動量 − 初めの運動量 = m(v\' − v)．', '3.0 × (−2.0 − 4.0) を計算しよう．'],
      solution: 'I = 3.0 × (−2.0) − 3.0 × 4.0 = −6.0 − 12.0 = −18.0 N·s．'
    });
    Rr.cleared = true; Rr.at = today(); save();
    await talk(D.outro); guard(tok);
    clearPanel('ドッキングドック 修了', [`予想（合体）：${Rr.predict ? '○' : '×'}　予想（e=0.5）：${Rr.twist ? '○' : '×'}　理由の説明：${Rr.explain ? '○' : '×'}`, mText('mom')]);
  } catch (err) { if (err !== ABORT) console.error(err); }
}

/* ===================== 遠心リング（circ） ===================== */
async function stageCirc() {
  const tok = newFlow(), D = STAGE_DATA.circ;
  stageDOM(tag('物理', '(1)(ｳ)'), '遠心リング');
  const sc = circScene(); mount(sc); sc.set({ mode: 'cut', r: 2, v: 4, m: 3, cutAt: 1.5 });
  const Rr = rec('circ');
  try {
    await talk(D.intro); guard(tok);
    const p = await choose({ mode: 'predict', q: D.predictQ, opts: D.predictOpts }); guard(tok);
    Rr.predict = p.ok; save(); if (!p.ok) noteMis(p.opt.mis);
    await talk([['nova', '予想を記録した．途中で糸を切ってみよう．']]); guard(tok);
    await sc.play({ mode: 'cut', r: 2, v: 4, m: 3, cutAt: 1.5 }); guard(tok);
    await talk(D.afterDemo1); guard(tok);
    const e = await choose({ mode: 'quiz', q: D.explainQ, opts: D.explainOpts }); guard(tok);
    Rr.explain = e.ok; save();
    await talk(D.twistIntro); guard(tok);
    sc.set({ mode: 'cmp', r: 2, v: 4, m: 3 });
    const tw = await choose({ mode: 'predict', q: D.twistQ, opts: D.twistOpts }); guard(tok);
    Rr.twist = tw.ok; save(); if (!tw.ok) noteMis(tw.opt.mis);
    await talk([['nova', '予想を記録した．v と 2v のリングを比較しよう．']]); guard(tok);
    await sc.play({ mode: 'cmp', r: 2, v: 4, m: 3 }); guard(tok);
    await talk(D.afterDemo2); guard(tok);

    await talk([['nova', 'ここからは計算ミッションだ．円運動の公式 F = mv² ÷ r，v = rω を使おう．']]); guard(tok);
    await mission(tok, 'circ', {
      id: 'c1', unit: 'N',
      setup: () => sc.set({ mode: 'cut', r: 2, v: 4, m: 3, cutAt: 99 }),
      brief: [['nova', '半径 2.0 m の円周上を，3.0 kg の物体が速さ 4.0 m/s で等速円運動している．'], ['sora', '3.0 × 4.0 ÷ 2.0 = 6.0 N でいいのかな？'], ['nova', '速さ v を 2乗するのを忘れていないか確かめよう．']],
      q: '必要な向心力の大きさは何 N？（m = 3.0 kg，r = 2.0 m，v = 4.0 m/s）',
      check: v => {
        const ok = Math.abs(v - 24.0) <= 0.5;
        return { ok, msg: ok ? 'ミッション成功！ 必要な向心力は 24.0 N だ．' : 'F = mv² ÷ r をもう一度確認しよう．', run: () => sc.play({ mode: 'cut', r: 2, v: 4, m: 3, cutAt: 99, dur: 3.2 }) };
      },
      diag: [
        { v: 6.0, calc: 'square', sora: true, msg: '6.0 は mv ÷ r だ．速さ v を 2乗して mv² ÷ r にしよう．' },
        { v: 48.0, calc: 'centripetal_r', msg: '48 は mv² の値だ．半径 r = 2.0 m でわろう．' },
        { v: 12.0, calc: 'energy_half', msg: '½mv² ÷ r になっていないかな．向心力に ½ は付かないよ．' }
      ],
      hints: ['向心力の大きさは F = mv² ÷ r．', '3.0 × 4.0² ÷ 2.0 = 3.0 × 16 ÷ 2.0．'],
      solution: 'F = 3.0 × 4.0² ÷ 2.0 = 48 ÷ 2.0 = 24.0 N．'
    });
    await mission(tok, 'circ', {
      id: 'c2', unit: 'm/s',
      setup: () => sc.set({ mode: 'cut', r: 10, v: 9.9, m: 1, cutAt: 99 }),
      brief: [['nova', '半径 10 m の人工重力リングを回転させて，外周で g = 9.8 m/s² の向心加速度を作りたい．'], ['nova', '外周の速さ v は何 m/s にすればよいだろう．']],
      q: '必要な外周の速さは何 m/s？（r = 10 m，a = 9.8 m/s²）',
      check: v => {
        const ok = Math.abs(v - Math.sqrt(98)) <= 0.25;
        return { ok, msg: ok ? 'ミッション成功！ 約 9.9 m/s で地球と同じ 1G の人工重力が生まれる．' : 'a = v² ÷ r から v = √(ra) を計算しよう．', run: () => sc.play({ mode: 'cut', r: 10, v: v, m: 1, cutAt: 99, dur: 3.2 }) };
      },
      diag: [
        { v: 98, calc: 'sqrt', msg: '98 は v² の値だ．最後に √ を取ろう．' },
        { v: 0.98, calc: 'inverse', msg: '9.8 ÷ 10 になっていないかな．v² = r × a だよ．' },
        { v: 4.9, calc: 'half', msg: '½ は不要だ．v = √(10 × 9.8) を計算しよう．' }
      ],
      hints: ['向心加速度は a = v² ÷ r．', 'v² = 10 × 9.8 = 98 なので v = √98．'],
      solution: '9.8 = v² ÷ 10 より v² = 98．v = √98 ≒ 9.90 m/s．'
    });
    await mission(tok, 'circ', {
      id: 'c3', unit: 'm/s',
      setup: () => sc.set({ mode: 'cut', r: 2, v: 6, m: 1, cutAt: 99 }),
      brief: [['nova', '最後は角速度 ω との関係だ．半径 2.0 m の円運動を角速度 ω = 3.0 rad/s で回す．']],
      q: '物体の速さ v は何 m/s？（r = 2.0 m，ω = 3.0 rad/s）',
      check: v => {
        const ok = Math.abs(v - 6.0) <= 0.1;
        return { ok, msg: ok ? 'ミッション成功！ v = rω = 6.0 m/s だ．' : '半径 r と角速度 ω の関係を確かめよう（v = rω）．', run: () => sc.play({ mode: 'cut', r: 2, v: v, m: 1, cutAt: 99, dur: 3.2 }) };
      },
      diag: [
        { v: 1.5, calc: 'inverse', msg: 'ω ÷ r になっていないかな．v = r × ω だよ．' },
        { v: 18, calc: 'centripetal_r', msg: '18 は向心加速度 rω² の値だ．速さは v = rω だよ．' },
        { v: 9, calc: 'omega_v', msg: 'ω² になっていないかな．v = r × ω だよ．' }
      ],
      hints: ['1秒間に進む角度が ω（rad），半径が r（m）．', '円弧の長さ = rθ なので，速さ v = rω．'],
      solution: 'v = rω = 2.0 × 3.0 = 6.0 m/s．'
    });
    Rr.cleared = true; Rr.at = today(); save();
    await talk(D.outro); guard(tok);
    clearPanel('遠心リング 修了', [`予想（糸を切る）：${Rr.predict ? '○' : '×'}　予想（2倍の速さ）：${Rr.twist ? '○' : '×'}　理由の説明：${Rr.explain ? '○' : '×'}`, mText('circ')]);
  } catch (err) { if (err !== ABORT) console.error(err); }
}

/* ===================== サスペンション室（shm） ===================== */
async function stageShm() {
  const tok = newFlow(), D = STAGE_DATA.shm;
  stageDOM(tag('物理', '(1)(ｳ)'), 'サスペンション室');
  const sc = shmScene(); mount(sc); sc.set({ mode: 'spring', k: 16, m: 1 });
  const Rr = rec('shm');
  try {
    await talk(D.intro); guard(tok);
    const p = await choose({ mode: 'predict', q: D.predictQ, opts: D.predictOpts }); guard(tok);
    Rr.predict = p.ok; save(); if (!p.ok) noteMis(p.opt.mis);
    await talk([['nova', '予想を記録した．2つのばねを同時に放す．']]); guard(tok);
    await sc.play({ mode: 'spring', k: 16, m: 1 }); guard(tok);
    await talk(D.afterDemo1); guard(tok);
    const e = await choose({ mode: 'quiz', q: D.explainQ, opts: D.explainOpts }); guard(tok);
    Rr.explain = e.ok; save();
    await talk(D.twistIntro); guard(tok);
    sc.set({ mode: 'pend', l: 1.0 });
    const tw = await choose({ mode: 'predict', q: D.twistQ, opts: D.twistOpts }); guard(tok);
    Rr.twist = tw.ok; save(); if (!tw.ok) noteMis(tw.opt.mis);
    await talk([['nova', '予想を記録した．2つの単振り子を同時に放す．']]); guard(tok);
    await sc.play({ mode: 'pend', l: 1.0 }); guard(tok);
    await talk(D.afterDemo2); guard(tok);

    await talk([['nova', 'ここからは計算ミッションだ．π ≒ 3.14（電卓の π キーでもOK），g = 9.8 m/s² とする．']]); guard(tok);
    await mission(tok, 'shm', {
      id: 's1', unit: 's',
      setup: () => sc.set({ mode: 'spring', k: 16, m: 4 }),
      brief: [['nova', 'ばね定数 k = 16 N/m のばねに質量 m = 4.0 kg のおもりをつけた．'], ['sora', '2π × √(16 ÷ 4) = 4π ≒ 12.6 s かな？'], ['nova', '√ の中は m ÷ k か k ÷ m か，よく確認しよう．']],
      q: 'このばね振り子の周期 T は何 s？（k = 16 N/m，m = 4.0 kg）',
      check: v => {
        const ok = Math.abs(v - Math.PI) <= 0.08;
        return { ok, msg: ok ? 'ミッション成功！ T = 2π√(4 ÷ 16) = π ≒ 3.14 s だ．' : 'T = 2π√(m ÷ k) をもう一度計算しよう．', run: () => sc.play({ mode: 'spring', k: 16, m: 4 }) };
      },
      diag: [
        { v: 4 * Math.PI, calc: 'sqrt_inv', sora: true, msg: '√ の中身が k ÷ m で逆になっているよ．重い（m大）ほど遅くなるので m ÷ k だ．' },
        { v: Math.PI / 2, calc: 'two_pi', msg: '½ 倍になっていないかな．2π × 0.5 = π ≒ 3.14 s だよ．' },
        { v: 0.5, calc: 'two_pi', msg: '0.5 は √(m ÷ k) の値だ．2π をかけよう．' }
      ],
      hints: ['周期の公式は T = 2π√(m ÷ k)．', 'm ÷ k = 4.0 ÷ 16 = 0.25．√0.25 = 0.5．'],
      solution: 'T = 2π√(4.0 ÷ 16) = 2π × 0.5 = π ≒ 3.14 s．'
    });
    await mission(tok, 'shm', {
      id: 's2', unit: 'm/s',
      setup: () => sc.set({ mode: 'spring', k: 16, m: 4 }),
      brief: [['nova', '同じばね（k = 16 N/m，m = 4.0 kg）を振幅 A = 0.50 m で振動させる．'], ['nova', '振動中心を通るときの最大の速さ v_max = Aω を求めよう．']],
      q: '最大の速さは何 m/s？（k = 16 N/m，m = 4.0 kg，A = 0.50 m）',
      check: v => {
        const ok = Math.abs(v - 1.0) <= 0.05;
        return { ok, msg: ok ? 'ミッション成功！ ω = 2.0 rad/s より v_max = 1.0 m/s だ．' : 'ω = √(k ÷ m) を求めてから A × ω を計算しよう．', run: () => sc.play({ mode: 'spring', k: 16, m: 4 }) };
      },
      diag: [
        { v: 2.0, calc: 'omega_v', msg: '2.0 は角振動数 ω の値だ．振幅 A = 0.50 m をかけよう．' },
        { v: 0.25, calc: 'sqrt_inv', msg: 'ω が m ÷ k の平方根で逆になっていないかな．ω = √(k ÷ m) = 2.0 だ．' },
        { v: 0.5, calc: 'other', msg: '0.50 は振幅 A だ．ω = 2.0 をかけよう．' }
      ],
      hints: ['角振動数は ω = √(k ÷ m) = √(16 ÷ 4.0) = 2.0 rad/s．', '最大の速さ v_max = Aω．'],
      solution: 'ω = √(16 ÷ 4.0) = 2.0 rad/s．v_max = 0.50 × 2.0 = 1.0 m/s．'
    });
    await mission(tok, 'shm', {
      id: 's3', unit: 'm',
      setup: () => sc.set({ mode: 'pend', l: 1.0 }),
      brief: [['nova', '最後は単振り子だ．周期をちょうど T = 2.0 s にしたい（1秒ごとに端から端へ振れる振り子だ）．'], ['nova', '必要なひもの長さ l を求めよう（g = 9.8 m/s²，π ≒ 3.14）．']],
      q: '周期 2.0 s の単振り子の長さ l はおよそ何 m？',
      check: v => {
        const ans = G / (Math.PI * Math.PI), ok = Math.abs(v - ans) <= 0.05;
        return { ok, msg: ok ? 'ミッション成功！ 約 0.99 m（ほぼ 1 m）で周期が 2.0 s になる．' : 'T = 2π√(l ÷ g) を l について解いて計算してみよう．', run: () => sc.play({ mode: 'pend', l: 1.0 }) };
      },
      diag: [
        { v: 3.12, calc: 'square', msg: 'π で 1 回しかわっていないかな．l = g ÷ π² だよ．' },
        { v: 39.5, calc: 'two_pi', msg: '2π をかけた式になっていないかな．T ÷ (2π) = 1 ÷ π だ．' }
      ],
      hints: ['T = 2π√(l ÷ g) より √(l ÷ g) = T ÷ (2π) = 1 ÷ π．', '両辺を2乗して l = g ÷ π² = 9.8 ÷ 3.14²．'],
      solution: '2.0 = 2π√(l ÷ 9.8) より 1 ÷ π = √(l ÷ 9.8)．l = 9.8 ÷ π² ≒ 0.99 m．'
    });
    Rr.cleared = true; Rr.at = today(); save();
    await talk(D.outro); guard(tok);
    clearPanel('サスペンション室 修了', [`予想（ばね振幅）：${Rr.predict ? '○' : '×'}　予想（単振り子質量）：${Rr.twist ? '○' : '×'}　理由の説明：${Rr.explain ? '○' : '×'}`, mText('shm')]);
  } catch (err) { if (err !== ABORT) console.error(err); }
}

/* ===================== 軌道管制室（grav） ===================== */
async function stageGrav() {
  const tok = newFlow(), D = STAGE_DATA.grav;
  stageDOM(tag('物理', '(1)(ｴ)'), '軌道管制室');
  const sc = gravScene(); mount(sc); sc.set({ mode: 'circle', rNorm: 1.1 });
  const Rr = rec('grav');
  try {
    await talk(D.intro); guard(tok);
    const p = await choose({ mode: 'predict', q: D.predictQ, opts: D.predictOpts }); guard(tok);
    Rr.predict = p.ok; save(); if (!p.ok) noteMis(p.opt.mis);
    await talk([['nova', '予想を記録した．軌道上の万有引力ベクトルを見よう．']]); guard(tok);
    await sc.play({ mode: 'circle', rNorm: 1.1 }); guard(tok);
    await talk(D.afterDemo1); guard(tok);
    const e = await choose({ mode: 'quiz', q: D.explainQ, opts: D.explainOpts }); guard(tok);
    Rr.explain = e.ok; save();
    await talk(D.twistIntro); guard(tok);
    sc.set({ mode: 'ellipse' });
    const tw = await choose({ mode: 'predict', q: D.twistQ, opts: D.twistOpts }); guard(tok);
    Rr.twist = tw.ok; save(); if (!tw.ok) noteMis(tw.opt.mis);
    await talk([['nova', '予想を記録した．楕円軌道の扇形を見てみよう．']]); guard(tok);
    await sc.play({ mode: 'ellipse' }); guard(tok);
    await talk(D.afterDemo2); guard(tok);

    await talk([['nova', 'ここからは計算ミッションだ．力学の締めくくり，電卓も活用して挑戦しよう．']]); guard(tok);
    await mission(tok, 'grav', {
      id: 'g1', unit: 'km/s',
      note: 'm/s で求めたあと 1000 でわって km/s に直そう．',
      setup: () => sc.set({ mode: 'circle', rNorm: 1.0 }),
      brief: [['nova', '地球すれすれ（半径 R = 6.4 × 10⁶ m，g = 9.8 m/s²）を円軌道で回る「第一宇宙速度」を求めよう．'], ['sora', '√(9.8 × 6400000) だから 7920……km/s ならそのまま 7920 かな？'], ['nova', '単位が m/s か km/s かにも注意して計算しよう．']],
      q: '第一宇宙速度は何 km/s？（R = 6.4 × 10⁶ m，g = 9.8 m/s²）',
      check: v => {
        const ans = Math.sqrt(G * 6.4e6) / 1000, ok = Math.abs(v - ans) <= 0.2;
        return { ok, msg: ok ? 'ミッション成功！ 約 7.9 km/s が地球すれすれの円軌道速度だ．' : 'v₁ = √(gR)（m/s）を 1000 でわって km/s に直そう．', run: () => sc.play({ mode: 'circle', rNorm: 1.0 }) };
      },
      diag: [
        { v: 7919.6, calc: 'other', sora: true, msg: '7920 は m/s の値だ．単位を km/s に直すため 1000 でわって 7.92 km/s にしよう．' },
        { v: 11.2, calc: 'other', msg: '11.2 km/s は地球の重力を振り切る「第二宇宙速度（√2 倍）」だよ．' }
      ],
      hints: ['向心力 mv² ÷ R = 重力 mg より v = √(gR)．', '電卓で √(9.8×6400000) を求めて 1000 でわろう．'],
      solution: 'mv² ÷ R = mg より v = √(gR) = √(9.8 × 6.4 × 10⁶) ≒ 7920 m/s ≒ 7.92 km/s．'
    });
    await mission(tok, 'grav', {
      id: 'g2', unit: '倍',
      setup: () => sc.set({ mode: 'circle', rNorm: 2.0 }),
      brief: [['nova', '次は高度を変えよう．地球の中心からの距離を地表の 2倍（2R）にする．'], ['nova', '万有引力 F = GMm ÷ r² は，地表の何倍になるだろう．']],
      q: '中心からの距離が 2倍のとき，万有引力は地表の何倍？',
      check: v => {
        const ok = Math.abs(v - 0.25) <= 0.02;
        return { ok, msg: ok ? 'ミッション成功！ 距離が 2倍だと万有引力は ¼（0.25倍）になる．' : '距離の「2乗」に反比例する点に気をつけよう．', run: () => sc.play({ mode: 'circle', rNorm: 2.0 }) };
      },
      diag: [
        { v: 0.5, calc: 'square', msg: '距離の 1乗ではなく「2乗」に反比例するよ．1 ÷ 2² = 0.25 だ．' },
        { v: 4, calc: 'inverse', msg: '離れるほど引力は弱くなるよ．4倍ではなく 1 ÷ 4 = 0.25倍だ．' },
        { v: 2, calc: 'inverse', msg: '距離が遠くなると引力は弱くなる．1 ÷ 2² を計算しよう．' }
      ],
      hints: ['万有引力は距離 r の 2乗に反比例する（逆2乗の法則）．', 'r が 2倍 → 1 ÷ 2²．'],
      solution: 'F ∝ 1 ÷ r² より，r が 2倍になると 1 ÷ 2² = 1/4 = 0.25 倍．'
    });
    await mission(tok, 'grav', {
      id: 'g3', unit: '倍',
      setup: () => sc.set({ mode: 'circle', rNorm: 1.7 }),
      brief: [['nova', '最後はケプラーの第3法則だ．軌道半径を地表の 4倍（4R）にすると，公転周期は何倍になるだろう．']],
      q: '軌道半径が 4倍のとき，公転周期 T は地表すれすれの何倍？（T² ∝ r³）',
      check: v => {
        const ok = Math.abs(v - 8.0) <= 0.2;
        return { ok, msg: ok ? 'ミッション成功！ 4³ = 64 なので √64 = 8.0 倍だ．' : 'ケプラーの第3法則 T² ÷ r³ = 一定 を使おう．', run: () => sc.play({ mode: 'circle', rNorm: 1.7 }) };
      },
      diag: [
        { v: 64, calc: 'sqrt', msg: '64 は T² の比（4³）だ．最後に √ を取って 8.0 倍にしよう．' },
        { v: 16, calc: 'other', msg: 'r² ではなく r³ に T² が比例するよ．' },
        { v: 4, calc: 'other', msg: 'r に比例するのではなく T² ∝ r³ だよ．' }
      ],
      hints: ['ケプラーの第3法則より (T₂ ÷ T₁)² = (r₂ ÷ r₁)³．', 'r₂ ÷ r₁ = 4 なので 4³ = 64．√64 はいくつ？'],
      solution: '(T₂ ÷ T₁)² = 4³ = 64．よって T₂ ÷ T₁ = √64 = 8.0 倍．'
    });
    Rr.cleared = true; Rr.at = today(); save();
    await talk(D.outro); guard(tok);
    clearPanel('軌道管制室 修了', [`予想（宇宙の重力）：${Rr.predict ? '○' : '×'}　予想（面積速度）：${Rr.twist ? '○' : '×'}　理由の説明：${Rr.explain ? '○' : '×'}`, mText('grav')]);
  } catch (err) { if (err !== ABORT) console.error(err); }
}
