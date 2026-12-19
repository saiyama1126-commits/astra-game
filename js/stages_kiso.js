'use strict';

/* ===================== 落下試験塔 ===================== */
async function stageDrop() {
  const tok = newFlow();
  stageDOM(tag('基礎', '(1)(ｲ)㋓'), '落下試験塔');
  const sc = dropScene(); mount(sc); sc.setPair(false);
  const Rr = rec('drop');
  try {
    await talk([
      ['nova', 'ここは落下試験塔．高さは45 mだ．'],
      ['nova', '塔の中は空気を抜いて，真空にできる．まずは真空で実験しよう．'],
      ['nova', '用意したのは，鉄球（5.5 kg）と，中が空洞のプラスチック球（0.1 kg）．どちらも直径11 cmで，大きさは同じだ．'],
      ['sora', '鉄球は55倍も重いんだよ？ 鉄球が先に着くに決まってるって！'],
      ['nova', 'きみはどう予想する？']
    ]); guard(tok);
    const p = await choose({ mode: 'predict', q: '真空の塔の中で，2つの球を同時に放す．どうなる？', opts: [
      { t: '鉄球が先に着く', mis: 'heavy_faster' }, { t: '同時に着く', ok: true }, { t: 'プラスチック球が先に着く', mis: 'light_faster' }] }); guard(tok);
    Rr.predict = p.ok; save(); if (!p.ok) noteMis(p.opt.mis);
    await talk([['nova', '予想を記録した．では，実験開始だ．']]); guard(tok);
    await sc.playPair(); guard(tok);
    await talk(p.ok
      ? [['nova', '予想どおり，2つの球は同時に着いた．'], ['sora', 'うそ！ 55倍も重いのに同時！？'], ['nova', 'では，なぜ同時なのか．理由まで説明できるかな．']]
      : [['nova', '結果は……同時だった．予想とちがったね．'], ['sora', 'うそ！ 55倍も重いのに同時！？'], ['nova', '予想とちがったときこそ，理由を考えるチャンスだ．']]); guard(tok);
    const e = await choose({ mode: 'quiz', q: 'なぜ2つの球は同時に着いたのだろう？', opts: [
      { t: '真空中では重力がはたらかないので，重さの差が出ないから', mis: 'no_gravity_vacuum', why: '真空でも重力ははたらく．重力がなければ，球は落ちずに浮かんだままのはずだ．' },
      { t: '鉄球には大きな重力がはたらくが，質量が大きいぶん速さが変わりにくい．その2つがつり合って，加速度が同じになるから', ok: true, why: '正しい．重力の大きさは質量に比例し（W = mg），速さの変わりにくさも質量に比例する．だから加速度 a = W ÷ m = g は質量によらない．' },
      { t: '重力の大きさは，物体の質量に関係なく同じだから', mis: 'gravity_same', why: '重力の大きさは質量に比例する．鉄球には，プラスチック球の55倍の重力がはたらいている．' }] }); guard(tok);
    Rr.explain = e.ok; save();
    await talk([
      ['nova', '重力の大きさは質量に比例する．鉄球には，プラスチック球の55倍の重力がはたらいている．'],
      ['nova', 'でも質量が大きいほど，速さは変わりにくい．運動方程式 ma = mg から a = g．質量 m が消えるんだ．'],
      ['nova', 'だから真空中では，どんな物体も同じ加速度 g = 9.8 m/s² で落ちる．'],
      ['nova', 'では，塔に空気を入れたらどうなるか．'],
      ['sora', '空気があっても同じでしょ？ さっき同時だったし．']
    ]); guard(tok);
    sc.setPair(true);
    const tw = await choose({ mode: 'predict', q: '空気がある塔で，同じ2つの球を同時に放す．どうなる？', opts: [
      { t: '同時に着く（真空のときと同じ）', mis: 'air_no_effect' }, { t: '鉄球が先に着く', ok: true }, { t: 'プラスチック球が先に着く', mis: 'light_faster' }] }); guard(tok);
    Rr.twist = tw.ok; save(); if (!tw.ok) noteMis(tw.opt.mis);
    await talk([['nova', '空気を入れた．実験開始だ．']]); guard(tok);
    await sc.playPair(); guard(tok);
    await talk([
      ['sora', 'あれ？ 今度は鉄球が先に着いた！'],
      ['nova', '条件が変わったんだ．空気の中では，落ちる物体に空気抵抗がはたらく．'],
      ['nova', '空気抵抗の大きさは，物体の形や大きさ，速さで決まる．2つの球は同じ大きさだから，同じ速さなら同じくらいの抵抗を受ける．'],
      ['nova', '同じくらいの抵抗でも，5.5 kgの鉄球にはほとんど影響しない．でも0.1 kgのプラスチック球は，速さが増えにくくなる．'],
      ['nova', 'ふだん「重い物ほど速く落ちる」と感じるのは，空気の中で物を落としているからかもしれないね．'],
      ['sora', 'じゃあ，わたしの最初の予想は，空気があるときだけ当たってたってこと？'],
      ['nova', 'そういうことだ．どんな条件で考えているのかを，いつも確かめよう．']
    ]); guard(tok);
    // 計算ミッション
    sc.setCatch(44.1, 0);
    await talk([
      ['nova', '次は計算訓練だ．補給カプセルを塔の上から静かに放し，下の回収アームでつかむ．'],
      ['nova', 'アームを閉じるタイミングは，きみが入力した値で決まる．早すぎても遅すぎても失敗だ．'],
      ['nova', '塔の中は真空にしてある．重力加速度の大きさは g = 9.8 m/s² とする．']
    ]); guard(tok);
    const catchRun = (h, T, tol = 0.05) => {
      const tL = Math.sqrt(2 * h / G), out = Math.abs(T - tL) <= tol ? 'ok' : (T < tL ? 'early' : 'late');
      return { out, run: () => sc.playCatch(h, T, out) };
    };
    const timeMsg = out => out === 'ok' ? 'ミッション成功！ カプセルをしっかりつかめた．' : out === 'early' ? 'アームが早く閉じすぎた．カプセルが届く前に閉じてしまった．' : 'アームが閉じるのが遅すぎた．カプセルが先に落ちてきてしまった．';
    const diagT = h => [
      { v: h / G, calc: 'half_sqrt', msg: `${(h / G).toFixed(1)} は「高さ ÷ g」の値だ．½の消し方と，t² のルートを見直そう．y = ½gt² → t² = 2y ÷ g → t = √(2y ÷ g)．`, sora: h === 44.1 },
      { v: 2 * h / G, calc: 'sqrt', msg: `${(2 * h / G).toFixed(2)} は t² の値だ．最後にルート（√）を取り忘れていないかな．` },
      { v: Math.sqrt(h / G), calc: 'half', msg: '½の扱いを見直そう．y = ½gt² の両辺に2をかけると 2y = gt² になる．' },
      { v: Math.sqrt(2 * G * h), calc: 'speed', msg: 'それは着地するときの速さ（m/s）だ．求めたいのは時間だよ．' }
    ];
    await mission(tok, 'drop', {
      id: 'd1', unit: 's', setup: () => sc.setCatch(44.1, '?'),
      brief: [['nova', 'アームの位置から 44.1 m 上でカプセルを放す．'], ['sora', 'えっと，y = ½gt² だから……44.1 ÷ 9.8 = 4.5．4.5秒後に閉じればいいね！'], ['nova', 'ソラの計算をそのまま使うと失敗する．どこがおかしいか考えながら，自分で計算してみよう．']],
      q: 'アームを何秒後に閉じればよい？（高さ 44.1 m，g = 9.8 m/s²）',
      check: v => { const c = catchRun(44.1, v); return { ok: c.out === 'ok', msg: timeMsg(c.out), run: c.run }; },
      diag: diagT(44.1),
      hints: ['初速0で落とすとき，落ちた距離は y = ½gt² で表される．', '44.1 = ½ × 9.8 × t² を t について解こう．まず両辺を 4.9 で割ると？'],
      solution: 'y = ½gt² に y = 44.1，g = 9.8 を入れると 44.1 = 4.9t²．t² = 9.0 なので t = 3.0 s．'
    });
    await mission(tok, 'drop', {
      id: 'd2', unit: 's', setup: () => sc.setCatch(11.0, '?'),
      brief: [['nova', '次は低い位置からだ．アームの 11.0 m 上で放す．'], ['nova', '答えは小数第1位まで求めよう．']],
      q: 'アームを何秒後に閉じればよい？（高さ 11.0 m，g = 9.8 m/s²）',
      check: v => { const c = catchRun(11.0, v); return { ok: c.out === 'ok', msg: timeMsg(c.out), run: c.run }; },
      diag: diagT(11.0),
      hints: ['使う式は同じ y = ½gt²．', '11.0 = 4.9t² から t² を求めて，ルートを取ろう．1.5² = 2.25 が目安になる．'],
      solution: '11.0 = 4.9t² より t² = 11.0 ÷ 4.9 ≒ 2.24．t ≒ 1.5 s．'
    });
    await mission(tok, 'drop', {
      id: 'd3', unit: 'm', setup: () => sc.setCatch('?', 2.5),
      brief: [['nova', '最後は逆の問題だ．今度はアームが 2.5 秒後に自動で閉じる．'], ['nova', 'ちょうどつかめるように，カプセルを放す高さを決めよう．']],
      q: 'アームの何 m 上からカプセルを放せばよい？（アームは2.5秒後に閉じる）',
      check: v => {
        if (v > TOWER) return { ok: false, msg: '塔の高さは45 mまでだ．その高さからは放せない．' };
        if (v <= 0) return { ok: false, msg: '高さは0より大きい値にしよう．' };
        const tL = Math.sqrt(2 * v / G), out = Math.abs(tL - 2.5) <= 0.05 ? 'ok' : (tL > 2.5 ? 'early' : 'late');
        const msg = out === 'ok' ? 'ミッション成功！ 高さの計算がぴったりだ．' : out === 'early' ? 'カプセルが届く前にアームが閉じた．高さが大きすぎるようだ．' : 'アームが閉じる前にカプセルが落ちてきた．高さが小さすぎるようだ．';
        return { ok: out === 'ok', msg, run: () => sc.playCatch(v, 2.5, out) };
      },
      diag: [
        { v: 0.5 * G * 2.5, calc: 'square', msg: '12.25 は ½ × 9.8 × 2.5 だ．t を2乗し忘れていないかな．' },
        { v: G * 2.5 * 2.5, calc: 'half', msg: '61.25 は 9.8 × 2.5² だ．½をかけ忘れていないかな．' },
        { v: G * 2.5, calc: 'speed', msg: '24.5 は g × t，つまり2.5秒後の速さだ．距離は y = ½gt² で求めよう．' }
      ],
      hints: ['使う式は同じ y = ½gt²．今度は t がわかっていて，y を求める．', 'y = ½ × 9.8 × 2.5² を計算しよう．2.5² はいくつ？'],
      solution: 'y = ½ × 9.8 × 2.5² = 4.9 × 6.25 = 30.625．約 30.6 m．'
    });
    Rr.cleared = true; Rr.at = today(); save();
    await talk([['nova', '落下試験塔の訓練は修了だ．よくがんばった．'], ['sora', '予想して，確かめて，説明する……物理ってカンじゃないんだね．']]); guard(tok);
    clearPanel('落下試験塔 修了', [`予想（真空）：${Rr.predict ? '○' : '×'}　予想（空気あり）：${Rr.twist ? '○' : '×'}　理由の説明：${Rr.explain ? '○' : '×'}`, mText('drop')]);
  } catch (err) { if (err !== ABORT) console.error(err); }
}

/* ===================== 推進テストトラック ===================== */
async function stageTrack() {
  const tok = newFlow();
  stageDOM(tag('基礎', '(1)(ｲ)㋒'), '推進テストトラック');
  const sc = trackScene(); mount(sc); sc.set({ m: 200, F: 400, tEnd: 5 });
  const Rr = rec('track');
  try {
    await talk([
      ['nova', 'ここは推進テストトラック．レールの摩擦は，ほぼゼロにしてある．'],
      ['nova', '質量 200 kg の台車を，推進機で一定の力 400 N で押し続ける．'],
      ['sora', '一定の力で押すんだから，一定の速さで進むんでしょ？'],
      ['nova', '右上には速さと時間の関係，v-tグラフが描かれる．まずは予想だ．']
    ]); guard(tok);
    const p = await choose({ mode: 'predict', q: '一定の力で押し続けるとき，台車の速さはどうなる？', opts: [
      { t: '一定の速さで進む', mis: 'force_speed' }, { t: 'どんどん速くなり続ける', ok: true }, { t: 'はじめは速くなるが，やがて一定の速さになる', mis: 'speed_saturate' }] }); guard(tok);
    Rr.predict = p.ok; save(); if (!p.ok) noteMis(p.opt.mis);
    await talk([['nova', '予想を記録した．推進機，点火！']]); guard(tok);
    await sc.play({ m: 200, F: 400, tEnd: 5 }); guard(tok);
    await talk([[ 'nova', p.ok ? '予想どおり．速さは増え続けた．' : '結果を見よう．速さは増え続けた．'], ['sora', 'グラフがまっすぐ右上がりだ！ 一定の力なのに，速さはどんどん上がるんだね．']]); guard(tok);
    const e = await choose({ mode: 'quiz', q: 'なぜ速さが増え続けたのだろう？', opts: [
      { t: '力の大きさが速さを決める．押す力が強いと速くなるから', mis: 'force_speed', why: '力が決めるのは速さそのものではなく，速さの変わり方（加速度）だ．もし力が速さを決めるなら，力が一定のとき速さも一定になるはずだが，そうはならなかった．' },
      { t: '押した力が台車の中にたまっていき，たまったぶん速くなるから', mis: 'impetus', why: '力は物体の中にたまるものではない．押したり引いたりしている間だけ，速さを変えるはたらきをする．このあとの実験で確かめよう．' },
      { t: '力がはたらいている間は加速度が生じる．力が一定なら加速度も一定なので，速さは一定の割合で増えるから', ok: true, why: '正しい．運動方程式 ma = F より a = 400 ÷ 200 = 2.0 m/s²．1秒ごとに速さが 2.0 m/s ずつ増える．' }] }); guard(tok);
    Rr.explain = e.ok; save();
    await talk([
      ['nova', '力が決めるのは，速さの変わり方，つまり加速度だ．v-tグラフの傾きが加速度を表している．'],
      ['nova', 'では，3秒たったところで推進機を止めたらどうなるか．'],
      ['sora', '力がなくなったら，だんだん止まるに決まってるよ．']
    ]); guard(tok);
    sc.set({ m: 200, F: 400, tOff: 3, tEnd: 6 });
    const tw = await choose({ mode: 'predict', q: '3秒たったら推進機を止める．そのあと台車はどうなる？（摩擦はほぼゼロ）', opts: [
      { t: 'だんだん遅くなって止まる', mis: 'motion_needs_force' }, { t: 'すぐに止まる', mis: 'stop_instantly' }, { t: 'そのときの速さのまま進み続ける', ok: true }] }); guard(tok);
    Rr.twist = tw.ok; save(); if (!tw.ok) noteMis(tw.opt.mis);
    await talk([['nova', '予想を記録した．点火！']]); guard(tok);
    await sc.play({ m: 200, F: 400, tOff: 3, tEnd: 6 }); guard(tok);
    await talk([
      ['sora', '止まらない！ ずっと同じ速さで進んでる！'],
      ['nova', '水平方向の力がなくなると，加速度は0になる．つまり速さは変わらない．グラフも水平になっただろう．'],
      ['nova', '摩擦がなければ，動いている物体はそのままの速さで進み続ける．これが慣性の法則だ．'],
      ['sora', 'ふだん物が止まるのは，摩擦や空気抵抗がはたらいているからなんだね．']
    ]); guard(tok);
    // 計算ミッション
    await talk([['nova', '最後は推進機の設定訓練だ．きみが入力した値で台車が走り，速度ゲートで速さを測る．'], ['nova', '摩擦はないものとして考えよう．']]); guard(tok);
    await mission(tok, 'track', {
      id: 't1', unit: 'N', setup: () => { sc.set({ m: 200, F: 0, tOff: 4, tEnd: 5.6, target: 10, askF: true }); sc.info = '目標：4.0秒後に 10 m/s'; },
      brief: [['nova', '200 kg の台車を，静止した状態から 4.0 秒で 10 m/s にしたい．'], ['sora', '10 m/s にしたいんだから，200 × 10 = 2000 N でしょ！'], ['nova', '本当にそうかな．まず加速度を考えてから，力を求めてみよう．']],
      q: '推進機の力を何 N に設定すればよい？（質量 200 kg，4.0秒で 0 → 10 m/s）',
      check: v => {
        const vm = v / 200 * 4, ok = Math.abs(vm - 10) <= 0.3;
        const o = { m: 200, F: v, tOff: 4, tEnd: 5.6, target: 10 }; o.gate = { x: 0.5 * (v / 200) * 16 + vm * 1.0, ok };
        return { ok, msg: ok ? 'ミッション成功！ 4.0秒後にちょうど 10 m/s になった．' : `4.0秒後の速さは ${vm.toFixed(1)} m/s だった．目標の 10 m/s ${vm < 10 ? 'に届かなかった' : 'を大きくこえてしまった'}．`, run: () => { sc.info = '目標：4.0秒後に 10 m/s'; return sc.play(o); } };
      },
      diag: [
        { v: 2000, calc: 'momentum', sora: true, msg: '2000 は「質量 × 速さ」だ．力は速さではなく，速さの変わり方（加速度）に関係する．まず a = 10 ÷ 4.0 を求めよう．' },
        { v: 2.5, calc: 'accel', msg: '2.5 は加速度 a の値だ．力は運動方程式 F = ma で求めよう．' },
        { v: 1960, calc: 'weight', msg: '1960 は台車の重力 mg だ．水平方向の運動なので，ここでは使わないよ．' },
        { v: 8000, calc: 'mvt', msg: '質量・速さ・時間を全部かけていないかな．' },
        { v: 50, calc: 'other', msg: '200 ÷ 4.0 になっていないかな．まず加速度 a = 速さの変化 ÷ 時間 を求めよう．' }
      ],
      hints: ['まず加速度を求めよう．a = 速さの変化 ÷ かかった時間．', '加速度がわかったら，運動方程式 F = ma で力を求めよう．'],
      solution: 'a = (10 − 0) ÷ 4.0 = 2.5 m/s²．F = ma = 200 × 2.5 = 500 N．'
    });
    await mission(tok, 'track', {
      id: 't2', unit: 's', setup: () => { sc.set({ m: 240, F: 600, tEnd: 8, target: 15 }); sc.info = '目標：15 m/s で推進機を止める'; },
      brief: [['nova', '次は止めるタイミングだ．240 kg の台車を 600 N で押す．'], ['nova', '速さが 15 m/s になった瞬間に推進機を止めたい．']],
      q: '推進機を何秒後に止めればよい？（質量 240 kg，力 600 N，目標 15 m/s）',
      check: v => {
        if (v > 30) return { ok: false, msg: '30秒より長い設定はできない．もう一度計算してみよう．' };
        const vm = 2.5 * v, ok = Math.abs(vm - 15) <= 0.3;
        const o = { m: 240, F: 600, tOff: v, tEnd: v + 1.6, target: 15 }; o.gate = { x: 0.5 * 2.5 * v * v + vm * 1.0, ok };
        return { ok, msg: ok ? 'ミッション成功！ ぴったり 15 m/s で巡航している．' : `止めたときの速さは ${vm.toFixed(1)} m/s だった．目標は 15 m/s だ．`, run: () => { sc.info = '目標：15 m/s で推進機を止める'; return sc.play(o); } };
      },
      diag: [
        { v: 2.5, calc: 'accel', msg: '2.5 は加速度だ．速さが 15 m/s になるまでの時間を求めよう．' },
        { v: 37.5, calc: 'inverse', msg: '15 × 2.5 になっていないかな．時間 = 速さの変化 ÷ 加速度 だよ．' },
        { v: 0.4, calc: 'inverse', msg: '240 ÷ 600 になっていないかな．加速度は a = F ÷ m だ．' },
        { v: 9000, calc: 'mvt', msg: '量をかけ合わせすぎていないかな．まず a = F ÷ m を求めよう．' }
      ],
      hints: ['まず加速度 a = F ÷ m を求めよう．', '静止から一定の加速度で速くなるとき，v = at．t について解こう．'],
      solution: 'a = 600 ÷ 240 = 2.5 m/s²．v = at より t = 15 ÷ 2.5 = 6.0 s．'
    });
    Rr.cleared = true; Rr.at = today(); save();
    await talk([['nova', '推進テストトラックの訓練は修了だ．'], ['sora', '力は「速さ」じゃなくて「速さの変わり方」を決める……覚えた！']]); guard(tok);
    clearPanel('推進テストトラック 修了', [`予想（押し続ける）：${Rr.predict ? '○' : '×'}　予想（止める）：${Rr.twist ? '○' : '×'}　理由の説明：${Rr.explain ? '○' : '×'}`, mText('track')]);
  } catch (err) { if (err !== ABORT) console.error(err); }
}

/* ===================== 速度・グラフ基地（motion） ===================== */
async function stageMotion() {
  const tok = newFlow(), D = STAGE_DATA.motion;
  stageDOM(tag('基礎', '(1)(ｱ)㋑㋒'), '速度・グラフ基地');
  const sc = motionScene(); mount(sc); sc.set({ v0: 2, a: 2, tEnd: 4 });
  const Rr = rec('motion');
  try {
    await talk(D.intro); guard(tok);
    const p = await choose({ mode: 'predict', q: D.predictQ, opts: D.predictOpts }); guard(tok);
    Rr.predict = p.ok; save(); if (!p.ok) noteMis(p.opt.mis);
    await talk([['nova', '予想を記録した．では，探査車を発進させよう．']]); guard(tok);
    await sc.play({ v0: 2, a: 2, tEnd: 4 }); guard(tok);
    await talk(D.afterDemo1); guard(tok);
    const e = await choose({ mode: 'quiz', q: D.explainQ, opts: D.explainOpts }); guard(tok);
    Rr.explain = e.ok; save();
    await talk(D.twistIntro); guard(tok);
    sc.set({ v0: 12, a: -3, tEnd: 4 });
    const tw = await choose({ mode: 'predict', q: D.twistQ, opts: D.twistOpts }); guard(tok);
    Rr.twist = tw.ok; save(); if (!tw.ok) noteMis(tw.opt.mis);
    await talk([['nova', '予想を記録した．ブレーキ実験を開始する．']]); guard(tok);
    await sc.play({ v0: 12, a: -3, tEnd: 4 }); guard(tok);
    await talk(D.afterDemo2); guard(tok);

    await talk([['nova', 'ここからは計算ミッションだ．v-t グラフと等加速度直線運動の式を使おう．']]); guard(tok);
    await mission(tok, 'motion', {
      id: 'm1', unit: 'm/s²',
      setup: () => sc.set({ v0: 0, a: 0, tEnd: 5, hideAns: 'a', label: '目標：5.0 s で 15 m/s' }),
      brief: [['nova', '停止している探査車を，一定の加速度で 5.0 秒後に 15 m/s にしたい．'], ['sora', '15 × 5.0 = 75 m/s² かな？'], ['nova', 'グラフの傾きを思い出して，自分で加速度を求めてみよう．']],
      q: '加速度を何 m/s² に設定すればよい？（v₀ = 0，t = 5.0 s で v = 15 m/s）',
      check: v => {
        const vend = 5 * v, ok = Math.abs(v - 3.0) <= 0.1;
        return { ok, msg: ok ? 'ミッション成功！ 5.0 秒後にちょうど 15 m/s に達した．' : `5.0 秒後の速さは ${vend.toFixed(1)} m/s だった．目標は 15 m/s だ．`, run: () => sc.play({ v0: 0, a: v, tEnd: 5, hideAns: 'a', label: '目標：5.0 s で 15 m/s' }) };
      },
      diag: [
        { v: 75, calc: 'mvt', sora: true, msg: '75 は 15 × 5.0 だ．加速度は傾きだから a = (v − v₀) ÷ t で求めよう．' },
        { v: 1 / 3, calc: 'inverse', msg: '5.0 ÷ 15 になっていないかな．わる数とわられる数が逆だ．' },
        { v: 37.5, calc: 'speed', msg: '37.5 は進んだ距離（m）だ．求めたいのは加速度だよ．' }
      ],
      hints: ['等加速度直線運動の速度の式は v = v₀ + at．', '15 = 0 + a × 5.0 を a について解こう．'],
      solution: 'a = (15 − 0) ÷ 5.0 = 3.0 m/s²．'
    });
    await mission(tok, 'motion', {
      id: 'm2', unit: 'm',
      setup: () => sc.set({ v0: 4, a: 2, tEnd: 5, hideAns: 'x', label: '目標：進んだ距離にゲート設置' }),
      brief: [['nova', '初速度 4.0 m/s，加速度 2.0 m/s² で 5.0 秒間進む．'], ['nova', '到着する位置に目標ゲートを置く．進んだ距離を計算しよう．']],
      q: '5.0 秒間に進んだ距離（変位）は何 m？（v₀ = 4.0 m/s，a = 2.0 m/s²）',
      check: v => {
        const ok = Math.abs(v - 45.0) <= 0.8;
        return { ok, msg: ok ? 'ミッション成功！ 探査車がゲートをぴったり通過した．' : `入力した ${v.toFixed(1)} m のゲートには合わなかった．グラフの台形の面積をもう一度見よう．`, run: () => sc.play({ v0: 4, a: 2, tEnd: 5, hideAns: 'x', gate: { x: v, ok } }) };
      },
      diag: [
        { v: 70, calc: 'area_half', msg: '70 は 14 × 5.0（長方形）だ．最初の速さが 4.0 m/s なので，上の三角形の½を忘れないでね．' },
        { v: 20, calc: 'area_half', msg: '20 は v₀t の長方形だけだ．加速で増えた三角形 ½at² も足そう．' },
        { v: 25, calc: 'area_half', msg: '25 は ½at² の三角形だけだ．初速度による長方形 v₀t も足そう．' },
        { v: 14, calc: 'speed', msg: '14 は 5.0 秒後の速さ（m/s）だ．求めたいのは距離（m）だよ．' }
      ],
      hints: ['x = v₀t + ½at² を使うか，v-t グラフの台形の面積を求めよう．', 'v₀t = 4.0 × 5.0 = 20，½at² = ½ × 2.0 × 5.0² = 25．この2つを足すと？'],
      solution: 'x = 4.0 × 5.0 + ½ × 2.0 × 5.0² = 20 + 25 = 45.0 m．'
    });
    await mission(tok, 'motion', {
      id: 'm3', unit: 'm/s²',
      note: '進む向きを正（＋）とし，テンキーの「±」で負号を入れよう．',
      setup: () => sc.set({ v0: 12, a: 0, tEnd: 4, hideAns: 'a', label: '目標：4.0 s でちょうど停止' }),
      brief: [['nova', '最後はブレーキの計算だ．12 m/s で走る探査車を，4.0 秒後にちょうど停止させたい．'], ['nova', '進む向きを正として，負号も含めて加速度を入力しよう．']],
      q: '必要な加速度は何 m/s²？（v₀ = 12 m/s，t = 4.0 s で v = 0 m/s）',
      check: v => {
        const vend = 12 + 4 * v, ok = Math.abs(v - (-3.0)) <= 0.1;
        return { ok, msg: ok ? 'ミッション成功！ 4.0 秒後にぴったり停止した．' : `4.0 秒後の速度は ${vend.toFixed(1)} m/s だった．目標は 0 m/s だ．`, run: () => sc.play({ v0: 12, a: v, tEnd: 4, hideAns: 'a', label: '目標：4.0 s で停止' }) };
      },
      diag: [
        { v: 3.0, calc: 'sign', msg: '大きさ 3.0 は合っている．ただし減速なので，進む向きを正にすると符号はマイナス（−）になるよ．' },
        { v: -48, calc: 'inverse', msg: '−12 × 4.0 になっていないかな．a = (0 − 12) ÷ 4.0 だよ．' },
        { v: 48, calc: 'inverse', msg: 'かけ算とわり算，そして符号を見直そう．' }
      ],
      hints: ['a = (後の速度 − 初めの速度) ÷ 時間．', '後の速度は 0，初めは 12 なので (0 − 12) ÷ 4.0 を計算しよう．'],
      solution: 'a = (0 − 12) ÷ 4.0 = −3.0 m/s²．'
    });
    Rr.cleared = true; Rr.at = today(); save();
    await talk(D.outro); guard(tok);
    clearPanel('速度・グラフ基地 修了', [`予想（加速）：${Rr.predict ? '○' : '×'}　予想（減速）：${Rr.twist ? '○' : '×'}　理由の説明：${Rr.explain ? '○' : '×'}`, mText('motion')]);
  } catch (err) { if (err !== ABORT) console.error(err); }
}

/* ===================== つり合いラボ（balance） ===================== */
async function stageBalance() {
  const tok = newFlow(), D = STAGE_DATA.balance;
  stageDOM(tag('基礎', '(1)(ｲ)㋐㋑'), 'つり合いラボ');
  const sc = balanceScene(); mount(sc); sc.set({ mode: 'pair', m: 2.0, showAR: false });
  const Rr = rec('balance');
  try {
    await talk(D.intro); guard(tok);
    const p = await choose({ mode: 'predict', q: D.predictQ, opts: D.predictOpts }); guard(tok);
    Rr.predict = p.ok; save(); if (!p.ok) noteMis(p.opt.mis);
    await talk([['nova', '予想を記録した．作用・反作用の矢印を重ねて表示しよう．']]); guard(tok);
    await sc.play({ mode: 'pair', m: 2.0, showAR: true }); guard(tok);
    await talk(D.afterDemo1); guard(tok);
    const e = await choose({ mode: 'quiz', q: D.explainQ, opts: D.explainOpts }); guard(tok);
    Rr.explain = e.ok; save();
    await talk(D.twistIntro); guard(tok);
    sc.set({ mode: 'friction', m: 2.0, mu: 0.5, Fpull: 4.0 });
    const tw = await choose({ mode: 'predict', q: D.twistQ, opts: D.twistOpts }); guard(tok);
    Rr.twist = tw.ok; save(); if (!tw.ok) noteMis(tw.opt.mis);
    await talk([['nova', '予想を記録した．ばねばかりで 4.0 N をかけてみよう．']]); guard(tok);
    await sc.play({ mode: 'friction', m: 2.0, mu: 0.5, Fpull: 4.0 }); guard(tok);
    await talk(D.afterDemo2); guard(tok);

    await talk([['nova', 'ここからは計算ミッションだ．重力加速度 g = 9.8 m/s² とする．']]); guard(tok);
    await mission(tok, 'balance', {
      id: 'b1', unit: 'N',
      setup: () => sc.set({ mode: 'hang', m: 5.0, hangT: null, note: '1本あたりの張力を設定' }),
      brief: [['nova', '質量 5.0 kg の荷物を，2本の鉛直なひもで対称に吊り下げて静止させたい．'], ['sora', '重力は 5.0 × 9.8 = 49 N だから，1本にも 49 N かかるよね？'], ['nova', 'ひもが2本で分担している点に注意して計算してみよう．']],
      q: '1本のひもが引く張力は何 N？（質量 5.0 kg，2本の鉛直なひもで対称に静止，g = 9.8 m/s²）',
      check: v => {
        const ans = 24.5, ok = Math.abs(v - ans) <= 0.5;
        const out = ok ? 'ok' : v < ans ? 'low' : 'high';
        return { ok, msg: ok ? 'ミッション成功！ 2本の張力 49 N と重力がぴったりつり合った．' : (out === 'low' ? '張力が足りず，荷物が下がってしまった．' : '張力が大きすぎて，荷物が引き上げられてしまった．'), run: () => sc.play({ mode: 'hang', m: 5.0, hangT: v, hangOut: out }) };
      },
      diag: [
        { v: 49, calc: 'half', sora: true, msg: '49 は2本分の合計（重力 mg）だ．ひもは2本あるので 2 でわろう．' },
        { v: 2.5, calc: 'weight', msg: '2.5 は 5.0 ÷ 2 だ．質量を重力 N に直すために g = 9.8 をかけよう．' },
        { v: 98, calc: 'tension_double', msg: 'ひもは2本なので，1本あたりの負担は半分になるよ．' }
      ],
      hints: ['まず荷物の重力 W = mg を求めよう．', '上向きの力 2T と下向きの重力 W がつり合うので 2T = 49．'],
      solution: 'W = 5.0 × 9.8 = 49.0 N．2T = W より T = 49.0 ÷ 2 = 24.5 N．'
    });
    await mission(tok, 'balance', {
      id: 'b2', unit: 'N',
      setup: () => sc.set({ mode: 'friction', m: 4.0, mu: 0.4, Fpull: 10.0 }),
      brief: [['nova', '水平な台に 4.0 kg の箱がある（静止摩擦係数 μ = 0.40）．'], ['nova', '水平に 10 N で引いたが，箱は動かなかった．このときの静止摩擦力を求めよう．']],
      q: '箱が静止しているとき，はたらいている静止摩擦力は何 N？（m = 4.0 kg，μ = 0.40，引く力 10 N）',
      check: v => {
        const ok = Math.abs(v - 10.0) <= 0.3;
        return { ok, msg: ok ? 'ミッション成功！ 引く力 10 N と静止摩擦力 10 N がつり合っている．' : '動いていないときは，引く力と摩擦力の大きさは等しいよ．', run: () => sc.play({ mode: 'friction', m: 4.0, mu: 0.4, Fpull: 10.0 }) };
      },
      diag: [
        { v: 15.68, calc: 'mu_mg', msg: '15.7 は動き出す直前の「最大摩擦力 μN」だ．今 10 N で静止しているので，つり合う大きさを答えよう．' },
        { v: 39.2, calc: 'weight', msg: '39.2 は箱の重力 mg だ．水平方向の静止摩擦力とは別の力だよ．' },
        { v: 1.6, calc: 'weight', msg: 'g = 9.8 をかけ忘れていないかな．そもそも今は最大値に達していないよ．' }
      ],
      hints: ['まず最大摩擦力 μN = 0.40 × 4.0 × 9.8 を計算して，10 N より大きいか確かめよう．', '箱は静止しているので，水平方向の力はつり合っている．'],
      solution: '最大摩擦力 μN = 0.40 × 39.2 = 15.68 N > 10 N．よって箱は動かず，静止摩擦力は引く力とつり合って 10 N．'
    });
    await mission(tok, 'balance', {
      id: 'b3', unit: 'N',
      setup: () => sc.set({ mode: 'friction', m: 4.0, mu: 0.4, Fpull: 0 }),
      brief: [['nova', '最後に，同じ 4.0 kg の箱（μ = 0.40）をすべり出させる限界の力を求めよう．'], ['nova', '入力した力で箱を引いて確かめる．']],
      q: '箱が動き出す直前の引く力（最大摩擦力）は何 N？（m = 4.0 kg，μ = 0.40，g = 9.8 m/s²）',
      check: v => {
        const fmax = 0.4 * 4.0 * G, ok = Math.abs(v - fmax) <= 0.4;
        return { ok, msg: ok ? 'ミッション成功！ 約 15.7 N が動き出す限界（最大摩擦力）だ．' : (v < fmax ? `${v.toFixed(1)} N ではまだ動き出さない．` : `${v.toFixed(1)} N は最大摩擦力をこえて滑ってしまった．`), run: () => sc.play({ mode: 'friction', m: 4.0, mu: 0.4, Fpull: v }) };
      },
      diag: [
        { v: 1.6, calc: 'weight', msg: '1.6 は μ × m だ．垂直抗力 N = mg の g = 9.8 をかけよう．' },
        { v: 39.2, calc: 'mu_mg', msg: '39.2 は垂直抗力 N = mg の値だ．さらに μ = 0.40 をかけよう．' },
        { v: 10, calc: 'other', msg: '10 N ではまだ静止したままだ．最大摩擦力 μN を計算しよう．' }
      ],
      hints: ['最大摩擦力は F₀ = μN で求められる．', '水平な台では垂直抗力 N = mg = 4.0 × 9.8 = 39.2 N．'],
      solution: 'N = 4.0 × 9.8 = 39.2 N．F₀ = μN = 0.40 × 39.2 = 15.68 N（約 15.7 N）．'
    });
    Rr.cleared = true; Rr.at = today(); save();
    await talk(D.outro); guard(tok);
    clearPanel('つり合いラボ 修了', [`予想（作用反作用）：${Rr.predict ? '○' : '×'}　予想（静止摩擦）：${Rr.twist ? '○' : '×'}　理由の説明：${Rr.explain ? '○' : '×'}`, mText('balance')]);
  } catch (err) { if (err !== ABORT) console.error(err); }
}

/* ===================== エネルギーコースター（energy） ===================== */
async function stageEnergy() {
  const tok = newFlow(), D = STAGE_DATA.energy;
  stageDOM(tag('基礎', '(1)(ｳ)㋐㋑'), 'エネルギーコースター');
  const sc = energyScene(); mount(sc); sc.setPair(0);
  const Rr = rec('energy');
  try {
    await talk(D.intro); guard(tok);
    const p = await choose({ mode: 'predict', q: D.predictQ, opts: D.predictOpts }); guard(tok);
    Rr.predict = p.ok; save(); if (!p.ok) noteMis(p.opt.mis);
    await talk([['nova', '予想を記録した．2台同時に放してみよう．']]); guard(tok);
    await sc.playPair(); guard(tok);
    await talk(D.afterDemo1); guard(tok);
    const e = await choose({ mode: 'quiz', q: D.explainQ, opts: D.explainOpts }); guard(tok);
    Rr.explain = e.ok; save();
    await talk(D.twistIntro); guard(tok);
    sc.setPair(0.4);
    const tw = await choose({ mode: 'predict', q: D.twistQ, opts: D.twistOpts }); guard(tok);
    Rr.twist = tw.ok; save(); if (!tw.ok) noteMis(tw.opt.mis);
    await talk([['nova', '予想を記録した．摩擦区間を入れて実験開始だ．']]); guard(tok);
    await sc.playPair(); guard(tok);
    await talk(D.afterDemo2); guard(tok);

    await talk([['nova', 'ここからは計算ミッションだ．力学的エネルギー保存と仕事の関係を使おう（g = 9.8 m/s²）．']]); guard(tok);
    await mission(tok, 'energy', {
      id: 'e1', unit: 'm/s',
      setup: () => sc.setPair(0, 10.0, 'v'),
      brief: [['nova', '摩擦のないレールで，高さ 10.0 m から台車を静かに放す．'], ['sora', 'v² = 2 × 9.8 × 10 = 196 だから……速さは 196 m/s だね！'], ['nova', '最後にルートを取り忘れていないか気をつけて計算しよう．']],
      q: '最下点（高さ 0 m）での速さは何 m/s？（高さ 10.0 m，摩擦なし，g = 9.8 m/s²）',
      check: v => {
        const ok = Math.abs(v - 14.0) <= 0.3;
        return { ok, msg: ok ? 'ミッション成功！ 最下点での速さは 14.0 m/s だ．' : `計算した ${v.toFixed(1)} m/s はエネルギー保存の値と合わない．`, run: () => { sc.setPair(0, 10.0, 'v'); return sc.playPair(); } };
      },
      diag: [
        { v: 196, calc: 'sqrt', sora: true, msg: '196 は v² の値だ．最後に √（ルート）を取って 14.0 m/s にしよう．' },
        { v: Math.sqrt(98), calc: 'energy_half', msg: '½mv² の ½ を落としていないかな．v² = 2gh だよ．' },
        { v: 98, calc: 'half_sqrt', msg: '98 は gh の値だ．2倍して √ を取ろう．' }
      ],
      hints: ['mgh = ½mv² より質量 m を消すと v² = 2gh．', 'v = √(2 × 9.8 × 10.0) = √196．'],
      solution: 'mgh = ½mv² より v = √(2gh) = √(2 × 9.8 × 10.0) = √196 = 14.0 m/s．'
    });
    await mission(tok, 'energy', {
      id: 'e2', unit: 'm',
      setup: () => sc.setPair(0, 2.5, 'h'),
      brief: [['nova', '次は逆だ．高さ 0 m から速さ 7.0 m/s で摩擦のない坂を上らせる．'], ['nova', '到達する最高の高さは何 m になるだろう．']],
      q: '最高点の高さは何 m？（初速 7.0 m/s，摩擦なし，g = 9.8 m/s²）',
      check: v => {
        const ok = Math.abs(v - 2.5) <= 0.1;
        return { ok, msg: ok ? 'ミッション成功！ ぴったり 2.5 m まで上った．' : `計算した ${v.toFixed(2)} m はエネルギー保存の値と合わない．`, run: () => { sc.setPair(0, 2.5, 'h'); return sc.playPair(); } };
      },
      diag: [
        { v: 5.0, calc: 'energy_half', msg: '5.0 は v² ÷ g だ．運動エネルギーの ½ を忘れないでね．' },
        { v: 49, calc: 'speed', msg: '49 は v² の値だ．2g = 19.6 でわろう．' },
        { v: 7.0 / (2 * G), calc: 'energy_sq', msg: '速さ v を2乗し忘れていないかな．½mv² だよ．' }
      ],
      hints: ['½mv² = mgh より h = v² ÷ (2g)．', '7.0² = 49．2g = 19.6．'],
      solution: 'h = 7.0² ÷ (2 × 9.8) = 49 ÷ 19.6 = 2.5 m．'
    });
    await mission(tok, 'energy', {
      id: 'e3', unit: 'm',
      setup: () => sc.setBrake(10, 2, 20, 5),
      brief: [['nova', '最後は摩擦ブレーキだ．質量 2.0 kg の台車が速さ 10 m/s で摩擦面に入り，一定の動摩擦力 20 N を受けて止まる．'], ['nova', '止まるまでに進む距離に旗を立てよう．']],
      q: '台車が止まるまでに進む距離は何 m？（m = 2.0 kg，v₀ = 10 m/s，f = 20 N）',
      check: v => {
        const ok = Math.abs(v - 5.0) <= 0.2;
        return { ok, msg: ok ? 'ミッション成功！ ちょうど 5.0 m で台車が止まった．' : `台車は 5.0 m で止まった．旗の位置 ${v.toFixed(1)} m とはずれてしまった．`, run: () => sc.playBrake(10, 2, 20, v) };
      },
      diag: [
        { v: 10, calc: 'energy_half', msg: '10 m は mv² ÷ f で計算していないかな．運動エネルギーは ½mv² = 100 J だよ．' },
        { v: 0.5, calc: 'energy_sq', msg: '速さ v を2乗し忘れていないかな．K = ½mv² だよ．' },
        { v: 100, calc: 'energy_work', msg: '100 は運動エネルギー（J）だ．摩擦力の大きさ 20 N でわって距離を求めよう．' }
      ],
      hints: ['はじめの運動エネルギー K = ½mv² がすべて摩擦の仕事 f × x に変わる．', 'K = ½ × 2.0 × 10² = 100 J．100 = 20 × x を解こう．'],
      solution: 'K = ½ × 2.0 × 10² = 100 J．fx = K より x = 100 ÷ 20 = 5.0 m．'
    });
    Rr.cleared = true; Rr.at = today(); save();
    await talk(D.outro); guard(tok);
    clearPanel('エネルギーコースター 修了', [`予想（摩擦なし）：${Rr.predict ? '○' : '×'}　予想（摩擦あり）：${Rr.twist ? '○' : '×'}　理由の説明：${Rr.explain ? '○' : '×'}`, mText('energy')]);
  } catch (err) { if (err !== ABORT) console.error(err); }
}

