// Người mẫu 3D: từ trạng thái từng nhịp suy ra tư thế, giải khớp hai đoạn rồi vẽ bằng three.js.
const Pose = (() => {
  const TH = .44, SH = .43, HIPW = .092; let UA = .27, FA = .25, DAITAY = 1, SHW = .158, TAY = null; // TAY: null theo buổi tập, true/false do người tập chọn // nửa bề rộng vai, đổi theo người mẫu
  const onBench = (x, z) => Math.abs(z) < .2 && Math.abs(x) < .55;
  const base = h => ({ R: { x: .11, y: 0, z: HOME_Z, p: 0, yaw: 0 }, L: { x: -.11, y: 0, z: HOME_Z, p: 0, yaw: 0 }, px: 0, py: .938, pz: HOME_Z + .01, lean: .04, yaw: 0, sw: 0, tw: 0,
    hR: [.27, -.36, .08], hL: [-.27, -.36, .08], k: { R: 'd', L: 'd' } });
  // Tay so với giữa vai, theo hướng người. a = bên nào đưa ra trước.
  function arms(st, fwd, b) {
    const id = b && b.id, sideStep = id === 'touch' || id === 'straddle' || (b && b.lab && b.lab.startsWith('ngang'));
    const soft = id === 'march' || id === 'change' || id === 'tap';
    const f = (sx, on) => {
      if (sideStep) return [sx * (on ? .3 : .25), on ? -.28 : -.34, on ? .16 : -.04];
      if (soft) return [sx * .21, on ? -.26 : -.35, on ? .19 : -.07];
      return [sx * .23, on ? -.16 : -.31, on ? (DAITAY > 1 ? .25 : .28) : -.1];
    };
    st.hR = f(1, fwd === 'R'); st.hL = f(-1, fwd === 'L');
    const ban = on => on
      ? { sap: -.45, gap: .05, lac: 0, xoe: .22, chi: 0, nam: .14 }
      : { sap: -.15, gap: 0, lac: 0, xoe: .28, chi: 0, nam: .08 };
    st.tay = { R: ban(fwd === 'R'), L: ban(fwd === 'L') };
  }
  function finish(st) {
    const w = k => k === 'd' ? 1 : k === 't' ? .12 : 0, a = w(st.k.R), b = w(st.k.L), t = a + b || 1;
    const r = st.R, l = st.L;
    st.px = (r.x * a + l.x * b) / t * .92; st.pz = (r.z * a + l.z * b) / t + .015;
    let y = (r.y * a + l.y * b) / t + .95;
    for (const [s, k, sx] of [[r, st.k.R, 1], [l, st.k.L, -1]]) if (k === 'd' || k === 't') {
      const hx = st.px + sx * HIPW * Math.cos(st.yaw), hz = st.pz - sx * HIPW * Math.sin(st.yaw), d = Math.hypot(hx - s.x, hz - s.z);
      const ay = s.y + .08 + (k === 't' ? .07 : 0);
      y = Math.min(y, ay + Math.sqrt(Math.max(.1, .858 ** 2 - d * d)));
    }
    st.py = y - .004;
    if (st.lunge) { st.px -= Math.sin(st.yaw) * .15; st.pz -= Math.cos(st.yaw) * .15; st.py -= .006; }
    // Dồn trọng lượng sang chân trụ, hông xoay theo chân bước trước (theo hướng mặt nhân vật)
    const fwd = (r.x - l.x) * Math.sin(st.yaw) + (r.z - l.z) * Math.cos(st.yaw);
    st.tw = -Math.max(-.2, Math.min(.2, fwd * .4 + (st.twExtra || 0))); return st;
  }
  // Tay phối hợp với bước: mỗi động tác chân đi kèm một bài tay, cơ tay đang làm việc sáng theo.
  // [x ra ngoài, y so với giữa vai, z ra trước] của bàn tay, mức làm việc của từng nhóm cơ, và tư thế bàn tay.
  const ARM = {
    cuon: [[[.2, -.07, .2], { bi: 1 }, { sap: .52, gap: .08, lac: 0, xoe: 0, chi: 0, nam: .72 }], [[.23, -.48, .06], { bi: .6 }, { sap: .1, gap: 0, lac: 0, xoe: 0, chi: 0, nam: .28 }]],
    day: [[[.19, .49, .04], { sho: 1, tri: .9 }, { sap: -.45, gap: 0, lac: 0, xoe: 0, chi: 0, nam: .65 }], [[.31, .03, .09], { sho: .7, tri: .5 }, { sap: -.35, gap: 0, lac: 0, xoe: 0, chi: 0, nam: .55 }]],
    nguc: [[[.13, -.02, .5], { chest: 1, tri: .9 }, { sap: -.55, gap: .2, lac: 0, xoe: .35, chi: 0, nam: 0 }], [[.25, -.17, .02], { bi: .9, sho: .4 }, { sap: -.15, gap: 0, lac: 0, xoe: 0, chi: 0, nam: .6 }]],
    ngang: [[[.6, -.02, .08], { sho: 1 }, { sap: -.5, gap: -.05, lac: 0, xoe: .25, chi: 0, nam: .08 }], [[.24, -.47, .07], { sho: .5 }, { sap: -.15, gap: 0, lac: 0, xoe: .15, chi: 0, nam: .15 }]],
    chuv: [[[.45, .34, .06], { sho: 1, tri: .5 }, { sap: -.3, gap: .06, lac: 0, xoe: .4, chi: 0, nam: 0 }], [[.2, -.2, .22], { sho: .5 }, { sap: -.2, gap: 0, lac: 0, xoe: .15, chi: 0, nam: .2 }]],
  };
  const ARMOF = { basic: 'cuon', tap: 'cuon', knee: 'day', repeat: 'day', curl: 'nguc', over: 'ngang', touch: 'ngang', vstep: 'chuv' };
  // Hai tay xen kẽ: tay ngược bên với chân đang bước làm trước, tay kia nghỉ. Bước chữ V: tay cùng bên mở theo chân.
  // Trả về mức của từng tay: 0 làm, 1 nghỉ, 2 buông thấp; null là hai tay làm cùng lúc (móc gót, bước ngang, qua bục).
  const THAP = [[.25, -.42, .05], {}, { sap: -.15, gap: 0, lac: 0, xoe: .15, chi: 0, nam: .15 }];
  function xenKe(b) {
    const n = b.f === 'R' ? 'L' : 'R', mot = (k, a = 0, z = 1) => ({ [k]: a, [k === 'R' ? 'L' : 'R']: z });
    if (['curl', 'touch', 'over'].includes(b.id)) return null;
    if (b.id === 'vstep') return b.i === 0 ? mot(b.f) : b.i === 1 ? { R: 0, L: 0 } : b.i === 2 ? mot(n) : { R: 1, L: 1 };
    if (b.id === 'tap') return b.k === 't' ? mot(n) : { R: 1, L: 1 };
    if (b.id === 'knee') return b.k === 'k' ? mot(n) : b.i === 3 ? { R: 2, L: 2 } : { R: 1, L: 1 };
    if (b.id === 'repeat') return b.k === 'k' ? mot(n) : b.k === 't' ? mot(b.f) : b.i === 7 ? { R: 2, L: 2 } : { R: 1, L: 1 };
    const trai = (b.i % 2 === 0) === (b.lead !== 'L'); return mot(trai ? 'L' : 'R');
  }
  function armWork(st, b) {
    const id = ARMOF[b.id] || 'cuon', on = b.id === 'touch' ? b.k === 'd' : b.i % 2 === 0, x = xenKe(b) || (on ? { R: 0, L: 0 } : { R: 1, L: 1 });
    delete st.mus.shoR; delete st.mus.shoL; delete st.mus.chest;
    st.tay = {};
    for (const [k, sx] of [['R', 1], ['L', -1]]) {
      const [h, m, tay] = x[k] === 2 ? THAP : ARM[id][x[k]]; st['h' + k] = [sx * h[0], h[1], h[2]];
      if (tay) st.tay[k] = { ...tay };
      for (const c in m) c === 'chest' ? st.mus.chest = m[c] : st.mus[c + k] = m[c];
    }
  }
  // Danh sách trạng thái sau từng nhịp của một đoạn.
  function compile(g, h) {
    if (g.kind === 'hold') return [stretch(g.pose)];
    let st = base(h); const out = [];
    if (g.beats[0].id === 'basic' && g.beats[g.beats.length - 1].id === 'basic') { st.R.x += .03; st.L.x -= .03; st.R.yaw += .02; st.L.yaw -= .02; }
    for (const b of g.beats) {
      st = JSON.parse(JSON.stringify(st));
      const stand = st[b.f === 'R' ? 'L' : 'R']; st.mus = muscles(b, onBench(stand.x, stand.z)); const coTay = TAY ?? g.arms; if (coTay && !['march', 'tap', 'over', 'change'].includes(b.id)) st.mus.shoR = st.mus.shoL = .7;
      const F = st[b.f], prevFy = F.y, o = b.f === 'R' ? 'L' : 'R', sup = st[o], sx = b.f === 'R' ? 1 : -1, y0 = onBench(b.x, b.z) ? h : 0;
      st.yaw = b.yaw; st.lift = b.lift || 0; st.move = b.f;
      const nen = b.id === 'basic', re = b.f === 'R' ? 1 : -1; // bước cơ bản: hai bàn chân gần song song, rộng hơn hông một chút
      Object.assign(F, { x: b.x + (nen ? .03 * re : 0), z: b.z, y: y0, p: 0, yaw: b.yaw + b.ty + (nen ? .02 * re : 0) });
      st.lunge = b.id === 'lunge' && b.k === 't';
      st.twExtra = ['march', 'change', 'touch'].includes(b.id) ? sx * (b.k === 'd' ? .09 : -.04) : 0;
      st.xuong = !nen && prevFy > .02 && y0 === 0 && b.k === 'd' ? 1 : 0;
      st.vopen = b.id === 'vstep' && b.i === 1 ? 1 : 0;
      st.rep = b.id === 'repeat' && (b.k === 'k' || b.k === 't') ? 1 : 0;
      st.manh = !g.slow && !g.ready; st.ngang = b.k === 'd' && b.lab.startsWith('ngang') ? 1 : 0; st.id = b.id; st.i = b.i; st.lead = b.lead; st.tuNhien = nen; st.vung = nen && !coTay; st.kp = nen ? { R: [.07, 0, 1], L: [-.07, 0, 1] } : undefined;
      if (b.k === 't') { F.p = b.id === 'tap' ? .46 : .55; if (b.z > -.2 && b.z < 0) F.z = b.z - .06; }
      if (b.k === 'k') { Object.assign(F, { x: sup.x + sx * .15, z: sup.z + .21, y: sup.y + .42, p: .42 }); st.kp = { [b.f]: [Math.sin(b.yaw) + sx * .1 * Math.cos(b.yaw), .15, Math.cos(b.yaw) - sx * .1 * Math.sin(b.yaw)] }; }
      if (b.k === 'c') { Object.assign(F, { x: sup.x + sx * .14, z: sup.z - .34, y: sup.y + .45, p: 1.38 }); st.kp = { [b.f]: [Math.sin(b.yaw) * .45 + sx * .05 * Math.cos(b.yaw), -.88, Math.cos(b.yaw) * .45 - sx * .05 * Math.sin(b.yaw)] }; }
      st.k[b.f] = b.k;
      // Chân vừa đứng yên quay theo người khi đang ở sàn
      if ((['over', 'turn', 'straddle'].includes(b.id) || Math.abs(sup.yaw - b.yaw) > .2) && st.k[o] === 'd') sup.yaw = b.yaw;
      st.sw = b.k === 'd' ? sx : -sx; arms(st, o, b); st.lean = st.lunge ? .2 : b.id === 'repeat' && b.k === 't' ? .15 : b.lab.startsWith('lên') ? .13 : b.k === 'c' ? .09 : .05;
      if (coTay && b.id !== 'march') armWork(st, b);
      out.push(finish(st));
    }
    return out;
  }
  function stretch(name) {
    const st = base(0); st.mus = muscles(null, 0, name); const R = name.endsWith('R'), n = name.replace(/[RL]$/, '');
    const a = R ? 'R' : 'L', o = R ? 'L' : 'R', s = R ? 1 : -1;
    st.hR = [.215, -.49, .05]; st.hL = [-.215, -.49, .05]; st.still = true;
    if (n === 'stand') { // đứng sát sau bục chuẩn bị/nghỉ, bục vẫn hiển thị
      st.R.x = .12; st.L.x = -.12; st.R.yaw = .03; st.L.yaw = -.03; st.R.z = st.L.z = HOME_Z; st.pz = HOME_Z + .01; st.nobench = false;
      st.hR = [.22, -.47, .06]; st.hL = [-.22, -.47, .06];
      st.tay = { R: { sap: -.12, gap: 0, lac: 0, xoe: .18, chi: 0, nam: .1 }, L: { sap: -.12, gap: 0, lac: 0, xoe: .18, chi: 0, nam: .1 } };
      return st;
    }
    const Z = n === 'calf' ? 0 : -.1; st.R.z = st.L.z = Z; st.pz = Z; st.nobench = true;
    // grip: tay bám vào chân. t: 0 hông, 1 gối, 2 cổ chân; off: lệch khỏi trục chân; dir: hướng bàn tay
    const both = f => ({ R: f(1), L: f(-1) });
    if (n === 'calf') { // chân sau duỗi thẳng, gót chạm sàn; gối trước chùng; hai tay chống hông
      st[a].z = Z - .48; st[o].z = Z + .28; finish(st); st.pz = Z; st.py = .802; st.lean = .36;
      st.grip = both(m => ({ leg: m > 0 ? 'R' : 'L', t: 0, off: [m * .14, .125, -.035], dir: [-m * .2, -.45, .87], out: 1.6, curl: 0 })); }
    else if (n === 'quad') { // đùi buông thẳng, hai gối khép, gót về mông, tay cùng bên nắm cổ chân
      Object.assign(st[a], { y: .82, p: 3.35 }); st.k[a] = 'c'; finish(st); st[a].x = st.px + s * HIPW * .8; st[a].z = st.pz - .14; st.kp = { [a]: [0, -1, .12] };
      st['h' + o] = [-s * .4, -.16, .12]; st.lean = .05; st.grip = { [a]: { leg: a, foot: .092, up: -.047, side: s * .068, off: [0, 0, 0], dir: 'foot', turn: -s * .35, roll: s * 1.5, curl: .65 } }; }
    else if (n === 'ham') { // chân trước duỗi thẳng, mũi chân hất lên; đẩy hông ra sau, hai tay tì lên đùi chân trụ
      Object.assign(st[a], { z: Z + .36, p: -.45 }); st.pz = Z - .1; st.py = .812; st.lean = .72;
      st.grip = both(m => ({ leg: o, t: .5, off: [m * .045, .1, .065], dir: 'thigh', out: .8, curl: .15 })); }
    else if (n === 'glute') { // ôm gối lên gần ngực
      Object.assign(st[a], { z: Z + .15, y: .63, p: .25 }); st.k[a] = 'k'; finish(st); st.pz -= .02; st.lean = .12;
      st.grip = both(m => ({ leg: a, t: 1.17, off: [m * .12, .015, .07], dir: [-m, -.1, .45], out: 1, curl: .3 })); }
    else if (n === 'fold') { // hai chân rộng bằng hông, gối hơi chùng, gập từ hông, đầu và tay thả xuống
      st.lean = 2.2; st.gap = true; st.pz = Z - .15; st.py = .84;
      st.grip = both(m => ({ leg: m > 0 ? 'R' : 'L', t: 1.75, off: [m * .025, 0, .1], dir: [0, -1, .12], out: .7, curl: 0 })); }
    else if (n === 'side') { // chân rộng, một tay vươn qua đầu, tay kia chống hông, nghiêng sang bên đối diện
      st.R.x = .19; st.L.x = -.19; st.py = .865; st.bend = -s * .36;
      st['h' + a] = [-s * .13, .47, .03]; st['e' + a] = [s, .1, -.15];
      st.grip = { [o]: { leg: o, t: 0, off: [-s * .14, .125, -.035], dir: [s * .2, -.45, .87], out: 1.6, curl: 0 } }; }
    else if (n === 'chest') { st.hR = [.035, -.45, -.25]; st.hL = [-.035, -.45, -.25]; st.lean = -.1; st.grip = { R: null, L: null, clasp: true }; }
    return st;
  }
  const L = (a, b, t) => a + (b - a) * t, cl = t => t < 0 ? 0 : t > 1 ? 1 : t, ez = t => { t = cl(t); return t * t * t * (t * (6 * t - 15) + 10); };
  const bump = (u, a, b) => u <= a || u >= b ? 0 : Math.sin(Math.PI * (u - a) / (b - a)) ** 2;
  // Đường cong đi qua bốn tư thế liên tiếp, nên thân người không khựng lại ở mỗi phách.
  const sp = (p, a, b, n, u, k = .42) => { const m = (b - p) * k, w = (n - a) * k, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * a + (u3 - 2 * u2 + u) * m + (3 * u2 - 2 * u3) * b + (u3 - u2) * w; };
  const BODY = ['px', 'py', 'pz', 'lean', 'yaw', 'sw', 'tw'];
  // get(j): trạng thái cách nhịp hiện tại j nhịp. u: phần đã đi của nhịp (0 đến 1).
  function body(get, t) {
    const k = Math.floor(t), u = t - k, P = get(k - 1), A = get(k), B = get(k + 1), N = get(k + 2), o = {};
    for (const f of BODY) o[f] = sp(P[f], A[f], B[f], N[f], u);
    o.live = L(A.still ? 0 : 1, B.still ? 0 : 1, ez(u)); return o;
  }
  function hands(get, t) { const k = Math.floor(t), u = t - k, P = get(k - 1), A = get(k), B = get(k + 1), N = get(k + 2), g = h => A[h].map((v, i) => sp(P[h][i], v, B[h][i], N[h][i], u, .5)); return [g('hR'), g('hL')]; }
  const TAP3 = [[-.2, .2], [-.1, .2], [0, .2], [.1, .2], [.2, .2]];
  // Bước cơ bản chuyển động theo người thật (duyệt 28/12): dồn người sang chân trụ, nhún, nhấc gối, hông và vai xoay ngược, tay đánh ngược chân.
  // Dứt khoát: chân đi nhanh rồi đặt xuống chắc đúng phách, nhún sâu hơn khi tiếp đất, nhấc cao và đánh tay rộng hơn.
  // Bước ngang (bước chạm ngang, chữ L): nhún xuống khi chân bước đặt xuống. Hai gối chùng sâu nhất đúng phách tiếp đất,
  // chân trụ không duỗi thẳng lúc chân kia đang bay, rồi nhẹ nhàng đứng lên lại ở nhịp chạm.
  function nhun(get, u, o) {
    const A = get(0), B = get(1), a = A.ngang || 0, b = B.ngang || 0;
    if (a || b) o.py -= b * (.02 * bump(u, .1, .8) + .032 * bump(u, .45, 1.55)) + a * .032 * bump(u + 1, .45, 1.55);
    const aX = A.xuong || 0, bX = B.xuong || 0;
    if (aX || bX) o.py -= bX * .022 * bump(u, .5, 1.45) + aX * .022 * bump(u + 1, .5, 1.45);
    const aV = A.vopen || 0, bV = B.vopen || 0;
    if (aV || bV) o.py -= bV * .016 * bump(u, .5, 1.45) + aV * .016 * bump(u + 1, .5, 1.45);
    if (B.rep) o.py -= B.rep * .015 * bump(u, .15, .88);
    return o;
  }
  function sample(get, u) { return nhun(get, u, dut(get, u)); }
  function dut(get, u) {
    const A = get(0), B = get(1), m = L(A.manh ? 1 : 0, B.manh ? 1 : 0, ez(u)); if (!m) return emDiu(get, u);
    const mv = B.move, fa = mv && (A.k[mv] === 'k' || A.k[mv] === 'c'), fb = mv && (B.k[mv] === 'k' || B.k[mv] === 'c'), air = fa || fb;
    const c = cl((u - .1) / .78), o = emDiu(get, u + (c * c * (3 - 2 * c) - u) * (air ? .3 : .72) * m);
    o.py -= .024 * m * bump(u, 0, .42);
    if (mv && !B.still && !A.still && !fa && B.id !== 'lunge') { const up = o[mv]; up.y += .04 * m * bump(u, .12, .86); }
    for (const [k, sx] of [['hR', 1], ['hL', -1]]) if (o[k]) { const n = [.215 * sx, -.49, .05]; o[k] = o[k].map((v, i) => n[i] + (v - n[i]) * (1 + (i ? .16 : .06) * m)); }
    return o;
  }
  function emDiu(get, u) {
    const o = mau(get, u), A = get(0), B = get(1), wa = A.tuNhien ? 1 : 0, wb = B.tuNhien ? 1 : 0; if (!wa && !wb) return o;
    const w = L(wa, wb, ez(u)), S = wb ? B : A, t = (wb ? B.i : A.i + 1) + u, g = S.lead === 'L' ? -1 : 1, P = Math.PI, cos = Math.cos, nhip = ((t % 4) + 4) % 4;
    const tron = (a, b, k = w) => a + (b - a) * k;
    o.px = tron(o.px, (mau(j => get(j + 1), u).px + o.px) / 2 - .062 * g * cos(P * (t - .35)));
    o.py += w * (-.01 * bump(u, .4, 1) - .068 * bump(u, 0, .55));
    if (B.move && !B.still) o[B.move].y += w * .085 * bump(u, .05, .95);
    o.sw = tron(o.sw, -2.4 * g * cos(P * (t - .35))); o.hsw = tron(o.hsw, -2.4 * g * cos(P * (t - .35)));
    o.tw = tron(o.tw, -.168 * g * cos(P * (t - .5))); o.htw = tron(o.htw, -.2 * g * cos(P * (t - .7))); o.live = tron(o.live, 1);
    o.lean += w * (.03 + .1 * bump(nhip, -.1, 2.3)); o.hbob -= w * 1.6 * bump((t - .12 + 8) % 1, 0, .6);
    const vung = L(A.vung ? 1 : 0, B.vung ? 1 : 0, ez(u)); if (!vung) return o; // đang bật "Thêm tay" thì giữ bài tay
    let c = (cos(P * (t - .52)) + 1) / 2; c += (c * c * c * (c * (6 * c - 15) + 10) - c) * .4; if (g < 0) c = 1 - c;
    const truoc = [.29, -.08, .34], giua = [.3, -.34, .05], sau = DAITAY > 1 ? [.235, -.35, -.07] : [.25, -.4, -.17], nay = .022 * bump((((t - .1) % 1) + 1) % 1, 0, .45);
    const tay = (k, sx) => sau.map((v, i) => { const q = 2 * giua[i] - (v + truoc[i]) / 2, x = (1 - k) * (1 - k) * v + 2 * k * (1 - k) * q + k * k * truoc[i]; return i === 0 ? sx * x : i === 1 ? x - nay : x; });
    const l = tay(c, -1), r = tay(1 - c, 1); o.hL = o.hL.map((v, i) => tron(v, l[i], vung)); o.hR = o.hR.map((v, i) => tron(v, r[i], vung));
    const ban = k => ({ sap: -.6 * k * vung, gap: 0, lac: 0, xoe: (.35 - .1 * k) * vung, chi: 0, nam: 0 }); o.tay = { R: ban(1 - c), L: ban(c) };
    return o;
  }
  const TAY0 = { sap: 0, gap: 0, lac: 0, xoe: 0, chi: 0, nam: 0 }, TAYK = ['sap', 'gap', 'lac', 'xoe', 'chi', 'nam'];
  function mau(get, u) {
    const A = get(0), B = get(1), f = ez((u - .1) / .9), w = ez(u), o = {};
    for (const s of ['R', 'L']) {
      const a = A[s], c = B[s], up = c.y - a.y, fa = A.k[s] === 'k' || A.k[s] === 'c', fb = B.k[s] === 'k' || B.k[s] === 'c', air = fa || fb;
      const fxz = fb ? ez(u / .92) : fa ? ez(u / .9) : f;
      const fy = fb && !fa ? Math.sin(Math.PI / 2 * ez(u / .96)) : fa && !fb ? 1 - Math.cos(Math.PI / 2 * ez(u / .92)) : air ? fxz : up > .01 ? ez((u - .08) / .66) : up < -.01 ? ez((u - .3) / .7) : f;
      const q = { x: L(a.x, c.x, fxz), y: L(a.y, c.y, fy), z: L(a.z, c.z, fxz), p: L(a.p, c.p, fxz), yaw: L(a.yaw, c.yaw, fxz) };
      if (B.move === s && !B.still) {
        const d = Math.hypot(a.x - c.x, a.z - c.z), lungeBack = B.id === 'lunge' && B.k[s] === 't';
        const lift = lungeBack ? .082 : Math.max(B.lift || 0, d > .02 ? .06 + .05 * Math.min(1, Math.max(0, d - .42) / .06) : 0);
        if (!air) q.y += lift * Math.sin(Math.PI * f);
        if (A.k[s] === 't' && up < -.01) q.y += .028 * bump(u, 0, .5); // nhấc nhẹ mũi chân khỏi mép bục trước khi rút về
        if (A.k[s] === 'd') q.p += .5 * bump(u, 0, .66); // nhón gót trước khi rời đất
        if (!air && B.k[s] === 'd') q.p += up > .01 ? -.14 * bump(u, .45, 1) : .22 * bump(u, .48, 1); // lên thì đặt trọn, xuống thì mũi chân trước
      }
      o[s] = q;
    }
    // Trung bình quanh thời điểm hiện tại: gia tốc của thân không còn bậc thang ở mỗi phách
    for (const k of [...BODY, 'live']) o[k] = 0;
    for (const [d, wt] of TAP3) { const q = body(get, u + d); for (const k in q) o[k] += q[k] * wt; }
    // Tay đi trễ hơn thân, bàn tay như được vai kéo theo
    let hR = [0, 0, 0], hL = [0, 0, 0]; for (const [d, wt] of TAP3) { const [r, l] = hands(get, u - .09 + d * .8); for (let i = 0; i < 3; i++) { hR[i] += r[i] * wt; hL[i] += l[i] * wt; } }
    { const arc = .02 * o.live * (1 - L(A.tuNhien ? 1 : 0, B.tuNhien ? 1 : 0, w)) * Math.sin(Math.PI * f); hR[0] += arc; hL[0] -= arc; }
    o.hR = hR; o.hL = hL;
    const late = body(get, u - .1); o.hsw = late.sw; o.htw = late.tw; o.hyaw = body(get, u + .12).yaw; // vai và đầu
    const live = o.live, w2 = 2 * Math.PI; o.bob = -Math.cos(w2 * (u - .14)) * live; o.hbob = -Math.cos(w2 * (u - .24)) * live; o.py += .013 * o.bob; o.lean -= .015 * o.bob;
    o.px += .034 * o.sw * Math.cos(o.yaw) * live; o.pz -= .034 * o.sw * Math.sin(o.yaw) * live;
    // Hông luôn thấp hơn tầm chân một chút: gối trụ chùng mềm, không bật thẳng
    let lim = 0; for (const [s, sx] of [['R', 1], ['L', -1]]) {
      const F = o[s], air = k => k === 'k' || k === 'c', fa = air(A.k[s]) ? 1 : 0, fb = air(B.k[s]) ? 1 : 0, free = Math.min(1, B.move === s ? Math.max(fa, ez(u / .75)) : fa) , off = B.move === s && !fb ? free * (1 - ez((u - .4) / .6)) : free;
      const hx = o.px + sx * HIPW * Math.cos(o.yaw), hz = o.pz - sx * HIPW * Math.sin(o.yaw), d = Math.hypot(hx - F.x, hz - F.z), top = F.y + .14 + off * .5 + (A.k[s] === 't' ? .06 * (1 - (B.move === s ? ez(u) : 0)) : 0) + (B.k[s] === 't' && B.move === s ? .06 * ez(u) : 0) + Math.sqrt(Math.max(.1, (.858 + .012 * (1 - o.live)) ** 2 - d * d)), e = Math.exp(-top * 60); lim += e; }
    lim = -Math.log(lim) / 60 + .006 + .006 * (1 - o.live); const over = o.py - lim; o.py = lim + (over - Math.sqrt(over * over + .0012 * o.live + .0002)) / 2;
    o.mus = B.mus; o.nobench = A.nobench && B.nobench || (B.nobench ? u > .2 : !!(A.nobench && u < .8));
    o.gap = L(A.gap ? 1 : 0, B.gap ? 1 : 0, w); o.bend = L(A.bend || 0, B.bend || 0, w);
    o.eA = { R: A.eR, L: A.eL }; o.eB = { R: B.eR, L: B.eL };
    o.kpA = A.kp; o.kpB = B.kp; o.gripA = A.grip; o.gripB = B.grip; o.gw = w;
    o.grip = w < .5 ? A.grip : B.grip; o.kp = w < .5 ? A.kp : B.kp;
    if (A.tay || B.tay) {
      o.tay = {};
      for (const s of ['R', 'L']) {
        const t0 = A.tay && A.tay[s] || TAY0, t1 = B.tay && B.tay[s] || TAY0, t = {};
        for (const k of TAYK) t[k] = L(t0[k] || 0, t1[k] || 0, w);
        o.tay[s] = t;
      }
    }
    return o;
  }
  const V = (x, y, z) => ({ x, y, z }), add = (a, b, k = 1) => V(a.x + b.x * k, a.y + b.y * k, a.z + b.z * k), sub = (a, b) => add(a, b, -1);
  const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z, len = a => Math.hypot(a.x, a.y, a.z) || 1e-6, nor = a => { const l = len(a); return V(a.x / l, a.y / l, a.z / l); };
  const mixV = (a, b, t) => add(a, sub(b, a), t);
  function ik(a, b, l1, l2, pole) {
    let d = sub(b, a), D = len(d); const n = nor(d); D = Math.min(D, (l1 + l2) * .999);
    const end = add(a, n, D), c = (l1 * l1 - l2 * l2 + D * D) / (2 * D), hh = Math.sqrt(Math.max(0, l1 * l1 - c * c));
    const p = nor(sub(pole, V(n.x * dot(pole, n), n.y * dot(pole, n), n.z * dot(pole, n))));
    return [add(add(a, n, c), p, hh), end];
  }
  function solve(s) {
    const sw = s.sw || 0, tw = s.tw || 0, bob = s.bob || 0, lv = s.live || 0, gp = s.gap === true ? 1 : (s.gap || 0), face = a => V(Math.sin(a), 0, Math.cos(a)), side = a => V(Math.cos(a), 0, -Math.sin(a));
    const fw = face(s.yaw), rt = side(s.yaw), pf = face(s.yaw + tw), pr = nor(add(side(s.yaw + tw), V(0, 1, 0), .075 * sw * lv)); // hông bên chân trụ nhô lên
    const hsw = s.hsw ?? sw, htw = s.htw ?? tw, hb = s.hbob ?? bob, hf = face(s.hyaw ?? s.yaw);
    const ct = s.yaw - htw * .9, cfw = face(ct), crt = nor(add(side(ct), V(0, 1, 0), -.05 * hsw * lv)); // vai nghiêng và xoay ngược hông
    const up = nor(add(V(fw.x * Math.sin(s.lean), Math.cos(s.lean), fw.z * Math.sin(s.lean)), rt, .035 * sw * lv + Math.tan(s.bend || 0))), pel = V(s.px, s.py, s.pz), chest = add(pel, up, .34), neck = add(pel, up, .53);
    const bd = s.bend || 0, vai = bd ? nor(add(V(crt.x * Math.cos(bd), 0, crt.z * Math.cos(bd)), V(0, 1, 0), -Math.sin(bd))) : crt;
    const cf0 = nor(add(cfw, V(0, -Math.sin(s.lean), 0))), cf1 = V(fw.x * Math.cos(s.lean), -Math.sin(s.lean), fw.z * Math.cos(s.lean));
    const cf = gp > 0 ? nor(mixV(cf0, cf1, gp)) : cf0;
    const out = { live: lv, pel, chest, neck, up, fw, rt, cf, pf, pu: nor(V(-pr.x * pr.y, 1, -pr.z * pr.y)), head: add(add(neck, up, .13), fw, .015 + .006 * hb), hf: nor(add(hf, V(0, -Math.sin(s.lean) * .25 + .045 * hb, 0))), hu: nor(add(V(0, 1, 0), rt, -.055 * hsw * lv)), leg: {}, arm: {} };
    for (const [k, sx] of [['R', 1], ['L', -1]]) {
      const F = s[k], ff = face(F.yaw), hip = add(pel, pr, sx * HIPW); let dir, fup, bend = 0;
      const ankle = p => { const cp = Math.cos(p), sn = Math.sin(p); dir = V(ff.x * cp, -sn, ff.z * cp); fup = V(ff.x * sn, cp, ff.z * sn); const flat = V(F.x, F.y + .08, F.z), toe = add(add(add(V(F.x, F.y + .035, F.z), ff, .12), dir, -.12), fup, .045), w = p <= 0 ? 0 : 1 - ez((F.y - .22) / .2); bend = Math.max(0, p) * w; return add(flat, sub(toe, flat), w); };
      let ank = ankle(F.p); const far = a => len(sub(a, hip)) > .862 + .007 * (1 - lv);
      if (far(ank) && F.p >= -.2 && F.y < .3) { let lo = Math.max(0, F.p), hi = 1.05; for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; far(ankle(m)) ? lo = m : hi = m; } ank = ankle(hi); } // chân sau tự nhón gót
      const defKp = add(add(pf, ff, 1.6), rt, sx * .06);
      const kp = s.gw != null
        ? mixV(s.kpA && s.kpA[k] ? V(...s.kpA[k]) : defKp, s.kpB && s.kpB[k] ? V(...s.kpB[k]) : defKp, s.gw)
        : (s.kp && s.kp[k] ? V(...s.kp[k]) : defKp);
      const [kn, an] = ik(hip, ank, TH, SH, kp);
      out.leg[k] = { hip, kn, an, dir, fup, toe: bend, miss: len(sub(an, ank)) };
      const h = s['h' + k], mid = add(chest, up, .12); let hand = add(add(add(mid, vai, h[0] + sx * (SHW - .158)), V(0, 1, 0), h[1]), cfw, h[2]);
      // giơ tay thì cả bả vai xoay lên: khớp vai nâng và khép vào, để vai không gãy nếp
      const v0 = add(mid, vai, sx * SHW), nang = ez((dot(nor(sub(hand, v0)), up) + .35) / 1.3), sh = add(add(v0, up, .042 * nang), vai, -sx * .02 * nang); hand = add(add(v0, sub(hand, v0), 1 + (DAITAY - 1) * lv), up, .038 * nang);
      const defEp = add(add(V(0, -.7 + .12 * nang, 0), crt, sx * (DAITAY > 1 ? .06 + .24 * nang : .28 + .06 * nang)), cfw, -.8 + .08 * nang);
      const ep = s.gw != null
        ? mixV(s.eA && s.eA[k] ? V(...s.eA[k]) : defEp, s.eB && s.eB[k] ? V(...s.eB[k]) : defEp, s.gw)
        : (s['e' + k] ? V(...s['e' + k]) : defEp);
      const [el, ha] = ik(sh, hand, UA, FA, ep);
      out.arm[k] = { sh, el, ha };
    }
    if (gp > 0) { // gập sâu: hông ngả theo, đầu thả xuống (pha trộn mượt)
      const hip = s.lean * .5, pu1 = V(fw.x * Math.sin(hip), Math.cos(hip), fw.z * Math.sin(hip)), head1 = add(neck, up, .13);
      out.pu = nor(mixV(out.pu, pu1, gp)); out.hu = nor(mixV(out.hu, up, gp)); out.hf = nor(mixV(out.hf, cf, gp)); out.head = mixV(out.head, head1, gp); }
    if (bd) out.hu = nor(add(V(0, 1, 0), rt, Math.tan(bd) * .8));
    const gripOf = (g, k) => {
      const w = g && g[k]; if (!w) return null;
      const l = out.leg[w.leg], sh = out.arm[k].sh, p = w.foot != null ? add(add(add(l.an, l.dir, w.foot), l.fup, w.up || 0), rt, w.side || 0) : w.t <= 1 ? add(l.hip, sub(l.kn, l.hip), w.t) : add(l.kn, sub(l.an, l.kn), w.t - 1);
      const [el, ha] = ik(sh, add(p, V(w.off[0], w.off[1], w.off[2])), UA, FA, add(add(V(0, -.7, 0), rt, (k === 'R' ? 1 : -1) * (w.out ?? .5)), fw, -.6));
      return { sh, el, ha, dir: w.dir && nor(w.dir === 'thigh' ? sub(l.kn, l.hip) : w.dir === 'foot' ? add(l.fup, rt, w.turn) : V(...w.dir)), roll: w.roll || 0 };
    };
    const curlOf = (g, k) => g ? (g.clasp ? .5 : g[k]?.curl || 0) : 0;
    if (s.gw == null || s.gripA === s.gripB) {
      const g = s.gripB !== undefined ? s.gripB : s.grip;
      for (const k of ['R', 'L']) { const a = gripOf(g, k); if (a) out.arm[k] = a; }
      out.grip = g && { R: curlOf(g, 'R'), L: curlOf(g, 'L') };
    } else {
      for (const k of ['R', 'L']) {
        const baseA = out.arm[k], a0 = gripOf(s.gripA, k) || baseA, a1 = gripOf(s.gripB, k) || baseA;
        if (a0 === baseA && a1 === baseA) continue;
        const sh = baseA.sh, haT = mixV(a0.ha, a1.ha, s.gw), poleT = mixV(sub(a0.el, sh), sub(a1.el, sh), s.gw);
        const [el, ha] = ik(sh, haT, UA, FA, poleT);
        const d0 = a0.dir || nor(sub(a0.ha, a0.el)), d1 = a1.dir || nor(sub(a1.ha, a1.el));
        const hasDir = a0.dir || a1.dir;
        out.arm[k] = { sh, el, ha, dir: hasDir ? nor(mixV(d0, d1, s.gw)) : undefined, roll: L(a0.roll || 0, a1.roll || 0, s.gw) };
      }
      if (s.gripA || s.gripB) out.grip = { R: L(curlOf(s.gripA, 'R'), curlOf(s.gripB, 'R'), s.gw), L: L(curlOf(s.gripA, 'L'), curlOf(s.gripB, 'L'), s.gw) };
    }
    out.tay = s.tay;
    return out;
  }
  return { compile, sample, solve, stretch, base, shoulder(v, ua = .27, fa = .25) { SHW = v; UA = ua; FA = fa; DAITAY = (ua + fa) / .52; }, tay(v) { TAY = v; }, armMus: id => [...new Set((ARM[ARMOF[id] || 'cuon'] || []).flatMap(a => Object.keys(a[1])))] };
})();

function makeStage() {
  if (!window.THREE) return null;
  const T = THREE, cv = document.createElement('canvas'); let R;
  try { R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); } catch (e) { return null; }
  const DPR = devicePixelRatio || 1; let q = 0; const RES = [2, 1.5, 1.2, 1]; R.setPixelRatio(Math.min(RES[0], DPR)); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.outputEncoding = T.sRGBEncoding;
  const sc = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, .1, 40), fcam = new T.PerspectiveCamera(22, 1, .05, 20);
  sc.add(new T.HemisphereLight(0xdfe6ff, 0x2a2420, .5));
  // Đèn rọi tập trung: một chùm từ trên xuống người tập, xung quanh tối dần
  const sun = new T.SpotLight(0xfff2da, 1.55, 9, .44, .65, 0); sun.position.set(-.9, 3.7, 1.5); sun.target.position.set(0, .55, 0); sc.add(sun.target); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { near: 1, far: 8 }); sun.shadow.bias = -.0008; sun.shadow.normalBias = .02; sc.add(sun);
  const fill = new T.DirectionalLight(0xffffff, .42); sc.add(fill, fill.target); // sáng theo góc nhìn để mặt không bị tối
  const rim = new T.DirectionalLight(0xffd98a, .8); rim.position.set(1.6, 2.2, -2.4); sc.add(rim); // viền sáng tách người khỏi phông đen
  const M = (c, r = .75) => new T.MeshStandardMaterial({ color: new T.Color(c).convertSRGBToLinear(), roughness: r });
  const skin = M(0xc98a63), top = M(0xffffff), leg = M(0x5b2482), hair = M(0x1d0c18, .5), red = M(0xe32b1c, .5), blue = M(0x1a57f0, .5), sole = M(0xffffff);
  let root = sc; const mesh = (g, m, p = root) => { const o = new T.Mesh(g, m); o.castShadow = true; o.receiveShadow = true; p.add(o); return o; };
  // Phòng tập: nền xi măng, tường tròn màu logo (mặt phía gần máy quay tự ẩn), logo treo quanh tường
  const lin = c => new T.Color(c).convertSRGBToLinear(), flat = (c, o) => new T.MeshBasicMaterial({ color: lin(c), ...o });
  const paint = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t; };
  // Nền xi măng: xám, loang nhẹ, rỗ hạt li ti, có khe co giãn thành ô lớn
  const cement = paint(1024, 1024, (x, w, h) => { let n = 7; const rnd = () => (n = n * 16807 % 2147483647) / 2147483647;
    x.fillStyle = '#76746f'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { const cx = rnd() * w, cy = rnd() * h, r = 30 + rnd() * 120, c = rnd() < .5 ? '55,54,50' : '150,148,142';
      for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { const g = x.createRadialGradient(cx + dx, cy + dy, 0, cx + dx, cy + dy, r); g.addColorStop(0, `rgba(${c},.16)`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.fillRect(cx + dx - r, cy + dy - r, 2 * r, 2 * r); } }
    for (let i = 0; i < 26000; i++) { x.fillStyle = rnd() < .6 ? `rgba(60,58,55,${.12 + rnd() * .3})` : `rgba(176,174,168,${.12 + rnd() * .3})`; const r = rnd() < .985 ? 1.2 : 2.6; x.fillRect(rnd() * w, rnd() * h, r, r); }
    x.fillStyle = 'rgba(70,68,64,.55)'; x.fillRect(0, 0, w, 3); x.fillRect(0, 0, 3, h); }); cement.repeat.set(3, 3);
  const R0 = 3.4, LR = .92, LZ = 1.4, floor = new T.Mesh(new T.CircleGeometry(R0, 64), new T.MeshStandardMaterial({ map: cement, color: lin(0x565656), roughness: .92 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; sc.add(floor);
  const room = new T.Group(); sc.add(room);
  // Phông đen
  const wall = new T.Mesh(new T.CylinderGeometry(R0, R0, 7, 72, 1, true), flat(0x030304, { side: T.BackSide })); wall.position.y = 3.5; room.add(wall);
  // Logo sơn thẳng lên nền xi măng: chịu đèn và bóng đổ như sàn, hạt xi măng lộ qua lớp sơn, sơn mòn lỗ chỗ
  const paintLogo = [];
  new T.TextureLoader().load('phong/logo.webp', t => { const N = 1024;
    const tex = paint(N, N, x => { let n = 11; const rnd = () => (n = n * 16807 % 2147483647) / 2147483647;
      x.save(); x.beginPath(); x.arc(N / 2, N / 2, N / 2 - 6, 0, 7); x.clip(); x.drawImage(t.image, 0, 0, N, N); x.restore();
      x.globalCompositeOperation = 'multiply'; x.globalAlpha = .55; x.drawImage(cement.image, 0, 0, N, N); x.fillStyle = '#e4e0d6'; x.globalAlpha = .1; x.fillRect(0, 0, N, N); // hạt xi măng ăn qua sơn
      x.globalCompositeOperation = 'destination-in'; x.globalAlpha = 1; { const c = document.createElement('canvas'); c.width = c.height = N; const y = c.getContext('2d'); y.fillStyle = 'rgba(0,0,0,.93)'; y.beginPath(); y.arc(N / 2, N / 2, N / 2 - 6, 0, 7); y.fill(); y.globalCompositeOperation = 'destination-out';
        for (let i = 0; i < 9000; i++) { y.globalAlpha = .25 + rnd() * .75; y.beginPath(); y.arc(rnd() * N, rnd() * N, rnd() < .985 ? .8 + rnd() * 2.2 : 4 + rnd() * 7, 0, 7); y.fill(); } // lỗ rỗ, chỗ sơn bong
        for (let i = 0; i < 90; i++) { const cx = rnd() * N, cy = rnd() * N, r = 30 + rnd() * 110, g = y.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, `rgba(0,0,0,${.15 + rnd() * .3})`); g.addColorStop(1, 'rgba(0,0,0,0)'); y.globalAlpha = 1; y.fillStyle = g; y.fillRect(cx - r, cy - r, 2 * r, 2 * r); } // mảng phai
        x.drawImage(c, 0, 0); } });
    tex.wrapS = tex.wrapT = T.ClampToEdgeWrapping; tex.anisotropy = 8;
    const m = new T.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, roughness: .95, color: lin(0xffffff) });
    // một hình sơn, luôn nằm sau lưng người tập theo góc nhìn và xuôi chữ với máy quay
    { const g = new T.Group(); g.position.z = -LZ; const p = new T.Mesh(new T.CircleGeometry(LR, 72), m); paintLogo.push(g); p.rotation.x = -Math.PI / 2; p.position.y = .004; p.receiveShadow = true; p.renderOrder = 1; g.add(p); room.add(g); } });
  // Vệt đèn trên sàn và chùm sáng mờ từ trên xuống
  const pool = new T.Mesh(new T.CircleGeometry(1.25, 48), new T.MeshBasicMaterial({ map: paint(256, 256, (x, w) => { const g = x.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(255,236,190,.34)'); g.addColorStop(.6, 'rgba(255,226,160,.15)'); g.addColorStop(1, 'rgba(255,220,150,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); }), transparent: true, depthWrite: false, blending: T.AdditiveBlending })); pool.rotation.x = -Math.PI / 2; pool.position.y = .002; sc.add(pool);
  const fade = paint(4, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,240,205,.16)'); g.addColorStop(1, 'rgba(255,240,205,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
  const beam = new T.Mesh(new T.CylinderGeometry(.16, .95, 3.4, 48, 1, true), new T.MeshBasicMaterial({ map: fade, transparent: true, depthWrite: false, side: T.BackSide, blending: T.AdditiveBlending })); beam.position.y = 1.7; sc.add(beam);
  // Bục
  const bench = new T.Group(); sc.add(bench);
  const rr = (w, d, r) => { const s = new T.Shape(), x = w / 2, y = d / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y); return s; };
  // Thân nhựa vát cạnh, thảm cao su đen ôm qua mép dài, hai chân kê hai đầu
  const ringPts = (hx, hz, r, n = 10) => { const p = []; for (const [sx, sz, a0] of [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]]) for (let i = 0; i <= n; i++) { const a = (a0 + 90 * i / n) * Math.PI / 180; p.push([sx * (hx - r) + r * Math.cos(a), sz * (hz - r) + r * Math.sin(a)]); } return p; };
  const loft = (rings, m) => {
    const P = [], I = [], n = 44; rings.forEach(([hx, hz, r, y]) => ringPts(hx, hz, r).forEach(p => P.push(p[0], y, p[1])));
    for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < n; i++) { const a = k * n + i, b = k * n + (i + 1) % n; I.push(a, a + n, b, b, a + n, b + n); }
    const c = P.length / 3, t = (rings.length - 1) * n; P.push(0, rings[rings.length - 1][3], 0); for (let i = 0; i < n; i++) I.push(t + i, c, t + (i + 1) % n);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return mesh(g, m, bench);
  };
  const green = M(0x35dc1e, .38), rubber = M(0x2b2b2e, .82), foot = M(0x17171a, .6);
  { // hạt nhám của mặt cao su
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#777'; x.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 1500; i++) { const v = Math.floor(70 + Math.random() * 150); x.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; x.beginPath(); x.arc(Math.random() * 128, Math.random() * 128, .8 + Math.random() * 1.6, 0, 7); x.fill(); }
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(9, 9); t.anisotropy = 4; rubber.bumpMap = t; rubber.bumpScale = .0016;
  }
  loft([[.535, .2, .05, .027], [.55, .213, .06, .031], [.552, .215, .06, .046], [.545, .209, .06, .052], [.512, .186, .055, .083], [.502, .177, .055, .0915], [.49, .167, .055, .0955], [.47, .15, .05, .0965]], green);
  {
    const s = new T.Shape(); s.moveTo(-.205, .05); s.lineTo(-.2115, .0515); s.lineTo(-.19, .0815); s.bezierCurveTo(-.181, .092, -.175, .0995, -.15, .1); s.lineTo(.15, .1); s.bezierCurveTo(.175, .0995, .181, .092, .19, .0815); s.lineTo(.2115, .0515); s.lineTo(.205, .05); s.lineTo(.15, .08); s.lineTo(-.15, .08); s.closePath();
    const o = mesh(new T.ExtrudeGeometry(s, { depth: .83, bevelEnabled: true, bevelSize: .0015, bevelThickness: .003, bevelSegments: 2, curveSegments: 12 }), rubber, bench); o.rotation.y = Math.PI / 2; o.position.x = -.415;
    for (const z of [-.142, .142]) { const l = mesh(new T.BoxGeometry(.826, .0012, .0022), foot, bench); l.position.set(0, .1012, z); }
  }
  for (const x of [-.385, .385]) for (const [y, k] of [[0, 1], [.0135, .985]]) { const o = loft([[.158 * k, .2 * k, .045, y], [.165 * k, .207 * k, .05, y + .003], [.165 * k, .207 * k, .05, y + .0095], [.158 * k, .2 * k, .045, y + .0125]], foot); o.position.x = x; }
  { const o = mesh(new T.BoxGeometry(.5, .004, .34), foot, bench); o.position.y = .028; }
  // Ô dán băng keo trên sàn cho mức sàn
  const tape = new T.Group(); sc.add(tape); const tm = new T.MeshBasicMaterial({ color: new T.Color(0x1b4f9c).convertSRGBToLinear() });
  for (const [w, d, x, z] of [[1.08, .03, 0, .2], [1.08, .03, 0, -.2], [.03, .43, -.54, 0], [.03, .43, .54, 0]]) { const o = new T.Mesh(new T.BoxGeometry(w, .004, d), tm); o.position.set(x, .002, z); tape.add(o); }
  // Cơ thể vẽ sẵn, dùng khi nhân vật chưa tải xong
  root = new T.Group(); sc.add(root); let man = null, want = '';
  const cap = (r, l, m) => mesh(new T.CapsuleGeometry(r, l, 6, 16), m), taper = (a, b, l, m) => { const p = []; for (let i = 0; i <= 6; i++) { const t = -Math.PI / 2 + i / 6 * Math.PI / 2; p.push(new T.Vector2(Math.max(0, b * Math.cos(t)), -l / 2 + b * Math.sin(t))); } for (let i = 0; i <= 6; i++) { const t = i / 6 * Math.PI / 2; p.push(new T.Vector2(Math.max(0, a * Math.cos(t)), l / 2 + a * Math.sin(t))); } return mesh(new T.LatheGeometry(p, 16), m); };
  const lathe = (pts, m, dz) => { const c = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0], p[1], 0))).getPoints(40).map(p => new T.Vector2(Math.max(0, p.x), p.y)); const o = mesh(new T.LatheGeometry(c, 36), m); o.scale.z = dz; return o; };
  const lip = M(0xb8433f, .6), dark = M(0x1d0c18, .3);
  const B = { hipM: lathe([[0, -.13], [.075, -.125], [.142, -.07], [.158, -.01], [.143, .055], [.112, .115], [.1, .15], [0, .152]], leg, .8), torso: lathe([[.137, -.2], [.131, -.165], [.129, -.1], [.146, 0], [.156, .07], [.15, .13], [.118, .172], [.062, .192], [0, .196]], top, .76), neck: cap(.04, .1, skin), head: new T.Group(), R: {}, L: {}, tail: [] };
  root.add(B.head); { const g = B.head, sk = mesh(new T.SphereGeometry(1, 30, 24), skin, g); sk.scale.set(.084, .108, .096); const jaw = mesh(new T.SphereGeometry(1, 24, 18), skin, g); jaw.scale.set(.06, .06, .066); jaw.position.set(0, -.062, -.026);
    const hr = mesh(new T.SphereGeometry(1, 32, 24, 0, Math.PI * 2, 0, Math.PI * .56), hair, g); hr.scale.set(.094, .116, .107); hr.position.set(0, .008, .01); hr.rotation.x = .5; hr.receiveShadow = false;
    for (const x of [-1, 1]) { const ear = mesh(new T.SphereGeometry(1, 12, 10), skin, g); ear.scale.set(.012, .022, .016); ear.position.set(x * .083, -.012, .008); const eye = mesh(new T.SphereGeometry(1, 14, 12), dark, g); eye.scale.set(.0095, .0135, .006); eye.position.set(x * .031, -.004, -.0905); const br = mesh(new T.CapsuleGeometry(.0028, .018, 4, 8), hair, g); br.position.set(x * .032, .021, -.0925); br.rotation.z = Math.PI / 2 - x * .15; const ck = mesh(new T.SphereGeometry(1, 12, 10), M(0xe08a6a), g); ck.scale.set(.012, .008, .004); ck.position.set(x * .043, -.034, -.079); for (const o of [eye, br, ck]) o.castShadow = false; }
    const nose = mesh(new T.SphereGeometry(.0095, 12, 10), skin, g); nose.position.set(0, -.022, -.096); const mo = mesh(new T.TorusGeometry(.02, .0036, 8, 18, Math.PI * .8), lip, g); mo.position.set(0, -.04, -.0905); mo.rotation.z = Math.PI * 1.1; mo.castShadow = false;
    const tie = mesh(new T.TorusGeometry(.022, .009, 10, 18), red, g); tie.position.set(0, .062, .105); tie.rotation.x = -.6; }
  // Tóc đuôi ngựa: chuỗi điểm có quán tính
  let TLEN = .058; const TN = 5, N3 = (TN + 1) * 3, tp = new Float64Array(N3), to = new Float64Array(N3), from = [0, 0, 0], a3 = new T.Vector3(), a4 = new T.Vector3(), b3 = new T.Vector3(); let tt = -1e9;
  for (let i = 0; i < TN; i++) B.tail.push(taper(.034 - i * .0052, .03 - i * .0052, TLEN, hair));
  function tail(root, back, neck) {
    const now = api.clock(), el = now - tt, dt = Math.min(.05, el / 1000), reset = el > 300; tt = now; const r = [root.x, root.y, root.z], bk = [back.x, back.y, back.z], nk = [neck.x, neck.y, neck.z];
    if (reset) for (let i = 0; i <= TN; i++) for (let c = 0; c < 3; c++) tp[i * 3 + c] = to[i * 3 + c] = r[c] + bk[c] * .03 * Math.min(i, 2) - (c === 1 ? TLEN * i * .9 : 0);
    const steps = reset ? 1 : Math.max(1, Math.round(dt / .0085)), h = dt / steps, damp = Math.exp(-3.6 * h); for (let c = 0; c < 3; c++) from[c] = tp[c];
    for (let n = 1; n <= steps; n++) {
      for (let c = 0; c < 3; c++) tp[c] = from[c] + (r[c] - from[c]) * n / steps;
      for (let i = 3; i < N3; i++) { const v = (tp[i] - to[i]) * damp; to[i] = tp[i]; tp[i] += v + (i % 3 === 1 ? -9 * h * h : 0) + (i < 6 ? bk[i % 3] * 13 * h * h : 0); }
      for (let k = 0; k < 4; k++) for (let i = 1; i <= TN; i++) {
        const p = i * 3, dx = tp[p] - tp[p - 3], dy = tp[p + 1] - tp[p - 2], dz = tp[p + 2] - tp[p - 1], l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-5, e = (l - TLEN) / l, m = i === 1 ? 1 : .5;
        tp[p] -= dx * e * m; tp[p + 1] -= dy * e * m; tp[p + 2] -= dz * e * m; if (i > 1) { tp[p - 3] += dx * e * .5; tp[p - 2] += dy * e * .5; tp[p - 1] += dz * e * .5; }
        const b = (tp[p] - nk[0]) * bk[0] + (tp[p + 1] - nk[1]) * bk[1] + (tp[p + 2] - nk[2]) * bk[2], need = .075 + .012 * i; if (b < need) for (let c = 0; c < 3; c++) tp[p + c] += bk[c] * (need - b);
      }
    }
    B.tail.forEach((g, i) => { a3.fromArray(tp, i * 3); b3.fromArray(tp, i * 3 + 3); g.position.copy(a3).add(b3).multiplyScalar(.5); g.quaternion.setFromUnitVectors(Y, a3.sub(b3).normalize()); });
  }
  // Lớp cơ: các bụng cơ nổi nhẹ trên da, đậm dần khi cơ làm việc
  const mus = {}, lvl = {}, hot = new T.Color(0xd4231c).convertSRGBToLinear(); let musOn = true, mt = 0; for (const k of ['biR', 'biL', 'triR', 'triL']) mus[k] = [];
  const belly = (key, base, sx, sy, sz, p, pos) => { const m = base.clone(); m.userData = { c: base.color.clone() }; const o = mesh(new T.SphereGeometry(1, 22, 16), m, p || root); o.scale.set(sx, sy, sz); if (pos) o.position.set(...pos); o.castShadow = false; (mus[key] ||= []).push(o); return o; };
  const LM = { R: {}, L: {} };
  for (const [k, x] of [['R', 1], ['L', -1]]) {
    LM[k].quad = belly('quad' + k, leg, .08, .185, .076); LM[k].ham = belly('ham' + k, leg, .076, .175, .073); LM[k].calf = belly('calf' + k, leg, .058, .112, .06);
    belly('glute' + k, leg, .078, .082, .08, B.hipM, [x * .07, -.045, .076]); belly('abd' + k, leg, .056, .068, .08, B.hipM, [x * .136, .005, .012]); belly('hip' + k, leg, .05, .066, .06, B.hipM, [x * .082, -.045, -.1]);
    LM[k].sho = belly('sho' + k, top, .059, .072, .059); belly('chest', top, .06, .045, .05, B.torso, [x * .062, .055, -.108]);
  }
  belly('core', top, .074, .085, .04, B.torso, [0, -.09, -.1]); belly('core', top, .05, .1, .036, B.torso, [0, -.08, .108]);
  function flex(want) {
    const now = api.clock(), k = 1 - Math.exp(-Math.min(.1, (now - mt) / 1000) * 11); mt = now;
    for (const key in mus) { const l = lvl[key] = (lvl[key] || 0) + ((musOn && want && want[key] || 0) - (lvl[key] || 0)) * k; for (const o of mus[key]) { o.visible = l > .03; const m = o.material; m.color.copy(m.userData.c).lerp(hot, Math.min(1, l * 1.25)); m.emissive.copy(hot).multiplyScalar(l * .22); } }
  }
  const limb = (o, a, b, t, f, off) => { const A = v(a), Bb = v(b), ax = A.clone().sub(Bb).normalize(), F = v(f); F.addScaledVector(ax, -F.dot(ax)).normalize(); const r = new T.Vector3().crossVectors(F, ax); tmp.makeBasis(r, ax, F.clone().negate()); o.quaternion.setFromRotationMatrix(tmp); o.position.lerpVectors(A, Bb, t).addScaledVector(F, off); };
  // Vòng sáng dưới chân lúc chạm phách
  const ring = {}; for (const [k, c] of [['R', 0xe32b1c], ['L', 0x1a57f0]]) { const o = ring[k] = new T.Mesh(new T.RingGeometry(.86, 1, 40), new T.MeshBasicMaterial({ color: new T.Color(c).convertSRGBToLinear(), transparent: true, depthWrite: false })); o.rotation.x = -Math.PI / 2; o.visible = false; sc.add(o); }
  for (const [k, c] of [['R', red], ['L', blue]]) {
    const b = B[k]; b.th = taper(.086, .054, .44, leg); b.sh = taper(.055, .036, .43, leg); b.calf = mesh(new T.SphereGeometry(1, 18, 14), leg); b.calf.scale.set(.05, .11, .052); b.ua = taper(.042, .033, .27, skin); b.fa = taper(.033, .024, .25, skin); b.del = taper(.052, .047, .09, top); b.hand = mesh(new T.SphereGeometry(1, 16, 12), skin); b.hand.scale.set(.024, .048, .034); b.band = mesh(new T.CylinderGeometry(.034, .032, .05, 14), c); b.sock = mesh(new T.CylinderGeometry(.054, .046, .1, 16), c);
    const s = b.shoe = new T.Group(); root.add(s);
    const so = mesh(new T.ExtrudeGeometry(rr(.098, .275, .045), { depth: .018, bevelEnabled: false }), sole, s); so.rotation.x = -Math.PI / 2; so.position.set(0, -.08, -.055);
    const up = mesh(new T.SphereGeometry(1, 20, 14), c, s); up.scale.set(.05, .05, .125); up.position.set(0, -.045, -.06); const an = mesh(new T.CylinderGeometry(.045, .05, .07, 16), c, s); an.position.set(0, -.012, .012);
    b.a = an;
  }
  const v = p => new T.Vector3(p.x, p.y, -p.z), Y = new T.Vector3(0, 1, 0), tmp = new T.Matrix4();
  const link = (o, a, b) => { a = v(a); b = v(b); o.position.copy(a).add(b).multiplyScalar(.5); o.quaternion.setFromUnitVectors(Y, a.sub(b).normalize()); };
  const at = (o, a, b, t) => { link(o, a, b); o.position.lerpVectors(v(a), v(b), t); };
  const basis = (o, p, f, u) => { const F = v(f).normalize(), U = v(u).normalize(), Rr = new T.Vector3().crossVectors(F, U).normalize(); U.crossVectors(Rr, F); tmp.makeBasis(Rr, U, F.negate()); o.quaternion.setFromRotationMatrix(tmp); o.position.copy(v(p)); };
  const P = (a, b, k) => ({ x: a.x + b.x * k, y: a.y + b.y * k, z: a.z + b.z * k });
  let seen = null; const size = { w: 0, h: 0 }, ro = new ResizeObserver(e => { const c = e[e.length - 1].contentRect; size.w = c.width; size.h = c.height; });
  const men = {}, loading = {};
  let ft = 0, hd = 0, az = .5, azT = .5, w = 0, hgt = 0, level = 0;
  const api = {
    el: cv, clock: () => performance.now(), get az() { return azT; }, view(a) { azT = a; }, muscles(v) { musOn = v; }, level_of: k => Math.max(lvl[k] || 0, lvl[k + 'R'] || 0, lvl[k + 'L'] || 0), turn: 0, slower() { if (q >= RES.length - 1) return; q++; R.setPixelRatio(Math.min(RES[q], DPR)); if (q === 1) { sun.shadow.mapSize.set(512, 512); sun.shadow.map && sun.shadow.map.dispose(); sun.shadow.map = null; } w = 0; }, get quality() { return q; }, info: () => R.info.render.calls, spin(d) { azT += d; az = azT; },
    // Đổi huấn luyện viên: 'nu' hoặc 'nam'. Tải lần đầu, giữ lại cho lần sau.
    coach(k) {
      want = k; const show = () => { if (want !== k) return; for (const x in men) men[x].hide(x !== k); man = men[k]; root.visible = false; Pose.shoulder(man.D.shw, man.D.ua, man.D.fa); tt = -1e9; };
      const fail = () => { loading[k] = false; if (!man) root.visible = true; };
      if (loading[k] === 'xong') return show(); if (loading[k]) return; loading[k] = true; if (!man) root.visible = false;
      const s = document.createElement('script'); s.src = 'nhan-vat/' + k + '.js'; s.onerror = () => { s.remove(); fail(); };
      s.onload = () => { try { men[k] = makeCoach(T, sc, NHANVAT[k], () => { loading[k] = 'xong'; show(); }); } catch (e) { fail(); } }; document.head.append(s);
    },
    foot: 0, head: 0, mood: .35, talking: false, faceTo: null,
    get coachReady() { return !!man; }, get who() { return man ? man.D.ten : ''; }, cam: null,
    level(l) { level = l; bench.visible = l > 0; tape.visible = l === 0; },
    draw(pose, land) {
      const q = Pose.solve(pose); flex(pose.mus); bench.visible = level > 0 && !pose.nobench; tape.visible = level === 0 && !pose.nobench;
      basis(B.hipM, q.pel, q.pf, q.pu); basis(B.torso, q.chest, q.cf, q.up); link(B.neck, P(q.neck, q.up, .06), P(q.neck, q.up, -.06));
      basis(B.head, q.head, q.hf, q.hu); if (man) { const t = man.D.tail, bk = v(q.hf).negate().setY(0).normalize(); if (t && man.hp) { TLEN = t.len; tail(a4.fromArray(t.root).applyQuaternion(man.hq).add(man.hp), bk, v(q.neck)); } man.face(api.mood, api.talking, api.clock() / 1000); man.draw(q, t && man.hp ? tp : null, lvl, api.clock() / 1000); }
      else { TLEN = .058; B.head.updateMatrixWorld(); tail(B.head.localToWorld(new T.Vector3(0, .06, .112)), v(q.hf).negate().setY(0).normalize(), v(q.neck)); }
      if (!man)
      for (const k of ['R', 'L']) { const l = q.leg[k], a = q.arm[k], b = B[k];
        link(b.th, l.hip, l.kn); link(b.sh, l.kn, l.an); at(b.sock, l.kn, l.an, .8); basis(b.shoe, l.an, l.dir, l.fup);
        link(b.ua, a.sh, a.el); link(b.fa, a.el, a.ha); at(b.del, a.sh, a.el, .13); at(b.calf, l.kn, l.an, .3); b.calf.position.addScaledVector(v(l.dir), -.014); link(b.hand, a.el, a.ha);
        const m = LM[k]; limb(m.quad, l.hip, l.kn, .47, q.pf, .019); limb(m.ham, l.hip, l.kn, .5, q.pf, -.02); limb(m.calf, l.kn, l.an, .3, l.dir, -.017); at(m.sho, a.sh, a.el, .1); at(b.band, a.el, a.ha, .86); const d = P(a.ha, { x: a.ha.x - a.el.x, y: a.ha.y - a.el.y, z: a.ha.z - a.el.z }, .12); b.hand.position.copy(v(d)); }
      for (const k of ['R', 'L']) { const u = land && land.k === k ? land.u / .55 : 2, o = ring[k]; o.visible = u < 1; if (o.visible) { o.position.set(land.x, land.y + (level && land.y > .01 ? .012 : .006), -land.z); o.scale.setScalar(.1 + .16 * u); o.material.opacity = .85 * (1 - u) ** 1.5; } }
      const par = cv.parentElement; if (!par) return;
      if (par !== seen) { seen = par; ro.disconnect(); ro.observe(par); size.w = par.clientWidth; size.h = par.clientHeight; } const cw = size.w, ch = size.h; if (!cw || !ch) return;
      if (cw !== w || ch !== hgt || api.foot !== ft || api.head !== hd) { w = cw; hgt = ch; ft = api.foot; hd = api.head; R.setSize(w, h2(), false); const fh = Math.max(80, h2() - ft - hd); cam.aspect = w / fh; cam.setViewOffset(w, fh, 0, -hd, w, h2()); } // chừa dải dưới cho nút, bục và chân luôn nằm trên dải đó
      if (api.turn) azT += api.turn; az += (azT - az) * .12;
      const need = Math.max(2.02, 1.5 / cam.aspect), D = need / 2 / Math.tan(cam.fov * Math.PI / 360) + .3, el = .3;
      cam.position.set(-Math.sin(az) * Math.cos(el) * D, .8 + Math.sin(el) * D, Math.cos(az) * Math.cos(el) * D + .1); cam.lookAt(0, .8, .1); if (api.cam) { cam.position.fromArray(api.cam); cam.lookAt(...api.cam.slice(3)); } fill.position.copy(cam.position); fill.target.position.set(0, .8, 0);
      for (const g of paintLogo) { g.position.set(Math.sin(az) * LZ, 0, .1 - Math.cos(az) * LZ); g.rotation.y = -az; }
      // Ô cận mặt: vẽ trước vào góc khung, chép sang khung tròn, rồi vẽ cảnh chính đè lên
      const fc = api.faceTo;
      if (fc && man && man.hp) { const n = Math.min(cw, ch, 160), px = Math.round(n * R.getPixelRatio()); if (fc.width !== px) fc.width = fc.height = px;
        const eye = a4.set(0, .0, -.01).applyQuaternion(man.hq).add(man.hp), dir = new T.Vector3(0, 0, -1).applyQuaternion(man.hq).setY(0).normalize(); fcam.position.copy(eye).addScaledVector(dir, .82).x += .12; fcam.position.y += .02; fcam.lookAt(eye.x, eye.y - .015, eye.z);
        R.setViewport(0, 0, n, n); R.setScissor(0, 0, n, n); R.setScissorTest(true); bench.visible = tape.visible = false; R.render(sc, fcam); fc.getContext('2d').clearRect(0, 0, px, px); fc.getContext('2d').drawImage(R.domElement, 0, R.domElement.height - px, px, px, 0, 0, px, px); R.setScissorTest(false); R.setViewport(0, 0, cw, ch); api.level(level); }
      R.render(sc, cam);
    }
  };
  function h2() { return hgt; }
  api.level(0); return api;
}
