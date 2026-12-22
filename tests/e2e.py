"""ASTRA PHYSICS の主な画面を Chromium で通しで動かす回帰テスト．
外部への通信はすべて遮断し，サイトのアドレスには手元の index.html を返す．
1つでも失敗したら終了コード1．"""
import urllib.parse
import asyncio, json, pathlib, sys
from playwright.async_api import async_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
HTML = ROOT.joinpath('index.html').read_bytes()
SITE = 'https://saiyama1126-commits.github.io/astra-game/'
IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1'
RESULTS = []
def check(name, cond, info=''):
    RESULTS.append((bool(cond), name, info)); print(('OK  ' if cond else 'NG  ') + name + ('' if cond else f'  {info}'))
MK = """(n) => { const units=STUDY_FAC.map(f=>f.id);
  for(let k=0;k<n;k++){ const id=units[k%units.length]; const qs=(k%2?concepts(id):numbers(id).concat(concepts(id))).slice(0,10);
    studySaveSession({id:'s'+k+'-'+Math.random().toString(36).slice(2,8),unit:id,activity:k%3?'concept':'test',task:'',total:qs.length,
      answers:qs.map((q,j)=>{const opt=q.opts?q.opts[(j+k)%q.opts.length]:null; const ok=opt?!!opt.ok:j%3>0; return {key:q.key,type:q.type,ok,hint:false,hintCount:0,level:q.level||null,mis:!ok?opt?.mis||null:null,calc:null,answer:q.type==='mc'?String(opt?.t||''):String(j)};}),
      at:new Date(Date.now()-k*864e5).toISOString(),complete:true}); } save(); return S.study.sessions.length; }"""
async def page_for(pw, ua=None, w=390, h=844):
    b = await pw.chromium.launch(args=['--no-sandbox'])
    ctx = await b.new_context(viewport={'width': w, 'height': h}, **({'user_agent': ua} if ua else {}))
    p = await ctx.new_page(); errs = []
    p.on('pageerror', lambda e: errs.append(str(e)[:200]))
    p.on('dialog', lambda d: asyncio.ensure_future(d.dismiss()))
    async def deny(route): await route.abort()
    async def site(route): await route.fulfill(status=200, body=HTML, headers={'content-type': 'text/html; charset=utf-8'})
    await p.route(lambda u: u.startswith('https://') and 'github.io' not in u, deny)
    await p.route(lambda u: 'github.io' in u, site)
    await p.goto(SITE, wait_until='load'); await p.wait_for_timeout(700)
    return b, p, errs
async def main():
    async with async_playwright() as pw:
        b, p, errs = await page_for(pw)
        check('トップが表示される', await p.evaluate("() => !!document.querySelector('.nx-home .ux-pillars')"))
        check('はじめての人にはオープニング映像が出て，その間は場所の案内を出さない', await p.evaluate("() => new Promise(r => setTimeout(() => r(!!document.querySelector('.ux-opening canvas') && !document.querySelector('.ux-tour') && /物理バグ/.test(document.querySelector('.ux-opcap').textContent)), 400))"))
        await p.click('#uxOpGo')
        check('オープニングを閉じると場所の案内が出て，次からはオープニングが自動では出ない', await p.evaluate("() => new Promise(r => setTimeout(() => { const t = !!document.querySelector('.ux-tour') && !document.querySelector('.ux-opening'); showPortal(); r(t && uxGet().op === 1 && !document.querySelector('.ux-opening')); }, 500))"))
        await p.evaluate("() => uxTourEnd()")
        check('下に5つのタブがあり，ホームが光っている', await p.evaluate("() => document.querySelectorAll('#uxTabs [data-uxtab]').length === 5 && document.querySelector('#uxTabs [aria-current]')?.dataset.uxtab === 'home'"))
        # 学習ホーム．このページは初期状態なので，既存の問題や記録を後続の試験に残さない．
        check('初回は（記録がないので）週間集計を出さず，前回の続きも出ない．集計そのものは0', await p.evaluate("""() =>
            !document.querySelector('.ux-week') && !document.querySelector('[data-ut=continue]')
            && (() => { const w = uxWeekStats(); return w.days.every(d => !d) && w.count === 0 && w.fixed === 0; })()"""))
        check('週の境界と解き直しの集計：重複・再誤答・未採点・未来日を区別する', await p.evaluate("""() => {
            const orig = S;
            try {
                S = fresh();
                const at = d => new Date(2026,11,d,10).toISOString();
                const a = (key,ok) => ({key,ok,type:'mc'});
                const s = (d,...answers) => ({at:at(d),answers,complete:true,unit:'motion',activity:'concept'});
                S.study = {sessions:[
                    s(22,a('b',true),a('a',true)), s(20,a('a',false)), s(21,a('a',true),a('b',false)),
                    s(23,a('b',false),a('c',null)), s(24,{type:'lab',key:'lab',ok:true}), s(28,a('d',true))
                ]};
                const v = uxWeekStats(new Date(2026,11,27,20));
                return v.count===5 && v.fixed===1 && v.days.join()==='true,true,true,true,false,false,false';
            } finally { S = orig; }
        }"""))
        check('課題・テスト・別コースを途中再開せず，問題の変更時は単元に戻す', await p.evaluate("""() => {
            const orig = S;
            try {
                S = fresh(); S.course = 'kiso';
                const s = {id:'resume',unit:'motion',activity:'concept',task:'assignment',at:new Date().toISOString(),
                    total:concepts('motion').length,answers:[{key:concepts('motion')[0].key,ok:false}],complete:false};
                S.study = {sessions:[s]};
                if (uxContinue()) return false;
                s.task = ''; s.activity = 'test'; if (uxContinue()) return false;
                s.activity = 'concept'; s.unit = 'proj'; if (uxContinue()) return false;
                s.unit = 'motion'; s.answers[0].key = 'obsolete';
                return uxContinue().label === '単元に戻る';
            } finally { S = orig; }
        }"""))
        # 記録がまだない状態では学習ホームに週間集計を出さないので，マイページの記録から開く
        await p.evaluate("() => { UX_RET = 'home'; showRecord(); }")
        check('進み具合から5分野・全単元を開ける', await p.evaluate("""() =>
            document.querySelectorAll('.ux-field').length === 5 &&
            new Set([...document.querySelectorAll('.ux-detail')].map(b=>b.dataset.uxUnit)).size === STUDY_FAC.length"""))
        await p.click('.ux-field summary')
        await p.click('.ux-detail[data-ux-unit=motion]')
        await p.click('[data-act=concept]')
        await p.click('#studyInput [data-opt]')
        prior = await p.evaluate('studyData(S).at(-1)')
        await p.reload(wait_until='load')
        await p.click('[data-ut=continue]')
        check('再読込後に概念チェックの2問目から再開できる', await p.evaluate("""() =>
            document.querySelector('.quiz-box h3').textContent === concepts('motion')[1].q"""))
        await p.click('#studyInput [data-opt]')
        after = await p.evaluate('studyData(S)')
        check('再開前の回答が残り，学習記録が二重にならない', len(after)==1 and after[0]['id']==prior['id']
              and len(after[0]['answers'])==2 and after[0]['answers'][0]==prior['answers'][0])
        await p.evaluate("() => { S=fresh(); save(); showPortal(); }")
        where = {}
        for tab, name in [('story', 'ストーリー'), ('lab', 'ラボ'), ('inquiry', '探究'), ('my', 'マイページ'), ('home', 'ホーム')]:
            await p.click(f'#uxTabs [data-uxtab={tab}]'); await p.wait_for_timeout(200)
            where[tab] = await p.evaluate(f"() => document.querySelector('#uxTabs [aria-current]')?.dataset.uxtab === '{tab}' && (document.querySelector('.study-head .study-kicker')?.textContent || '').startsWith('現在地：{name}')")
        check('タブを押すと，その場所に移り現在地が変わる', all(where.values()), where)
        check('マイページにマイルーム・補給所・図鑑・学習記録がある', await p.evaluate("() => { uxMyPage(); return ['#toRoom','#toCap','#toZk','[data-uxmy=rec]'].every(s => !!document.querySelector(s)); }"))
        check('探究タブに探究課題が並び，ラボの一覧では探究ボタンを出さない', await p.evaluate("() => { uxInquiry(); const n = document.querySelectorAll('[data-uxiq]').length; showLabCatalog(); const iq = [...document.querySelectorAll('[data-nxiq]')].filter(e => e.offsetParent).length; return n >= 20 && iq === 0; }"))
        check('ストーリーに星の航海の旧メニュー（航海日誌・宙域マップ・装備工房・居住デッキ・艦内探索）の入口が見えない', await p.evaluate("() => { nxStory(); return ![...document.querySelectorAll('#screen button')].some(b => b.offsetParent && /航海日誌|宙域マップ|装備工房|居住デッキ|艦内探索|宇宙船/.test(b.innerText)); }"))
        check('ストーリーの学習マップが道になり，次の目的地が1つだけ光る', await p.evaluate("() => { nxStory(); return document.querySelectorAll('.ux-map .ux-node').length >= 10 && document.querySelectorAll('.ux-map .ux-node.st-next').length === 1 && !!document.querySelector('.ux-map .ux-here'); }"))
        check('ステージを押すと，挑戦とラボ・探究・トレーニングの入口が出る', await p.evaluate("() => { document.querySelector('.ux-node.st-next > button').click(); const s = document.querySelector('.ux-sheet'); return !!s && ['go','lab','train'].every(k => !!s.querySelector(`[data-ux=${k}]`)); }"))
        check('地図からラボを開くと，戻るボタンで地図に戻る', await p.evaluate("() => new Promise(r => { document.querySelector('.ux-sheet [data-ux=lab]').click(); setTimeout(() => { const bk = document.querySelector('#studyBack'); const ok1 = bk && bk.textContent === 'ストーリー'; bk.click(); setTimeout(() => r(ok1 && !!document.querySelector('.ux-map')), 100); }, 100); })"))
        check('全単元に解説動画（Try IT）への入口があり，科目に合ったページを結ぶ', await p.evaluate("() => STUDY_FAC.every(f => { const v = UX_TRYIT[f.id]; if (!v || !v.length) return false; showStudyUnit(f.id); const a = [...document.querySelectorAll('.nx-study-unit .ux-video a')]; const basic = u => /chapters-(7691|7859|7894|7950|7991)\\//.test(u); return a.length === v.length && a.every(x => x.href.startsWith('https://www.try-it.jp/chapters-') && x.target === '_blank' && basic(x.href) === f.courses.includes('kiso')); })"))
        check('例題で学ぶ：全33単元に入口があり，おすすめの順番では概念チェックの次に入る', await p.evaluate("() => { showStudyUnit('motion'); const a = [...document.querySelectorAll('.nx-study-unit .card [data-act]')].map(x => x.dataset.act); const o = [...document.querySelectorAll('.ux-order > .row button')].map(x => x.textContent.replace(/^✓\\s*/, '')); return a[0] === 'concept' && a[1] === 'worked' && o[1] === '2. 概念チェック' && o[2] === '3. 例題で学ぶ' && STUDY_FAC.every(f => activities(f).some(x => x.id === 'worked')); }"))
        check('例題で学ぶ：力学以外の66の型はどれも3つの異なる数値の問題を作れる', await p.evaluate("() => Object.keys(UX_WE_BANK).length >= 21 && Object.keys(UX_WE_BANK).every(id => UX_WE_BANK[id].every((_, i) => { const qs = uxWeQuestions(id, i); return qs.length === 3 && new Set(qs.map(q => q.ans)).size === 3 && qs.every(q => Number.isFinite(q.ans) && q.tol > 0 && q.hints.length === 2 && q.sol); }))"))
        check('解説動画：はじめての単元では1番目として大きく示し，とばすと小さくたたむ', await p.evaluate("() => { const u = uxGet(); const v = Object.assign({}, u.vid || {}); delete v.drop; uxSet({ vid: v }); showStudyUnit('drop'); const big = !!document.querySelector('.ux-video-big') && /1\\. 解説動画/.test(document.querySelector('.ux-order > .row button').textContent); document.querySelector('[data-uxv=skip]').click(); return big && !!document.querySelector('.ux-video-s') && /✓ 1\\. 解説動画/.test(document.querySelector('.ux-order > .row button').textContent); }"))
        check('ストーリーのステージのカードに「まだ習っていない場合」の動画の入口がある', await p.evaluate("() => { nxStory(); const n = document.querySelector('.ux-node.st-next button'); n.click(); const ok = !!document.querySelector('.ux-sheet .ux-sheetvid a[href^=\\'https://www.try-it.jp/\\']'); uxSheetClose(); return ok; }"))
        check('学習マップの装飾：章ごとのドット絵・区画名・進み具合バー', await p.evaluate("() => { nxStory(); const w = [...document.querySelectorAll('.ux-world.ux-deco')]; return w.length >= 5 && w.every(x => x.querySelector('.ux-wicon') && x.querySelector('.ux-wbar i') && x.querySelector('.ux-wbig')) && /地上訓練/.test(w[0].textContent); }"))
        check('例題で学ぶ：読む→一部を自分で→自力で，の3段階で記録が残る', await p.evaluate("() => { const n0 = studyData(S).length; openStudyActivity('motion', 'worked'); for (let i = 0; i < 4; i++) document.querySelector('#weReveal').click(); if (!document.querySelector('.ux-we-you')) return 'no phase2'; const ans = () => { const h = document.querySelector('.quiz-box h3').textContent; for (let i = 0; i < 6; i++) for (let j = 0; j < 12; j++) { const q = p7Question('motion', i, j); if (q.q === h) return q.ans; } return NaN; }; document.querySelector('#weValue').value = String(ans()); document.querySelector('#weForm button[type=submit]').click(); document.querySelector('#weTo3').click(); document.querySelector('#weValue').value = String(ans()); document.querySelector('#weForm button[type=submit]').click(); const s = studyData(S).at(-1); return studyData(S).length === n0 + 1 && s.activity === 'worked' && s.complete && s.answers.length === 2 && s.answers[0].guided === true && s.answers[1].guided === false && s.answers.every(a => a.ok) && !!document.querySelector('.ux-we-done #studyRetry'); }"))
        check('例題で学ぶ：課題URLでは同じ数値になる', await p.evaluate("() => { TASK = '1A-例題'; const a = uxWeQuestions('track', 0).map(q => q.key).join(); const b = uxWeQuestions('track', 0).map(q => q.key).join(); TASK = ''; return a === b && new Set(a.split(',')).size === 3; }"))
        check('階級：15段階で必要経験値は 100n(n+1)，装備は同じ名前の階級でもらえ，旧い記録の階級は下がらない', await p.evaluate("() => { const keep = JSON.stringify(S); const ok1 = RANKS.length === 15 && RANKS.every((r, n) => r.xp === 100 * n * (n + 1)) && RANKS[RANKS.length - 1].name === '艦長'; const at = (xp, old) => { S.xp = { a: xp }; S.rankMin = 0; S.rankSeen = 0; if (old) delete S.rankV; else S.rankV = 2; return [RANKS[rankIdx()].name, gear()]; }; const a = at(0), b = at(1300), c = at(21000), d = at(6500, true), e = at(2500, true); S = JSON.parse(keep); return ok1 && a[0] === '見習い' && a[1].scan === 0 && b[0] === '三等技師' && b[1].scan === 1 && c[0] === '艦長' && c[1].hearts === 5 && c[1].dmg === 1.4 && d[0] === '艦長' && e[0] === '一等技師'; }"))
        check('ラボ：一覧の各カードに実験室の画面（縮小画像）・変えられる量・見えるものが出て，開くと「やってみよう」が出る', await p.evaluate("""async () => { uxGo('lab'); document.querySelector('[data-nxfield="全分野"]')?.click(); await new Promise(r => setTimeout(r, 100));
            const cards = [...document.querySelectorAll('.ux-lcard [data-lab]')], all = Object.keys(LABS).every(k => UX_TRY[k] && UX_LAB_THUMB[k] && UX_LAB_KNOB[k]);
            const ok = cards.length >= 11 && cards.every(c => c.querySelector('.ux-lthumb img') && c.querySelectorAll('.ux-chip').length >= 1 && c.querySelector('.ux-lsee')) && !!document.querySelector('.ux-labintro');
            const im = cards[0].querySelector('img'); await im.decode(); const sized = im.naturalWidth === 320;
            cards[1].click(); await new Promise(r => setTimeout(r, 100)); return all && ok && sized && !!document.querySelector('#studyBody .ux-mission'); }"""))
        check('水面波の判定：経路差がちょうど整数倍でないときは「ほぼ」をつける', await p.evaluate("() => { showStudyLab('ripple', true); const t = document.getElementById('studyBody').innerText; return /ほぼ強め合い（経路差 ≈ 整数×λ）/.test(t); }"))
        check('ラボの「やってみよう」が，その実験室にない操作名を使わない', await p.evaluate("() => !/散逸を 0|力を止める時刻|引く力|加速の電位差/.test(Object.values(UX_TRY).join(' ')) && /画面をタップ/.test(UX_TRY.ripple) && /同じ電力/.test(UX_TRY.gen)"))
        check('探究：流れの説明と，各課題の「変える量 → 測る量」が出る', await p.evaluate("() => { uxGo('inquiry'); return !!document.querySelector('.ux-labintro .ux-flow6') && document.querySelectorAll('[data-uxiq]').length === document.querySelectorAll('.ux-iqvar').length; }"))
        check('解説動画を「もう習った」でとばすと，次の一歩（概念チェック）が金色になる', await p.evaluate("() => { const v = Object.assign({}, uxGet().vid || {}); delete v.ohm; uxSet({ vid: v }); showStudyUnit('ohm'); document.querySelector('[data-uxv=skip]').click(); return /2\\. 概念チェック/.test((document.querySelector('.ux-order > .row button.ux-vnow') || {}).textContent || '') && !!document.querySelector('.ux-nextcard [data-act=concept]'); }"))
        check('学習マップ：区画のあいだの航路と見出し', await p.evaluate("() => { nxStory(); return document.querySelectorAll('.ux-warp').length === document.querySelectorAll('.ux-world').length - 1 && /航路/.test(document.querySelector('.ux-map > h3').textContent); }"))
        check('前回の続きと同じ単元を，おすすめに重ねて出さない', await p.evaluate("""() => { const orig = S; try { S = fresh(); const qs = concepts('motion'); const s = { id: 'dup-test', unit: 'motion', activity: 'concept', task: '', total: qs.length, at: new Date().toISOString(), complete: false, answers: qs.slice(0, 3).map(q => ({ key: q.key, type: q.type || 'mc', ok: false, hint: false })) }; S.study = { sessions: [s] }; showPortal(); const rows = [...document.querySelectorAll('.ux-today .ux-trow b')].map(x => x.textContent); const name = sn(sf('motion')); return rows.filter(x => x === name).length === 1 && !!document.querySelector('[data-ut=continue]') && !!document.querySelector('.ux-week'); } finally { S = orig; showPortal(); } }"""))
        check('単元ページの「済み」は動画を数えず，記録の画面の進み具合と同じ分母になる', await p.evaluate("() => { uxVidMark('energy'); showStudyUnit('energy'); const m = /済み (\\d+) \\/ (\\d+)/.exec(document.querySelector('.ux-order').textContent); return !!m && +m[2] === uxOrderFor('energy').length; }"))
        check('ステージを遊んでいる間はタブを隠す', await p.evaluate("() => new Promise(r => { trLaunch(trNext(trCourse()).id); setTimeout(() => { const h = document.querySelector('#uxTabs').hidden; showPortal(); r(h && !document.querySelector('#uxTabs').hidden); }, 300); })"))
        for js in ["showStudyCatalog()", "showStudyUnit('track')", "openStudyActivity('track','concept')", "showLabCatalog()", "showStudyReview()", "showRecord()", "showPortal()"]:
            await p.evaluate(f"() => {js}"); await p.wait_for_timeout(250)
        check('主な画面を開いてもエラーが出ない', not errs, errs[:3])
        check('概念チェックに「問題の誤りを知らせる」がある', await p.evaluate("() => { openStudyActivity('track','concept'); return new Promise(r=>setTimeout(()=>r(!!document.querySelector('.quiz-box .ux-fix button')),200)); }"))
        check('トップではノヴァの浮いたボタンが重ならない（学習サポートに同じ入口）', await p.evaluate("() => { showPortal(); return getComputedStyle(document.querySelector('#novaBtn')).display === 'none'; }"))
        check('単元ページ：はじめは解説動画→概念チェックの順に案内する', await p.evaluate("() => { showStudyUnit('cap'); const a = !!document.querySelector('.ux-video-big') && /動画を見たら/.test(document.querySelector('.card:has([data-act=concept]) .ux-nb').textContent) && document.querySelectorAll('.ux-badge').length > 3; uxVidMark('cap'); showStudyUnit('cap'); return a && !!document.querySelector('.ux-nextcard [data-act=concept]') && !document.querySelector('.ux-video-big'); }"))
        check('演習を終えると「次にやること」と経験値が出る', await p.evaluate("""async () => { const qs = concepts('cap').slice(0, 2); showStudyQuiz('t', qs, 'cap', 'concept');
            for (let k = 0; k < 2; k++) { const box = document.querySelector('.quiz-box'), q = qs[k]; [...box.querySelectorAll('.opt')].find(o => q.opts[+o.dataset.opt].ok).click(); [...box.querySelectorAll('button')].find(b => /次の問題|結果を見る/.test(b.innerText))?.click(); }
            await new Promise(r => setTimeout(r, 50)); const t = document.querySelector('.ux-next')?.innerText || ''; return /次へ：/.test(t) && /経験値 [+]19/.test(t); }"""))
        check('数値だけが変わる問題では経験値が二重に入らない', await p.evaluate("() => { const a = [{key:'cap:p7n1v3',type:'num',ok:true}], b = [{key:'cap:p7n1v5',type:'num',ok:true}]; studySaveSession({id:'xa',unit:'cap',activity:'practice1',task:'',total:1,answers:a,at:new Date().toISOString(),complete:true}); const x = xpTotal(); studySaveSession({id:'xb',unit:'cap',activity:'practice1',task:'',total:1,answers:b,at:new Date().toISOString(),complete:true}); return xpTotal() === x && S.xp['sxq:cap:p7n1'] === 2; }"))
        check('学習記録：単元ごとの進み具合が先頭，冒険の記録は折りたたみ', await p.evaluate("() => { showRecord(); const c = document.querySelector('#cert'); return c.firstElementChild.classList.contains('ux-prog') && !!c.querySelector('details.ux-gamerec .rows'); }"))
        check('トップに「今日のメニュー」がある', await p.evaluate("() => { showPortal(); return !!document.querySelector('.nx-home .ux-today [data-ut=unit]'); }"))
        check('到達度テストは追加問題を含まない', await p.evaluate("() => ['induct','cap','fiber','balance'].every(id=>testQuestions(id,'x').every(q=>!/:xc|:nx/.test(q.key)))"))
        check('教材の点検：選択問題の正答がちょうど1つ', await p.evaluate("() => allStudyQuestions().filter(q=>q.opts).every(q=>q.opts.filter(o=>o.ok).length===1)"))
        check('教材の点検：数値問題に許容差がある', await p.evaluate("() => allStudyQuestions().filter(q=>q.type==='num').every(q=>Number.isFinite(q.ans)&&Number.isFinite(q.tol))"))
        # 提出コード
        n = await p.evaluate(MK, 40); await p.evaluate("() => { S.name='青木'; save(); showRecord(); }")
        await p.click('#exp'); await p.wait_for_function("() => (document.querySelector('#cd')?.value||'').length>100", timeout=10000)
        code = await p.input_value('#cd'); before = await p.evaluate("() => JSON.stringify(S)")
        check('提出コードが短い形式（AS2.）で作られる', code.startswith('AS2.') and len(code) < 48000, len(code))
        await p.evaluate("() => { const snd=S.sound; S=fresh(); S.sound=snd; save(); showRecord(); }")
        await p.click('#imp'); await p.fill('#ci', code); await p.click('#ld'); await p.wait_for_timeout(300)
        check('提出コードを読み込むと記録が元に戻る', json.loads(before) == json.loads(await p.evaluate("() => JSON.stringify(S)")))
        old = await p.evaluate("() => { const o=JSON.parse(JSON.stringify(S)); o.name='佐藤'; o.study.sessions=o.study.sessions.slice(0,3); return btoa(unescape(encodeURIComponent(JSON.stringify(o)))); }")
        # 分散復習
        due = await p.evaluate("() => { const D=864e5, qs=concepts('track'); studySaveSession({id:'sr1',unit:'track',activity:'concept',task:'',total:1,answers:[{key:qs[0].key,type:'mc',ok:false}],at:new Date(Date.now()-2*D).toISOString(),complete:true}); save(); const v=uxSrState().get(qs[0].key); return !!v && v.due<=Date.now() && uxSrDue().total>0; }")
        check('分散復習：2日前に間違えた問題が今日の復習に出る', due)
        check('学習マップ：章ごとに一言が1つ出て，進み具合で ソラの問い → ノヴァの要点 → ソラのまとめ に変わる', await p.evaluate("""() => {
            const keep = JSON.stringify({ stages: S.stages, boss: S.boss }), c = trCourse(), heat = trPath(c).filter(f => f.field === '熱');
            const mark = (id, v) => { if (id === 'boss') { S.boss = S.boss || {}; S.boss.cleared = v; } else { S.stages[id] = Object.assign(S.stages[id] || {}, { cleared: v }); } };
            const say = () => { uxGo('story'); const w = [...document.querySelectorAll('.ux-world')].find(x => /熱/.test(x.querySelector('.ux-wh b').textContent)); return w.querySelector('.ux-say').className.replace('ux-say ', ''); };
            heat.forEach(f => mark(f.id, false)); const a = say(); mark(heat[0].id, true); const b = say(); heat.forEach(f => mark(f.id, true)); const d = say();
            const k = JSON.parse(keep); S.stages = k.stages; S.boss = k.boss; save(); uxGo('story');
            return document.querySelectorAll('.ux-map .ux-say').length === 5 && a === 'ux-say-sora' && b === 'ux-say-nova' && d === 'ux-say-sora' && FIELDS.every(fd => UX_SAY[fd] && UX_SAY[fd].length === 3); }"""))
        check('読み上げ：見出し1があり，カードの見出しの段が飛ばない（並んだ見出しは同じ段）', await p.evaluate("""async () => {
            showStudyCatalog(); await new Promise(r => setTimeout(r, 600));
            const lv = [...document.querySelectorAll('#app h1,#app h2,#app h3,#app h4,#app h5,#app h6')].filter(h => h.getClientRects().length).map(h => +(h.getAttribute('aria-level') || h.tagName.slice(1)));
            return lv[0] === 1 && lv.every((x, i) => i === 0 || x <= lv[i - 1] + 1) && lv.slice(2, 6).every(x => x === 3); }"""))
        check('読み上げ・見やすさ：主ボタンの文字のコントラスト 4.5 以上，ホーム画面用のアイコンと名前がある', await p.evaluate("""async () => {
            const lum = c => { const v = c.match(/\\d+/g).slice(0, 3).map(n => { n = n / 255; return n <= .03928 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4; }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
            showPortal(); const b = document.querySelector('button.go'), cs = getComputedStyle(b), L1 = lum(cs.color), L2 = lum(cs.backgroundColor), cr = (Math.max(L1, L2) + .05) / (Math.min(L1, L2) + .05);
            const icon = document.querySelector('link[rel=apple-touch-icon]'), im = new Image(); im.src = icon.href; await im.decode();
            return cr >= 4.5 && im.naturalWidth === 180 && document.querySelector('meta[name=apple-mobile-web-app-title]').content === 'ASTRA物理'; }"""))
        check('星の航海：任務の計算（灯台は v=fλ，共鳴管・半減期・定積変化・電磁誘導の新しい任務）', await p.evaluate("""() => {
            const st = (id, q) => GZ_TASKS.find(t => t.id === id).calc(q).stars;
            return st('relay', { f: 6 }) === 3 && st('relay', { f: 4 }) === 0 && st('pipe', { L: .2 }) === 3 && st('pipe', { L: .4 }) === 0
              && st('halflife', { t: 24 }) === 3 && st('halflife', { t: 23 }) === 0 && st('tankp', { T: 450 }) === 3 && st('tankp', { T: 440 }) === 0
              && st('emf', { dt: .25 }) === 3 && st('emf', { dt: .27 }) === 0 && st('cargo', { F: 160 }) === 3
              && GZ_TASKS.at(-1).id === 'rescue' && GZ_TASKS.find(t => t.id === 'cargo').unit === 'energy'
              && uxVoySites('kiso').length === 6 && uxVoySites('butsuri').length === 5; }"""))
        check('星の航海：ステージを修了すると実地任務が届き，使う物理を示した画面で挑戦して学習マップへ戻れる', await p.evaluate("""async () => {
            const keep = JSON.stringify({ c: S.course, st: S.stages, ex: S.expedition || null }), wait = ms => new Promise(r => setTimeout(r, ms));
            S.course = 'kiso'; S.stages.energy = Object.assign(S.stages.energy || {}, { cleared: true }); save(); uxGo('story');
            const chip = document.querySelector('.ux-map [data-uxv="gz:cargo"]'); if (!chip || !/NEW/.test(chip.innerText)) return 'no chip';
            chip.click(); await wait(100);
            const ok1 = /仕事と運動エネルギー/.test(document.querySelector('.ux-vt-phys')?.innerText || '') && document.getElementById('studyBack').innerText === '学習マップ';
            const A = UX_VQ['gz:cargo'].ans(gzData().log.cargo.cur.g); document.getElementById('uxvq_F').value = String(A.F); document.getElementById('uxVtRun').click(); await wait(1600);
            const ok2 = /任務成功/.test(document.getElementById('uxVtRes').innerText) && gzBest('cargo') === 3 && 'voy:gz:cargo:first' in S.xp && /経験値 [+]/.test(document.getElementById('uxVtRes').innerText);
            document.getElementById('uxVtMap').click(); await wait(100);
            const ok3 = /★★★/.test(document.querySelector('[data-uxv="gz:cargo"]')?.innerText || '') && !document.querySelector('.ux-voyfin');
            const k = JSON.parse(keep); S.course = k.c; S.stages = k.st; if (k.ex) S.expedition = k.ex; else delete S.expedition; save();
            return ok1 && ok2 && ok3; }"""))
        check('実地任務：全22任務で，正しい答えなら目標どおり，±3 % ずれると失敗し，問題文・ヒント・解き方に欠けがない', await p.evaluate("""() => { if (Object.keys(UX_VQ).length !== 22) return 'n=' + Object.keys(UX_VQ).length;
            for (const [key, Q] of Object.entries(UX_VQ)) for (let i = 0; i < 60; i++) { const g = Q.gen(), A = Q.ans(g), tol = Q.tol || .02, ok = x => Object.keys(A).every(k => Math.abs(x[k] / A[k] - 1) <= tol + 1e-9);
              const up = {}, dn = {}; for (const k in A) { up[k] = A[k] * (1 + tol + .01); dn[k] = A[k] * (1 - tol - .01); }
              if (!ok(A) || ok(up) || ok(dn)) return key + ' tol';
              for (const r of Q.rows(g, A)) if (typeof r.t === 'number' && (r.v === null || (r.t === 0 ? Math.abs(r.v) : Math.abs(r.v / r.t - 1)) > 1e-6)) return key + ' row ' + r.name;
              if (/undefined|NaN|Infinity/.test(Q.goal(g) + Q.h1(g) + Q.h2(g) + Q.sol(g))) return key + ' text'; }
            return true; }""") is True)
        check('実地任務：失敗すると条件はそのままでヒントが出て，開き直しても条件は変わらず，2回目の成功は ★★', await p.evaluate("""async () => {
            const keep = JSON.stringify({ c: S.course, st: S.stages, ex: S.expedition || null, xp: S.xp }), wait = ms => new Promise(r => setTimeout(r, ms));
            S.course = 'kiso'; S.stages.temp = Object.assign(S.stages.temp || {}, { cleared: true }); delete gzData().log.cool; save();
            uxVoyRun('gz', 'cool'); const g = JSON.stringify(gzData().log.cool.cur.g), A = UX_VQ['gz:cool'].ans(gzData().log.cool.cur.g);
            document.getElementById('uxvq_P').value = String(A.P * 1.2); document.getElementById('uxVtRun').click(); await wait(1600);
            const ok1 = /うまくいかなかった/.test(document.getElementById('uxVtRes').innerText) && /ヒント 1\\/3/.test(document.getElementById('uxVqHint').innerText) && /2回目で成功すると/.test(document.getElementById('uxVqNudge').innerText);
            uxGo('story'); uxVoyRun('gz', 'cool'); const same = JSON.stringify(gzData().log.cool.cur.g) === g && gzData().log.cool.cur.runs === 1 && /ヒント 1\\/3/.test(document.getElementById('uxVqHint').innerText);
            document.getElementById('uxvq_P').value = 'x'; document.getElementById('uxVtRun').click(); await wait(50); const bad = /0 より大きい数/.test(document.getElementById('uxVtRes').innerText) && gzData().log.cool.cur.runs === 1;
            document.getElementById('uxvq_P').value = String(A.P).replace(/\\d/g, c => '０１２３４５６７８９'[c]); document.getElementById('uxVtRun').click(); await wait(1600);
            const ok2 = /任務成功 ★★☆/.test(document.getElementById('uxVtRes').innerText) && gzBest('cool') === 2 && !gzData().log.cool.cur && 'voy:gz:cool:clear' in S.xp && !('voy:gz:cool:first' in S.xp);
            document.getElementById('uxVqNew').click(); const fresh = gzData().log.cool.cur && gzData().log.cool.cur.runs === 0 && gzData().log.cool.cur.no === 2;
            const k = JSON.parse(keep); S.course = k.c; S.stages = k.st; S.xp = k.xp; if (k.ex) S.expedition = k.ex; else delete S.expedition; save();
            return ok1 && same && bad && ok2 && fresh; }"""))
        check('実地任務：前から成功していた任務の分も，経験値にさかのぼって入る', await p.evaluate("""() => { const keep = JSON.stringify({ ex: S.expedition || null, xp: S.xp });
            gzData().log.engine = { best: 3, attempts: 2 }; delete S.xp['voy:gz:engine:clear']; extrasSync(); const ok = S.xp['voy:gz:engine:clear'] === 50;
            const k = JSON.parse(keep); S.xp = k.xp; if (k.ex) S.expedition = k.ex; else delete S.expedition; save(); return ok; }"""))
        check('ボス戦の演出：正解の攻撃・反撃が1秒ほどで終わり，連続正解で COMBO，HP 0 で撃破の大爆発，ライフ 0 で主砲が壊れる', await p.evaluate("""async () => { const wait = ms => new Promise(r => setTimeout(r, ms));
            runBoss('kiso'); await wait(300); const sc = scene; if (!sc || !sc.burst) return 'no scene';
            const t0 = performance.now(); await sc.fx('atk'); const d1 = performance.now() - t0; await sc.fx('atk'); const combo = sc.combo === 2;
            const t1 = performance.now(); await sc.fx('hit'); const d2 = performance.now() - t1; const reset = sc.combo === 0;
            sc.hp = 0; await wait(2200); const dead = !!sc.dead; sc.hearts = 0; await wait(200); const lose = sc.lose > 0;
            newFlow(); showPortal(); return d1 < 1600 && d2 < 1700 && combo && reset && dead && lose; }""") is True)
        check('補給カプセル：10回引くと開封演出が出て，スキップで結果とまとめが出て，OK で閉じると一覧に10個並ぶ（確率・記録は従来どおり）', await p.evaluate("""async () => { const wait = ms => new Promise(r => setTimeout(r, ms)); const keep = JSON.stringify({ xp: S.xp, spent: S.spent || 0, inv: S.inv, frag: S.frag || 0, pity: S.pity || 0, pulls: S.pulls || 0 });
            S.xp.e2eGacha = 1000; save(); showDepot('cap'); await wait(100); document.getElementById('p10').click(); let ov = null; for (let i = 0; i < 60 && !ov; i++) { await wait(100); ov = document.querySelector('.ux-gx'); } if (!ov) return 'no overlay';
            document.getElementById('uxGxSkip').click(); for (let i = 0; i < 60 && document.getElementById('uxGxOk').hidden; i++) await wait(100);
            const sumOk = /NEW|★ ×/.test(ov.querySelector('.ux-gx-sum').innerText) && ov.querySelectorAll('.ux-gx-card').length === 10; document.getElementById('uxGxOk').click(); await wait(300);
            const listed = document.querySelectorAll('#res .it').length === 10 && !document.querySelector('.ux-gx');
            const k = JSON.parse(keep); Object.assign(S, k); save(); showPortal(); return sumOk && listed; }""") is True)
        check('測定ノート：すべてのラボに付き，記録すると表とグラフに入り，比例の近似で F と a の関係（a = F/m）が出る', await p.evaluate("""async () => { const ids = Object.keys(UX_LAB_THUMB); let miss = [];
            for (const id of ids) { showStudyLab(id, true); if (!document.getElementById('uxRec')) miss.push(id); } if (miss.length) return 'missing ' + miss.join(',');
            const keep = localStorage.getItem('astra-ux-v1'); showStudyLab('track', true); document.getElementById('uxRecClear'); const rec = uxRecLoad('track'); rec.rows = []; uxRecSave('track', rec); showStudyLab('track', true);
            const set = (lab, v) => { const e = [...document.querySelectorAll('#studyBody input[type=range]')].find(x => (x.getAttribute('aria-label') || '').startsWith(lab)); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); };
            set('質量', 2); await new Promise(r => setTimeout(r, 150)); for (const F of [2, 4, 6]) { set('水平力', F); await new Promise(r => setTimeout(r, 200)); document.getElementById('uxRecAdd').click(); }
            const x = document.getElementById('uxRecX'), y = document.getElementById('uxRecY'), f = document.getElementById('uxRecFit'); x.value = '水平力 F [N]'; x.dispatchEvent(new Event('change')); y.value = '加速度 [m/s²]'; y.dispatchEvent(new Event('change')); f.value = 'prop'; f.dispatchEvent(new Event('change'));
            const out = document.getElementById('uxRecFitOut').textContent, rows = document.querySelectorAll('#uxRecTbl tbody tr').length, fixed = /変えていない条件：質量 m = 2 kg/.test(document.getElementById('uxRecTbl').innerText);
            if (keep === null) localStorage.removeItem('astra-ux-v1'); else localStorage.setItem('astra-ux-v1', keep);
            return /y = 0[.]5 x/.test(out) && /R² = 1[.]000/.test(out) && rows === 3 && fixed || [out, rows, fixed].join(' / '); }""") is True)
        check('歴史の実験：探究タブに年表の入口があり，38の実験がそれぞれのラボを条件・軸をそろえて開ける', await p.evaluate("""() => { uxGo('inquiry'); if (!document.getElementById('uxHistOpen')) return 'no entry'; document.getElementById('uxHistOpen').click(); if (document.querySelectorAll('.ux-hist-card').length !== UX_HIST.length || UX_HIST.length !== 38) return 'list';
            for (const H of UX_HIST) { uxHistLab(H); const b = document.getElementById('studyBody'); if (!document.getElementById('uxHistGuide')) return 'guide ' + H.id; if (document.getElementById('uxRecX').value !== H.x || document.getElementById('uxRecY').value !== H.yk) return 'axes ' + H.id;
              for (const [k, v] of Object.entries(H.set || {})) { const e = [...b.querySelectorAll('input[type=range]')].find(x => !x.closest('#uxRec') && (x.getAttribute('aria-label') || '').startsWith(k)); if (!e || Math.abs(Number(e.value) - v) > 1e-9) return 'set ' + H.id + ' ' + k; }
              for (const [k, v] of Object.entries(H.sel || {})) { const e = [...b.querySelectorAll('select')].find(x => !x.closest('#uxRec') && [...x.options].some(o => o.textContent.trim() === v)); if (!e || e.options[e.selectedIndex].textContent.trim() !== v) return 'sel ' + H.id + ' ' + k; } }
            return true; }""") is True)
        check('歴史の実験：ボイルを再現（3点以上の記録と整理の正解）すると「再現できた」になり，反比例の近似が pV ≒ nRT になる', await p.evaluate("""async () => { const keep = localStorage.getItem('astra-ux-v1'), xp = JSON.stringify(S.xp), wait = ms => new Promise(r => setTimeout(r, ms));
            const H = UX_HIST.find(h => h.id === 'boyle'), r0 = uxRecLoad('tank'); r0.rows = []; uxRecSave('tank', r0); uxHistPut('boyle', { ans: undefined, done: 0 }); uxHistLab(H); await wait(80);
            const step = [...document.querySelectorAll('#studyBody button')].find(x => !x.closest('#uxRec,#uxHistGuide') && /\\+0\\.10/.test(x.textContent)); document.getElementById('uxRecAdd').click();
            for (let k = 0; k < 4; k++) { for (let i = 0; i < 10; i++) { step.click(); await wait(20); } await wait(80); document.getElementById('uxRecAdd').click(); }
            const f = document.getElementById('uxRecFit'); f.value = 'inv'; f.dispatchEvent(new Event('change')); const out = document.getElementById('uxRecFitOut').textContent, m = out.match(/y = ([\\d.]+) \\/ x/), a = m ? Number(m[1]) : 0;
            uxHistOpen('boyle', 3); document.querySelector('[data-ha="2"]').click(); const done = uxHistDone('boyle') && /再現できた/.test(document.getElementById('studyBody').innerText) && S.xp['hist:boyle'] === 30;
            if (keep === null) localStorage.removeItem('astra-ux-v1'); else localStorage.setItem('astra-ux-v1', keep); S.xp = JSON.parse(xp); save();
            return (Math.abs(a - 0.1 * 8.314 * 300) < 3 && done) || [out, done].join(' / '); }""") is True)
        check('歴史の実験：クントを再現すると，振動数と波長の反比例の近似が y = 340 / x（音速）になり，理論の実験には「理論」の印が付く', await p.evaluate("""async () => { const keep = localStorage.getItem('astra-ux-v1'), wait = ms => new Promise(r => setTimeout(r, ms));
            const H = UX_HIST.find(h => h.id === 'kundt'), r0 = uxRecLoad('sound'); r0.rows = []; uxRecSave('sound', r0); uxHistLab(H); await wait(120);
            const len = [...document.querySelectorAll('#studyBody input[type=range]')].find(x => !x.closest('#uxRec') && (x.getAttribute('aria-label') || '').startsWith('管の長さ'));
            for (const L of [2, 1.5, 1, 0.7, 0.5]) { len.value = L; len.dispatchEvent(new Event('input', { bubbles: true })); await wait(150); document.getElementById('uxRecAdd').click(); await wait(30); }
            const f = document.getElementById('uxRecFit'); f.value = 'inv'; f.dispatchEvent(new Event('change')); const out = document.getElementById('uxRecFitOut').textContent;
            uxHistList(); const kinds = [...document.querySelectorAll('.ux-hist-kind')].length;
            if (keep === null) localStorage.removeItem('astra-ux-v1'); else localStorage.setItem('astra-ux-v1', keep);
            return (/y = 340 [/] x/.test(out) && kinds === 3) || [out, kinds].join(' / '); }""") is True)
        check('歴史の実験：38件すべてに装置のドット絵があり，年表のカード・実験の見出し・探究タブの入口に出る', await p.evaluate("""() => { const miss = UX_HIST.filter(H => !/^data:image[/]png/.test(uxHistPix(H) || '')).map(H => H.id); if (miss.length) return 'miss ' + miss.join(',');
            uxHistList(); const cards = document.querySelectorAll('.ux-hist-card .ux-hist-px img').length; uxHistOpen('aston', 0); const head = document.querySelector('.ux-hist-head .ux-hist-hpx');
            uxGo('inquiry'); const strip = document.querySelectorAll('#uxHistOpen .ux-hist-strip img').length;
            return (cards === 38 && head && head.naturalWidth === 64 && /ドット絵/.test(head.alt) && strip === 5) || [cards, !!head, strip].join(' / '); }""") is True)
        check('ジュールの実験室：20 kg・1.6 m・20回・水 4 kg で W = 6272 J，仕事 ÷ 熱量 = 4.186 J/cal．記録は「熱の利用」，ラボの一覧では「熱の利用」の次に出る', await p.evaluate("""async () => { const wait = ms => new Promise(r => setTimeout(r, ms)); showStudyLab('joule', true); await wait(80);
            const t = document.getElementById('clTime'); t.value = 80; t.dispatchEvent(new Event('input', { bubbles: true })); await wait(80); const v = document.getElementById('alValues').innerText;
            const unit = STUDY_UNIT; uxGo('lab'); document.querySelector('[data-nxfield="熱"]')?.click(); await wait(150); const ids = [...document.querySelectorAll('.ux-lcard [data-lab]')].map(x => x.dataset.lab);
            const i = ids.indexOf('engine'); return (/6272 J/.test(v) && /4[.]186 J[/]cal/.test(v) && unit === 'engine' && i >= 0 && ids[i + 1] === 'joule' && !!UX_LAB_THUMB.joule) || [v, unit, ids.join(',')].join(' / '); }""") is True)
        check('歴史の実験：ジュールを再現すると，仕事と熱量の比例の近似が y = 4.19 x（熱の仕事当量）になる', await p.evaluate("""async () => { const keep = localStorage.getItem('astra-ux-v1'), wait = ms => new Promise(r => setTimeout(r, ms));
            const H = UX_HIST.find(h => h.id === 'joule'), r0 = uxRecLoad('joule'); r0.rows = []; uxRecSave('joule', r0); uxHistLab(H); await wait(120);
            for (const s of [0, 16, 32, 48, 64, 80]) { const t = document.getElementById('clTime'); t.value = s; t.dispatchEvent(new Event('input', { bubbles: true })); await wait(120); document.getElementById('uxRecAdd').click(); await wait(30); }
            const f = document.getElementById('uxRecFit'); f.value = 'prop'; f.dispatchEvent(new Event('change')); const out = document.getElementById('uxRecFitOut').textContent;
            if (keep === null) localStorage.removeItem('astra-ux-v1'); else localStorage.setItem('astra-ux-v1', keep);
            return /y = 4[.]19 x/.test(out) || out; }""") is True)
        check('使っていない入口：学習マップに星の航海の枠がなく（最終任務が開いたときだけボタンが出る），全訓練ページ・部屋・学習記録に艦内探索の入口がない', await p.evaluate("""async () => { uxGo('story'); const none = !document.querySelector('.ux-voyfin') && !/星の航海/.test(document.getElementById('app').innerText);
            const keep = uxVoyFinalOpen; uxVoyFinalOpen = () => true; uxGo('story'); const fin = document.querySelector('.ux-voyfin'); const finOk = !!(fin && fin.querySelector('.ux-vfinal') && !fin.querySelector('.ux-vsites')); uxVoyFinalOpen = keep; uxGo('story');
            VIEW = 'game'; trPreviousHub(); await new Promise(r => setTimeout(r, 30)); const hub = !document.getElementById('gxHubMap') && !!app.querySelector('.hub'); showRoom(); const room = ![...app.children].some(x => /艦内マップへ/.test(x.textContent || '')); showRecord(); const rec = !document.getElementById('gxRecordMap') && !/航海章/.test(document.getElementById('app').innerText);
            uxGo('home'); return (none && finOk && hub && room && rec) || [none, finOk, hub, room, rec].join(','); }""") is True)
        check('艦内の復旧：マイページとストーリーに入口があり，艦内図に区画・部屋・アーカイブ（全件）が出て，新しく修了した部屋が光り，部屋から開いた教材は艦内図へ戻れる', await p.evaluate("""async () => { const wait = ms => new Promise(r => setTimeout(r, ms)), keepUx = localStorage.getItem('astra-ux-v1'), keepSt = JSON.stringify(S.stages);
            uxGo('story'); const story = !!document.querySelector('.ux-map .ux-shipcard'); uxGo('my'); const card = document.querySelector('[data-uxship]'); if (!card || !story) return 'no entry';
            const d = uxShipData(); uxSet({ ship: { lit: d.lit.map(f => f.id), arch: d.arch.map(H => H.id) } });
            const f = d.all.find(x => !stageDone(x.id)); if (!f) return 'all done?'; S.stages[f.id] = Object.assign({}, S.stages[f.id] || {}, { cleared: true });
            card.click(); await wait(100); const room = document.querySelector('[data-uxroom="' + f.id + '"]');
            const ok1 = !!room && room.classList.contains('lit') && room.classList.contains('ux-new') && /明かりがついた/.test(document.querySelector('.ux-shipnews')?.innerText || '');
            const ok2 = document.querySelectorAll('.ux-room').length === d.all.length && document.querySelectorAll('.ux-arch-it').length === UX_HIST.length && document.querySelectorAll('.ux-deck:not(.ux-bridge)').length === d.secs.length;
            room.click(); await wait(80); const shelf = !!document.querySelector('.ux-sheet .ux-shelf'); const lab = document.querySelector('.ux-sheet [data-ux="lab"]'); let back = 'no lab';
            if (lab) { lab.click(); await wait(80); back = document.getElementById('studyBack')?.innerText || ''; }
            S.stages = JSON.parse(keepSt); save(); if (keepUx === null) localStorage.removeItem('astra-ux-v1'); else localStorage.setItem('astra-ux-v1', keepUx); uxGo('home');
            return (ok1 && ok2 && shelf && (back === 'no lab' || /艦内図/.test(back))) || [ok1, ok2, shelf, back].join(' / '); }""") is True)
        check('区画の復旧の演出：部屋と主電源がそろった区画は，艦内図で場面と会話が自動で出て（2回目は出ない），「▶ 復旧の場面」で見直せる', await p.evaluate("""async () => { const wait = ms => new Promise(r => setTimeout(r, ms)), keepUx = localStorage.getItem('astra-ux-v1'), keepSt = JSON.stringify(S.stages);
            uxSet({ ship: { lit: [], arch: [], full: [] } }); const sec = uxShipData().secs.find(s => s.field === '原子'); for (const f of [...sec.rooms, ...sec.bosses]) S.stages[f.id] = Object.assign({}, S.stages[f.id] || {}, { cleared: true });
            uxShipView('my'); await wait(2900); const sc = document.querySelector('.ux-scene'); const t1 = sc ? sc.querySelector('.ux-sctext').textContent : '';
            const ok1 = t1.includes(sec.area) && /復旧/.test(sc.querySelector('.ux-sctitle').textContent); for (let i = 0; i < 4; i++) document.getElementById('uxScNext')?.click(); await wait(50);
            const gone = !document.querySelector('.ux-scene'); uxShipView('my'); await wait(700); const again = !document.querySelector('.ux-scene');
            const btn = document.querySelector('.ux-scbtn'); btn?.click(); await wait(50); const replay = !!document.querySelector('.ux-scene'); document.getElementById('uxScSkip')?.click();
            S.stages = JSON.parse(keepSt); save(); if (keepUx === null) localStorage.removeItem('astra-ux-v1'); else localStorage.setItem('astra-ux-v1', keepUx); uxGo('home');
            return (ok1 && gone && again && replay) || [t1, gone, again, replay].join(' / '); }""") is True)
        check('ほめる演出：ステージ修了・昇進の画面に金色の枠と紙吹雪が出て，経験値の数字は最後に正しい値になる（読み上げ用の数字も残る）', await p.evaluate("""async () => { const wait = ms => new Promise(r => setTimeout(r, ms)); document.querySelectorAll('.ux-confetti').forEach(c => c.remove());
            const host = document.createElement('div'); host.className = 'panel clear'; host.innerHTML = '<h3>テスト 修了</h3><p class="xpgain">経験値 +120（チップ +12）</p>'; app.append(host); await wait(60);
            if (!host.classList.contains('ux-cele')) return 'no cele'; if (!REDUCED && !document.querySelector('.ux-confetti')) return 'no confetti';
            await wait(1100); const vis = [...host.querySelectorAll('.ux-cu')].map(b => b.textContent).join(), sr = [...host.querySelectorAll('.ux-sr')].map(b => b.textContent).join(); host.remove();
            if (vis !== '+120,+12') return 'count ' + vis; if (!REDUCED && sr !== '+120,+12') return 'sr ' + sr;
            const m = document.createElement('div'); m.className = 'modal'; m.innerHTML = '<div class="panel mbox"><p class="kick">昇進</p><h3>テスト</h3></div>'; document.body.append(m); await wait(60); const ok = m.querySelector('.mbox').classList.contains('ux-promo'); m.remove();
            await wait(1600); return ok && !document.querySelector('.ux-confetti') ? true : 'promo ' + ok; }""") is True)
        check('オープニング：マイページの「オープニング」で見直せて，最後に「はじめる」「もう一度見る」が出る（動きを減らす設定の扱いも含む）', await p.evaluate("""async () => { const wait = ms => new Promise(r => setTimeout(r, ms)); uxGo('my'); const bt = document.querySelector('[data-uxmy="op"]'); if (!bt) return 'no btn'; bt.click(); await wait(60);
            const el = document.querySelector('.ux-opening'); if (!el) return 'no overlay'; if (REDUCED) { const ok = document.getElementById('uxOpGo').textContent === 'はじめる'; document.getElementById('uxOpGo').click(); return ok; }
            await wait(13200); const ok = document.getElementById('uxOpGo').textContent === 'はじめる' && !document.getElementById('uxOpAgain').hidden && /エンジニア訓練/.test(el.querySelector('.ux-opcap').textContent);
            document.getElementById('uxOpAgain').click(); await wait(300); const re = document.getElementById('uxOpGo').textContent === 'とばす' && /物理バグ/.test(el.querySelector('.ux-opcap').textContent);
            document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await wait(50); uxGo('home'); return (ok && re && !document.querySelector('.ux-opening')) || [ok, re].join(); }""") is True)
        check('ラボの手本：「▶ 手本を見る」で再生→グラフ→比較用に保存まで進み，最後に「やってみよう」で変える条件を光らせて止まる．手本の操作は学習記録に残さない', await p.evaluate("""async () => { const wait = ms => new Promise(r => setTimeout(r, ms)), res = [];
            for (const [id, key] of [['cap', 'cl-R'], ['ohm', 'cl-kind'], ['shm', 'al-m']]) { showStudyLab(id, true); await wait(120); const n0 = (S.study?.sessions || []).length;
              document.querySelector('.ux-demobtn').click(); const t0 = Date.now(); while (Date.now() - t0 < 20000 && document.getElementById('uxDemoStop')?.textContent !== '閉じる') await wait(200);
              const on = document.querySelector('.ux-demo-on'), txt = document.querySelector('.ux-demotxt').textContent, leg = document.getElementById('clLegend')?.textContent || document.querySelector('#studyBody .fm-legend')?.textContent || '';
              const ok = !!on && on.contains(document.getElementById(key)) && txt.includes(UX_TRY[id]) && (S.study?.sessions || []).length === n0 && /比較/.test(leg);
              document.getElementById('uxDemoStop').click(); res.push(ok || id + ':' + [!!on, txt.slice(0, 20), (S.study?.sessions || []).length - n0, leg.slice(0, 30)].join('/')); }
            return res.every(x => x === true) || res.join(' | '); }""") is True)
        check('ラボの手本：途中で画面にふれると止まり，別の画面に移ると手本の帯が消える', await p.evaluate("""async () => { const wait = ms => new Promise(r => setTimeout(r, ms)); showStudyLab('cap', true); await wait(100); document.querySelector('.ux-demobtn').click(); await wait(400);
            const running = !!UX_DEMO; uxDemoStop(); const stopped = !UX_DEMO && !document.querySelector('.ux-demobar') && !document.querySelector('.ux-demo-on');
            document.querySelector('.ux-demobtn').click(); await wait(300); uxGo('home'); await wait(900); const gone = !UX_DEMO || !document.querySelector('.ux-demobar'); await wait(1500);
            return (running && stopped && gone && !document.querySelector('.ux-demobar')) || [running, stopped, gone].join(); }""") is True)
        check('トムソンの実験室：1000 V・100 V・磁場なしで v = 1.876×10⁷ m/s，y₁ = 3.125 mm，Y = 28.13 mm．B = E/v（0.2666 mT）でずれが 0．加速 200 V では極板に当たる', await p.evaluate("""() => { const a = thState({ Va: 1000, Vd: 100, B: 0 }), b = thState({ Va: 1000, Vd: 100, B: 5000 / a.v0 * 1e3 }), c = thState({ Va: 200, Vd: 100, B: 0 });
            const near = (x, y, e) => Math.abs(x - y) <= e; return (near(a.v7, 1.8755, 1e-3) && near(a.y1, 3.125, 1e-6) && near(a.Y, 28.125, 1e-6) && Math.abs(b.Y) < 1e-6 && near(b.EB, a.v7, 1e-6) && c.hit !== null && c.Y === null) || JSON.stringify([a.v7, a.y1, a.Y, b.Y, c.hit]); }""") is True)
        check('ミリカンの実験室：止まる電圧で mg·d ÷ V が電気素量の整数倍（1〜6倍）になり，電圧 0 では油滴が落ちる．どの油滴もつり合いの電圧が 150〜850 V', await p.evaluate("""() => { const bad = []; for (let s = 1; s <= 99; s++) { const d = mlDrop(s), q = mlAt({ seed: s, V: d.Vb }, 0);
              if (Math.abs(q.v) > 1e-9 || Math.abs(q.mgdV / 1.602176634 - d.n) > 1e-9 || d.n < 1 || d.n > 6 || d.Vb < 150 || d.Vb > 850 || mlAt({ seed: s, V: 0 }, 1).v <= 0) bad.push(s); }
            const ns = new Set(Array.from({ length: 99 }, (_, i) => mlDrop(i + 1).n)); return (!bad.length && ns.size === 6) || 'bad ' + bad.join(',') + ' n ' + [...ns]; }""") is True)
        check('ラザフォードの実験室：数値計算の軌道の散乱角・最近接距離が tan(θ/2) = d₀/(2b) と一致し（5 MeV・30 fm で 74.35°，60.40 fm），正面衝突は 180°，トムソン模型はほとんど曲がらない', await p.evaluate("""() => { const m = rfPrep({ K: 5, b: 30, model: 0 }), n = m.X.length, out = Math.atan2(m.Y[n - 1] - m.Y[n - 2], m.X[n - 1] - m.X[n - 2]) * 180 / Math.PI;
            const rmin = Math.min(...m.X.map((x, i) => Math.hypot(x, m.Y[i]))), h = rfPrep({ K: 5, b: 0, model: 0 }), t = rfPrep({ K: 5, b: 30, model: 1 });
            return (Math.abs(m.th - 74.352) < .01 && Math.abs(out - m.th) < .3 && Math.abs(rmin - 60.40) < .05 && Math.abs(h.th - 180) < 1e-9 && Math.abs(Math.min(...h.X.map((x, i) => Math.hypot(x, h.Y[i]))) - 45.50) < .1 && t.th < 1e-4) || JSON.stringify([m.th, out, rmin, h.th, t.th]); }""") is True)
        check('新しい3つの実験室：ラボの一覧で「物質波」「原子核」の後ろにカードが出て，開くと記録は matter・nucleus の単元になり，手本ボタンがある', await p.evaluate("""async () => { const wait = ms => new Promise(r => setTimeout(r, ms)); const res = [];
            for (const [id, unit] of [['thomson', 'electron'], ['oildrop', 'electron'], ['rutherford', 'nucleus']]) { showStudyLab(id, true); await wait(60); res.push(STUDY_UNIT === unit && !!document.querySelector('.ux-demobtn') && !!UX_LAB_THUMB[id] && !!document.getElementById('uxRec')); }
            showStudyLab('rutherford', true); await wait(40); const tl = /×10⁻²¹ s/.test(document.querySelector('label:has(#clTime)')?.textContent || '');
            uxGo('lab'); document.querySelector('[data-nxfield="原子"]')?.click(); await wait(120); const ids = [...document.querySelectorAll('.ux-labcat .ux-lcard [data-lab]')].map(x => x.dataset.lab), at = k => ids.indexOf(k);
            const order = at('thomson') === at('electron') + 1 && at('oildrop') === at('thomson') + 1 && at('rutherford') === at('nucleus') + 1; uxGo('home');
            return (res.every(Boolean) && tl && order) || res.join() + ' ' + tl + ' ' + ids.join(','); }""") is True)
        check('フランク・ヘルツの実験室：逆電圧 1.5 V で陽極電流の山が約 4.9 V おき（6つ）に並び，逆電圧より十分小さい加速では電流はほぼ 0．模式図の衝突の回数は ⌊V/4.887⌋', await p.evaluate("""() => { const pk = []; let prev = 0, up = true; for (let i = 1; i <= 600; i++) { const V = i * .05, I = fhState({ V, Vr: 1.5 }).I; if (up && I < prev) { pk.push(V - .05); up = false; } if (!up && I > prev) up = true; prev = I; }
            const sp = pk.slice(1).map((v, i) => v - pk[i]), z = fhState({ V: .5, Vr: 1.5 }).I, n = fhState({ V: 10, Vr: 1.5 }).n;
            return (pk.length === 6 && sp.every(d => Math.abs(d - 4.887) < .1) && z < 1e-3 && n === 2 && fhState({ V: 5.6, Vr: 1.5 }).I < fhState({ V: 4.4, Vr: 1.5 }).I / 4) || JSON.stringify([pk, z, n]); }""") is True)
        check('コンプトンの実験室：Δλ = (h/mc)(1 − cos θ)（90° で 2.426 pm）は入射X線の波長によらず，電子の運動エネルギーと向きが運動量保存（相対論）と一致する', await p.evaluate("""() => { const bad = [];
            for (const lam of [20, 71, 120]) for (const th of [30, 90, 150, 180]) { const s = cpState({ lam, th }), t = th * Math.PI / 180, pe = [1 / lam - Math.cos(t) / s.lp, Math.sin(t) / s.lp], pc = Math.hypot(...pe) * CP_HC;
              if (Math.abs(s.dl - CP_K * (1 - Math.cos(t))) > 1e-9 || Math.abs(s.K - (Math.sqrt(pc * pc + CP_MC2 * CP_MC2) - CP_MC2)) > 1e-6 || Math.abs(s.phi - Math.atan2(pe[1], pe[0]) * 180 / Math.PI) > 1e-6) bad.push(lam + '/' + th); }
            return (bad.length === 0 && Math.abs(cpState({ lam: 71, th: 90 }).dl - 2.4263) < 1e-4 && Number.isNaN(cpState({ lam: 71, th: 0 }).phi)) || bad.join(); }""") is True)
        check('フランク・ヘルツ・コンプトン：ラボの一覧で「スペクトル」「光電効果」の後ろに同じ区分のタグで出て，開くと記録は spectrum・photo の単元になり，手本ボタン・測定ノートがある', await p.evaluate("""async () => { const wait = ms => new Promise(r => setTimeout(r, ms)); const res = [];
            for (const [id, unit] of [['franck', 'spectrum'], ['compton', 'xray']]) { showStudyLab(id, true); await wait(60); res.push(STUDY_UNIT === unit && !!document.querySelector('.ux-demobtn') && !!UX_LAB_THUMB[id] && !!document.getElementById('uxRec') && !!document.getElementById('clMeasure')); }
            uxGo('lab'); document.querySelector('[data-nxfield="原子"]')?.click(); await wait(120); const cards = [...document.querySelectorAll('.ux-labcat .ux-lcard [data-lab]')], ids = cards.map(x => x.dataset.lab), at = k => ids.indexOf(k), tg = k => cards[at(k)]?.querySelector('.ux-ltag')?.textContent;
            const order = at('franck') === at('spectrum') + 1 && at('compton') === at('xray') + 1 && tg('franck') === tg('spectrum') && tg('compton') === tg('xray'); uxGo('home');
            return (res.every(Boolean) && order) || res.join() + ' ' + ids.join(','); }""") is True)
        check('キャベンディッシュの実験室：ふれの中心 θ = GMT²/(2π²r²L)（158 kg・0.225 m・15 分で 4.749 mrad，引力 1.52×10⁻⁷ N）から G = 6.674×10⁻¹¹ にもどり，太いワイヤー（周期半分）ではふれが 1/4．時刻 0 でふれ 0，十分あとでふれの中心', await p.evaluate("""() => { const P = { M: 158, r: .225, wire: 0 }, a = cvAt(P, 1e5), G = 2 * Math.PI ** 2 * .225 ** 2 * 1.8 * (a.th0 / 1000) / (158 * 900 ** 2), b = cvAt({ ...P, wire: 1 }, 1e5);
            return (Math.abs(a.th0 - 4.7486) < 1e-3 && Math.abs(G - 6.674e-11) < 1e-15 && Math.abs(a.F - 1.5206) < 1e-3 && Math.abs(b.th0 / a.th0 - .25) < 1e-12 && Math.abs(cvAt(P, 0).th) < 1e-12 && Math.abs(a.th - a.th0) < 1e-9 && cvAt(P, 7.5).th > a.th0) || JSON.stringify([a, G, b.th0]); }""") is True)
        check('メルデの実験室：弦 1 m・100 Hz・横向きで，腹 3〜6 つの質量（mg = ρ(2Lf/n)²）で 2L÷λ がちょうど整数・振幅が最大になり，縦向きでは弦の振動数が半分で腹の数も半分', await p.evaluate("""() => { const bad = []; for (const n of [3, 4, 5, 6]) { const m = 1000 * 5e-4 * (200 / n) ** 2 / 9.8, s = mdState({ m, L: 1, f: 100, dir: 0 }); if (Math.abs(s.n - n) > 1e-9 || Math.abs(s.A - .5 / .05) > 1e-6 || mdState({ m: m * 1.1, L: 1, f: 100, dir: 0 }).A > 3) bad.push(n); }
            const t = mdState({ m: 128, L: 1, f: 100, dir: 0 }), l = mdState({ m: 128, L: 1, f: 100, dir: 1 }); return (bad.length === 0 && l.fs === 50 && Math.abs(l.n - t.n / 2) < 1e-12 && Math.abs(t.v - Math.sqrt(.128 * 9.8 / 5e-4)) < 1e-9) || bad.join() + ' ' + JSON.stringify([t, l]); }""") is True)
        check('フィゾーの実験室：回転数 c/(4Nd) で光が往復する間に歯車が半組進んで明るさ 0，その2倍で明るさ 100％．フィゾーの値（720 個・8633 m・12.6 回/s）から c ≒ 3.13×10⁸ m/s', await p.evaluate("""() => { const f1 = FZ_C / (4 * 720 * 8633), a = fzState({ N: 720, d: 8633, f: f1 }), b = fzState({ N: 720, d: 8633, f: 2 * f1 }), c = fzState({ N: 720, d: 4316.5, f: 2 * f1 });
            return (Math.abs(a.ph - .5) < 1e-12 && Math.abs(a.B) < 1e-9 && Math.abs(b.B - 100) < 1e-9 && Math.abs(c.B) < 1e-9 && Math.abs(4 * 720 * 8633 * 12.6 / 1e8 - 3.1327) < 1e-3 && Math.abs(a.dt - 2 * 8633 / FZ_C * 1e6) < 1e-9) || JSON.stringify([a, b, c]); }""") is True)
        check('ブラッグの実験室：71 pm・282 pm で 2d sin θ = nλ の角（7.23°，14.58°，22.19°）で反射の強さが最大，少しずれると弱い．1次の反射の角は arcsin(λ/2d)', await p.evaluate("""() => { const bad = []; for (const n of [1, 2, 3]) { const th = Math.asin(n * 71 / 564) * 180 / Math.PI, s = bgState({ lam: 71, d: 282, th }); if (Math.abs(s.I - 100) > 1e-6 || Math.abs(s.r - n) > 1e-9 || bgState({ lam: 71, d: 282, th: th + .3 }).I > 10) bad.push(n); }
            const t1 = bgState({ lam: 71, d: 282, th: 10 }).th1; return (bad.length === 0 && Math.abs(t1 - Math.asin(71 / 564) * 180 / Math.PI) < 1e-9) || bad.join() + ' ' + t1; }""") is True)
        check('新しい4つの実験室：ラボの一覧で「万有引力」「音」「光ファイバー」の後ろ・ミリカンの後ろに同じ区分のタグで出て，開くと記録は grav・sound・fiber・matter の単元になり，手本ボタン・測定ノートがある', await p.evaluate("""async () => { const wait = ms => new Promise(r => setTimeout(r, ms)); const res = [];
            for (const [id, unit] of [['cavendish', 'grav'], ['melde', 'sound'], ['fizeau', 'fiber'], ['bragg', 'xray']]) { showStudyLab(id, true); await wait(60); res.push(STUDY_UNIT === unit && !!document.querySelector('.ux-demobtn') && !!UX_LAB_THUMB[id] && !!document.getElementById('uxRec')); }
            const ord = []; for (const [fd, id, after] of [['力学', 'cavendish', 'grav'], ['波', 'melde', 'sound'], ['波', 'fizeau', 'fiber'], ['原子', 'bragg', 'compton']]) { uxGo('lab'); document.querySelector(`[data-nxfield="${fd}"]`)?.click(); await wait(120);
              const cards = [...document.querySelectorAll('.ux-labcat .ux-lcard [data-lab]')], ids = cards.map(x => x.dataset.lab), tg = k => cards[ids.indexOf(k)]?.querySelector('.ux-ltag')?.textContent; ord.push(ids.indexOf(id) === ids.indexOf(after) + 1 && tg(id) === tg(after)); }
            uxGo('home'); return (res.every(Boolean) && ord.every(Boolean)) || res.join() + ' / ' + ord.join(); }""") is True)
        check('エンディング：最後の区画の復旧の場面を閉じると1回だけ流れ（2回目は出ない），全区画の復旧後はマイページから見直せる', await p.evaluate("""async () => { const wait = ms => new Promise(r => setTimeout(r, ms)), keepUx = localStorage.getItem('astra-ux-v1'), keepSt = JSON.stringify(S.stages);
            uxSet({ ed: 0 }); const sec = uxShipData().secs[0]; uxShipScene(Object.assign({}, sec, { allDone: true })); await wait(50); document.getElementById('uxScSkip').click(); await wait(500);
            const shown = !!document.querySelector('.ux-ending canvas') && /物理バグ/.test(document.querySelector('.ux-opcap').textContent); document.getElementById('uxOpGo')?.click(); await wait(50);
            const flag = uxGet().ed === 1; uxShipScene(Object.assign({}, sec, { allDone: true })); await wait(50); document.getElementById('uxScSkip').click(); await wait(500); const again = !!document.querySelector('.ux-ending');
            uxGo('my'); const noBtn = !document.querySelector('[data-uxmy="ed"]') || uxGet().ed; const keepBoss = JSON.stringify(S.boss || null); S.boss = Object.assign({}, S.boss || {}, { cleared: true }); for (const s2 of uxShipData().secs) for (const f of [...s2.rooms, ...s2.bosses]) S.stages[f.id] = Object.assign({}, S.stages[f.id] || {}, { cleared: true });
            uxSet({ ed: 0 }); uxGo('my'); const btn = document.querySelector('[data-uxmy="ed"]'); btn?.click(); await wait(80); const replay = !!document.querySelector('.ux-ending'); document.getElementById('uxOpGo')?.click();
            S.stages = JSON.parse(keepSt); S.boss = JSON.parse(keepBoss) || undefined; save(); if (keepUx === null) localStorage.removeItem('astra-ux-v1'); else localStorage.setItem('astra-ux-v1', keepUx); uxGo('home');
            return (shown && flag && !again && noBtn && !!btn && replay) || [shown, flag, again, noBtn, !!btn, replay].join(); }""") is True)
        check('ストーリーの文字式：はじめての修了では，最後の文字式2問（Lv.1・Lv.2）を正しく入れるまで修了にならない．前に修了したステージでは「あとで」でとばせる', await p.evaluate("""async () => { const wait = ms => new Promise(r => setTimeout(r, ms)), keep = JSON.stringify(S.stages.drop || null), nx = async () => { for (let k = 0; k < 12 && !document.getElementById('uxSymIn'); k++) { document.getElementById('nx')?.click(); await wait(90); } };
            VIEW = 'game'; newFlow(); stageDOM(tag('基礎', '(1)'), '落下試験塔'); trActive = { id: 'drop', flow: FLOW }; UX_SYM_PRE.drop = false; rec('drop').cleared = true; delete rec('drop').sym; save();
            clearPanel('落下試験塔 修了', ['予想：○']); await wait(60); await nx(); const pending = !stageDone('drop') && !document.getElementById('uxSymSkip');
            const qs = uxSymPick('drop'); let ans = 0; for (const q of qs) { await nx(); const i = document.getElementById('uxSymIn'); i.value = q.ans; document.getElementById('uxSymOk').click(); await wait(1100); ans++; }
            for (let k = 0; k < 6 && !document.querySelector('#ctrl .clear'); k++) { document.getElementById('nx')?.click(); await wait(90); }
            const cleared = stageDone('drop') && rec('drop').sym?.done && /文字式：2問/.test(document.querySelector('#ctrl .clear')?.innerText || '');
            newFlow(); stageDOM(tag('基礎', '(1)'), '落下試験塔'); trActive = { id: 'drop', flow: FLOW }; UX_SYM_PRE.drop = true; delete rec('drop').sym; clearPanel('落下試験塔 修了', ['x']); await wait(60); await nx();
            const sk = document.getElementById('uxSymSkip'); sk?.click(); await wait(80); const skipped = !!sk && stageDone('drop') && !!document.querySelector('#ctrl .clear');
            const pool = bossPool('kiso', '力学').filter(q => q.type === 'sym').length;
            S.stages.drop = JSON.parse(keep) || undefined; save(); uxGo('home');
            return (pending && ans === 2 && cleared && skipped && pool === 2) || [pending, ans, cleared, skipped, pool].join(); }""") is True)
        # 新ステージ「鉛直発射塔」（2026-12-22）：落下試験塔と投射の間で，投げ上げ・投げ下ろしを扱う
        check('鉛直発射塔：物理基礎の道筋で落下試験塔の次・エネルギーの前に入り，地上訓練の修了試験の条件になる', await p.evaluate("""() => { const ids = trPath('kiso').filter(f => f.field === '力学').map(f => f.id).join(); const b = FAC.find(f => f.id === 'boss');
            return (ids === 'motion,balance,track,drop,vthrow,work,energy,boss' && b.need.includes('vthrow') && /全7つの地上訓練/.test(b.desc)) || ids; }""") is True)
        check('鉛直発射塔：単元ページに概念・例題・ラボ・探究・文字式・総合問題・数値演習・ソラに説明するがそろい，ラボは上向き 19.6 m/s で 2.0 s 後に最高点 19.6 m（速度 0，加速度 −9.8）', await p.evaluate("""() => { const a = activities(sf('vthrow')).map(x => x.id).join();
            const L = CL_LABS.vthrow, P = { v0: 19.6, h0: 0, g: 9.8 }, s = L.at(P, 2), v = L.values(P, 2, s), H = v.find(x => x[0] === '最高点の高さ');
            const down = L.at({ v0: -9.8, h0: 44.1, g: 9.8 }, 10);
            return (a === 'concept,worked,lab,inquiry,symbol,case,practice,explain,test,guided' && Math.abs(s.y - 19.6) < 1e-9 && Math.abs(s.v) < 1e-9 && s.a === -9.8 && Math.abs(H[1] - 19.6) < 1e-9
              && Math.abs(down.T - (Math.sqrt(10) - 1)) < 1e-9 && Math.abs(down.y) < 1e-9 && [0, 1, 2, 3, 4, 5].every(i => uxWeQuestions('vthrow', i).length === 3)) || a; }""") is True)
        keepS = await p.evaluate("() => JSON.stringify(S)")
        await p.evaluate("""() => { S.intro = true; S.course = 'kiso'; S.story = S.story || { seen: {} }; S.story.seen = S.story.seen || {}; S.story.seen.prologue = 1; S.story.seen.A = 1;
            for (const id of ['motion', 'balance', 'track', 'drop']) rec(id).cleared = true; delete S.stages.vthrow; save(); uxGo('story'); }""")
        next_id = await p.evaluate("() => trNext('kiso')?.id")
        await p.evaluate("() => trLaunch('vthrow')"); await p.wait_for_timeout(400)
        oks = ['速度は 0，加速度は下向きに 9.8 m/s²', '重力が下向きにはたらき続けるので', 'AもBも同じ 9.8 m/s²']; nums = ['19.6', '3', '2']; ni = 0; picked = []
        for _ in range(400):
            st = await p.evaluate("""() => { const c = document.getElementById('ctrl'); if (!c) return 'none'; if (document.getElementById('uxSymIn')) return 'sym'; if (c.querySelector('.clear')) return 'clear';
                if (document.getElementById('nx')) return 'nx'; const f = document.getElementById('fbn'); if (f && !f.disabled) return 'fbn'; if (c.querySelector('.opt:not([disabled])')) return 'opt'; if (c.querySelector('[data-k]')) return 'num'; return 'wait'; }""")
            if st == 'clear': break
            if st in ('nx', 'fbn'): await p.evaluate(f"() => document.getElementById('{st}').click()"); await p.wait_for_timeout(70)
            elif st == 'opt': picked.append(await p.evaluate("(oks) => { const bs = [...document.querySelectorAll('#ctrl .opt')]; const b = bs.find(b => oks.some(o => b.innerText.includes(o))); if (!b) return 'none'; b.click(); return b.innerText.slice(0, 12); }", oks)); await p.wait_for_timeout(700)
            elif st == 'num' and ni < len(nums):
                await p.evaluate("(a) => { for (const ch of a) document.querySelector(`#ctrl [data-k=\"${ch}\"]`).click(); document.querySelector('#ctrl [data-k=\"ok\"]').click(); }", nums[ni]); ni += 1; await p.wait_for_timeout(5000)
            elif st == 'sym': await p.evaluate("() => { const t = document.querySelector('.ux-sym .q').textContent, Q = uxSymPick('vthrow').find(x => x.q === t); document.getElementById('uxSymIn').value = Q.ans; document.getElementById('uxSymOk').click(); }"); await p.wait_for_timeout(1100)
            else: await p.wait_for_timeout(250)
        done = await p.evaluate("() => [stageDone('vthrow'), Object.values(rec('vthrow').missions || {}).filter(m => m.ok).length, !!(rec('vthrow').sym && rec('vthrow').sym.done), document.querySelector('#ctrl .clear')?.innerText || '']")
        check('鉛直発射塔：予想2つ・理由の説明・計算ミッション3つ・文字式2問を通して修了でき，次の訓練が仕事と仕事率になる', next_id == 'vthrow' and done[0] is True and done[1] == 3 and done[2] and '計算ミッション：3 / 3' in done[3] and '文字式：2問' in done[3] and '仕事と仕事率' in done[3] and 'none' not in picked, [next_id, done[:3], picked])
        await p.evaluate("(k) => { S = JSON.parse(k); save(); uxGo('home'); }", keepS)
        check('ノヴァ：クラス用リンクがない生徒には「教材の解説・ヒントから答えます」と出し，開発者用の欄を見せない', await p.evaluate("""() => { try { sessionStorage.removeItem('astraDev'); } catch (e) {} novaStatus();
            return document.getElementById('novaMode').textContent === '教材の解説・ヒントから答えます' && getComputedStyle(document.getElementById('novaSettings')).display === 'none'; }"""))
        check('ノヴァ：登録済みの解説がない質問には，生成AIの話をせず「この質問を先生・クラスに聞く」でラウンジを開ける', await p.evaluate("""async () => { openStudyActivity('energy', 'concept'); novaShow(); await novaAsk('ズンドコ星の住人の好きな食べ物は？');
            const log = document.getElementById('novaLog'), b = log.querySelector('.ux-asklounge'); if (!b || /生成AI/.test(log.innerText)) return false;
            b.click(); await new Promise(r => setTimeout(r, 300)); const d = document.getElementById('qlDialog'); const ok = !!d && d.open && /質問ラウンジ/.test(d.innerText); d?.close(); novaClose(); return ok; }"""))
        check('ラウンジに参加済みなら，ノヴァで聞いた質問がラウンジの質問欄に入る（本文は空のときだけ）', await p.evaluate("""async () => { const real = qlShell; document.getElementById('qlDialog')?.remove(); let d = null;
            qlShell = () => { d = document.getElementById('qlDialog') || document.body.appendChild(document.createElement('dialog')); d.id = 'qlDialog'; d.innerHTML = '<input placeholder="なぜ…？"><textarea placeholder="何が分からないか，自分の考えを書いてください．"></textarea>'; };
            try { uxAskLounge('なぜ斜面で加速するの？'); await new Promise(r => setTimeout(r, 100)); d = document.getElementById('qlDialog');
              return d.querySelector('textarea').value === 'なぜ斜面で加速するの？' && d.querySelector('input').value === 'なぜ斜面で加速するの？'; } finally { qlShell = real; document.getElementById('qlDialog')?.remove(); } }"""))
        check('ホーム：4つの入口すべてに絵の帯があり，ストーリーの帯に「次の目的地」が出て，帯を押すと開く', await p.evaluate("""async () => { showPortal(); const bs = [...document.querySelectorAll('.ux-pillars .ux-pban')];
            if (bs.length !== 4) return 'bans ' + bs.length; if (!document.querySelector('.ux-pban-story .ux-sn.st-next')) return 'no next'; const imgs = [...document.querySelectorAll('.ux-pillars .ux-pban img')];
            if (!imgs.length) return 'no img'; for (const i of imgs) { try { await i.decode(); } catch (e) { return 'decode'; } if (!i.naturalWidth) return 'w0'; } document.querySelector('.ux-pban-lab').click(); return UX_TAB === 'lab' || 'tab ' + UX_TAB; }""") is True)
        # 先生の課題を今日のメニューの先頭に
        plan = {"v": 1, "id": "e2e-hw", "title": "E2E 課題", "steps": [["motion", "concept"], ["motion", "lab"]]}
        await p.goto(SITE + '?plan=' + urllib.parse.quote(json.dumps(plan, ensure_ascii=False)), wait_until='load'); await p.wait_for_timeout(700)
        check('課題のURLから開くと，今日のメニューの1番目に先生の課題が出る（主ボタンも課題）', await p.evaluate(r"""() => { showPortal(); const r = document.querySelector('.ux-today .ux-trow'); const b = r && r.querySelector('button');
            return !!r && r.classList.contains('ux-task') && /E2E 課題/.test(r.innerText) && /0 \/ 2/.test(r.innerText) && b.classList.contains('go') && document.querySelectorAll('.ux-today button.go').length === 1 && !document.getElementById('nxPlan')?.offsetParent; }"""))
        check('課題をすべて終えると，メニューから消える', await p.evaluate("""() => { const pl = p10ReadPlan(new URLSearchParams(location.search).get('plan')); pl.steps.forEach(([u, a], i) => { const n = p10Expected(pl, i);
            studySaveSession({ id: 'e2ehw' + i, unit: u, activity: a, task: p10Tag(pl, i), total: n, answers: Array.from({ length: n }, (_, j) => ({ key: 'e2e' + i + ':' + j, type: a === 'lab' ? 'lab' : 'mc', ok: true })), at: new Date().toISOString(), complete: true }); });
            showPortal(); return !document.querySelector('.ux-today .ux-task'); }"""))
        await p.goto(SITE + '?mode=study&unit=energy&activity=concept&task=E2E2', wait_until='load'); await p.wait_for_timeout(700)
        check('単独の教材の課題も覚えて，メニューから課題IDつきで開き直せる（30日で表示を終える）', await p.evaluate("""() => { TASK = ''; showPortal(); const r = document.querySelector('.ux-today .ux-task'); if (!r || !/仕事と力学的エネルギー｜概念チェック/.test(r.innerText) || !/E2E2/.test(r.innerText)) return false;
            r.querySelector('button').click(); return TASK === 'E2E2' && /課題：E2E2/.test(document.getElementById('studyBody').innerText) && uxTasksOpen(Date.now() + 31 * 864e5).length === 0; }"""))
        # 先生用ページ
        await p.goto(SITE + '?teacher=1', wait_until='load'); await p.wait_for_timeout(700)
        check('先生用ページ：生徒用の生成AIの枠は「停止中」として折りたたまれている（消していない）', await p.evaluate("() => { const d = document.querySelector('details.ux-aioff'); return !!d && !d.open && !!d.querySelector('#stuT') && /停止中/.test(d.querySelector('summary').textContent); }"))
        check('先生用ページに4つのタブがある', await p.evaluate("() => [...document.querySelectorAll('.ux-ttabs button')].map(b=>b.dataset.ttab).join()") == 'prep,collect,view,ops')
        tsv = 'タイムスタンプ\t出席番号\t名前\tコード\n2026/12/21 13:00:00\t1\t青木\t' + code + '\n2026/12/21 13:05:00\t2\t佐藤\t' + old + '\n'
        await p.fill('#tin', tsv); await p.click('#trun'); await p.wait_for_timeout(1000)
        check('新旧のコードを混ぜて集計できる', await p.evaluate("() => T_DATA.length") == 2, await p.inner_text('#tmsg'))
        check('集計後に「見る」タブへ切り替わる', await p.evaluate("() => UX_TTAB") == 'view')
        await p.click('.ux-ttabs [data-ttab=prep]'); await p.click('#p10Add'); await p.wait_for_timeout(300)
        check('準備タブで教材を追加しても集計が消えない', await p.evaluate("() => T_DATA.length") == 2)
        check('先生用ページでエラーが出ない', not errs, errs[:3])
        await b.close()
        # iPhone の Safari を想定した案内
        b, p, errs = await page_for(pw, ua=IPHONE)
        await p.evaluate(MK, 6); await p.evaluate("() => showPortal()")
        check('iPhone の Safari では記録を守る案内が出る', await p.evaluate("() => !!document.querySelector('.ux-keep')"))
        await b.close()
    ng = [r for r in RESULTS if not r[0]]
    print(f'\n{len(RESULTS) - len(ng)} / {len(RESULTS)} passed')
    sys.exit(1 if ng else 0)
asyncio.run(main())
