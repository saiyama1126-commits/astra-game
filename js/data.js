'use strict';

/* ページ（科目）の定義 */
const COURSES = [
  { id: 'kiso', name: '物理基礎', grade: '目安：高1', badge: 'ki', desc: '地上訓練センター（力学5訓練＋修了試験）と物理基礎の区画を表示する．' },
  { id: 'butsuri', name: '物理', grade: '目安：高2・高3', badge: 'bu', desc: '推進・航法区画（力学6訓練＋修了試験）を表示する．地上訓練は復習できる．' },
  { id: 'all', name: '統合物理', grade: '目安：全学年', badge: 'al', desc: '物理基礎と物理の両方を，分野ごとにまとめて表示する．' }
];
const COURSE_MAP = Object.fromEntries(COURSES.map(c => [c.id, c]));
const FIELDS = ['力学', '熱', '波', '電磁気', '原子'];

const MIS = {
  // 既存（落下・運動の法則・修了試験）
  heavy_faster: '重い物ほど速く落ちる', light_faster: '軽い物ほど速く落ちる', no_gravity_vacuum: '真空中では重力がはたらかない',
  gravity_same: '重力の大きさは質量によらず同じ', air_no_effect: '空気があっても落ち方は変わらない',
  force_speed: '力の大きさが速さを決める', speed_saturate: '力を加え続けても速さはやがて一定になる', impetus: '押した力が物体の中にたまる',
  motion_needs_force: '動き続けるには力が必要', stop_instantly: '力がなくなるとすぐ止まる',
  force_at_top: '投げ上げた物体に「投げた力」が残る', rest_no_force: '止まった瞬間には力がはたらかない',
  moving_force: '動いている向きに必ず力がはたらく', moon_no_gravity: '月には重力がない',
  // 運動の表し方
  vt_slope_distance: 'v-tグラフの傾きを距離と思う', vt_height_accel: 'v-tグラフの高さが加速度だと思う',
  vt_area_slope: 'v-tグラフの面積と傾きを取り違える', const_v_accel: '等速直線運動でも加速度があると思う',
  // つり合い・作用反作用・摩擦
  normal_always_mg: '垂直抗力は常に重力 mg と等しいと思う', action_reaction_balance: '作用・反作用とつり合いを混同する',
  friction_always_muN: '静止中も常に最大摩擦力 μN がはたらくと思う', no_normal_force: '置いた物体に垂直抗力が見えない',
  // 力学的エネルギー
  heavy_faster_ramp: '重い物体ほど斜面の下で速くなると思う', energy_not_conserved_slope: '斜面や摩擦とエネルギー保存の誤解',
  friction_no_loss: '摩擦があっても力学的エネルギーが保存すると思う', energy_top_zero: '高い所にある物体のエネルギーを0と思う',
  // 投射
  proj_horiz_slows: '水平投射で水平方向の速さが落ちると思う', proj_heavy_far: '重い物体ほど遠くへ飛ぶと思う',
  proj_45_always_best: '高低差にかかわらず45°／高角ほど遠くへ飛ぶと思う', proj_drop_slower: '水平投射は自由落下より遅く着地すると思う',
  // 剛体のつり合い
  moment_no_arm: '力の大きさだけで回転のしやすさが決まると思う', moment_weight_ignore: '一様な棒自身の重さを忘れてしまう',
  moment_wrong_sign: '時計回りと反時計回りの向きを取り違える', cg_midpoint_always: '重心の位置と支点の関係の誤解',
  // 運動量
  momentum_lost_collision: '衝突や合体で運動量の合計が減ると思う', heavy_pushes_harder: '衝突時に重い側がより大きな力を与えると思う',
  e_always_1: 'どんな衝突でも運動エネルギーが保存すると思う',
  // 円運動
  centrifugal_real: '外から見ても外向きの力（遠心力）がはたらくと思う', circ_const_v_no_accel: '速さ一定なら加速度は0と思う',
  tangent_pull: '糸が切れたあと曲線を描いて飛ぶと思う', centripetal_extra_force: '張力や重力とは別に向心力があると思う',
  // 単振動
  shm_period_amp: '振幅を大きくすると周期が長くなると思う', shm_period_mass_pendulum: '単振り子はおもりが重いほど周期が長いと思う',
  shm_accel_zero_end: '折り返し点で加速度も0になると思う', shm_max_v_end: '折り返し点で速さが最大になると思う',
  // 万有引力
  orbit_no_gravity: '宇宙ステーションには重力がはたらいていないと思う', orbit_faster_far: '遠い軌道ほど速い・重力が小さいと思う',
  kepler_const_speed: '楕円軌道でも惑星は一定の速さで回ると思う', orbit_needs_thrust: '軌道を回り続けるには噴射が必要と思う'
};

const CALC = {
  half: '½の扱い', sqrt: 'ルート（√）の取り忘れ', half_sqrt: '½とルートの両方', speed: '時間・距離と速さの取り違え',
  square: '2乗の取り忘れ', momentum: '力・速度変化と「質量×速さ」の取り違え', accel: '加速度と力・時間の取り違え',
  weight: '重力 mg の扱いミス', mvt: '量をすべてかけてしまう', inverse: 'かけ算とわり算の逆転', other: 'その他の式の立て方',
  area_half: 'グラフの面積（長方形・三角形）の取り違え', sign: '向き・符号（＋／−）の付け忘れ',
  tension_double: 'ひもの本数による力の分担ミス', mu_mg: '静止摩擦力と最大摩擦力 μN の混同',
  energy_half: '運動エネルギー ½mv² の½忘れ', energy_sq: '運動エネルギーの2乗忘れ', energy_work: '仕事とエネルギー・距離の混同',
  trig: 'sin と cos の取り違え', moment_arm: 'うでの長さ（垂線の距離）の取り違え',
  ke_vs_p: '運動量保存とエネルギー保存の混同', centripetal_r: '半径 r でわる・かけるミス',
  omega_v: '角速度（角振動数）ω と速さ v の取り違え', two_pi: '2π のかけ忘れ・わり忘れ', sqrt_inv: '√ の中の分子・分母の逆転'
};

/* ===================== 修了試験（問題データ） ===================== */
const BOSS_Q = [
  // 物理基礎（8問．featured: true の5問を統合物理の混合試験にも出題）
  { course: 'kiso', featured: true, type: 'mc', q: 'ボールを真上に投げ上げた．最高点に達した瞬間，ボールにはたらいている力は？（空気抵抗は考えない）', opts: [
    { t: '上向きの「投げた力」と，下向きの重力', mis: 'force_at_top', why: '投げた力は，手から離れた瞬間になくなる．ボールが上に進むのは，力のせいではなく上向きの速さをもっていたからだ．' },
    { t: '下向きの重力だけ', ok: true, why: '正しい．手を離れたあと，ボールにふれているものはない．はたらくのは重力だけだ．最高点でも重力ははたらいている．' },
    { t: '止まっているので，力ははたらいていない', mis: 'rest_no_force', why: '止まるのは一瞬だけだ．重力がはたらいているから，次の瞬間には下向きに動き出す．' }] },
  { course: 'kiso', featured: true, type: 'mc', pre: [['sora', '氷の上をすべるパックには，進む向きに力がはたらいてるはず！']], q: '摩擦のない氷の上を，パックが一定の速さですべっている．パックにはたらく水平方向の力は？', opts: [
    { t: '進む向きの力がはたらいている', mis: 'moving_force', why: '一定の速さで進むのに，進む向きの力は必要ない．もし進む向きに力がはたらいていたら，パックはどんどん速くなるはずだ．' },
    { t: '進む向きと逆向きの力がはたらいている', why: '逆向きの力がはたらいていたら，パックはだんだん遅くなるはずだ．摩擦がないので，その力もない．' },
    { t: '水平方向の力ははたらいていない', ok: true, why: '正しい．摩擦がないので水平方向の力はない．力がはたらかないから，速さも向きも変わらずに進み続ける（慣性の法則）．' }] },
  { course: 'kiso', featured: true, type: 'num', q: '質量 50 kg の物体に，水平に 150 N の力を加えた（摩擦なし）．加速度の大きさは何 m/s²？', unit: 'm/s²', ans: 3.0, tol: 0.05,
    sol: '運動方程式 ma = F より，a = 150 ÷ 50 = 3.0 m/s²．',
    hints: ['運動方程式 ma = F を使おう．'],
    diag: [{ v: 7500, calc: 'mvt', msg: '50 × 150 になっていないかな．a = F ÷ m だよ．' }, { v: 1 / 3, calc: 'inverse', msg: '50 ÷ 150 になっていないかな．わる数とわられる数が逆だ．' }, { v: 490, calc: 'weight', msg: '490 は物体の重力 mg だ．水平の運動では使わないよ．' }] },
  { course: 'kiso', featured: true, type: 'num', q: '高さ 78.4 m の崖の上から，小石を静かに落とした．何秒後に地面に着く？（g = 9.8 m/s²，空気抵抗なし）', unit: 's', ans: 4.0, tol: 0.05,
    sol: '78.4 = ½ × 9.8 × t² より t² = 16．t = 4.0 s．',
    hints: ['落下距離は y = ½gt²．'],
    diag: [{ v: 8.0, calc: 'half_sqrt', msg: '8.0 は 78.4 ÷ 9.8 だ．½とルートを見直そう．' }, { v: 16, calc: 'sqrt', msg: '16 は t² の値だ．ルートを取り忘れていないかな．' }, { v: Math.sqrt(8), calc: 'half', msg: '½の扱いを見直そう．2y = gt² だよ．' }, { v: 39.2, calc: 'speed', msg: 'それは速さの値だ．求めたいのは時間だよ．' }] },
  { course: 'kiso', type: 'mc', q: '大気がほとんどない月面で，ハンマーと鳥の羽を同じ高さから同時に放すと？', opts: [
    { t: 'ハンマーが先に着く', mis: 'heavy_faster', why: '月面には大気がほとんどないので，空気抵抗がはたらかない．重さによらず同じ加速度で落ちる．' },
    { t: '同時に着く', ok: true, why: '正しい．空気抵抗がはたらかないので，同じ加速度で落ちる．1971年のアポロ15号の月面で，宇宙飛行士が実際にこの実験をしている．' },
    { t: '羽はふわふわ漂って，なかなか落ちない', mis: 'moon_no_gravity', why: '月にも重力はある（地球の約6分の1）．羽がふわふわするのは，空気があるときの話だ．' }] },
  { course: 'kiso', type: 'mc', q: '等加速度直線運動の v-t グラフで，「傾き」と「グラフの下の面積」がそれぞれ表すものは？', opts: [
    { t: '傾き＝距離，面積＝加速度', mis: 'vt_slope_distance', why: '傾き Δv ÷ Δt が加速度，面積（速さ×時間）が変位だ．' },
    { t: '傾き＝加速度，面積＝変位（進んだ距離）', ok: true, why: '正しい．x = v₀t + ½at² はそのまま v-t グラフの下の台形の面積に等しい．' },
    { t: '傾き＝速さ，面積＝力', mis: 'vt_area_slope', why: '縦軸の値が速さ v であり，面積は変位を表す．' }] },
  { course: 'kiso', type: 'mc', q: '机の上に静かに置いた本にはたらく重力（地球が本を引く力）の反作用はどれか？', opts: [
    { t: '机が本を上向きに押す垂直抗力', mis: 'action_reaction_balance', why: '重力と垂直抗力はどちらも「本」にはたらくつり合いの2力だ．反作用ではない．' },
    { t: '本が机を下向きに押す力', mis: 'normal_always_mg', why: 'それは「机が本を押す垂直抗力」の反作用だ．' },
    { t: '本が地球を上向きに引く力', ok: true, why: '正しい．「地球が本を引く」の主語と目的語を入れ替えた「本が地球を引く」が反作用だ．' }] },
  { course: 'kiso', featured: true, type: 'num', q: '質量 4.0 kg の物体が速さ 5.0 m/s で動いている．運動エネルギーは何 J？', unit: 'J', ans: 50.0, tol: 0.5,
    sol: 'K = ½mv² = ½ × 4.0 × 5.0² = 50.0 J．',
    hints: ['運動エネルギーは K = ½mv²．'],
    diag: [{ v: 100, calc: 'energy_half', msg: '100 は mv² だ．½ をかけ忘れていないかな．' }, { v: 10, calc: 'energy_sq', msg: '速さ v の 2乗を忘れていないかな．' }, { v: 20, calc: 'energy_sq', msg: 'mv の値だ．K = ½mv² で計算しよう．' }] },
  // 物理（8問．featured: true の5問を統合物理の混合試験にも出題）
  { course: 'butsuri', featured: true, type: 'mc', q: '同じ高さから，水平投射した球と真下に自由落下させた球を同時に放した（空気抵抗なし）．着地するのは？', opts: [
    { t: '自由落下の球が先に着く', mis: 'proj_drop_slower', why: '水平と鉛直の運動は独立している．鉛直方向はどちらも自由落下と同じだ．' },
    { t: '2つは同時に着く', ok: true, why: '正しい．運動の独立性により，落下時間は高さ h だけで決まり t = √(2h ÷ g) になる．' },
    { t: '水平投射の球が先に着く', mis: 'proj_horiz_slows', why: '横に撃ち出しても重力加速度 g は変わらないので同時になる．' }] },
  { course: 'butsuri', featured: true, type: 'num', q: '軽い棒の支点から左 2.0 m に 30 N のおもりを掛けた．右 1.5 m に何 N を掛けると水平につり合う？', unit: 'N', ans: 40.0, tol: 0.5,
    sol: 'モーメントのつり合い 30 × 2.0 = F × 1.5 より F = 40.0 N．',
    hints: ['左のモーメント＝右のモーメント（F × d）．'],
    diag: [{ v: 30, calc: 'moment_arm', msg: 'うでの長さが 2.0 m と 1.5 m で違うよ．' }, { v: 22.5, calc: 'inverse', msg: '30 × 1.5 ÷ 2.0 になっていないかな．F = 60 ÷ 1.5 だ．' }, { v: 60, calc: 'other', msg: '60 はモーメントそのものだ．1.5 m でわろう．' }] },
  { course: 'butsuri', featured: true, type: 'num', q: '質量 4.0 kg の物体が 3.0 m/s で進み，静止している 2.0 kg の物体と衝突して合体した（外力なし）．合体後の速さは何 m/s？', unit: 'm/s', ans: 2.0, tol: 0.1,
    sol: '運動量保存 4.0 × 3.0 = (4.0 + 2.0) V より V = 12 ÷ 6.0 = 2.0 m/s．',
    hints: ['衝突前の運動量＝衝突後の運動量．合計質量は 6.0 kg．'],
    diag: [{ v: 6.0, calc: 'half', msg: '2.0 kg だけでわっていないかな．合体後の質量は 6.0 kg だ．' }, { v: 12, calc: 'momentum', msg: '12 は運動量の合計だ．合計質量 6.0 kg でわろう．' }] },
  { course: 'butsuri', type: 'mc', q: '外力のない空間で2つの物体が衝突して合体したとき，系全体で必ず保存するものは？', opts: [
    { t: '運動量の合計と運動エネルギーの両方', mis: 'e_always_1', why: '合体（e = 0）では運動エネルギーは熱や音に変わって減ってしまう．' },
    { t: '運動量の合計だけ', ok: true, why: '正しい．作用・反作用により内力の力積の和が 0 になるため，運動量は必ず保存する．' },
    { t: 'どちらも保存せず減る', mis: 'momentum_lost_collision', why: '運動エネルギーは減るが，運動量の合計は保存する．' }] },
  { course: 'butsuri', featured: true, type: 'mc', q: '水平面上で等速円運動しているおもりの糸が切れた瞬間，おもりはどう動く？（摩擦・空気抵抗なし）', opts: [
    { t: '中心から外側へまっすぐ飛ぶ', mis: 'centrifugal_real', why: '静止系から見れば外向きの力はない．その瞬間の速度の向きに進む．' },
    { t: 'その瞬間の接線方向へ等速直線運動する', ok: true, why: '正しい．向心力がなくなるため，慣性の法則でその瞬間の速度の向きへ真っ直ぐ進む．' },
    { t: 'しばらく円に沿って曲がりながら飛ぶ', mis: 'tangent_pull', why: '中心向きに引く力が消えた瞬間から曲がらなくなる．' }] },
  { course: 'butsuri', type: 'num', q: '半径 4.0 m の円周上を，質量 2.0 kg の物体が速さ 6.0 m/s で等速円運動している．必要な向心力は何 N？', unit: 'N', ans: 18.0, tol: 0.5,
    sol: 'F = mv² ÷ r = 2.0 × 6.0² ÷ 4.0 = 72 ÷ 4.0 = 18.0 N．',
    hints: ['向心力の公式は F = mv² ÷ r．'],
    diag: [{ v: 3.0, calc: 'square', msg: '速さ v を 2乗し忘れていないかな．' }, { v: 72, calc: 'centripetal_r', msg: '72 は mv² だ．半径 4.0 m でわろう．' }, { v: 9.0, calc: 'energy_half', msg: '向心力には ½ は付かないよ．' }] },
  { course: 'butsuri', featured: true, type: 'mc', q: '同じ長さ l の単振り子で，おもりの質量だけを 4倍にしたとき周期はどうなる？（小角近似）', opts: [
    { t: '変わらない（1倍）', ok: true, why: '正しい．単振り子の周期は T = 2π√(l ÷ g) であり，質量にはよらない．' },
    { t: '2倍に長くなる', mis: 'shm_period_mass_pendulum', why: 'それはばね振り子の場合だ．単振り子は復元力も重力で質量が消える．' },
    { t: '半分に短くなる', mis: 'shm_period_amp', why: '質量に依存しないため周期は変わらない．' }] },
  { course: 'butsuri', type: 'mc', q: '地球のまわりを回る国際宇宙ステーション（高度約400 km）内の宇宙飛行士が浮いている理由は？', opts: [
    { t: '高度400 kmには地球の重力がほぼないから', mis: 'orbit_no_gravity', why: '高度400 kmでも地球の重力は地表の約89%はたらいている．' },
    { t: '衛星も飛行士も一緒に地球へ向かって落ち続けているから', ok: true, why: '正しい．万有引力が向心力となり，自由落下し続けているため無重量状態に見える．' },
    { t: '常に逆向きの噴射で重力を打ち消しているから', mis: 'orbit_needs_thrust', why: '円軌道上では推進機を噴射し続けなくても回り続けられる．' }] }
];

/* ===================== ハブ（施設・区画データ） ===================== */
const FAC = [
  // 物理基礎：地上訓練センター（力学）
  { id: 'motion', name: '速度・グラフ基地', field: '力学', courses: ['kiso'], tg: [['基礎', '(1)(ｱ)㋑㋒ 運動の表し方']], shortTg: [['基礎', '(1)(ｱ)']], desc: 'v-t グラフの傾きと面積から，加速度と進んだ距離（変位）を読み解こう．', run: () => stageMotion(), icon: 'graph' },
  { id: 'balance', name: 'つり合いラボ', field: '力学', courses: ['kiso'], tg: [['基礎', '(1)(ｲ)㋐㋑ 力のつり合い']], shortTg: [['基礎', '(1)(ｲ)㋑']], desc: '力のつり合いと作用・反作用の違い，静止摩擦力を実験で確かめよう．', run: () => stageBalance(), icon: 'lab' },
  { id: 'track', name: '推進テストトラック', field: '力学', courses: ['kiso'], tg: [['基礎', '(1)(ｲ)㋒ 運動の法則']], shortTg: [['基礎', '(1)(ｲ)㋒']], desc: '一定の力で押し続けると，台車はどう動く？ v-t グラフで確かめ，推進機の出力を計算で決めよう．', run: () => stageTrack(), icon: 'cart' },
  { id: 'drop', name: '落下試験塔', field: '力学', courses: ['kiso'], tg: [['基礎', '(1)(ｲ)㋓ 物体の落下運動']], shortTg: [['基礎', '(1)(ｲ)㋓']], desc: '重さのちがう2つの球を落として，落ち方を確かめる．計算した時間で，回収アームを動かそう．', run: () => stageDrop(), icon: 'tower' },
  { id: 'energy', name: 'エネルギーコースター', field: '力学', courses: ['kiso'], tg: [['基礎', '(1)(ｳ)㋐㋑ 力学的エネルギー']], shortTg: [['基礎', '(1)(ｳ)']], desc: '運動エネルギー・位置エネルギーと摩擦熱の変化を，コースターと棒グラフで確かめよう．', run: () => stageEnergy(), icon: 'coaster' },
  { id: 'boss', name: '地上訓練 修了試験', field: '力学', courses: ['kiso'], tg: [['基礎', '(1) まとめ']], shortTg: [['基礎', '(1)']], desc: '暴走した訓練用ドローンを止めろ．全5つの地上訓練を修了すると挑戦できる（全8問）．', run: () => runBoss('kiso', 'boss'), need: ['motion', 'balance', 'track', 'drop', 'energy'], icon: 'drone', isBoss: true },
  // 物理：推進・航法区画（力学）
  { id: 'proj', name: '投射レンジ', field: '力学', courses: ['butsuri'], tg: [['物理', '(1)(ｱ) 平面内の運動']], shortTg: [['物理', '(1)(ｱ)']], desc: '水平投射と斜方投射．運動の独立性と到達距離を計算で確かめよう．', run: () => stageProj(), icon: 'proj' },
  { id: 'rigid', name: '構造バランス室', field: '力学', courses: ['butsuri'], tg: [['物理', '(1)(ｱ) 剛体のつり合い']], shortTg: [['物理', '(1)(ｱ)']], desc: '力のモーメントと重心．大きさのある棒を水平につり合わせよう．', run: () => stageRigid(), icon: 'rigid' },
  { id: 'mom', name: 'ドッキングドック', field: '力学', courses: ['butsuri'], tg: [['物理', '(1)(ｲ) 運動量と力積']], shortTg: [['物理', '(1)(ｲ)']], desc: '無重力での合体・反発係数・力積．運動量保存を棒グラフで確かめよう．', run: () => stageMom(), icon: 'mom' },
  { id: 'circ', name: '遠心リング', field: '力学', courses: ['butsuri'], tg: [['物理', '(1)(ｳ) 円運動と向心力']], shortTg: [['物理', '(1)(ｳ)']], desc: '糸が切れたときの軌道と向心力の大きさ．人工重力リングを設計しよう．', run: () => stageCirc(), icon: 'circ' },
  { id: 'shm', name: 'サスペンション室', field: '力学', courses: ['butsuri'], tg: [['物理', '(1)(ｳ) 単振動']], shortTg: [['物理', '(1)(ｳ)']], desc: 'ばね振り子と単振り子の周期・最大速度を，グラフと比較実験で確かめよう．', run: () => stageShm(), icon: 'shm' },
  { id: 'grav', name: '軌道管制室', field: '力学', courses: ['butsuri'], tg: [['物理', '(1)(ｴ) 万有引力']], shortTg: [['物理', '(1)(ｴ)']], desc: '人工衛星の円軌道と楕円軌道．ケプラーの法則と第一宇宙速度を求めよう．', run: () => stageGrav(), icon: 'grav' },
  { id: 'boss_bu', name: '推進・航法 修了試験', field: '力学', courses: ['butsuri'], tg: [['物理', '(1)(ｱ)〜(ｴ) まとめ']], shortTg: [['物理', '(1)']], desc: '物理の力学6訓練の総まとめ（全8問）．6つの区画を修了すると挑戦できる．', run: () => runBoss('butsuri', 'boss_bu'), need: ['proj', 'rigid', 'mom', 'circ', 'shm', 'grav'], icon: 'drone', isBoss: true },
  // 統合物理のみ表示する混合試験
  { id: 'boss_all', name: '統合物理 力学修了試験', field: '力学', courses: ['all'], tg: [['基礎', '(1)'], ['物理', '(1)(ｱ)〜(ｴ)']], shortTg: [['統合', '力学']], desc: '物理基礎と物理から5問ずつ出題する混合試験（全10問）．いつでも力試しできる．', run: () => runBoss('all', 'boss_all'), icon: 'drone', isBoss: true }
];

const SHIP = [
  { id: 'ship-heat', name: '生命維持区画', field: '熱', courses: ['kiso', 'butsuri'], tg: [['基礎', '(2)(ｲ)'], ['物理', '(1)(ｵ)']], soon: true, icon: 'ship' },
  { id: 'ship-wave', name: '通信区画', field: '波', courses: ['kiso', 'butsuri'], tg: [['基礎', '(2)(ｱ)'], ['物理', '(2)']], soon: true, icon: 'ship' },
  { id: 'ship-em', name: '電源区画', field: '電磁気', courses: ['kiso', 'butsuri'], tg: [['基礎', '(2)(ｳ)'], ['物理', '(3)']], soon: true, icon: 'ship' },
  { id: 'ship-atom', name: '放射線防護区画', field: '原子', courses: ['butsuri'], tg: [['物理', '(4)']], soon: true, icon: 'ship' }
];
