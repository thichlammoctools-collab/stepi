{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const KEY = 'stepi.v1', RK = 'stepi.tiep', calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
let S = Object.assign({ log: [], level: 1, music: .7, vvol: 1, voice: true, mul: 1, mus: true, hh: true, tay: null, coach: 'nu', track: 'remix', ao: false }, load(KEY, {}));
window.HOATHINH = S.hh !== false; Pose.tay(S.tay);
if (!S.lvSet) S.level = 1; // bục hiện sẵn cho tới khi người tập tự chọn mức sàn
window.AOBALO = S.ao; Sound.set.track = S.track; if (S.track === 'remix') Sound.loadKem(); Sound.set.music = S.music; Sound.set.vvol = S.vvol; Sound.set.voice = S.voice; Voice.who = () => S.coach;
let cloud = null, tab = 'home', cur = 0;
function save(up = true) { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} if (up && cloud) cloud(); }
const ICON = { home: '<path d="M4 18h16M6 18v-5h12v5M12 9V4M9 6l3-3 3 3"/>', path: '<path d="M5 20h4v-5h5v-5h5V5"/>', lib: '<path d="M8 3c3 0 3 4 2 7s-4 3-4 0 0-7 2-7zM6 15h4v2a2 2 0 0 1-4 0zM16 7c-3 0-3 4-2 7s4 3 4 0 0-7-2-7zM14 19h4a2 2 0 0 1-4 0z"/>', care: '<path d="M12 21s-8-5-8-11a4.5 4.5 0 0 1 8-3 4.500 4.500 0 0 1 8 3c0 6-8 11-8 11z"/>',
  play: '<path d="M7 4l13 8-13 8z" fill="currentColor"/>', pause: '<path d="M8 5v14M16 5v14" stroke-width="4"/>', next: '<path d="M5 5l9 7-9 7zM19 5v14"/>', prev: '<path d="M19 5l-9 7 9 7zM5 5v14"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', back: '<path d="M15 5l-7 7 7 7"/>', minus: '<path d="M6 12h12"/>', plus: '<path d="M6 12h12M12 6v12"/>', out: '<path d="M8 6h10v10M18 6L6 18"/>', tick: '<path d="M5 13l5 5 9-11"/>' };
const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;
const stage = makeStage(); if (stage) stage.coach(S.coach);
const H = () => S.level ? .1 : 0;
const isDone = n => S.log.some(l => l.s === n), nextUp = () => { const r = S.redo; if (r != null) return r; const n = SESSIONS.findIndex((_, i) => !isDone(i)); return n < 0 ? 11 : n; };
const plans = SESSIONS.map(buildSession);
const esc = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

/* Bản đồ bàn chân nhìn từ trên xuống */
const FOOT = 'M0-13C6-13 8-8 7-2C6.500 2 5.500 4 5.500 8C5.500 13-5.500 13-5.500 8C-5.500 4-6.500 2-7-2C-8-8-6-13 0-13Z';
const foot = (k, cls = '') => `<g class="${cls}${k}"><path d="${FOOT}" ${cls ? `class="gh" stroke="var(--${k})"` : `fill="var(--${k})"`}/>${cls ? '' : `<text y="4">${k === 'R' ? 'P' : 'T'}</text>`}</g>`;
const mapSVG = lv => `<svg class="map" viewBox="-60 -68 120 140" aria-hidden="true"><rect class="bench ${lv ? '' : 'flat'}" x="-54" y="-20" width="108" height="40" rx="7"/><rect class="mat" x="-41" y="-20" width="82" height="36" rx="2"/>${foot('L', 'g')}${foot('R', 'g')}${foot('L')}${foot('R')}</svg>`;
const put = (el, f) => el && el.setAttribute('transform', `translate(${(f.x * 100).toFixed(1)} ${(-f.z * 100).toFixed(1)}) rotate(${(f.yaw * 57.3).toFixed(0)}) scale(${(1.35 + Math.min(.5, f.y) * .5).toFixed(2)})`);
function drawMap(svg, pose, b) { put($('.R', svg), pose.R); put($('.L', svg), pose.L); for (const k of ['R', 'L']) { const g = $('.g' + k, svg), on = b && b.move === k && !b.still; g.style.display = on ? '' : 'none'; if (on) put(g, { ...b[k], y: 0 }); } }

/* Toàn màn hình cho máy tính và tivi: ẩn thanh trình duyệt */
const FS = !!document.documentElement.requestFullscreen && document.fullscreenEnabled;
const fsText = () => $$('.fsb').forEach(b => b.textContent = document.fullscreenElement ? 'Thu nhỏ' : 'Toàn màn hình');
if (FS) {
  $('#app header').insertAdjacentHTML('beforeend', '<button class="fsb" type="button">Toàn màn hình</button>');
  addEventListener('click', e => { if (e.target.closest('.fsb')) (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}); });
  document.addEventListener('fullscreenchange', fsText);
}

/* Vòng vẽ */
let host = null, onFrame = null, live = null;
function mount(el, foot = 60) { host = el; if (!el) return; if (stage) { stage.foot = foot; stage.head = 0; el.prepend(stage.el); stage.level(S.level); } else el.classList.add('no3d'); }
let last = 0, slow = 0, warm = 0;
function loop(ms) {
  requestAnimationFrame(loop); const dt = ms - last; last = ms; if (!host || !Engine.live || document.hidden) { warm = 0; return; }
  // Máy vẽ không kịp thì giảm độ nét từng bậc để giữ chuyển động đều
  if (++warm > 40 && dt < 250) { slow = slow * .96 + dt * .04; if (stage && slow > 21) { stage.slower(); slow = 14; warm = 0; } } else slow = 14;
  const f = Engine.frame(ms), pose = Pose.sample(f.get, f.u), F = f.a.move && !f.a.still && f.a[f.a.move]; if (stage && !stage.paused) stage.draw(pose, F && f.a.k[f.a.move] !== 'k' && f.a.k[f.a.move] !== 'c' ? { k: f.a.move, u: f.u, x: F.x, y: F.y, z: F.z } : null);
  if (!live || !live.isConnected) live = $('.map[data-live]', host.closest('#player') || host); if (live) drawMap(live, pose, f.b); onFrame && onFrame(f);
}
requestAnimationFrame(loop);
if (stage) { let x = null; stage.el.addEventListener('pointerdown', e => { x = e.clientX; stage.el.setPointerCapture(e.pointerId); }); stage.el.addEventListener('pointermove', e => { if (x != null) { stage.spin((e.clientX - x) * .009); x = e.clientX; } }); for (const n of ['pointerup', 'pointercancel']) stage.el.addEventListener(n, () => x = null); }
const demo = (ids, bpm, o = {}) => { Engine.load([{ kind: 'beat', phase: '', title: '', beats: expand(ids).beats, count: expand(ids).beats.length, bpm }], { loop: true, silent: true, h: H(), ...o }); if (!calm || o.force) Engine.play(); };

/* Các trang */
const TABS = [['home', 'Hôm nay', 'home'], ['path', 'Lộ trình', 'path'], ['lib', 'Động tác', 'lib'], ['care', 'An toàn', 'care']];
function show(t, arg) {
  segArms = false; tab = t; document.body.dataset.tab = t === 'move' ? 'home' : t; host = null; onFrame = null; Engine.stop(); if (stage) { stage.turn = 0; stage.paused = false; stage.faceTo = null; stage.talking = false; stage.mood = .5; }
  $('header').hidden = t === 'move';
  $('#tabs').innerHTML = TABS.map(([id, n, i]) => `<button data-t="${id}" ${id === t || (id === 'lib' && t === 'move') ? 'aria-current="page"' : ''}>${ic(i)}${n}</button>`).join('');
  $$('#tabs button').forEach(b => b.onclick = () => show(b.dataset.t));
  VIEWS[t](arg); scrollTo(0, 0);
}
const COACH = { nu: 'Cô hướng dẫn', nam: 'Thầy hướng dẫn' };
function setCoach(k) { S.coach = k; save(); stage && stage.coach(k); $$('.aobl').forEach(e => e.hidden = k !== 'nam'); $$('[data-c]').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === k)); $$('.cobtn').forEach(b => b.textContent = COACH[k].split(' ')[0]); }
const setAo = v => { S.ao = window.AOBALO = v; save(); (window.KIEU || []).forEach(f => f(S.hh !== false)); };
window.setAo = setAo; // onchange trong HTML goi qua window
const coachPick = () => stage ? `<label class="set aobl" for="ao"${S.coach === 'nam' ? '' : ' hidden'}><span>Áo ba lỗ</span><input type="checkbox" id="ao" onchange="setAo(this.checked)" ${S.ao ? 'checked' : ''}></label>` + `<div class="cp" role="group" aria-label="Người hướng dẫn">${Object.keys(COACH).map(k => `<button data-c="${k}" aria-pressed="${S.coach === k}">${COACH[k]}</button>`).join('')}</div>` : '';
const levelPick = () => `<div class="lv"><button data-lv="0" aria-pressed="${!S.level}"><b>Mức sàn</b><span>Không cần bục, dán băng keo làm mốc</span></button><button data-lv="1" aria-pressed="${!!S.level}"><b>Bục thấp</b><span>Khoảng 10 cm, chắc và không trượt</span></button></div>`;
const bindLevel = (r, cb) => $$('[data-lv]', r).forEach(b => b.onclick = () => { S.level = +b.dataset.lv; S.lvSet = true; save(); $$('[data-lv]', r).forEach(x => x.setAttribute('aria-pressed', x === b)); stage && stage.level(S.level); if (Engine.live) Engine.height(H()); cb && cb(); });
function phases(p) { const m = new Map(); p.forEach(g => { if (g.phase === 'Chuẩn bị') return; const k = g.phase === 'Tập chuỗi' || g.phase === 'Ghép chuỗi' ? 'Tập chuỗi' : g.phase; m.set(k, (m.get(k) || 0) + segSecs(g)); }); return [...m]; }
const planBars = p => { const a = phases(p), mx = Math.max(...a.map(x => x[1])); return `<div class="plan">${a.map(([n, s]) => `<div><span>${n}</span><i style="width:${Math.max(6, s / mx * 100)}%"></i><span>${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}</span></div>`).join('')}</div>`; };
const weekMin = () => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return Math.round(S.log.filter(l => l.t >= d.getTime()).reduce((a, l) => a + l.m, 0)); };
const libBtn = id => `<button data-m="${id}">${mapSVG(S.level)}<b>${MOVES[id].name}</b><span class="soft sm">${sizeOf(id)} nhịp</span></button>`;
// trước khi tập: mỗi động tác trong buổi tác động vào cơ nào, để làm gì
const whyList = p => [...new Set(p.flatMap(g => g.beats ? g.beats.map(b => b.id) : []))].filter(id => WORK[id] && id !== 'march' && id !== 'change').map(id => `<details class="why-d"><summary><b>${MOVES[id].name}</b><span class="soft sm">${WORK[id][0].map(m => MUS[m]).join(', ')}</span></summary><p>${musWhy(id)}</p></details>`).join('');
const VIEWS = {
  home(n) {
    cur = n ?? nextUp(); const s = SESSIONS[cur], p = plans[cur], r = load(RK, null), ok = r && r.s < SESSIONS.length && Date.now() - r.t < 3 * 36e5, wm = weekMin();
    $('#view').innerHTML = `<section class="hero"><div class="stage">${coachPick()}</div><div class="txt"><h1>${s.name}</h1><p>Buổi ${cur + 1}, tuần ${s.week}. ${s.goal}. Khoảng ${minutes(p)} phút.</p><button class="btn" id="start">${ic('play')}Bắt đầu buổi ${cur + 1}</button>${ok ? `<button class="btn" id="resume" style="margin-top:10px;background:#fff!important;color:#2a1238!important">Tập tiếp buổi ${r.s + 1} đang dở</button>` : ''}</div></section>
    <section class="pad two stack"><div class="stack"><h2>Bạn tập ở mức nào?</h2>${levelPick()}<p class="soft sm">Người mới, đau gối hoặc hay chao thì chọn mức sàn. Đây là mức chính thức, cùng nhịp cùng bài.</p></div>
    <div class="stack"><h2>Trong buổi này</h2>${planBars(p)}<p><b>Nhớ một điều:</b> ${s.focus}.</p></div>
    <div class="stack"><h2>Buổi này tập vào đâu?</h2>${whyList(p)}</div>
    <div class="stack"><h2>${wm} phút trong tuần này</h2><div class="meter"><i style="width:${Math.min(100, wm / 1.5)}%"></i></div><p class="soft sm">Tổ chức Y tế Thế giới khuyên người lớn vận động vừa sức 150 đến 300 phút mỗi tuần. Ba buổi ở đây là phần khởi đầu, đi bộ nhanh thêm vào những ngày còn lại.</p></div></section>`;
    $('#start').onclick = () => precheck(cur, 0); if (ok) $('#resume').onclick = () => precheck(r.s, r.i);
    $$('[data-c]').forEach(b => b.onclick = () => setCoach(b.dataset.c));
    bindLevel($('#view')); mount($('.stage')); if (stage) { stage.muscles(false); stage.view(3.5); stage.mood = .9; } demo(s.combos[0] ? comboIds(s.combos[0][0]) : ['basic'], 100);
  },
  path() {
    const nx = nextUp(), done = SESSIONS.filter((_, i) => isDone(i)).length, T = ['Làm quen', 'Tăng nhịp', 'Đổi hướng', 'Nối chuỗi, thêm tay', 'Nâng cao'];
    $('#view').innerHTML = `<section class="pad top"><h1>12 buổi nền, 4 buổi nâng cao</h1><p class="soft" style="margin-top:8px">Mỗi tuần ba buổi, cách nhau ít nhất một ngày. Bạn đã xong ${done} buổi. Tuần 5 chỉ tập khi 12 buổi đầu đã thuộc.</p>${[1, 2, 3, 4, 5].map(w => `<div class="wk"><h2>Tuần ${w}: ${T[w - 1]}</h2>${SESSIONS.map((s, i) => s.week !== w ? '' : `<button class="ses ${isDone(i) ? 'done' : i === nx ? 'now' : ''}" data-s="${i}"><span class="num">${isDone(i) ? ic('tick') : i + 1}</span><span class="grow"><b>${s.name}</b><span class="soft sm">${s.goal}</span></span><span class="mn">${minutes(plans[i])} phút</span></button>`).join('')}</div>`).join('')}<p class="soft" style="margin-top:22px">Chưa theo kịp thì tập lại buổi đó. Sang buổi mới khi bạn giữ được nhịp và khớp không đau.</p></section>`;
    $$('[data-s]').forEach(b => b.onclick = () => show('home', +b.dataset.s));
  },
  lib() {
    $('#view').innerHTML = `<section class="pad top stack"><h1>Chín động tác nền</h1>${window.Cham ? '<button class="btn" data-cham="basic">Quay và chấm động tác của bạn</button>' : ''}<p class="soft">Chạm vào một động tác để xem chậm từng nhịp. <b style="color:var(--R)">P</b> là chân phải, <b style="color:light-dark(#1a57f0,#8fb0ff)">T</b> là chân trái.</p><div class="lib">${LIB.map(libBtn).join('')}</div><h2>Nâng cao</h2><p class="soft">Tập khi các động tác nền đã thuộc, bắt đầu ở mức sàn.</p><div class="lib">${LIB2.map(libBtn).join('')}</div></section>`;
    $$('[data-cham]').forEach(b => b.onclick = () => Cham.open(b.dataset.cham));
    $$('[data-m]').forEach(b => { const st = Pose.compile({ kind: 'beat', beats: expand([b.dataset.m]).beats }, H()), k = { knee: 1, curl: 1, repeat: 1, over: 2, tap: 0, march: 1, turn: 0, lshape: 0, lunge: 2, straddle: 2 }[b.dataset.m] ?? 1; drawMap($('.map', b), st[k], st[k + 1]); b.onclick = () => show('move', b.dataset.m); });
  },
  move(id) {
    const m = MOVES[id]; let sp = 1, lead = 'R';
    $('#view').innerHTML = `<section class="mv"><div class="stage"><button class="back" aria-label="Quay lại">${ic('back')}</button><div class="mapbox">${mapSVG(S.level).replace('class="map"', 'class="map" data-live')}</div>${musHTML}${REAL[id] ? '<canvas class="real" hidden></canvas><p class="rnote" hidden></p><button class="flip" hidden>Lật hình</button>' : ''}<button class="flip bench-t"></button></div><div class="pad stack"><h1>${m.name}</h1>${REAL[id] ? '<div class="seg" id="who"><button data-w="0" aria-pressed="true">Nhân vật 3D</button><button data-w="1" aria-pressed="false">Người thật</button></div>' : ''}<div class="chips" style="color:var(--ink)"></div>
    <div class="spdrow"><div class="seg" id="spd">${[['Rất chậm', 50], ['Chậm', 80], ['Nhịp thật', 112]].map(([n, b], i) => `<button data-b="${b}" aria-pressed="${i === 1}">${n}</button>`).join('')}</div>
    <button class="btn alt" id="pp">Tạm dừng</button></div>${window.Cham && Cham.TESTS[id] ? '<button class="btn" id="cham">Quay và chấm động tác này</button>' : ''}
    <dl><div><dt>Nhóm cơ</dt><dd>Chính: ${WORK[id][0].map(m => MUS[m].toLowerCase()).join(', ')}. Hỗ trợ: ${WORK[id][1].map(m => MUS[m].toLowerCase()).join(', ')}.</dd><dd>Tác dụng: ${BENEFIT[id]}.</dd><button class="btn alt" id="orb" style="margin-top:10px">Xoay quanh để xem cơ</button></div><div><dt>Cách làm</dt><dd>${m.how}</dd></div><div><dt>Nhớ</dt><dd>${m.tip}.</dd></div><div><dt>Lỗi hay gặp</dt><dd>${m.err}</dd></div><div><dt>Bản dễ</dt><dd>${m.easy}</dd></div></dl></div></section>`;
    { const c = $('#cham'); c && (c.onclick = () => { Engine.pause(); $('#pp').textContent = 'Chạy tiếp'; Cham.open(id); }); }
    $('.back').onclick = () => show('lib'); mount($('.stage')); bindView(); bindMus();
    { const b = $('.bench-t'), t = () => b.textContent = S.level ? 'Bỏ bục' : 'Hiện bục'; t(); b.onclick = () => { S.level = S.level ? 0 : 1; S.lvSet = true; save(); stage && stage.level(S.level); Engine.height(H()); $('.mapbox .bench').classList.toggle('flat', !S.level); t(); }; }
    let real = null, bpm = 80; const go = b => { bpm = b; demo(real ? rep([id], 4) : pattern(id), b, { force: true }); $('#pp').textContent = 'Tạm dừng'; }; go(80);
    $$('#spd button').forEach(b => b.onclick = () => { $$('#spd button').forEach(x => x.setAttribute('aria-pressed', x === b)); go(+b.dataset.b); });
    $('#pp').onclick = e => { Engine.paused ? Engine.play() : Engine.pause(); e.target.textContent = Engine.paused ? 'Chạy tiếp' : 'Tạm dừng'; };
    onFrame = f => { chips($('.chips'), f); musLive($('.mus'), id, true); real && real(f); };
    if (REAL[id]) {
      { const t = new Image(); t.onerror = () => { const w = $('#who'); w && w.remove(); }; t.src = REAL[id].src(1); } // không kèm hình thật thì ẩn lựa chọn này
      const st = $('.stage'), cv = $('.real'), nt = $('.rnote'), fl = $('.flip:not(.bench-t)'), mir = () => cv.classList.toggle('mir', S.flip !== false); mir();
      fl.onclick = () => { S.flip = S.flip === false; save(); mir(); };
      $$('#who button').forEach(b => b.onclick = () => {
        const on = b.dataset.w === '1'; $$('#who button').forEach(x => x.setAttribute('aria-pressed', x === b)); real = on ? realClip(id, cv, nt) : null;
        st.classList.toggle('isreal', on); for (const e of [cv, nt, fl]) e.hidden = !on; $('.bench-t').hidden = on; $('#orb').hidden = on || !stage; $('#orb').textContent = 'Xoay quanh để xem cơ';
        if (stage) { stage.turn = 0; stage.paused = on; } go(bpm);
      });
    }
    if (stage) $('#orb').onclick = e => { stage.turn = stage.turn ? 0 : .009; e.target.textContent = stage.turn ? 'Dừng xoay' : 'Xoay quanh để xem cơ'; }; else $('#orb').hidden = true;
  },
  care() {
    $('#view').innerHTML = `<section class="pad top two stack care"><h1 style="grid-column:1/-1">Tập vui, giữ khớp an toàn</h1>
    <div class="warn"><h3>Dừng ngay và gọi 115 khi</h3><ul class="txtl"><li>Đau hoặc tức ngực, tim đập loạn</li><li>Khó thở bất thường, chóng mặt muốn ngất</li><li>Tê hoặc yếu tay chân, mất thăng bằng</li></ul><p style="margin-top:10px">Khớp đau nhói, sưng nóng, khoá khớp hoặc khuỵu gối: dừng tập và đi khám.</p></div>
    <div class="stack"><h2>Năm điểm kỹ thuật</h2><ol class="txtl"><li>Đặt trọn bàn chân giữa bục, gót không treo ngoài mép.</li><li>Đứng gần bục, bước xuống sát bục, tiếp đất nhẹ.</li><li>Thân thẳng, mắt nhìn trước, tay đánh tự nhiên.</li><li>Không nhảy lùi xa. Xuống hẳn rồi mới xoay.</li><li>Mệt hoặc rối thì bỏ bục, tập trên sàn cùng nhịp.</li></ol></div>
    <div class="stack"><h2>Tập tới mức nào là vừa?</h2><p>Bạn thở nhanh hơn nhưng vẫn nói được câu 5 đến 7 chữ. Chỉ nói được vài chữ thì giảm nhịp hoặc bỏ bục.</p><p>Đau cơ nhẹ hôm sau là bình thường. Đau khớp từ 4 trên 10, hoặc kéo dài sang hôm sau, nghĩa là buổi tới cần giảm một mức.</p></div>
    <div class="stack"><h2>Hỏi bác sĩ trước khi tập nếu</h2><p>Bạn đang mang thai, có bệnh tim mạch, huyết áp chưa kiểm soát, mới phẫu thuật, hoặc đau khớp kéo dài. Ứng dụng này không chẩn đoán và không thay thế điều trị.</p></div>
    <div class="stack"><h2>Âm thanh</h2><label class="set" for="voice"><span>Giọng nhắc động tác</span><input type="checkbox" id="voice" ${S.voice ? 'checked' : ''}></label>${volSliders()}${trackPick()}<button class="btn alt" id="test">Nghe thử giọng nhắc</button><p class="soft sm" id="vmsg"></p></div>
    <div class="stack"><h2>Hình ảnh</h2><label class="set" for="ao2"><span>Thầy mặc áo ba lỗ</span><input type="checkbox" id="ao2" onchange="setAo(this.checked)" ${S.ao ? 'checked' : ''}></label><label class="set" for="hh"><span>Nhân vật kiểu hoạt hình</span><input type="checkbox" id="hh" ${S.hh !== false ? 'checked' : ''}></label></div>
    <div><h2>Xem thêm</h2>${[['TLUpDPrCAhc', '16 phút tập cơ bản tại nhà cho người mới', 'Hiếu Đình, tiếng Việt'], ['ZvL_axv8tjU', '20 phút step cho người mới', 'Mzi Mnyazi, tiếng Anh'], ['JBHaxyHtUS4', 'Lớp nhẹ 31 phút, nhịp 118', 'Paul Eugene, tiếng Anh'], ['SVxmBAUIQ_w', 'Vì sao đau mặt trước gối?', 'BS Nguyễn Trọng Thuỷ, tiếng Việt']].map(([v, n, c]) => `<a class="vid" target="_blank" rel="noopener" href="https://www.youtube.com/watch?v=${v}"><span class="grow"><b>${n}</b><span class="soft sm">${c}</span></span>${ic('out')}</a>`).join('')}<p class="soft sm" style="margin-top:12px">Video thuộc về kênh đăng, mở trên YouTube.</p></div>
    <p class="soft sm" style="grid-column:1/-1">Bài tập tổng hợp từ kỹ thuật step phổ thông. Đây không phải giáo trình StepHi và không cấp chứng nhận. Hai người hướng dẫn là nhân vật 3D hư cấu, dựng từ hình người mẫu MakeHuman (giấy phép CC0).</p></section>`;
    $('#voice').onchange = e => { S.voice = Sound.set.voice = e.target.checked; save(); }; bindVol($('#app'));
    bindTrack($('#view'));
    $('#hh').onchange = e => { S.hh = window.HOATHINH = e.target.checked; save(); (window.KIEU || []).forEach(f => f(S.hh)); };
    $('#test').onclick = () => { if (Voice.has) { const v = Sound.set.voice; Sound.set.voice = true; Voice.say('Bước cơ bản, chân phải dẫn. Đặt trọn bàn chân.'); Sound.set.voice = v; $('#vmsg').textContent = 'Không nghe thấy thì tăng âm lượng và tắt chế độ im lặng.'; } else $('#vmsg').textContent = 'Trình duyệt này chưa có giọng tiếng Việt. Hãy mở bằng Safari hoặc Chrome. Khi tập vẫn có tiếng bíp và chữ báo trước lúc đổi động tác.'; };
  }
};
/* Chọn nhạc: remix, nhẹ, hoặc bài có sẵn trong máy (chỉ lưu trên máy này) */
const songDB = () => new Promise((ok, no) => { const r = indexedDB.open('stepi-nhac', 1); r.onupgradeneeded = () => r.result.createObjectStore('bai'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const songPut = async v => { const db = await songDB(); db.transaction('bai', 'readwrite').objectStore('bai').put(v, 'toi'); };
(async () => { try { const db = await songDB(), r = db.transaction('bai').objectStore('bai').get('toi'); r.onsuccess = () => { const v = r.result; if (v && !Sound.song.el) v.beats ? Sound.useSong(v.blob, v.name, v) : Sound.tempo(v.blob).then(i => { Sound.useSong(v.blob, v.name, i); songPut({ ...v, ...i }).catch(() => {}); }).catch(() => {}); }; } catch (e) {} })();
const volSliders = () => [['vol', 'Âm lượng nhạc', S.music, 1], ['vvol', 'Âm lượng hướng dẫn', S.vvol, 1.5]].map(([id, n, v, max]) => `<label class="vl" for="${id}">${n} <b>${Math.round(v * 100)}%</b></label><input type="range" id="${id}" min="0" max="${max}" step="0.05" value="${v}">`).join('');
function bindVol(el) {
  for (const id of ['vol', 'vvol']) { const r = $('#' + id, el); r.oninput = () => { const v = +r.value; $(`label[for=${id}] b`, el).textContent = Math.round(v * 100) + '%'; if (id === 'vol') { S.music = v; Sound.vol(v); Sound.run(!Engine.paused); } else { S.vvol = v; Voice.volume(v); } save(false); }; r.onchange = () => { save(); if (id === 'vvol' && Engine.paused) Voice.say('Tốt lắm.'); }; }
}
const TRACKS = [['remix', 'Sôi động'], ['nhe', 'Nhẹ nhàng'], ['rieng', 'Bài của bạn']];
const trackPick = () => `<div class="trk"><div class="seg" role="group" aria-label="Loại nhạc">${TRACKS.map(([k, n]) => `<button data-trk="${k}" aria-pressed="${S.track === k}">${n}</button>`).join('')}</div><p class="soft sm trkname"></p><label class="btn alt trkfile">Chọn bài trong máy<input type="file" accept="audio/*" hidden></label></div>`;
function bindTrack(root) {
  const el = $('.trk', root), file = $('input', el), r = () => {
    $$('[data-trk]', el).forEach(b => b.setAttribute('aria-pressed', b.dataset.trk === S.track));
    $('.trkfile', el).hidden = S.track !== 'rieng';
    $('.trkname', el).textContent = S.track === 'remix' ? 'Bài Find The Pace, 110 nhịp/phút. Bước chân bám theo phách của bài.' : S.track !== 'rieng' ? '' : Sound.song.el ? `${Sound.song.name}, khoảng ${Math.round(Sound.song.bpm)} nhịp/phút. Bước chân bám theo phách của bài.` : 'Chưa có bài. Chọn một bài nhạc đã tải về máy.';
  };
  $$('[data-trk]', el).forEach(b => b.onclick = () => { S.track = Sound.set.track = b.dataset.trk; if (S.track === 'remix') Sound.loadKem(); save(); r(); });
  file.onchange = async () => {
    const f = file.files[0]; if (!f) return; $('.trkname', el).textContent = 'Đang đo nhịp bài hát';
    try { const info = await Sound.tempo(f, p => { $('.trkname', el).textContent = `Đang đo nhịp bài hát ${Math.round(p * 100)}%`; }), name = f.name.replace(/\.[^.]+$/, ''); Sound.useSong(f, name, info); r(); songPut({ blob: f, name, ...info }).catch(() => {}); }
    catch (e) { $('.trkname', el).textContent = 'Không đọc được tệp này. Hãy chọn tệp mp3 hoặc m4a.'; }
  };
  r();
}

let segArms = false; // buổi đang tập có sẵn phần tay hay không
const coTay = () => S.tay ?? segArms;
const musList = id => { const w = WORK[id]; if (!w) return []; const chan = [...w[0], ...w[1]]; if (!coTay() || id === 'march') return chan.slice(0, 4); const tay = Pose.armMus(id).slice(0, 2); return [...chan.filter(m => !tay.includes(m)).slice(0, 3), ...tay]; };
function tayBtn() { const b = host && $('.taybtn', host); if (b && b.getAttribute('aria-pressed') !== String(coTay())) b.setAttribute('aria-pressed', coTay()); }
function musLive(el, id, on) { // tên cơ sáng lên cùng lúc với cơ trên người mẫu
  if (!el) return; tayBtn(); const k = id + coTay(); if (el.dataset.k !== k) { el.dataset.k = k; el.innerHTML = musList(id).map(m => `<span data-u="${m}">${MUS[m]}</span>`).join(''); }
  el.hidden = !S.mus || !on; if (stage) [...el.children].forEach(c => c.classList.toggle('on', stage.level_of(c.dataset.u) > .45));
}
function bindMus() { const vb = $('.volbtn', host), vp = $('.volpan', host); vb.hidden = !host.closest('#player'); vb.onclick = () => { vp.hidden = !vp.hidden; vb.setAttribute('aria-expanded', !vp.hidden); if (!vp.hidden) { vp.innerHTML = volSliders(); bindVol(vp); } }; const b = $('.musbtn', host), r = () => { b.setAttribute('aria-pressed', S.mus); stage && stage.muscles(S.mus); }; const c = $('.cobtn', host); c.hidden = !stage || host.closest('#player'); c.textContent = COACH[S.coach].split(' ')[0]; c.onclick = () => setCoach(S.coach === 'nu' ? 'nam' : 'nu'); if (!stage) b.hidden = true; r(); b.onclick = () => { S.mus = !S.mus; save(); r(); }; const t = $('.taybtn', host); if (!stage) t.hidden = true; t.setAttribute('aria-pressed', coTay()); t.onclick = () => { S.tay = !coTay(); save(); Pose.tay(S.tay); Engine.height(H()); tayBtn(); }; }
const musHTML = '<div class="mus"></div><div class="side"><button class="viewbtn"></button><button class="cobtn"></button><button class="musbtn">Nhóm cơ</button><button class="taybtn">Thêm tay</button><button class="volbtn" aria-expanded="false">Âm lượng</button></div><div class="volpan" hidden></div>';
// Hình người thật: 104 khung hình cho trọn 4 nhịp, xếp trong 4 tấm ảnh, vẽ theo đồng hồ nhịp nên nhanh chậm đều khớp.
const REAL = { basic: { src: n => `nguoi-that/buoc-co-ban-${n}.webp`, w: 304, h: 656, n: 104, beats: 4, lead: 8 / 12.857 } }, sheets = {};
function realClip(id, cv, note) {
  const r = REAL[id], im = sheets[id] ||= [1, 2, 3, 4].map(n => { const i = new Image(); i.src = r.src(n); return i; }), x = cv.getContext('2d'); cv.width = r.w; cv.height = r.h; let old = -1;
  return f => {
    if (im.some(i => i.complete && !i.naturalWidth)) { note.textContent = 'Chưa tải được hình, hãy kiểm tra mạng.'; return; }
    if (!im.every(i => i.complete)) { note.textContent = 'Đang tải hình'; return; }
    note.textContent = S.flip === false ? 'Chân phải ở bên trái hình' : 'Như soi gương: bước cùng phía với hình';
    const k = Math.floor(((f.p + r.lead) % r.beats) / r.beats * r.n) % r.n; if (k === old) return; old = k;
    const c = k % 26; x.drawImage(im[Math.floor(k / 26)], c % 7 * r.w, Math.floor(c / 7) * r.h, r.w, r.h, 0, 0, r.w, r.h);
  };
}
const VW = [[.5, 'Nhìn chéo'], [0, 'Sau lưng'], [1.45, 'Nhìn ngang'], [Math.PI, 'Đối diện']]; let vi = 0, picked = false, autoKey = '';
function bindView() { const b = $('.viewbtn', host); if (!stage) { b.hidden = true; return; } stage.view(VW[vi][0]); b.textContent = VW[vi][1]; autoKey = ''; picked = false; b.onclick = () => { picked = true; vi = (vi + 1) % VW.length; stage.view(VW[vi][0]); b.textContent = VW[vi][1]; }; }
let chipKey = '';
function chips(el, f) { // các nhịp của động tác hiện tại
  if (!el || !f.beat) return; const b = f.beat, first = f.k - b.i, key = b.id + b.lead + b.n;
  if (el.dataset.k !== key) { el.dataset.k = key; el.innerHTML = Array.from({ length: b.n }, (_, i) => { const s = f.g.beats[first + i]; return `<div class="${s.f}"><b>${s.f === 'R' ? 'Phải' : 'Trái'}</b>${s.lab}</div>`; }).join(''); }
  [...el.children].forEach((c, i) => c.classList.toggle('on', i === b.i));
}

/* Hỏi trước buổi */
let lastFocus = null;
const sheet = html => { const s = $('#sheet'); if (html) { lastFocus = document.activeElement; s.innerHTML = `<div class="stack">${html}</div>`; s.hidden = false; const b = $('h2', s); b.tabIndex = -1; b.focus({ preventScroll: true }); b.style.outline = 'none'; } else { s.hidden = true; s.innerHTML = ''; lastFocus && lastFocus.isConnected && lastFocus.focus({ preventScroll: true }); } return s; };
function precheck(n, from) {
  const s = sheet(`<h2>Hôm nay bạn thấy sao?</h2><div><label class="chk" for="q1"><input type="checkbox" id="q1"><span>Tôi đang đau ngực, chóng mặt, khó thở, sốt hoặc vừa ốm dậy</span></label><label class="chk" for="q2"><input type="checkbox" id="q2"><span>Tôi mang thai, có bệnh tim mạch, huyết áp chưa kiểm soát, mới phẫu thuật hoặc đau khớp kéo dài</span></label><label class="chk" for="q3" id="q3w" hidden><input type="checkbox" id="q3"><span>Bác sĩ đã đồng ý cho tôi tập</span></label></div>
  <div><label for="pain">Đau gối, lưng, cổ chân: <b id="pv">0 trên 10</b></label><input type="range" id="pain" min="0" max="10" value="0"></div><div id="lvw">${levelPick()}</div><div><label>Nhạc khi tập</label>${trackPick()}</div><p id="msg" class="sm soft"></p><button class="btn" id="ok"></button><button class="btn alt" id="no">Để lúc khác</button>`);
  const up = () => { const p = +$('#pain').value, q1 = $('#q1').checked, q2 = $('#q2').checked, wait = q2 && !$('#q3').checked; $('#pv').textContent = p + ' trên 10'; $('#q3w').hidden = !q2;
    const stop = q1 || wait || p >= 7; $('#ok').disabled = stop; $('#ok').textContent = stop ? 'Hôm nay nên nghỉ' : 'Vào tập';
    if (p >= 4 && !stop && S.level) { $('[data-lv="0"]', s).click(); return; }
    $('[data-lv="1"]', s).disabled = p >= 4;
    $('#msg').textContent = q1 ? 'Đừng tập khi có các dấu hiệu này. Đau ngực, khó thở hoặc muốn ngất thì gọi 115.' : wait ? 'Bạn nên hỏi ý kiến bác sĩ trước khi tập đều.' : p >= 7 ? 'Khớp đau nhiều, hôm nay nghỉ. Nếu sưng hoặc kéo dài nhiều ngày, hãy đi khám.' : p >= 4 ? 'Khớp đang đau nên buổi này tập ở mức sàn. Đau tăng thì dừng.' : S.level ? 'Kê bục trên nền không trượt, mang giày bám sàn, chừa trống hai mét phía sau.' : 'Dán hai vạch băng keo cách nhau 40 cm làm bục, mang giày bám sàn.'; };
  $$('input', s).forEach(i => i.oninput = i.onchange = up); bindLevel(s, up); bindTrack(s); up();
  $('#no').onclick = () => sheet(); $('#ok').onclick = () => { Sound.init(); Voice.say(' '); sheet(); play(n, from); };
}

/* Màn hình tập */
let lock = null, began = 0, act = 0, lastT = 0;
async function wake(on) { try { if (on) lock = await navigator.wakeLock.request('screen'); else { lock && lock.release(); lock = null; } } catch (e) { if (on) toast('Nếu màn hình tự tắt, hãy đặt thời gian khoá màn hình của máy lâu hơn.'); } }
let tt; const toast = m => { const e = $('#toast'); e.innerHTML = `<span>${esc(m)}</span>`; clearTimeout(tt); tt = setTimeout(() => e.innerHTML = '', 5200); };
const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function play(n, from = 0) {
  cur = n; const P = $('#player'), L = plans[n], tot = L.reduce((a, g) => a + segSecs(g), 0); Engine.stop();
  $('#app').inert = true; P.hidden = false; act = 0; lastT = 0;
  P.innerHTML = `<div class="pt"><div class="bars">${L.map(g => `<i style="flex:${segSecs(g) / tot}"><u></u></i>`).join('')}</div><div class="grow"><b id="ph"></b><span id="rm"></span></div>${FS ? '<button class="ib fsb" type="button">Toàn màn hình</button>' : ''}<button class="ib" id="pain1" style="width:auto;padding:0 14px;font-weight:700">Thấy đau</button><button class="ib" id="quit" aria-label="Kết thúc buổi">${ic('x')}</button></div>
  <div class="stage">${musHTML}<div class="cd" hidden aria-hidden="true"></div><canvas class="face" hidden aria-hidden="true"></canvas>
    <div class="rail"><button class="ib" id="prev" aria-label="Quay lại đoạn trước">${ic('prev')}</button><button class="ib pp" id="pp" aria-label="Tạm dừng">${ic('pause')}</button><button class="ib" id="skip" aria-label="Bỏ qua đoạn này">${ic('next')}</button><div class="bpm"><button class="ib" id="fast" aria-label="Nhanh hơn">${ic('plus')}</button><span id="bpm"></span><button class="ib" id="slow" aria-label="Chậm lại">${ic('minus')}</button></div></div></div>
  <div class="dock"><div class="cue"><div class="watch" hidden>Đứng yên xem trước</div><div class="nxt" hidden><em></em><b></b></div></div><div class="big" id="nm"></div><div class="tip" id="tp"></div><p class="why" hidden></p><div class="feet"><div class="mapbox">${mapSVG(S.level).replace('class="map"', 'class="map" data-live')}</div><div class="chips"></div></div><div class="blocks" hidden></div><div class="clock" hidden></div>
  <div class="ctl"><div class="gb" hidden><button id="again">Xem lại</button><button id="gonow">Vào tập ngay</button></div></div></div>`;
  mount($('.stage', P)); bindView(); bindMus(); fsText();
  // Màn hình dọc và màn hình rộng: hình trải lên sau thanh trên, khung nhìn chừa đúng phần thanh đó
  const headFit = () => { const h = matchMedia('(orientation:portrait) and (max-width:899px), (orientation:landscape) and (min-width:900px) and (min-height:621px)').matches ? $('.pt', P)?.offsetHeight || 0 : 0; P.style.setProperty('--hd', h + 'px'); if (stage) stage.head = h; };
  headFit(); addEventListener('resize', () => { if (!P.hidden) headFit(); });
  const el = { bars: $$('.bars u', P), ph: $('#ph'), rm: $('#rm'), nm: $('#nm'), tp: $('#tp'), ch: $('.chips', P), ck: $('.clock', P), wt: $('.watch', P), nx: $('.nxt', P), fc: $('.face', P), cd: $('.cd', P), bk: $('.blocks', P), gb: $('.gb', P), bp: $('.bpm', P), mu: $('.mus', P), bpm: $('#bpm') }, txt = (e, t) => { if (e.textContent !== t) e.textContent = t; };
  const mb = $('.mapbox', P);
  onFrame = f => {
    const { g } = f, hold = g.kind === 'hold'; segArms = !!g.arms;
    // Giãn cơ thì tự nhìn ngang từ phía chân đang tập, cho tới khi người tập tự chọn góc
    const want = hold ? (g.pose.startsWith('side') ? Math.PI : g.pose.endsWith('R') ? -1.45 : 1.45) : null;
    if (stage && !picked && autoKey !== String(want)) { autoKey = String(want); stage.view(want ?? VW[vi][0]); txt($('.viewbtn', P), want == null ? VW[vi][1] : want === Math.PI ? 'Nhìn trước' : 'Nhìn ngang'); } const t = performance.now(); if (!Engine.paused && lastT && !hold && !g.watch && !g.ready) act += Math.min(.5, (t - lastT) / 1000); lastT = t;
    if (el.at !== Engine.i) { el.at = Engine.i; el.bars.forEach((b, i) => b.style.transform = `scaleX(${i < el.at ? 1 : 0})`); } el.bars[el.at].style.transform = `scaleX(${(f.p / g.count).toFixed(3)})`;
    txt(el.ph, g.phase); const s = Engine.remain(); txt(el.rm, 'Còn ' + fmt(s));
    const m = f.beat && MOVES[f.beat.id]; txt(el.nm, g.ready ? 'Vào vị trí' : hold || g.blocks ? g.title : m.name); P.classList.toggle('guiding', !!g.guide);
    txt(el.tp, g.ready ? `Sắp tập: ${lower(L[Engine.i + 1].combo ? L[Engine.i + 1].title : g.go)}` : hold || g.guide ? g.tip : g.combo ? `${g.title}, vòng ${Math.floor(f.k / (g.combo.includes('+') ? 64 : 32)) + 1} trên ${g.count / (g.combo.includes('+') ? 64 : 32)}` : g.tip || m.tip);
    el.ch.hidden = hold || !!g.blocks || !!g.ready; el.ck.hidden = !hold || !!g.guide; el.gb.hidden = !g.guide;
    el.bk.hidden = !g.blocks; if (g.blocks) { if (el.bg !== g) { el.bg = g; el.bk.innerHTML = g.blocks.map(b => `<span>${MOVES[b.id].name}${b.n > 1 ? ` <small>${b.n} lần</small>` : ''}</span>`).join(''); } const at = g.blocks.reduce((a, b, j) => f.beat.id === b.id && (f.k >= b.k || !g.blocks.some(x => x.id === b.id && x.k <= f.k)) ? j : a, 0); [...el.bk.children].forEach((c, j) => c.classList.toggle('on', j === at)); }
    const cn = g.ready ? g.count - f.k : g.guide && hold ? Math.ceil(f.left) : 9; el.cd.hidden = !(g.ready && cn <= 4 || g.guide && hold && cn <= 3); if (!el.cd.hidden && el.cn !== cn) { el.cn = cn; el.cd.textContent = cn; el.cd.classList.remove('pop'); void el.cd.offsetWidth; el.cd.classList.add('pop'); } if (el.cd.hidden) el.cn = 0; if (hold) txt(el.ck, String(Math.ceil(f.left))); else if (!el.ch.hidden) chips(el.ch, f);
    { const w = $('.why', P); w.hidden = !g.why; if (g.why) txt(w, g.why); }
    el.wt.hidden = !g.guide;
    // Huấn luyện viên nhìn mặt người tập khi hướng dẫn, khi đếm ngược và lúc nghỉ
    const talk = !!(window.speechSynthesis && speechSynthesis.speaking) || !!g.guide && f.p < Math.min(g.count - 2, 10), meet = !!(g.guide || g.ready || g.phase === 'Nghỉ'), praise = !hold && !g.guide && !g.ready && g.count - f.k <= 4;
    el.fc.hidden = true; // tắt hình gương mặt nói
    if (stage) { stage.faceTo = el.fc.hidden ? null : el.fc; stage.talking = talk && !Engine.paused; stage.mood = praise ? 1 : meet ? .8 : .35; } mb.hidden = !!g.stretch; { const id = hold ? (g.pose || '').replace(/[RL]$/, '') : f.beat.id; musLive(el.mu, id, !!WORK[id] && !g.ready); } el.bp.style.visibility = hold || g.guide ? 'hidden' : '';
    let nn = '', c = 0; if (f.beat && f.beat.end < g.count) { c = f.beat.end - f.k; nn = MOVES[g.beats[f.beat.end].id].name; } else if (f.next) { c = hold ? Math.ceil(f.left) : g.count - f.k; const q = f.next; nn = q.kind === 'hold' ? q.title : q.guide ? 'Hướng dẫn: ' + lower(q.blocks ? q.title : MOVES[q.beats[0].id].name) : q.ready ? 'Vào vị trí' : MOVES[q.beats[0].id].name; }
    const sh = nn && c <= 4 && !g.guide && !g.ready; el.nx.hidden = !sh; if (sh) { txt($('em', el.nx), String(c)); txt($('b', el.nx), nn); }
    const bp = Math.round(Engine.bpm || g.bpm * (g.watch ? 1 : S.mul)); if (el.b0 !== bp) { el.b0 = bp; el.bpm.innerHTML = bp + '<small>nhịp/phút</small>'; }
  };
  while (from > 0 && !L[from].guide && (L[from - 1].guide || L[from - 1].ready)) from--; // tập tiếp thì xem lại phần hướng dẫn
  Engine.load(L, { h: H(), mul: S.mul, base: SESSIONS[n].bpm, start: from, onSeg: i => { try { localStorage.setItem(RK, JSON.stringify({ s: n, i, t: Date.now() })); } catch (e) {} }, onEnd: () => finish(n) });
  $('#again').onclick = () => { Engine.go(Engine.i); if (Engine.paused) tog(true); }; $('#gonow').onclick = () => { Engine.go(Engine.i + 1); if (Engine.paused) tog(true); };
  const pp = $('#pp'), ref = () => { pp.innerHTML = ic(Engine.paused ? 'play' : 'pause'); pp.setAttribute('aria-label', Engine.paused ? 'Tập tiếp' : 'Tạm dừng'); };
  const tog = v => { if (v ?? Engine.paused) { Sound.init(); lastT = 0; Engine.play(); wake(true); } else { Engine.pause(); wake(false); } ref(); }; P.tog = tog;
  pp.onclick = () => tog(); $('#skip').onclick = () => Engine.go(Engine.i + 1);
  // lui: đang tập thì về đầu bài này (xem lại hướng dẫn), đang ở đầu bài thì về bài trước
  const head = i => { while (i > 0 && !L[i].guide && (L[i - 1].guide || L[i - 1].ready)) i--; return i; };
  $('#prev').onclick = () => { const a = head(Engine.i); Engine.go(a < Engine.i ? a : head(Math.max(0, a - 1))); };
  const tempo = d => { S.mul = Math.min(1.1, Math.max(.7, Math.round((S.mul + d) * 20) / 20)); Engine.mul(S.mul); save(); }; $('#slow').onclick = () => tempo(-.05); $('#fast').onclick = () => tempo(.05);
  $('#quit').onclick = () => { tog(false); const s = sheet(`<h2>Dừng buổi tập?</h2><p>Nếu còn sức, đi tới phần giãn cơ cho cơ thể hạ nhịp từ từ. Bạn có thể tập tiếp buổi này trong ba giờ tới.</p><button class="btn" id="a">Tập tiếp</button><button class="btn alt" id="b">Đến phần hạ nhịp và giãn cơ</button><button class="btn alt" id="c">Thoát</button>`); $('#a', s).onclick = () => { sheet(); tog(true); }; $('#b', s).onclick = () => { sheet(); Engine.go(Math.max(Engine.i, L.findIndex(g => g.phase === 'Hạ nhịp'))); tog(true); }; $('#c', s).onclick = () => { sheet(); close(); show('home'); }; };
  $('#pain1').onclick = () => { tog(false); const s = sheet(`<h2>Bạn đau ở đâu?</h2><button class="btn danger" id="a">Ngực, khó thở, chóng mặt</button><button class="btn alt" id="b">Khớp đau nhẹ, dưới 4 trên 10</button><button class="btn alt" id="c">Khớp đau từ 4 trên 10 trở lên</button><button class="btn alt" id="d">Chỉ mỏi cơ, tập tiếp</button>`);
    const floor = () => { S.level = 0; S.lvSet = true; save(); stage && stage.level(0); Engine.height(0); $$('.mapbox .bench').forEach(b => b.classList.add('flat')); };
    $('#d', s).onclick = () => { sheet(); tog(true); };
    $('#a', s).onclick = () => { const q = sheet(`<h2>Dừng tập ngay</h2><p>Ngồi xuống, báo người bên cạnh. Gọi cấp cứu 115 nếu đau ngực, khó thở hoặc muốn ngất.</p><a class="btn danger" href="tel:115">Gọi 115</a><button class="btn alt" id="e">Kết thúc buổi</button>`); $('#e', q).onclick = () => { sheet(); close(true); show('home'); }; };
    $('#b', s).onclick = () => { floor(); sheet(); toast('Đã chuyển xuống mức sàn. Đau tăng thì dừng.'); tog(true); };
    $('#c', s).onclick = () => { floor(); const q = sheet(`<h2>Bỏ động tác này</h2><p>Bỏ bục và ngừng động tác làm đau. Khớp sưng, khoá hoặc khuỵu gối thì kết thúc buổi và đi khám.</p><button class="btn" id="e">Bỏ qua, tập nhẹ phần sau</button><button class="btn alt" id="f">Kết thúc buổi</button>`); $('#e', q).onclick = () => { sheet(); Engine.go(Engine.i + 1); tog(true); }; $('#f', q).onclick = () => { sheet(); close(true); show('home'); }; }; };
  tog(true);
}
function close(clear) { Engine.stop(); wake(false); host = null; onFrame = null; $('#player').hidden = true; $('#player').innerHTML = ''; $('#app').inert = false; if (clear) try { localStorage.removeItem(RK); } catch (e) {} }
function finish(n) {
  const mins = Math.max(1, Math.round(act / 60)), at = Date.now(); close(true); Voice.say('Xong rồi, giỏi lắm. Uống nước và nghỉ nhé.');
  const s = sheet(`<h2>Xong buổi ${n + 1}</h2><p>Bạn đã vận động ${mins} phút. Hai câu cuối để chọn buổi sau cho vừa sức.</p><div><label for="rpe">Mệt tới mức nào? <b id="rv"></b></label><input type="range" id="rpe" min="1" max="10" value="5"></div><div><label for="jp">Khớp đau tới mức nào? <b id="jv"></b></label><input type="range" id="jp" min="0" max="10" value="0"></div><p id="adv" style="font-weight:700"></p><button class="btn" id="ok">Lưu buổi tập</button>`);
  let redo = null; const up = () => { const r = +$('#rpe').value, j = +$('#jp').value; $('#rv').textContent = `${r} trên 10`; $('#jv').textContent = `${j} trên 10`; redo = j >= 4 || r >= 8 ? n : null;
    $('#adv').textContent = j >= 4 ? 'Buổi tới tập lại bài này ở mức sàn. Khớp sưng hoặc còn đau hôm sau thì nghỉ và đi khám.' : r >= 8 ? 'Hơi quá sức. Buổi tới tập lại bài này, chậm hơn một chút.' : n < 11 ? `Vừa sức. Buổi tới: ${SESSIONS[n + 1].name}. Nghỉ ít nhất một ngày.` : 'Bạn đã đi hết lộ trình. Tập lại buổi nào bạn thích, hoặc tìm lớp có người hướng dẫn.'; };
  $('#rpe').oninput = $('#jp').oninput = up; up();
  $('#ok').onclick = () => { const r = +$('#rpe').value, j = +$('#jp').value; S.log.push({ s: n, t: at, m: mins, r, j }); S.redo = redo; if (j >= 4) { S.level = 0; S.lvSet = true; } else if (r >= 8) S.mul = Math.max(.7, Math.round((S.mul - .05) * 20) / 20); save(); sheet(); show('home'); };
}
document.addEventListener('visibilitychange', () => { if (document.hidden && !$('#player').hidden && !Engine.paused) $('#player').tog(false); });
addEventListener('keydown', e => { if (e.key === ' ' && !$('#player').hidden && $('#sheet').hidden && e.target.tagName !== 'BUTTON') { e.preventDefault(); $('#player').tog(); } });
show('home');

/* Tiến độ theo tài khoản, nếu trang cho phép; nếu không thì giữ trong máy */
(async () => { try {
  if (!window.claude || !claude.use) return; const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); if (!db || !user) return;
  const id = await user.id(); if (!id) return; const doc = db.doc(`data/users/${id}/progress`), sn = await doc.get(); if (!sn.exists && sn.metadata && sn.metadata.fromCache) return;
  const d = sn.exists ? sn.data() : {}, seen = new Set(S.log.map(l => l.t)), old = Array.isArray(d.log) ? d.log : [], add = old.filter(l => !seen.has(l.t)); const mine = S.log.length;
  if (add.length) { S.log = [...S.log, ...add].sort((a, b) => a.t - b.t); if (!mine) { if (d.lvSet) { S.level = d.level ? 1 : 0; S.lvSet = true; } S.mul = +d.mul || 1; if (d.coach && d.coach !== S.coach) { S.coach = d.coach === 'nam' ? 'nam' : 'nu'; stage && stage.coach(S.coach); } } if (S.redo == null && d.redo != null) S.redo = d.redo; }
  let busy = false, again = false; cloud = async () => { if (busy) { again = true; return; } busy = true; try { await doc.set({ log: S.log.slice(-400), level: S.level, lvSet: !!S.lvSet, coach: S.coach, mul: S.mul, redo: S.redo ?? null }); } catch (e) {} busy = false; if (again) { again = false; cloud(); } };
  save(S.log.length > old.length); if (add.length && $('#player').hidden && $('#sheet').hidden && tab !== 'move') show(tab);
} catch (e) {} })();
}
