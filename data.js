'use strict';

/* ページ（科目）の定義 */
const COURSES = [
  { id: 'kiso', name: '物理基礎', grade: '目安：高1', badge: 'ki', desc: '地上訓練センター（力学），生命維持区画（熱），通信区画（波）など，物理基礎のステージを表示する．' },
  { id: 'butsuri', name: '物理', grade: '目安：高2・高3', badge: 'bu', desc: '推進・航法区画（力学），生命維持区画（気体と熱），通信区画（波と光）など，物理のステージを表示する．物理基礎の訓練は復習できる．' },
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
  kepler_const_speed: '楕円軌道でも惑星は一定の速さで回ると思う', orbit_needs_thrust: '軌道を回り続けるには噴射が必要と思う',
  // 熱（物理基礎）
  temp_add: '混ぜると温度が足し算になると思う', hot_wins: '混ぜると熱い方の温度になると思う', temp_is_heat: '温度を「物体がもつ熱の量」だと思う',
  cold_flows: '「冷たさ」が移動すると思う', same_c: '物質による比熱のちがいを考えない', swap_c_concept: '比熱の小さい物体の温度に近づくと思う',
  heat_temp_same: '熱と温度を同じものだと思う', metal_colder: '同じ部屋でも金属のほうが温度が低いと思う',
  work_not_heat: '仕事が熱に変わらないと思う', work_cools: 'かき混ぜると水が冷えると思う', heat_from_weight: 'おもりの温度が移って水が温まると思う',
  energy_created: 'エネルギーが何もないところから生まれると思う', heat_all_work: '熱をすべて仕事に変えられると思う',
  // 気体（物理）
  pressure_count_only: '気体の圧力は分子の数だけで決まると思う', pressure_decrease_heat: '温めると気体の圧力が下がると思う',
  molecule_expand: '温度が上がると分子そのものが大きくなると思う', pressure_repulsion: '気体の圧力は分子どうしの反発でできると思う',
  boyle_inverse: '温度一定で体積を減らすと圧力も減ると思う', adiabatic_no_temp: '熱の出入りがなければ温度は変わらないと思う',
  adiabatic_cools: '断熱圧縮で温度が下がると思う', adiabatic_warms_exp: '断熱膨張で温度が上がると思う',
  friction_heat: '気体の分子どうしの摩擦で熱が出ると思う', heat_concentrate: '気体の熱がせまい所に集まると思う',
  q_v_bigger: '定積変化のほうが多くの熱が必要だと思う', q_same_path: '温度変化が同じなら必要な熱も同じだと思う',
  pv_slope: 'p-V グラフの傾きが仕事を表すと思う', pv_height: 'p-V グラフの高さ（圧力）だけで仕事が決まると思う',
  // 波（物理基礎）
  medium_travels: '波といっしょに媒質も進むと思う', medium_still: '波が来ても媒質は動かないと思う', wave_is_matter: '波の山を物質のかたまりだと思う',
  amp_speed: '振幅を大きくすると波が速く伝わると思う', high_faster: '高い音ほど速く伝わると思う', low_faster: '低い音ほど速く伝わると思う',
  closed_even: '閉管でも偶数倍の振動が起こると思う', string_longitudinal: '弦を伝わる波を縦波だと思う', light_longitudinal: '光を縦波だと思う',
  // 波と光（物理）
  pd_confuse: '経路差と強め合い・弱め合いの条件の取り違え', always_constructive: '波が重なると必ず強め合うと思う', distance_only: '波源に近いほど強め合うと思う',
  no_diffraction: 'すき間を通った波はまっすぐ進むだけだと思う', doppler_none: '音源が動いても聞こえる音は変わらないと思う',
  doppler_reverse: '近づくと低く，遠ざかると高く聞こえると思う', doppler_speed: '音源が動くと音速が変わると思う',
  doppler_source_changes: '音源の振動数そのものが変わると思う', observer_no_effect: '観測者が動いても聞こえる音は変わらないと思う',
  refract_wrong: '屈折で曲がる向きを逆に考える', no_refraction: '光は物質の境界で曲がらないと思う', light_faster_dense: '密度の大きい物質中ほど光が速いと思う',
  light_attracted: '物質が光を引きつけて曲げると思う', no_total_reflection: '全反射は起こらないと思う', tir_wrong: '全反射が起こる向きを逆に考える',
  slit_narrow_fringe: 'スリット間隔を狭くすると明線の間隔も狭くなると思う', fringe_fixed: '明線の間隔はスリットによらないと思う',
  fringe_is_shadow: '明線をスリットの影だと思う', blue_wider: '波長の短い光ほど明線の間隔が広いと思う', color_no_effect: '光の色（波長）で明線の間隔は変わらないと思う'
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
  omega_v: '角速度（角振動数）ω と速さ v の取り違え', two_pi: '2π のかけ忘れ・わり忘れ', sqrt_inv: '√ の中の分子・分母の逆転',
  dT_final: '温度変化ではなく最後の温度を使う', forgot_c: '比熱のかけ忘れ', unit_mass: 'g と kg の取り違え',
  equal_mass: '質量のちがいを考えない', swap_c: '比熱の取り違え', eff_out: '捨てた熱と仕事の取り違え',
  celsius: 'セルシウス温度（°C）のまま計算する', unit_L: 'L と m³ の取り違え', sign_W: 'Q = ΔU + W の W（気体がした仕事）の向きの取り違え',
  exp: '10 の累乗の計算ミス', adiabatic_zero: '断熱で ΔU = 0 としてしまう', same_c: '比熱のちがいを考えない',
  pipe_end: '弦・開管・閉管の波長と長さの関係の取り違え', pd_half: '強め合う点の間隔（半波長）の取り違え',
  source_observer_swap: '音源が動く式と観測者が動く式の取り違え', phase_flip: '反射による位相の反転の扱い'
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
    { t: '常に逆向きの噴射で重力を打ち消しているから', mis: 'orbit_needs_thrust', why: '円軌道上では推進機を噴射し続けなくても回り続けられる．' }] },
  // ---------- 熱（物理基礎） ----------
  { course: 'kiso', field: '熱', featured: true, type: 'mc', q: '熱と温度について，正しい説明はどれ？', opts: [
    { t: '温度の高い物体ほど，たくさんの熱をもっている', mis: 'temp_is_heat', why: '物体が「熱をもつ」のではない．熱は温度差によって移動するエネルギーで，物体がもっているのは内部エネルギーだ．' },
    { t: '温度は分子の熱運動の激しさの目安で，熱は温度差によって移動するエネルギーだ', ok: true, why: '正しい．温度が高いほど，分子の熱運動は激しい．熱は高温の物体から低温の物体へ移る．' },
    { t: '熱と温度は同じ量で，単位がちがうだけだ', mis: 'heat_temp_same', why: '熱の単位は J，温度の単位は K や °C で，表している量がちがう．' }] },
  { course: 'kiso', field: '熱', featured: true, type: 'num', q: '水 300 g を 15 °C から 35 °C まで温めるのに必要な熱量は何 J？（水の比熱 4.2 J/(g·K)）', unit: 'J', ans: 25200, tol: 100,
    sol: 'Q = mcΔT = 300 × 4.2 × 20 = 25200 J．', hints: ['Q = mcΔT．ΔT は温度の変化だ．'],
    diag: [{ v: 44100, calc: 'dT_final', msg: 'ΔT に最後の温度 35 °C を使っていないかな．温度変化は 20 K だ．' }, { v: 6000, calc: 'forgot_c', msg: '比熱 4.2 をかけ忘れていないかな．' }, { v: 25.2, calc: 'unit_mass', msg: '質量を kg にしていないかな．比熱が J/(g·K) なので，質量は g のまま使おう．' }] },
  { course: 'kiso', field: '熱', type: 'mc', q: '同じ部屋に置いてあった金属のスプーンと木のスプーン．さわると金属のほうが冷たく感じる理由は？', opts: [
    { t: '金属のほうが温度が低いから', mis: 'metal_colder', why: '同じ部屋に長く置いてあれば，どちらも室温で同じ温度だ．' },
    { t: '金属は熱を伝えやすく，手からすばやく熱が移るから', ok: true, why: '正しい．金属は熱を伝えやすいので，手の熱がどんどん奪われて冷たく感じる．' },
    { t: '金属から「冷たさ」が手に流れこむから', mis: 'cold_flows', why: '移動するのは熱だけだ．熱は温度の高い手から，温度の低いスプーンへ移る．' }] },
  { course: 'kiso', field: '熱', featured: true, type: 'num', q: '60 °C の水 100 g と 20 °C の水 300 g を混ぜた．熱平衡の温度は何 °C？（熱は外へ逃げない）', unit: '°C', ans: 30, tol: 0.5,
    sol: '100 × (60 − T) = 300 × (T − 20) より T = 30 °C．', hints: ['高温の水が失う熱量 = 低温の水が得る熱量．'],
    diag: [{ v: 40, calc: 'equal_mass', msg: '40 °C は単純な平均だ．質量のちがいを考えよう．' }, { v: 80, calc: 'other', msg: '温度は足し算にならない．熱量の保存の式を立てよう．' }] },
  { course: 'kiso', field: '熱', type: 'mc', q: '受け取った熱をすべて仕事に変える熱機関（熱効率 1）について，正しいのは？', opts: [
    { t: '摩擦をなくせば作ることができる', mis: 'heat_all_work', why: '摩擦がなくても，熱機関は受け取った熱の一部を必ず低温部へ捨てる．' },
    { t: '作ることはできない', ok: true, why: '正しい．熱機関は，受け取った熱の一部を必ず低温部へ捨てるので，熱効率は 1 より小さい．' },
    { t: '燃料をたくさん使えば作ることができる', mis: 'heat_all_work', why: '燃料を増やしても，熱の一部を捨てなければならないことは変わらない．' }] },
  { course: 'kiso', field: '熱', type: 'num', q: '高温部から 800 J の熱を受け取り，200 J の仕事をする熱機関の熱効率は？（小数で答える）', unit: '', ans: 0.25, tol: 0.01,
    sol: 'e = 200 ÷ 800 = 0.25．', hints: ['熱効率 = 仕事 ÷ 受け取った熱．'],
    diag: [{ v: 4, calc: 'inverse', msg: '800 ÷ 200 になっていないかな．熱効率は 1 より小さい．' }, { v: 0.75, calc: 'eff_out', msg: '0.75 は捨てた熱の割合だ．' }] },
  // ---------- 熱（物理：気体） ----------
  { course: 'butsuri', field: '熱', featured: true, type: 'mc', q: '容器の中の気体が壁を押す力（圧力）が生まれる原因は？', opts: [
    { t: '気体の分子が壁に衝突して，力積を与えるから', ok: true, why: '正しい．たくさんの分子が壁に衝突して与える力積の合計が，圧力になる．' },
    { t: '分子どうしが反発し合う力が，壁に伝わるから', mis: 'pressure_repulsion', why: '理想気体では分子どうしの力は考えない．圧力は分子が壁に衝突して生まれる．' },
    { t: '分子が熱でふくらみ，壁を押すから', mis: 'molecule_expand', why: '分子の大きさは温度で変わらない．温度で変わるのは分子の速さだ．' }] },
  { course: 'butsuri', field: '熱', featured: true, type: 'num', q: '27 °C，2.0 × 10⁵ Pa，3.0 L の気体を，127 °C，2.0 L にした．圧力は何 × 10⁵ Pa？', unit: '×10⁵ Pa', ans: 4.0, tol: 0.05,
    sol: 'p₁V₁/T₁ = p₂V₂/T₂ より，p₂ = 2.0 × 3.0 × 400 ÷ (300 × 2.0) = 4.0 × 10⁵ Pa．', hints: ['ボイル・シャルルの法則 p₁V₁/T₁ = p₂V₂/T₂．温度は絶対温度で．'],
    diag: [{ v: 14.11, calc: 'celsius', msg: 'セルシウス温度のまま計算していないかな．絶対温度（K）を使おう．' }, { v: 3.0, calc: 'other', msg: '温度の変化も考えたかな．ボイル・シャルルの法則を使おう．' }] },
  { course: 'butsuri', field: '熱', type: 'mc', q: '断熱したまま気体を膨張させた．気体の温度は？（Q = ΔU + W，W は気体がした仕事）', opts: [
    { t: '上がる', mis: 'adiabatic_warms_exp', why: '断熱膨張では Q = 0，W > 0 なので ΔU = −W < 0．内部エネルギーが減るので温度は下がる．' },
    { t: '下がる', ok: true, why: '正しい．Q = 0，W > 0 より ΔU = −W < 0．気体は自分の内部エネルギーを使って仕事をするので，温度が下がる．' },
    { t: '変わらない', mis: 'adiabatic_no_temp', why: '熱の出入りがなくても，仕事のやりとりで内部エネルギーは変わる．' }] },
  { course: 'butsuri', field: '熱', featured: true, type: 'num', q: '気体に 300 J の熱を加えたら，気体は外へ 120 J の仕事をした．内部エネルギーの変化は何 J？（Q = ΔU + W）', unit: 'J', ans: 180, tol: 1,
    sol: 'ΔU = Q − W = 300 − 120 = 180 J．', hints: ['Q = ΔU + W を ΔU について解こう．'],
    diag: [{ v: 420, calc: 'sign_W', msg: 'W は気体がした仕事なので，ΔU = Q − W だ．' }, { v: -180, calc: 'sign', msg: '符号を見直そう．ΔU は正の値になる．' }] },
  { course: 'butsuri', field: '熱', type: 'num', q: '2.0 mol の理想気体が，27 °C で 0.050 m³ の容器に入っている．圧力は何 × 10⁵ Pa？（R = 8.31 J/(mol·K)）', unit: '×10⁵ Pa', ans: 0.997, tol: 0.02,
    sol: 'p = nRT ÷ V = 2.0 × 8.31 × 300 ÷ 0.050 ≒ 1.0 × 10⁵ Pa．', hints: ['状態方程式 pV = nRT．温度は絶対温度で．'],
    diag: [{ v: 0.0897, calc: 'celsius', msg: '温度を 27 のまま使っていないかな．絶対温度 300 K を使おう．' }] },
  { course: 'butsuri', field: '熱', type: 'mc', q: 'p-V グラフで，気体が外へした仕事を表すのは？', opts: [
    { t: 'グラフの傾き', mis: 'pv_slope', why: '傾きは仕事を表さない．仕事は W = pΔV で，グラフと V 軸ではさまれた面積になる．' },
    { t: 'グラフと V 軸ではさまれた部分の面積', ok: true, why: '正しい．体積が増えるとき，グラフと V 軸ではさまれた面積が，気体がした仕事になる．' },
    { t: '圧力 p の値そのもの', mis: 'pv_height', why: '圧力だけでは仕事は決まらない．体積の変化 ΔV とあわせて，面積で考える．' }] },
  // ---------- 波（物理基礎） ----------
  { course: 'kiso', field: '波', featured: true, type: 'mc', q: '波が媒質を伝わるとき，媒質の各点はどうなる？', opts: [
    { t: '波といっしょに，波の進む向きへ運ばれていく', mis: 'medium_travels', why: '媒質は波といっしょには進まない．運ばれるのは振動の状態とエネルギーだ．' },
    { t: 'それぞれの位置のまわりで振動する', ok: true, why: '正しい．媒質の各点はその場で振動し，振動の状態が次々に伝わっていく．' },
    { t: '波の進む向きと反対向きに流される', mis: 'medium_travels', why: '媒質が流されるわけではない．その場で振動するだけだ．' }] },
  { course: 'kiso', field: '波', featured: true, type: 'num', q: '振動数 50 Hz，波長 0.40 m の波の速さは何 m/s？', unit: 'm/s', ans: 20, tol: 0.2,
    sol: 'v = fλ = 50 × 0.40 = 20 m/s．', hints: ['波の基本式 v = fλ．'],
    diag: [{ v: 125, calc: 'inverse', msg: '50 ÷ 0.40 になっていないかな．v = fλ だ．' }, { v: 0.008, calc: 'inverse', msg: '0.40 ÷ 50 になっていないかな．v = fλ だ．' }] },
  { course: 'kiso', field: '波', type: 'mc', q: '縦波であるものはどれ？', opts: [
    { t: '空気中を伝わる音', ok: true, why: '正しい．音は，空気が波の進む向きに前後に振動する縦波だ．' },
    { t: '弦を伝わる波', mis: 'string_longitudinal', why: '弦は波の進む向きと垂直に振動するので，横波だ．' },
    { t: '光', mis: 'light_longitudinal', why: '光（電磁波）は横波だ．' }] },
  { course: 'kiso', field: '波', featured: true, type: 'num', q: '長さ 0.25 m の閉管の基本振動数は何 Hz？（音速 340 m/s，開口端補正なし）', unit: 'Hz', ans: 340, tol: 2,
    sol: '閉管の基本振動では λ = 4L = 1.0 m．f = 340 ÷ 1.0 = 340 Hz．', hints: ['閉管の基本振動では，管の長さは 1/4 波長．'],
    diag: [{ v: 680, calc: 'pipe_end', msg: '680 Hz は開管（λ = 2L）の値だ．閉管では λ = 4L だよ．' }, { v: 1360, calc: 'pipe_end', msg: '波長を管の長さそのものにしていないかな．閉管の基本振動では λ = 4L だ．' }] },
  { course: 'kiso', field: '波', type: 'mc', q: '同じ空気中で，高い音と低い音の伝わる速さをくらべると？', opts: [
    { t: '高い音のほうが速い', mis: 'high_faster', why: '音の速さは空気の状態で決まり，振動数（音の高さ）によらない．' },
    { t: '同じ', ok: true, why: '正しい．音の速さは振動数によらない．高い音は波長が短いだけだ．' },
    { t: '低い音のほうが速い', mis: 'low_faster', why: '音の速さは振動数によらない．' }] },
  { course: 'kiso', field: '波', type: 'num', q: '512 Hz と 516 Hz のおんさを同時に鳴らした．1秒間に聞こえるうなりの回数は？', unit: '回', ans: 4, tol: 0.01,
    sol: 'うなりの回数 = 516 − 512 = 4 回．', hints: ['うなりの回数は，2つの振動数の差．'],
    diag: [{ v: 1028, calc: 'other', msg: '振動数を足すのではない．うなりの回数は振動数の差だ．' }, { v: 2, calc: 'other', msg: '差をさらに 2 でわる必要はない．' }] },
  // ---------- 波と光（物理） ----------
  { course: 'butsuri', field: '波', featured: true, type: 'mc', q: '同じ位相で振動する2つの波源から，経路差が 1.5λ の点では？', opts: [
    { t: '強め合う', mis: 'pd_confuse', why: '経路差が波長の整数倍のとき強め合う．1.5λ は半波長の奇数倍（3倍）だ．' },
    { t: '弱め合う', ok: true, why: '正しい．経路差が半波長の奇数倍なので，山と谷が重なって弱め合う．' },
    { t: '経路差によらず，波が重なる所はいつも強め合う', mis: 'always_constructive', why: '山と谷が重なると打ち消し合う．経路差で決まる．' }] },
  { course: 'butsuri', field: '波', featured: true, type: 'num', q: '振動数 620 Hz の音源が，30 m/s で静止した観測者に近づく．観測者が聞く振動数は何 Hz？（V = 340 m/s）', unit: 'Hz', ans: 680, tol: 2,
    sol: 'f′ = 340 ÷ (340 − 30) × 620 = 680 Hz．', hints: ['音源が動くときは分母が変わる．f′ = V ÷ (V − v) × f．'],
    diag: [{ v: 569.7, calc: 'sign', msg: '近づく音源は高く聞こえる．分母は V − v だ．' }, { v: 674.7, calc: 'source_observer_swap', msg: '動いているのは音源なので，分母を変えよう．' }] },
  { course: 'butsuri', field: '波', type: 'mc', q: '全反射が起こる可能性があるのは，光がどのように進むとき？', opts: [
    { t: '屈折率の小さい物質から，大きい物質へ進むとき', mis: 'tir_wrong', why: 'この向きでは屈折角が入射角より小さくなるので，全反射は起こらない．' },
    { t: '屈折率の大きい物質から，小さい物質へ進むとき', ok: true, why: '正しい．屈折角が入射角より大きくなるので，入射角が臨界角をこえると全反射が起こる．' },
    { t: 'どちらの向きでも起こる', mis: 'tir_wrong', why: '全反射は，屈折率の大きい物質から小さい物質へ進むときだけ起こる．' }] },
  { course: 'butsuri', field: '波', featured: true, type: 'num', q: 'スリット間隔 0.20 mm，スクリーンまで 2.0 m，波長 500 nm のヤングの実験．明線の間隔は何 mm？', unit: 'mm', ans: 5.0, tol: 0.05,
    sol: 'Δx = λL ÷ d = 5.0 × 10⁻⁷ × 2.0 ÷ (2.0 × 10⁻⁴) = 5.0 × 10⁻³ m = 5.0 mm．', hints: ['明線の間隔 Δx = λL/d．単位を m にそろえよう．'],
    diag: [{ v: 50, calc: 'exp', msg: '10 の累乗の計算を見直そう．5.0 × 10⁻³ m = 5.0 mm だ．' }, { v: 0.5, calc: 'exp', msg: '10 の累乗の計算を見直そう．5.0 × 10⁻³ m = 5.0 mm だ．' }] },
  { course: 'butsuri', field: '波', type: 'num', q: '屈折率 1.25 のガラス中の光の速さは何 × 10⁸ m/s？（真空中 3.0 × 10⁸ m/s）', unit: '×10⁸ m/s', ans: 2.4, tol: 0.03,
    sol: 'v = c ÷ n = 3.0 × 10⁸ ÷ 1.25 = 2.4 × 10⁸ m/s．', hints: ['物質中の光の速さ v = c ÷ n．'],
    diag: [{ v: 3.75, calc: 'inverse', msg: '物質中では光は遅くなる．v = c ÷ n だ．' }] },
  { course: 'butsuri', field: '波', type: 'mc', q: '回折が目立つのは，どのようなとき？', opts: [
    { t: 'すき間の幅が，波長より十分広いとき', mis: 'no_diffraction', why: 'すき間が波長より十分広いと，波はほぼまっすぐ進み，回折は目立たない．' },
    { t: 'すき間の幅が，波長と同じくらいか，それより狭いとき', ok: true, why: '正しい．すき間の幅が波長に比べて小さいほど，回折は目立つ．' },
    { t: '波長に関係なく，いつも同じように目立つ', mis: 'no_diffraction', why: '回折の目立ち方は，すき間の幅と波長の関係で決まる．' }] }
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
  { id: 'boss_all', name: '統合物理 力学修了試験', field: '力学', courses: ['all'], tg: [['基礎', '(1)'], ['物理', '(1)(ｱ)〜(ｴ)']], shortTg: [['統合', '力学']], desc: '物理基礎と物理から5問ずつ出題する混合試験（全10問）．いつでも力試しできる．', run: () => runBoss('all', 'boss_all'), icon: 'drone', isBoss: true },
  // 物理基礎：生命維持区画（熱）
  { id: 'temp', name: '温度管理室', field: '熱', courses: ['kiso'], tg: [['基礎', '(2)(ｲ)㋐ 熱と温度']], shortTg: [['基礎', '(2)(ｲ)㋐']], desc: '熱と温度のちがい，比熱と熱量の保存を，水や鉄を混ぜる実験で確かめよう．', run: () => stageTemp(), icon: 'temp' },
  { id: 'engine', name: 'エンジンルーム', field: '熱', courses: ['kiso'], tg: [['基礎', '(2)(ｲ)㋑ 熱の利用']], shortTg: [['基礎', '(2)(ｲ)㋑']], desc: '仕事が熱に変わる実験と熱機関のしくみ．熱効率を計算して，船のエンジンを動かそう．', run: () => stageEngine(), icon: 'engine' },
  { id: 'boss_heat', name: '生命維持区画 修了試験', field: '熱', courses: ['kiso'], tg: [['基礎', '(2)(ｲ) まとめ']], shortTg: [['基礎', '(2)(ｲ)']], desc: '物理基礎の熱のまとめ（全6問）．温度管理室とエンジンルームを修了すると挑戦できる．', run: () => runBoss('kiso', 'boss_heat'), need: ['temp', 'engine'], icon: 'drone', isBoss: true },
  // 物理：生命維持区画（気体と熱）
  { id: 'tank', name: '酸素タンク室', field: '熱', courses: ['butsuri'], tg: [['物理', '(1)(ｵ)㋐ 気体分子の運動と圧力']], shortTg: [['物理', '(1)(ｵ)㋐']], desc: '気体の圧力の正体を分子の運動で確かめ，ボイル・シャルルの法則と状態方程式でタンクを管理しよう．', run: () => stageTank(), icon: 'tank' },
  { id: 'cycle', name: '空調サイクル室', field: '熱', courses: ['butsuri'], tg: [['物理', '(1)(ｵ)㋑㋒ 気体の状態変化']], shortTg: [['物理', '(1)(ｵ)㋑㋒']], desc: '断熱圧縮で温度が上がるわけと，熱力学第一法則 Q = ΔU + W を，p-V グラフで確かめよう．', run: () => stageCycle(), icon: 'cycle' },
  { id: 'boss_heat_bu', name: '生命維持区画 修了試験（物理）', field: '熱', courses: ['butsuri'], tg: [['物理', '(1)(ｵ) まとめ']], shortTg: [['物理', '(1)(ｵ)']], desc: '気体分子の運動と熱力学のまとめ（全6問）．酸素タンク室と空調サイクル室を修了すると挑戦できる．', run: () => runBoss('butsuri', 'boss_heat_bu'), need: ['tank', 'cycle'], icon: 'drone', isBoss: true },
  { id: 'boss_heat_all', name: '統合物理 熱修了試験', field: '熱', courses: ['all'], tg: [['基礎', '(2)(ｲ)'], ['物理', '(1)(ｵ)']], shortTg: [['統合', '熱']], desc: '物理基礎と物理から3問ずつ出題する混合試験（全6問）．いつでも力試しできる．', run: () => runBoss('all', 'boss_heat_all'), icon: 'drone', isBoss: true },
  // 物理基礎：通信区画（波）
  { id: 'wform', name: '波形モニター室', field: '波', courses: ['kiso'], tg: [['基礎', '(2)(ｱ)㋐ 波の性質']], shortTg: [['基礎', '(2)(ｱ)㋐']], desc: '媒質はどう動く？ 横波，v = fλ，定常波を，ロープの波で確かめよう．', run: () => stageWform(), icon: 'wform' },
  { id: 'sound', name: '音響調整室', field: '波', courses: ['kiso'], tg: [['基礎', '(2)(ｱ)㋑ 音と振動']], shortTg: [['基礎', '(2)(ｱ)㋑']], desc: '音の速さ，弦と気柱の共鳴，うなり．船内の音を調整しよう．', run: () => stageSound(), icon: 'sound' },
  { id: 'boss_wave', name: '通信区画 修了試験', field: '波', courses: ['kiso'], tg: [['基礎', '(2)(ｱ) まとめ']], shortTg: [['基礎', '(2)(ｱ)']], desc: '物理基礎の波のまとめ（全6問）．波形モニター室と音響調整室を修了すると挑戦できる．', run: () => runBoss('kiso', 'boss_wave'), need: ['wform', 'sound'], icon: 'drone', isBoss: true },
  // 物理：通信区画（波と光）
  { id: 'ripple', name: '干渉観測室', field: '波', courses: ['butsuri'], tg: [['物理', '(2)(ｱ) 波の干渉と回折']], shortTg: [['物理', '(2)(ｱ)']], desc: '2つの波源の干渉，屈折，回折．強め合う位置に受信機を置こう．', run: () => stageRipple(), icon: 'ripple' },
  { id: 'doppler', name: 'ドップラー管制室', field: '波', courses: ['butsuri'], tg: [['物理', '(2)(ｲ)㋑ 音のドップラー効果']], shortTg: [['物理', '(2)(ｲ)']], desc: '近づく音は高く，遠ざかる音は低く聞こえる．探査機の速さを音から求めよう．', run: () => stageDoppler(), icon: 'doppler' },
  { id: 'fiber', name: '光ファイバー室', field: '波', courses: ['butsuri'], tg: [['物理', '(2)(ｳ)㋐ 光の伝わり方']], shortTg: [['物理', '(2)(ｳ)㋐']], desc: '光の屈折と全反射．光がもれない光ファイバーを設計しよう．', run: () => stageFiber(), icon: 'fiber' },
  { id: 'young', name: '干渉計室', field: '波', courses: ['butsuri'], tg: [['物理', '(2)(ｳ)㋑ 光の回折と干渉']], shortTg: [['物理', '(2)(ｳ)㋑']], desc: 'ヤングの実験，回折格子，薄膜．しまの間隔から光の波長を求めよう．', run: () => stageYoung(), icon: 'young' },
  { id: 'boss_wave_bu', name: '通信区画 修了試験（物理）', field: '波', courses: ['butsuri'], tg: [['物理', '(2) まとめ']], shortTg: [['物理', '(2)']], desc: '波と光のまとめ（全6問）．4つの訓練を修了すると挑戦できる．', run: () => runBoss('butsuri', 'boss_wave_bu'), need: ['ripple', 'doppler', 'fiber', 'young'], icon: 'drone', isBoss: true },
  { id: 'boss_wave_all', name: '統合物理 波修了試験', field: '波', courses: ['all'], tg: [['基礎', '(2)(ｱ)'], ['物理', '(2)']], shortTg: [['統合', '波']], desc: '物理基礎と物理から3問ずつ出題する混合試験（全6問）．いつでも力試しできる．', run: () => runBoss('all', 'boss_wave_all'), icon: 'drone', isBoss: true }
];

const SHIP = [
  { id: 'ship-em', name: '電源区画', field: '電磁気', courses: ['kiso', 'butsuri'], tg: [['基礎', '(2)(ｳ)'], ['物理', '(3)']], soon: true, icon: 'ship' },
  { id: 'ship-atom', name: '放射線防護区画', field: '原子', courses: ['butsuri'], tg: [['物理', '(4)']], soon: true, icon: 'ship' }
];
