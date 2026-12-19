'use strict';

/* ===================== 修了試験（進行） ===================== */
/* 修了試験の種類（分野ごと）．問題は BOSS_Q の course と field（なければ力学）で選ぶ */
const BOSS_META = {
  boss: { field: '力学', title: '地上訓練 修了試験', tag: ['基礎', '(1) まとめ'], done: 'アストラ号への乗船許可を得た．' },
  boss_bu: { field: '力学', title: '推進・航法 修了試験', tag: ['物理', '(1)(ｱ)〜(ｴ) まとめ'], done: '推進・航法区画の力学試験に合格した！' },
  boss_all: { field: '力学', title: '統合物理 力学修了試験', tag: ['統合', '力学'], done: '統合物理の力学混合試験に合格した！' },
  boss_heat: { field: '熱', title: '生命維持区画 修了試験', tag: ['基礎', '(2)(ｲ) まとめ'], done: '生命維持区画（物理基礎の熱）の試験に合格した！' },
  boss_heat_bu: { field: '熱', title: '生命維持区画 修了試験（物理）', tag: ['物理', '(1)(ｵ) まとめ'], done: '生命維持区画（物理の気体と熱）の試験に合格した！' },
  boss_heat_all: { field: '熱', title: '統合物理 熱修了試験', tag: ['統合', '熱'], done: '統合物理の熱の混合試験に合格した！' },
  boss_wave: { field: '波', title: '通信区画 修了試験', tag: ['基礎', '(2)(ｱ) まとめ'], done: '通信区画（物理基礎の波）の試験に合格した！' },
  boss_wave_bu: { field: '波', title: '通信区画 修了試験（物理）', tag: ['物理', '(2) まとめ'], done: '通信区画（物理の波と光）の試験に合格した！' },
  boss_wave_all: { field: '波', title: '統合物理 波修了試験', tag: ['統合', '波'], done: '統合物理の波の混合試験に合格した！' }
};
function bossPool(course, field = '力学') {
  const inField = q => (q.field || '力学') === field;
  if (!course || course === 'all') return BOSS_Q.filter(q => q.featured && inField(q));
  return BOSS_Q.filter(q => q.course === course && inField(q));
}
async function runBoss(course = 'kiso', bossId = null) {
  const id = bossId || (course === 'butsuri' ? 'boss_bu' : course === 'all' ? 'boss_all' : 'boss');
  const meta = BOSS_META[id] || BOSS_META.boss;
  const tok = newFlow();
  const pool = bossPool(course, meta.field);
  const tagHTML = tag(meta.tag[0], meta.tag[1]);
  const title = meta.title;
  stageDOM(tagHTML, title);
  const sc = bossScene(); mount(sc);
  if (!pool.length) {
    await talk([['nova', 'この科目の修了試験問題は，まだ準備中だ．']]); guard(tok);
    clearPanel('準備中', ['この科目の問題を追加してから挑戦できる．']);
    return;
  }
  const bRec = id === 'boss' ? S.boss : rec(id);
  bRec.tries = (bRec.tries || 0) + 1; save();
  try {
    await talk([
      ['nova', `${title}だ．訓練用ドローンが暴走したという設定で行う（全${pool.length}問）．`],
      ['nova', '正しく答えるとドローンにダメージを与えられる．まちがえると反撃される．'],
      ['sora', 'ライフは3つ．まちがえた問題は，あとでもう一度出てくるんだって．'],
      ['nova', '準備はいいか．試験開始！']
    ]); guard(tok);
    const queue = pool.slice();
    let solved = 0;
    while (queue.length && sc.hearts > 0 && sc.hp > 0) {
      const Q = queue.shift(); let ok;
      if (Q.pre) { await talk(Q.pre); guard(tok); }
      if (Q.type === 'mc') { const r = await choose({ mode: 'quiz', q: Q.q, opts: Q.opts }); guard(tok); ok = r.ok; }
      else {
        const v = await askNumber({ q: Q.q, unit: Q.unit, note: Q.note, help: { hints: Q.hints } }); guard(tok);
        ok = Math.abs(v - Q.ans) <= Q.tol;
        if (ok) { SFX.ok(); await talk([['nova', '正解．' + Q.sol]]); guard(tok); }
        else {
          SFX.ng(); const d = Q.diag.find(d => Math.abs(v - d.v) <= Math.abs(d.v) * 0.03 + 0.001); if (d) noteCalc(d.calc);
          await talk([['nova', d ? d.msg : '式の立て方を見直そう．'], ['nova', 'この問題は，あとでもう一度出てくる．']]); guard(tok);
        }
      }
      if (ok) {
        solved++;
        await sc.fx('atk'); guard(tok);
        sc.hp = Math.max(0, Math.round(sc.maxHp * (pool.length - solved) / pool.length));
      } else {
        await sc.fx('hit'); guard(tok);
        sc.hearts--; queue.push(Q);
        $('#cvw').classList.remove('shake'); void $('#cvw').offsetWidth; $('#cvw').classList.add('shake');
      }
    }
    if (sc.hp <= 0) {
      bRec.cleared = true; bRec.at = today(); save();
      const doneMsg = meta.done;
      await talk([['nova', '試験合格だ！ おめでとう．'], ['sora', 'やった！ 学んだことのつながりがしっかり見えたね！'], ['nova', 'ほかの区画も，これから追加していく．']]); guard(tok);
      clearPanel(title + ' 合格', [doneMsg, '訓練記録の画面は，スクリーンショットで提出できる．']);
    } else {
      await talk([['nova', 'ここまでだ．でも，まちがえた問題こそ伸びしろだ．'], ['sora', 'もう一回やろう！']]); guard(tok);
      clearPanel('もう一歩', ['ライフがなくなった．もう一度挑戦しよう．'], '<button class="go" id="retry">もう一度挑戦する</button>');
      $('#retry').onclick = () => { SFX.tap(); runBoss(course, id); };
    }
  } catch (err) { if (err !== ABORT) console.error(err); }
}

/* ===================== ハブ ===================== */
function iconCanvas(kind) {
  const c = document.createElement('canvas'); c.width = 24; c.height = 24; c.className = 'pixel ic';
  const x = c.getContext('2d');
  R(x, '#0e0b24', 0, 0, 24, 24);
  if (kind === 'tower') { R(x, '#4c4690', 6, 3, 2, 19); R(x, '#4c4690', 12, 3, 2, 19); for (let y = 4; y < 20; y += 5) line(x, '#6a63b8', 7, y, 12, y + 5); R(x, '#9aa3d6', 14, 4, 8, 1); disc(x, '#7b82a3', 17, 10, 2); disc(x, '#ff8fb0', 21, 14, 2); }
  if (kind === 'cart') { spr(x, SPR.cart, 0, 8, 1); R(x, '#ff9f43', 0, 12, 2, 2); }
  if (kind === 'lab') { R(x, '#5f6799', 4, 18, 16, 2); line(x, '#9aa3d6', 12, 4, 12, 18); line(x, '#9aa3d6', 5, 8, 19, 8); R(x, '#66d4ff', 4, 9, 3, 4); R(x, '#66d4ff', 17, 9, 3, 4); }
  if (kind === 'graph') { R(x, '#9aa3d6', 4, 4, 1, 16); R(x, '#9aa3d6', 4, 19, 16, 1); R(x, '#66d4ff44', 5, 11, 14, 8); line(x, '#8fe3c0', 5, 16, 18, 6); }
  if (kind === 'coaster') { for (let i = 0; i < 18; i++) { const yy = 16 - Math.cos(i / 17 * Math.PI * 2) * 6; R(x, '#8b86c4', 3 + i, yy, 1, 2); } disc(x, '#ff9f43', 6, 8, 2); disc(x, '#8fe3c0', 14, 15, 2); }
  if (kind === 'proj') { R(x, '#5f6799', 2, 14, 5, 6); for (let i = 0; i < 14; i++) R(x, '#8fe3c0', 6 + i, 12 + i * i * 0.045, 2, 2); }
  if (kind === 'rigid') { R(x, '#5f6799', 10, 14, 4, 6); R(x, '#9aa3d6', 2, 11, 20, 3); R(x, '#ff8fb0', 4, 14, 4, 4); R(x, '#ffd166', 16, 14, 4, 4); }
  if (kind === 'mom') { R(x, '#8fe3c0', 2, 10, 7, 6); R(x, '#ff9f43', 14, 10, 7, 6); arrow(x, '#ffd166', 9, 13, 13, 13, 2); }
  if (kind === 'circ') { for (let a = 0; a < 24; a++) { const th = a / 24 * Math.PI * 2; R(x, '#cfa8ff', 12 + Math.cos(th) * 7, 12 + Math.sin(th) * 7, 1, 1); } disc(x, '#66d4ff', 12, 12, 2); disc(x, '#8fe3c0', 19, 12, 2); }
  if (kind === 'shm') { line(x, '#c9c4f0', 2, 12, 5, 8); line(x, '#c9c4f0', 5, 8, 8, 16); line(x, '#c9c4f0', 8, 16, 11, 8); line(x, '#c9c4f0', 11, 8, 14, 12); R(x, '#ff9f43', 14, 8, 6, 8); }
  if (kind === 'grav') { disc(x, '#4a7cf0', 11, 12, 5); for (let a = 0; a < 28; a++) { const th = a / 28 * Math.PI * 2; R(x, '#cfa8ff', 11 + Math.cos(th) * 9, 12 + Math.sin(th) * 9, 1, 1); } disc(x, '#eef0ff', 20, 12, 2); }
  if (kind === 'temp') { R(x, '#9aa3d6', 3, 8, 1, 13); R(x, '#9aa3d6', 14, 8, 1, 13); R(x, '#9aa3d6', 3, 20, 12, 1); R(x, '#ff9f43', 4, 11, 5, 9); R(x, '#66d4ff', 9, 11, 5, 9); R(x, '#eef0ff', 18, 3, 3, 15); R(x, '#ff4d5e', 19, 9, 1, 9); disc(x, '#ff4d5e', 19, 19, 2); }
  if (kind === 'engine') { disc(x, '#9aa3d6', 12, 12, 7); disc(x, '#0e0b24', 12, 12, 3); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; R(x, '#9aa3d6', 11 + Math.cos(a) * 8, 11 + Math.sin(a) * 8, 3, 3); } R(x, '#ff5a4d', 1, 10, 3, 4); R(x, '#4a7cf0', 20, 10, 3, 4); }
  if (kind === 'tank') { R(x, '#9aa3d6', 2, 6, 15, 1); R(x, '#9aa3d6', 2, 18, 15, 1); R(x, '#9aa3d6', 2, 6, 1, 13); R(x, '#c9c4f0', 16, 7, 2, 11); R(x, '#7b82a3', 18, 11, 5, 2); for (let i = 0; i < 7; i++) R(x, '#eef0ff', 4 + (i * 5) % 11, 8 + (i * 7) % 9, 1, 1); }
  if (kind === 'cycle') { R(x, '#9aa3d6', 3, 3, 1, 18); R(x, '#9aa3d6', 3, 20, 18, 1); for (let i = 0; i < 15; i++) R(x, '#ff9f43', 5 + i, 4 + 15 * Math.pow(4 / (4 + i), 1.6) - 4, 1, 1); R(x, '#8fe3c055', 8, 12, 10, 8); }
  if (kind === 'wform') { for (let i = 0; i < 20; i++) R(x, '#c9c4f0', 2 + i, 12 - Math.sin(i / 20 * Math.PI * 4) * 6, 1, 2); disc(x, '#ff4d5e', 12, 12, 2); }
  if (kind === 'sound') { R(x, '#9aa3d6', 2, 8, 4, 8); line(x, '#9aa3d6', 6, 8, 10, 4); line(x, '#9aa3d6', 6, 15, 10, 19); for (let i = 0; i < 3; i++) for (let a = -4; a <= 4; a++) R(x, '#ffd166', 13 + i * 3 + Math.abs(a) * 0.3, 12 + a, 1, 1); }
  if (kind === 'ripple') { for (let r = 3; r < 13; r += 3) for (let a = 0; a < 20; a++) { const th = a / 20 * Math.PI * 2; R(x, '#66d4ff', 9 + Math.cos(th) * r, 12 + Math.sin(th) * r, 1, 1); R(x, '#8fe3c0', 15 + Math.cos(th) * r, 12 + Math.sin(th) * r, 1, 1); } }
  if (kind === 'doppler') { for (let k = 0; k < 4; k++) for (let a = 0; a < 24; a++) { const th = a / 24 * Math.PI * 2, r = 2 + k * 3; R(x, '#66d4ff', 8 + k * 1.5 + Math.cos(th) * r, 12 + Math.sin(th) * r, 1, 1); } disc(x, '#ffd166', 14, 12, 2); }
  if (kind === 'fiber') { R(x, '#1d2a6e', 0, 8, 24, 8); R(x, '#66d4ff', 0, 8, 24, 1); R(x, '#66d4ff', 0, 15, 24, 1); line(x, '#ff4d5e', 0, 12, 5, 9); line(x, '#ff4d5e', 5, 9, 12, 15); line(x, '#ff4d5e', 12, 15, 19, 9); line(x, '#ff4d5e', 19, 9, 23, 12); }
  if (kind === 'young') { R(x, '#9aa3d6', 6, 3, 2, 18); R(x, '#0e0b24', 6, 9, 2, 2); R(x, '#0e0b24', 6, 13, 2, 2); for (let y = 3; y < 21; y++) { const I = Math.pow(Math.cos((y - 12) * 0.7), 2); x.globalAlpha = I; R(x, '#ff4d5e', 18, y, 4, 1); x.globalAlpha = 1; } }
  if (kind === 'drone') spr(x, SPR.drone, 4, 4, 1);
  if (kind === 'ship') spr(x, SPR.ship, -4, 8, 1);
  return c;
}
function updateCourseBtn() {
  const b = $('#courseBtn'), c = activeCourse();
  if (!b) return;
  if (!c) { b.hidden = true; return; }
  const info = COURSE_MAP[c];
  b.hidden = false;
  b.className = 'sm cbtn ' + info.badge;
  b.textContent = `表示：${info.name}（切替）`;
  b.setAttribute('aria-label', `現在 ${info.name}．タップしてページを切り替える`);
}
function buildFacCard(f, { open, done, tagCourse, review = false }) {
  const isOpen = !open || open.includes(f.id);
  const need = !review && f.need && !(open && open.includes(f.id)) ? f.need.filter(n => !done(n)) : [];
  const locked = f.soon || !isOpen || need.length > 0;
  const st = f.soon ? '準備中' : !isOpen ? '今回の授業では使いません' : need.length ? '先に必要な訓練：' + need.map(n => FAC.find(x => x.id === n).name).join('，') : review ? (done(f.id) ? '復習用（修了済み）' : '復習用（いつでも開ける）') : done(f.id) ? '修了済み' : '未修了';
  const btnTxt = review ? (done(f.id) ? 'もう一度復習する' : '復習をはじめる') : (done(f.id) ? 'もう一度やる' : '訓練をはじめる');
  const card = document.createElement('div'); card.className = 'card' + (locked ? ' lock' : '');
  card.innerHTML = `<div class="hd"></div><div class="tags">${tagRow(f.tg, tagCourse)}</div><p>${f.desc}</p><div class="st">${st}</div>${locked ? '' : `<button class="go">${btnTxt}</button>`}`;
  const hd = card.querySelector('.hd'); hd.appendChild(iconCanvas(f.icon)); hd.insertAdjacentHTML('beforeend', `<h4>${f.name}</h4>`);
  if (!locked) card.querySelector('button').onclick = () => { SFX.tap(); audioInit(); f.run(); };
  return card;
}
function buildShipCard(s, tagCourse) {
  const card = document.createElement('div'); card.className = 'card lock';
  card.innerHTML = `<div class="hd"></div><div class="tags">${tagRow(s.tg, tagCourse)}</div><p>分野：${s.field}</p><div class="st">準備中</div>`;
  const hd = card.querySelector('.hd'); hd.appendChild(iconCanvas('ship')); hd.insertAdjacentHTML('beforeend', `<h4>${s.name}</h4>`);
  return card;
}
function showHub() {
  const c = activeCourse();
  if (!c) { showCourseSelect(); return; }
  newFlow();
  updateCourseBtn();
  const info = COURSE_MAP[c];
  const open = openList();
  const done = id => !!(S.stages[id] && S.stages[id].cleared) || (id === 'boss' && S.boss.cleared);
  const bannerCfg = {
    kiso: { title: '地上訓練センター', desc: '物理基礎のステージを表示している．地上訓練（力学）と，乗船後の生命維持区画（熱）・通信区画（波）に挑戦しよう．' },
    butsuri: { title: '宇宙船アストラ号', desc: '物理のステージを表示している．推進・航法区画（力学），生命維持区画（気体と熱），通信区画（波と光）に挑戦できる．物理基礎の訓練は下で復習できる．' },
    all: { title: 'アストラ号 統合物理', desc: '物理基礎と物理の両方を，分野ごとにまとめて表示している．' }
  }[c];
  // 物理基礎・物理のページでは，ステージのある分野ごとに見出しを付けて並べる
  const SEC = {
    '力学': { kiso: ['地上訓練センター（力学）', ''], butsuri: ['推進・航法区画（力学）', '物理の力学の訓練と修了試験．最初から乗船して挑戦できる．'] },
    '熱': { kiso: ['生命維持区画（熱）', '乗船して取り組む区画．授業の進み具合に合わせて，いつでも挑戦できる．'], butsuri: ['生命維持区画（気体と熱）', '気体分子の運動と熱力学の訓練と修了試験．'] },
    '波': { kiso: ['通信区画（波）', '船の通信を支える波と音の区画．いつでも挑戦できる．'], butsuri: ['通信区画（波と光）', '波の干渉，ドップラー効果，光の訓練と修了試験．'] }
  };
  const secHTML = cc => FIELDS.filter(f => FAC.some(x => x.field === f && x.courses.includes(cc))).map(f => {
    const [h, sub] = (SEC[f] && SEC[f][cc]) || [f, ''];
    return `<h3${cc === 'butsuri' ? ' class="bu"' : ''}>${h}</h3>${sub ? `<p class="sub">${sub}</p>` : ''}<div class="grid" id="sec-${cc}-${f}"></div>`;
  }).join('');
  const bodyHTML = c === 'all'
    ? FIELDS.map(f => `<div class="fsec" data-field="${f}"><div class="fhead"><h3>${f}</h3><span id="fc-${f}"></span></div><div class="grid" id="fg-${f}"></div></div>`).join('')
    : c === 'butsuri'
      ? `${secHTML('butsuri')}
         <h3 class="bu">その他の区画（準備中）</h3>
         <p class="sub">各区画は今後追加する予定．</p>
         <div class="grid" id="ship"></div>
         <section class="review-sec" id="revSec">
           <h3>復習：物理基礎の訓練</h3>
           <p class="sub">物理基礎を学び終えている前提なので，すべての訓練を復習用として開いている．</p>
           <div class="grid" id="fac"></div>
         </section>`
      : `${secHTML('kiso')}
         <h3>宇宙船アストラ号（今後の区画）</h3>
         <p class="sub">各区画は今後追加する予定．</p>
         <div class="grid" id="ship"></div>`;
  app.innerHTML = `<section class="hub">
    <div class="banner cvw"><canvas id="cv" class="pixel" width="${W}" height="120"></canvas>
      <div class="btxt">
        <div class="bmeta">${tag(c, info.grade)}<button class="sm" id="swCourse">ページを切り替える</button></div>
        <h1>${bannerCfg.title}</h1>
        <p>${bannerCfg.desc}</p>
      </div></div>
    ${bodyHTML}
  </section>`;
  $('#swCourse').onclick = () => { SFX.tap(); showCourseSelect(); };
  if (c === 'all') {
    FIELDS.forEach(field => {
      const grid = $(`#fg-${field}`);
      const facItems = FAC.filter(f => f.field === field);
      const shipItems = SHIP.filter(s => s.field === field);
      facItems.forEach(f => grid.appendChild(buildFacCard(f, { open, done, tagCourse: 'all' })));
      shipItems.forEach(s => grid.appendChild(buildShipCard(s, 'all')));
      const total = facItems.length + shipItems.length;
      const ready = facItems.filter(f => !f.soon).length + shipItems.filter(s => !s.soon).length;
      $(`#fc-${field}`).textContent = ready > 0 ? `プレイ可能 ${ready} / 全 ${total}` : `準備中（全 ${total}）`;
    });
  } else if (c === 'butsuri') {
    FIELDS.forEach(field => { const g = $(`#sec-butsuri-${field}`); if (g) FAC.filter(f => f.field === field && f.courses.includes('butsuri')).forEach(f => g.appendChild(buildFacCard(f, { open, done, tagCourse: 'butsuri' }))); });
    const fac = $('#fac');
    FAC.filter(f => f.courses.includes('kiso')).forEach(f => fac.appendChild(buildFacCard(f, { open, done, tagCourse: 'kiso', review: true })));
    const ship = $('#ship');
    SHIP.filter(s => s.courses.includes('butsuri')).forEach(s => ship.appendChild(buildShipCard(s, 'butsuri')));
  } else {
    FIELDS.forEach(field => { const g = $(`#sec-kiso-${field}`); if (g) FAC.filter(f => f.field === field && f.courses.includes('kiso')).forEach(f => g.appendChild(buildFacCard(f, { open, done, tagCourse: 'kiso' }))); });
    const ship = $('#ship');
    SHIP.filter(s => s.courses.includes('kiso')).forEach(s => ship.appendChild(buildShipCard(s, 'kiso')));
  }
  mount(hubScene());
  window.scrollTo(0, 0);
}

/* ===================== 記録 ===================== */
function showRecord() {
  newFlow();
  updateCourseBtn();
  const mk = v => v === true ? '○' : v === false ? '×' : '－';
  const row = (name, tg, r, extra) => {
    const ms = r ? Object.values(r.missions || {}) : [];
    return `<div class="rr"><span class="n">${name} ${tg}</span>
      <span data-l="予想">${r ? `${mk(r.predict)} / ${mk(r.twist)}` : '－'}</span>
      <span data-l="理由の説明">${r ? mk(r.explain) : '－'}</span>
      <span data-l="計算">${extra || (ms.length ? `${ms.filter(m => m.ok).length} / ${ms.length} 成功（${ms.reduce((a, m) => a + m.tries, 0)}回入力）` : '－')}${r && r.cleared ? `　修了 ${r.at}` : ''}</span></div>`;
  };
  const stageRows = FAC.filter(f => !f.soon).map(f => {
    const tg = tagRow(f.shortTg || f.tg, 'all');
    if (f.isBoss) {
      const b = f.id === 'boss' ? S.boss : (S.stages[f.id] || { cleared: false, tries: 0, at: null });
      return `<div class="rr"><span class="n">${f.name} ${tg}</span><span data-l="状態">${b.cleared ? '合格 ' + b.at : '未合格'}</span><span data-l="挑戦">${b.tries || 0}回</span><span></span></div>`;
    }
    return row(f.name, tg, S.stages[f.id]);
  }).join('');
  const mis = Object.entries(S.mis).sort((a, b) => b[1] - a[1]);
  const cal = Object.entries(S.calc).sort((a, b) => b[1] - a[1]);
  app.innerHTML = `<section class="rec">
    <h2>訓練記録</h2>
    <div class="panel cert" id="cert">
      <div class="nm"><label for="nm">名前</label><input id="nm" maxlength="24" autocomplete="off" placeholder="名前を入力"><span class="note">記録日 ${today()}</span></div>
      <div class="rows">
        <div class="rr h"><span>訓練</span><span>予想</span><span>理由の説明</span><span>計算ミッション</span></div>
        ${stageRows}
      </div>
      <p class="note">予想は「最初の実験 / 条件を変えた実験」の順．記録は「物理基礎」「物理」「統合物理」のすべてのページで共通．</p>
      <h4>出会った考え方（誤概念）</h4>
      <div class="mlist">${mis.length ? mis.map(([k, n]) => `<div><span>${esc(MIS[k] || k)}</span><span>${n}回</span></div>`).join('') : '<div><span>まだ記録がない</span><span></span></div>'}</div>
      <h4>計算でつまずいたところ</h4>
      <div class="mlist c">${cal.length ? cal.map(([k, n]) => `<div><span>${esc(CALC[k] || k)}</span><span>${n}回</span></div>`).join('') : '<div><span>まだ記録がない</span><span></span></div>'}</div>
    </div>
    <p class="note" style="margin-top:10px">この画面をスクリーンショットすると，先生に提出できる．記録はこの端末のブラウザに保存される．ホーム画面に追加して使うと消えにくい．</p>
    <div class="row" style="margin-top:12px"><button class="go" id="bk">${activeCourse() ? hubLabel() : 'ページ選択へ戻る'}</button><button id="exp">引き継ぎコードを表示</button><button id="imp">引き継ぎコードを入力</button><button class="danger" id="rst">記録を消す</button></div>
    <div class="iox" id="iox"></div>
  </section>`;
  const nm = $('#nm'); nm.value = S.name || '';
  nm.oninput = () => { S.name = nm.value; save(); };
  $('#bk').onclick = () => { SFX.tap(); activeCourse() ? showHub() : showCourseSelect(); };
  const iox = $('#iox');
  const code = () => { try { return btoa(unescape(encodeURIComponent(JSON.stringify(S)))); } catch (e) { return ''; } };
  $('#exp').onclick = () => {
    SFX.tap();
    iox.innerHTML = `<p class="note">このコードを保存しておくと，別の端末でも続きから遊べる．</p><textarea id="cd" readonly></textarea><div class="row"><button id="cp">コピーする</button><span class="note" id="cpm"></span></div>`;
    $('#cd').value = code();
    $('#cp').onclick = async () => { try { await navigator.clipboard.writeText($('#cd').value); $('#cpm').textContent = 'コピーした'; } catch (e) { $('#cd').select(); $('#cpm').textContent = 'コードを長押ししてコピーしてください'; } };
  };
  $('#imp').onclick = () => {
    SFX.tap();
    iox.innerHTML = `<p class="note">保存しておいた引き継ぎコードを貼り付けて「読み込む」を押す．今の記録は上書きされる．</p><textarea id="ci"></textarea><div class="row"><button id="ld">読み込む</button><span class="note" id="ldm"></span></div>`;
    $('#ld').onclick = () => {
      try { const d = JSON.parse(decodeURIComponent(escape(atob($('#ci').value.trim())))); if (!d || d.v !== 1) throw 0; S = Object.assign(fresh(), d); save(); showRecord(); }
      catch (e) { $('#ldm').textContent = 'コードを読み込めなかった．もう一度確かめてください．'; }
    };
  };
  $('#rst').onclick = () => {
    SFX.tap();
    iox.innerHTML = `<p class="note">すべての訓練記録を消す．元には戻せない．</p><div class="row"><button class="danger" id="rs2">本当に消す</button><button id="rs0">やめる</button></div>`;
    $('#rs2').onclick = () => { const snd = S.sound; S = fresh(); S.sound = snd; S.intro = true; save(); showRecord(); };
    $('#rs0').onclick = () => { iox.innerHTML = ''; };
  };
  window.scrollTo(0, 0);
}

/* ===================== タイトル・ページ選択・導入 ===================== */
function showTitle() {
  newFlow();
  $('#courseBtn').hidden = true;
  const uc = urlCourse();
  const sub = uc ? `試作版　${COURSE_MAP[uc].name}` : '試作版　物理基礎／物理／統合物理';
  app.innerHTML = `<section class="title cvw"><canvas id="cv" class="pixel" width="${W}" height="${H}"></canvas>
    <div class="tov"><p class="kick">エンジニア見習い 物理訓練プログラム</p><h1>アストラ号</h1>
    <button class="big blink" id="start">タップしてはじめる</button>
    <p class="small">${sub}</p></div></section>`;
  mount(titleScene());
  $('#start').onclick = () => {
    audioInit(); SFX.ok();
    if (uc) { S.course = uc; save(); S.intro ? showHub() : showIntro(); }
    else showCourseSelect();
  };
}
function showCourseSelect() {
  newFlow();
  $('#courseBtn').hidden = true;
  const last = activeCourse();
  app.innerHTML = `<section class="csel">
    <div class="panel chead">
      <h2>学ぶページを選ぼう</h2>
      <p>あとから右上のボタンでいつでも切り替えられる．訓練記録はすべてのページで共通．</p>
    </div>
    <div class="cgrid" id="cgrid"></div>
    <div class="cback"><button class="sm" id="toTitle">タイトルへ戻る</button></div>
  </section>`;
  const grid = $('#cgrid');
  COURSES.forEach(info => {
    const isLast = last === info.id;
    const card = document.createElement('div');
    card.className = `ccard ${info.badge}${isLast ? ' last' : ''}`;
    card.innerHTML = `<div class="ctop"><span class="tag gr">${info.grade}</span>${isLast ? '<span class="tag al">前回のページ</span>' : ''}</div>
      <h3>${info.name}</h3>
      <p>${info.desc}</p>
      <button class="go ${info.badge}" data-c="${info.id}">${info.name}をひらく</button>`;
    card.querySelector('button').onclick = () => {
      audioInit(); SFX.ok();
      S.course = info.id; save();
      S.intro ? showHub() : showIntro();
    };
    grid.appendChild(card);
  });
  $('#toTitle').onclick = () => { SFX.tap(); showTitle(); };
  window.scrollTo(0, 0);
}
async function showIntro() {
  const tok = newFlow();
  stageDOM('', 'ようこそ');
  $('#back').textContent = 'とばす';
  $('#back').onclick = () => { SFX.tap(); S.intro = true; save(); showHub(); };
  mount(hubScene());
  const isButsuri = activeCourse() === 'butsuri';
  const firstLine = isButsuri
    ? ['nova', 'ようこそ，アストラ号へ．わたしは教官ロボのノヴァだ．']
    : ['nova', 'ようこそ，地上訓練センターへ．わたしは教官ロボのノヴァだ．'];
  const lastLine = isButsuri
    ? ['nova', '……きみは物理基礎を終えている前提なので，すぐに宇宙船アストラ号へ乗船できる．地上訓練も復習用として開いてあるぞ．']
    : ['nova', '……まずは地上で訓練しよう．予想して，実験で確かめて，理由を説明する．そして計算した値で装置を動かす．'];
  try {
    await talk([
      firstLine,
      ['nova', 'きみはこれから，宇宙船アストラ号のエンジニア見習いになる．'],
      ['nova', '船の推進も，生命維持も，通信も，すべて物理の法則で動いている．故障したとき頼りになるのは，物理の見方だ．'],
      ['sora', '同期のソラだよ！ よろしくね．物理はカンでなんとかなるって！'],
      lastLine,
      ['nova', '訓練の記録は，右上の「訓練記録」から見られる．では，はじめよう．']
    ]); guard(tok);
    S.intro = true; save(); showHub();
  } catch (err) { if (err !== ABORT) console.error(err); }
}

/* ===================== 起動 ===================== */
const sndBtn = $('#sndBtn');
const sndLabel = () => { sndBtn.textContent = '音：' + (S.sound ? 'ON' : 'OFF'); };
sndBtn.onclick = () => { S.sound = !S.sound; save(); sndLabel(); audioInit(); SFX.tap(); };
$('#courseBtn').onclick = () => { SFX.tap(); showCourseSelect(); };
$('#homeBtn').onclick = () => { SFX.tap(); activeCourse() && S.intro ? showHub() : showTitle(); };
$('#recBtn').onclick = () => { SFX.tap(); showRecord(); };
function start(d) {
  load();
  if (d && d.v === 1) S = Object.assign(fresh(), d);
  const uc = urlCourse();
  if (uc) S.course = uc;
  sndLabel();
  updateCourseBtn();
  showTitle();
}
try { window.claude?.hot?.snapshot?.(() => S); } catch (e) {}
const hot = window.claude?.hot;
if (hot?.ready) hot.ready(start); else start(hot?.data ?? {});
