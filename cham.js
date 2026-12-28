// Quay người tập một bài rồi gợi ý chỗ cần sửa. Nhận dạng dáng người chạy ngay trên máy (MediaPipe Pose), video không gửi đi đâu.
(() => {
  const BASE = 'https://cdn.jsdelivr.net/npm/@mediapipe/pose@0.5.1675469404/';
  // view: góc đặt máy. checks: các mục sẽ chấm.
  const TESTS = {
    basic: { name: 'Bước cơ bản', view: 'ngang', checks: ['lung', 'muiChan', 'dungThang', 'nhip'] },
    knee: { name: 'Nâng gối', view: 'ngang', checks: ['lung', 'muiChan', 'goiCao', 'nhip'] },
    curl: { name: 'Móc gót sau', view: 'ngang', checks: ['lung', 'gotCao', 'nhip'] },
    lunge: { name: 'Chùng chân', view: 'ngang', checks: ['lung', 'muiChan', 'chungSau', 'nhip'] },
    vstep: { name: 'Bước chữ V', view: 'chính diện', checks: ['goiTrong', 'vai', 'nhip'] },
    touch: { name: 'Bước chạm ngang', view: 'chính diện', checks: ['goiTrong', 'vai', 'nhip'] }
  };
  const med = a => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : 0; };
  const pct = (a, p) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * p))] : 0; };
  const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y }), len = a => Math.hypot(a.x, a.y), mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  const angle = (a, b, c) => { const u = sub(a, b), v = sub(c, b); return Math.acos(Math.max(-1, Math.min(1, (u.x * v.x + u.y * v.y) / (len(u) * len(v) || 1)))) * 180 / Math.PI; };
  const LEG = [{ hip: 23, knee: 25, ank: 27, heel: 29, toe: 31 }, { hip: 24, knee: 26, ank: 28, heel: 30, toe: 32 }];

  // samples: [{ t (giây), p: 33 điểm {x, y (điểm ảnh), v} }]. Trả về { ok, loi, items: [{ ok, ten, loiKhuyen, k (khung hình xấu nhất), diem }] }
  function analyze(samples, id) {
    const test = TESTS[id];
    const seen = s => [11, 12, 23, 24, 25, 26, 27, 28].filter(i => s.p[i].v > .4 && s.p[i].y > 0).length >= 7;
    const S = samples.map((s, k) => ({ ...s, k })).filter(s => s.p && seen(s));
    if (S.length < 30 || S.length < samples.length * .5) return { ok: false, loi: 'Máy chưa thấy trọn người. Đặt máy xa hơn (khoảng 2,5 đến 3 m), ngang hông, đủ sáng, thấy từ đầu tới chân và chỉ một người trong khung.' };
    const torso = med(S.map(s => len(sub(mid(s.p[11], s.p[12]), mid(s.p[23], s.p[24])))));
    const leg = med(S.map(s => Math.max(...LEG.map(l => len(sub(s.p[l.hip], s.p[l.knee])) + len(sub(s.p[l.knee], s.p[l.ank]))))));
    const wide = med(S.map(s => Math.abs(s.p[11].x - s.p[12].x))) / torso, view = wide > .5 ? 'chính diện' : wide < .38 ? 'ngang' : 'chéo';
    if (view !== test.view) return { ok: false, loi: `Bài này cần quay ${test.view === 'ngang' ? 'ngang người (máy đặt bên hông bạn)' : 'chính diện (bạn quay mặt vào máy)'}, còn video đang là góc ${view === 'chéo' ? 'chéo' : view === 'ngang' ? 'ngang' : 'chính diện'}. Hãy quay lại.` };
    // hướng người khi nhìn ngang: mũi chân ở phía nào so với gót
    const face = Math.sign(med(S.flatMap(s => LEG.map(l => s.p[l.toe].x - s.p[l.heel].x)))) || 1;
    const raised = (s, i) => s.p[LEG[i].ank].y < s.p[LEG[1 - i].ank].y - .16 * leg;
    const items = [];
    const add = (ten, list, limit, frac, good, bad, joints) => { // list: [{k, v}], v càng lớn càng xấu
      if (!list.length) return;
      const badOnes = list.filter(o => o.v > limit), ok = badOnes.length <= list.length * frac, worst = list.reduce((a, b) => b.v > a.v ? b : a);
      items.push({ ten, ok, loiKhuyen: ok ? good : bad, k: worst.k, diem: joints });
    };
    // nhịp: mỗi lần một bàn chân di chuyển nhanh là một bước
    const speed = S.map((s, i) => { if (!i) return 0; const q = S[i - 1], dt = s.t - q.t || .1; return (len(sub(s.p[27], q.p[27])) + len(sub(s.p[28], q.p[28]))) / leg / dt; });
    const th = Math.max(.35, pct(speed, .6)), peaks = [];
    for (let i = 1; i < S.length - 1; i++) if (speed[i] > th && speed[i] >= speed[i - 1] && speed[i] > speed[i + 1]) { const last = peaks[peaks.length - 1]; if (last && S[i].t - last.t < .3) { if (speed[i] > last.v) peaks[peaks.length - 1] = { t: S[i].t, v: speed[i] }; } else peaks.push({ t: S[i].t, v: speed[i], k: S[i].k }); }
    for (const c of test.checks) {
      if (c === 'lung') add('Lưng và thân người', S.map(s => { const sh = mid(s.p[11], s.p[12]), h = mid(s.p[23], s.p[24]); return { k: s.k, v: Math.atan2((sh.x - h.x) * face, h.y - sh.y) * 180 / Math.PI }; }), 18, .15,
        'Thân người giữ thẳng tốt.', 'Bạn đang cúi người về trước nhiều. Mắt nhìn thẳng, mở ngực, đẩy người lên bằng chân.', [11, 12, 23, 24]);
      // chỉ xét lúc bàn chân đã đặt yên, bỏ lúc đang bước
      if (c === 'muiChan') add('Gối so với mũi chân', S.flatMap((s, n) => LEG.flatMap((l, i) => { const a = angle(s.p[l.hip], s.p[l.knee], s.p[l.ank]), q = S[n - 1] || s, still = len(sub(s.p[l.ank], q.p[l.ank])) / leg / (s.t - q.t || .1) < .45; return a > 150 || a < 65 || raised(s, i) || !still ? [] : [{ k: s.k, v: (s.p[l.knee].x - s.p[l.toe].x) * face / leg }]; })), .12, .2,
        'Gối không vượt quá mũi chân.', 'Gối trước đang đẩy vượt mũi chân. Đặt trọn bàn chân, hơi ngồi hông ra sau và dồn lực qua gót.', [25, 26, 31, 32]);
      if (c === 'dungThang') { const top = S.map(s => Math.min(...LEG.map(l => angle(s.p[l.hip], s.p[l.knee], s.p[l.ank])))); const best = pct(top, .85);
        items.push({ ten: 'Đứng thẳng khi lên bục', ok: best >= 150, loiKhuyen: best >= 150 ? 'Bạn duỗi chân và đứng thẳng được ở đỉnh bước.' : 'Lên bục xong gối vẫn còn chùng. Đẩy qua gót cho hông duỗi hẳn rồi mới bước xuống, nhưng không khoá cứng gối.', k: S[top.indexOf(Math.min(...top))].k, diem: [23, 24, 25, 26] }); }
      if (c === 'goiCao') { const h = S.flatMap(s => LEG.map((l, i) => ({ k: s.k, v: raised(s, i) ? (s.p[l.hip].y - s.p[l.knee].y) / leg : -1 }))), best = h.reduce((a, b) => b.v > a.v ? b : a);
        items.push({ ten: 'Độ cao gối', ok: best.v > -.12, loiKhuyen: best.v > -.12 ? 'Gối nâng đủ cao.' : 'Gối nâng còn thấp. Đưa đùi lên gần ngang hông, thân vẫn đứng thẳng.', k: best.k, diem: [23, 24, 25, 26] }); }
      if (c === 'gotCao') { const a = S.flatMap(s => LEG.map((l, i) => ({ k: s.k, v: raised(s, i) ? angle(s.p[l.hip], s.p[l.knee], s.p[l.ank]) : 999 }))), best = a.reduce((x, y) => y.v < x.v ? y : x);
        items.push({ ten: 'Móc gót', ok: best.v < 85, loiKhuyen: best.v < 85 ? 'Gót móc gần mông, tốt.' : 'Gót còn xa mông. Gập gối nhiều hơn, giữ hai đầu gối gần nhau.', k: best.k, diem: [25, 26, 27, 28] }); }
      if (c === 'chungSau') { const a = S.map(s => ({ k: s.k, v: Math.min(...LEG.map(l => angle(s.p[l.hip], s.p[l.knee], s.p[l.ank]))) })), best = a.reduce((x, y) => y.v < x.v ? y : x);
        const ok = best.v > 75 && best.v < 140; items.push({ ten: 'Độ chùng', ok, loiKhuyen: ok ? 'Độ chùng vừa phải.' : best.v >= 140 ? 'Bạn chùng còn nông. Hạ hông thêm một chút nếu gối không đau.' : 'Bạn chùng quá sâu cho người mới. Chỉ hạ tới khi đùi trước còn cao hơn ngang.', k: best.k, diem: [23, 25, 27] }); }
      if (c === 'goiTrong') add('Gối đổ vào trong', S.flatMap(s => { const cx = (s.p[23].x + s.p[24].x) / 2; return LEG.flatMap((l, i) => { const h = s.p[l.hip], n = s.p[l.knee], a = s.p[l.ank]; if (angle(h, n, a) > 168 || raised(s, i)) return []; const x = h.x + (a.x - h.x) * ((n.y - h.y) / (a.y - h.y || 1)); return [{ k: s.k, v: (n.x - x) * Math.sign(cx - h.x) / leg }]; }); }), .07, .15,
        'Gối đi cùng hướng mũi chân.', 'Gối đang đổ vào trong khi bước. Đẩy gối ra cùng hướng mũi chân và bước rộng vừa sức.', [25, 26]);
      if (c === 'vai') add('Vai cân bằng', S.map(s => ({ k: s.k, v: Math.abs(Math.atan2(s.p[11].y - s.p[12].y, Math.abs(s.p[11].x - s.p[12].x))) * 180 / Math.PI })), 9, .2,
        'Hai vai cân bằng.', 'Vai bị nghiêng lệch khi bước. Giữ hai vai ngang, siết nhẹ bụng.', [11, 12]);
      if (c === 'nhip') { const gaps = peaks.slice(1).map((p, i) => p.t - peaks[i].t), m = med(gaps), dev = m ? med(gaps.map(g => Math.abs(g - m))) / m : 1, ok = gaps.length >= 6 && dev < .25;
        items.push({ ten: 'Nhịp bước', ok, loiKhuyen: gaps.length < 6 ? 'Chưa đếm được đủ bước. Tập liên tục trong suốt lúc quay.' : ok ? `Nhịp đều, khoảng ${Math.round(60 / m)} bước mỗi phút.` : `Nhịp chưa đều (khoảng ${Math.round(60 / m)} bước mỗi phút). Đếm to 1, 2, 3, 4 và mỗi số một bước.`, k: -1 }); }
    }
    return { ok: true, items, steps: peaks.length };
  }

  /* Màn hình */
  let box, pose, ready, onPose, stream, run = 0;
  const h = (tag, html, css) => { const e = document.createElement(tag); if (html != null) e.innerHTML = html; if (css) e.style.cssText = css; return e; };
  function engine() {
    return ready ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = BASE + 'pose.js'; s.crossOrigin = 'anonymous'; s.onload = ok; s.onerror = no; document.head.append(s); })
      .then(async () => { pose = new window.Pose({ locateFile: f => BASE + f }); pose.setOptions({ modelComplexity: 1, smoothLandmarks: true, minDetectionConfidence: .5, minTrackingConfidence: .5 }); pose.onResults(r => onPose && onPose(r)); await pose.initialize(); })
      .catch(e => { ready = null; throw e; });
  }
  async function detect(src, w, ht) { let out = null; onPose = r => out = r.poseLandmarks; await pose.send({ image: src }); return out && out.map(q => ({ x: q.x * w, y: q.y * ht, v: q.visibility ?? 1 })); }
  const BONES = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28], [27, 29], [29, 31], [27, 31], [28, 30], [30, 32], [28, 32]];
  function skeleton(x, p, mark = []) {
    if (!p) return; const u = x.canvas.width / 360; x.lineWidth = 3 * u; x.strokeStyle = '#3ef0a6'; x.fillStyle = '#3ef0a6';
    for (const [a, b] of BONES) if (p[a].v > .3 && p[b].v > .3) { x.beginPath(); x.moveTo(p[a].x, p[a].y); x.lineTo(p[b].x, p[b].y); x.stroke(); }
    x.fillStyle = '#ff3b30'; for (const i of mark) { x.beginPath(); x.arc(p[i].x, p[i].y, 6 * u, 0, 7); x.fill(); }
  }
  const say = t => { try { const u = new SpeechSynthesisUtterance(t); u.lang = 'vi-VN'; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) {} };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  function close() { run++; stream && stream.getTracks().forEach(t => t.stop()); stream = null; box && box.remove(); box = null; }
  const BTN = 'font:700 16px sans-serif;border:0;border-radius:14px;padding:14px;background:#2a1238;color:#fff;cursor:pointer';

  function open(id = 'basic') {
    close(); box = h('div', null, 'position:fixed;inset:0;z-index:50;background:var(--bg,#fff);color:var(--ink,#2a1238);overflow:auto;font:400 15px/1.5 \'Be Vietnam Pro\',sans-serif');
    box.id = 'cham'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); document.body.append(box); setup(TESTS[id] ? id : 'basic');
  }
  let facing = 'environment';
  function setup(id, msg) {
    run++; stream && stream.getTracks().forEach(t => t.stop()); stream = null;
    const t = TESTS[id], wrap = h('div', null, 'max-width:520px;margin:auto;padding:calc(14px + env(safe-area-inset-top,0px)) 16px 40px;display:grid;gap:12px');
    wrap.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center"><b style="font:800 22px 'Baloo 2',sans-serif">Chấm động tác</b><button id="cx" style="${BTN};padding:8px 14px">Đóng</button></div>
      ${msg ? `<p role="alert" style="background:#ffd800;color:#2a1238;border-radius:12px;padding:12px;margin:0">${msg}</p>` : ''}
      <label>Bài tập<select id="cm" style="display:block;width:100%;font:inherit;padding:12px;border-radius:12px;margin-top:4px">${Object.entries(TESTS).map(([k, v]) => `<option value="${k}" ${k === id ? 'selected' : ''}>${v.name}</option>`).join('')}</select></label>
      <p style="margin:0"><b>Đặt máy:</b> quay ${t.view === 'ngang' ? 'ngang người (máy ở bên hông bạn)' : 'chính diện (bạn quay mặt vào máy)'}, cách 2,5 đến 3 m, cao ngang hông, thấy từ đầu tới chân, chỉ một người.</p>
      <button id="cg" style="${BTN}">Quay 20 giây</button><button id="cf" style="${BTN};background:transparent;color:inherit;border:2px solid currentColor">${facing === 'user' ? 'Đang dùng camera trước' : 'Đang dùng camera sau'} (bấm để đổi)</button>
      <label style="${BTN};background:transparent;color:inherit;border:2px solid currentColor;text-align:center">Chọn video đã quay<input id="cv" type="file" accept="video/*" hidden></label>
      <p style="margin:0;opacity:.75;font-size:13px">Video chỉ được xử lý trên máy này, không gửi đi đâu và không lưu lại. Lần đầu cần mạng để tải bộ nhận dạng (khoảng 15 MB). Kết quả là máy ước lượng, không thay được huấn luyện viên.</p>`;
    box.replaceChildren(wrap); const $ = s => wrap.querySelector(s);
    $('#cx').onclick = close; $('#cm').onchange = e => setup(e.target.value); $('#cf').onclick = () => { facing = facing === 'user' ? 'environment' : 'user'; setup(id); };
    $('#cg').onclick = () => record(id); $('#cv').onchange = e => e.target.files[0] && fromFile(id, e.target.files[0]);
  }
  function stage(title) {
    const wrap = h('div', null, 'position:fixed;inset:0;background:#000;color:#fff;display:flex;flex-direction:column');
    const top = h('div', `<b></b><button style="${BTN};padding:8px 14px;background:#fff;color:#2a1238">Huỷ</button>`, 'display:flex;justify-content:space-between;align-items:center;gap:10px;padding:calc(10px + env(safe-area-inset-top,0px)) 14px 10px');
    const cv = h('canvas', null, 'flex:1;min-height:0;width:100%;object-fit:contain'); wrap.append(top, cv); box.replaceChildren(wrap);
    const label = top.querySelector('b'); label.textContent = title; return { cv, x: cv.getContext('2d'), label, cancel: top.querySelector('button') };
  }
  function grab(src, w, ht) { const c = document.createElement('canvas'), k = Math.min(1, 360 / w); c.width = w * k; c.height = ht * k; c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); return { c, k }; }

  async function record(id) {
    const me = ++run, ui = stage('Đang mở camera'); ui.cancel.onclick = () => setup(id);
    const v = document.createElement('video'); v.muted = true; v.playsInline = true;
    try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 720 }, height: { ideal: 1280 } }, audio: false }); v.srcObject = stream; await v.play(); }
    catch (e) { return me === run && setup(id, 'Không mở được camera. Hãy mở link bằng Chrome hoặc Safari và cho phép dùng camera, hoặc chọn video đã quay.'); }
    if (me !== run) return stream && stream.getTracks().forEach(t => t.stop());
    const draw = p => { ui.cv.width = v.videoWidth; ui.cv.height = v.videoHeight; ui.x.drawImage(v, 0, 0); skeleton(ui.x, p); };
    ui.label.textContent = 'Đang tải bộ nhận dạng'; let loading = true; (function preview() { if (loading && me === run) { draw(); requestAnimationFrame(preview); } })();
    try { await engine(); } catch (e) { loading = false; return me === run && setup(id, 'Chưa tải được bộ nhận dạng. Kiểm tra mạng rồi thử lại.'); }
    loading = false;
    const t0 = performance.now(), samples = [], shots = []; let spoke = '';
    say(`Vào vị trí. ${TESTS[id].name}.`);
    while (me === run) {
      const s = (performance.now() - t0) / 1000; if (s >= 28) break;
      const g = grab(v, v.videoWidth, v.videoHeight), p = await detect(g.c, g.c.width, g.c.height); if (me !== run) return;
      draw(p && p.map(q => ({ ...q, x: q.x / g.k, y: q.y / g.k })));
      const left = Math.ceil(8 - s), text = s < 8 ? `Vào vị trí: ${left}` : `Đang quay: còn ${Math.ceil(28 - s)} giây`; ui.label.textContent = text;
      const word = s < 8 ? left <= 3 ? String(left) : '' : s < 9 ? 'Bắt đầu' : ''; if (word && word !== spoke) say(spoke = word);
      if (s >= 8) { samples.push({ t: s - 8, p }); shots.push(g.c); }
      await wait(20);
    }
    if (me !== run) return; say('Xong.'); stream.getTracks().forEach(t => t.stop()); stream = null; report(id, samples, shots);
  }

  async function fromFile(id, file) {
    const me = ++run, ui = stage('Đang tải bộ nhận dạng'); ui.cancel.onclick = () => setup(id);
    const v = document.createElement('video'), url = URL.createObjectURL(file); v.muted = true; v.playsInline = true; v.preload = 'auto';
    try {
      await engine();
      await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = no; v.src = url; v.load(); });
      const dur = Math.min(40, isFinite(v.duration) ? v.duration : 40), samples = [], shots = [];
      for (let t = .05; t < dur && me === run; t += 1 / 12) {
        await new Promise(ok => { v.onseeked = ok; v.currentTime = t; });
        const g = grab(v, v.videoWidth, v.videoHeight), p = await detect(g.c, g.c.width, g.c.height); if (me !== run) break;
        ui.cv.width = g.c.width; ui.cv.height = g.c.height; ui.x.drawImage(g.c, 0, 0); skeleton(ui.x, p);
        ui.label.textContent = `Đang xem video: ${Math.round(t / dur * 100)}%`; samples.push({ t, p }); shots.push(g.c);
      }
      if (me === run) report(id, samples, shots);
    } catch (e) { console.warn(e); if (me === run) setup(id, 'Không đọc được video này hoặc chưa tải được bộ nhận dạng. Thử video MP4 khác và kiểm tra mạng.'); }
    finally { URL.revokeObjectURL(url); }
  }

  function report(id, samples, shots) {
    const r = analyze(samples, id); window.Cham.last = { r, samples };
    if (!r.ok) return setup(id, r.loi);
    const good = r.items.filter(i => i.ok).length, order = [...r.items].sort((a, b) => a.ok - b.ok);
    const wrap = h('div', `<div style="display:flex;justify-content:space-between;align-items:center"><b style="font:800 22px 'Baloo 2',sans-serif">${TESTS[id].name}</b><button id="cx" style="${BTN};padding:8px 14px">Đóng</button></div>
      <p style="margin:0;font-size:18px"><b>Đạt ${good} trên ${r.items.length} mục.</b> ${good === r.items.length ? 'Làm tốt lắm.' : 'Sửa các mục màu vàng trước.'}</p>`, 'max-width:520px;margin:auto;padding:calc(14px + env(safe-area-inset-top,0px)) 16px 40px;display:grid;gap:12px');
    for (const it of order) {
      const card = h('div', `<b>${it.ok ? '✓' : '!'} ${it.ten}</b><p style="margin:4px 0 0">${it.loiKhuyen}</p>`, `border-radius:14px;padding:12px;${it.ok ? 'background:#d8fbe9;color:#0b3d28' : 'background:#ffe58a;color:#2a1238'}`);
      if (!it.ok && it.k >= 0 && shots[it.k]) { const c = document.createElement('canvas'); c.width = shots[it.k].width; c.height = shots[it.k].height; const x = c.getContext('2d'); x.drawImage(shots[it.k], 0, 0); skeleton(x, samples[it.k].p, it.diem); c.style.cssText = 'width:100%;max-height:46vh;object-fit:contain;margin-top:8px;border-radius:10px;background:#000'; card.append(c); }
      wrap.append(card);
    }
    const again = h('button', 'Quay lại lần nữa', BTN); again.onclick = () => setup(id); wrap.append(again, h('p', 'Kết quả là máy ước lượng từ một góc quay. Thấy đau thì dừng tập và hỏi huấn luyện viên.', 'margin:0;opacity:.75;font-size:13px'));
    box.replaceChildren(wrap); wrap.querySelector('#cx').onclick = close; box.scrollTop = 0;
  }
  window.Cham = { open, close, analyze, TESTS };
})();
