// Huấn luyện viên ảo: lưới người có xương, đi theo đúng các khớp mà Pose.solve tính ra.
// Hình người gốc: MakeHuman, giấy phép CC0. Nhân vật hư cấu, không dựng theo người thật nào.
function makeCoach(T, parent, D, onReady) {
  const V3 = T.Vector3, raw = Uint8Array.from(atob(D.data), c => c.charCodeAt(0)).buffer; D.data = null;
  const TY = { i2: Int16Array, u2: Uint16Array, i1: Int8Array, u1: Uint8Array }, ID = {}; D.bones.forEach((n, i) => ID[n] = i);
  const N = D.N.map(p => new V3(...p)), n = D.bones.length, bones = D.bones.map(() => { const b = new T.Bone(); b.matrixAutoUpdate = false; return b; });
  const tl = new T.TextureLoader(new T.LoadingManager(onReady)), tx = {}, tex = (k, srgb = true) => tx[k] ||= (() => { const t = tl.load('nhan-vat/' + k + '.webp'); if (srgb) t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; })();
  const HANDS = [];
  // xòe và chỉ ngón: dời đỉnh bàn tay rồi tính lại pháp tuyến (để viền nét và bóng đúng)
  function banTay(g, xoe, chi, side) {
    const P = g.attributes.position, N = g.attributes.normal, ix = g.index.array, p0 = P.array.slice(), n0 = N.array.slice(), k = .2 / 32767, ids = [], on = new Uint8Array(P.count);
    for (let i = 0; i < P.count; i++) if (xoe[i * 3] || xoe[i * 3 + 1] || xoe[i * 3 + 2] || chi[i * 3] || chi[i * 3 + 1] || chi[i * 3 + 2]) { ids.push(i); on[i] = 1; }
    const key = i => Math.round(p0[i * 3] * 4000) + ',' + Math.round(p0[i * 3 + 1] * 4000) + ',' + Math.round(p0[i * 3 + 2] * 4000), W = new Map(), w = new Int32Array(P.count).fill(-1), tris = [];
    for (let t = 0; t < ix.length; t += 3) if (on[ix[t]] || on[ix[t + 1]] || on[ix[t + 2]]) tris.push(ix[t], ix[t + 1], ix[t + 2]);
    for (const i of tris.concat(ids)) if (w[i] < 0) { const q = key(i); if (!W.has(q)) W.set(q, W.size); w[i] = W.get(q); }
    const normals = () => { const s = new Float32Array(W.size * 3), a = P.array; for (let t = 0; t < tris.length; t += 3) { const A = tris[t] * 3, B = tris[t + 1] * 3, C = tris[t + 2] * 3, ux = a[B] - a[A], uy = a[B + 1] - a[A + 1], uz = a[B + 2] - a[A + 2], vx = a[C] - a[A], vy = a[C + 1] - a[A + 1], vz = a[C + 2] - a[A + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; for (let e = 0; e < 3; e++) { const j = w[tris[t + e]] * 3; s[j] += nx; s[j + 1] += ny; s[j + 2] += nz; } }
      for (let j = 0; j < s.length; j += 3) { const l = Math.hypot(s[j], s[j + 1], s[j + 2]) || 1; s[j] /= l; s[j + 1] /= l; s[j + 2] /= l; } return s; };
    const base = normals(); let last = '0,0,0,0';
    return tay => {
      const R = tay && tay.R, L = tay && tay.L, v = [R ? R.xoe : 0, R ? R.chi : 0, L ? L.xoe : 0, L ? L.chi : 0], now = v.map(x => x.toFixed(3) * 1).join(); if (now === last) return; last = now;
      for (const i of ids) { const o = side[i * 2 + 1] > 127 ? 0 : 2; for (let c = 0; c < 3; c++) { const j = i * 3 + c; P.array[j] = p0[j] + k * (xoe[j] * v[o] + chi[j] * v[o + 1]); } }
      const s = normals(); for (const i of ids) { const j = i * 3, q = w[i] * 3; let x = n0[j] + s[q] - base[q], y = n0[j + 1] + s[q + 1] - base[q + 1], z = n0[j + 2] + s[q + 2] - base[q + 2]; const l = Math.hypot(x, y, z) || 1; N.array[j] = x / l; N.array[j + 1] = y / l; N.array[j + 2] = z / l; }
      P.needsUpdate = N.needsUpdate = true;
    };
  }
  const U = { lR3: { value: new T.Vector2() }, lL3: { value: new T.Vector2() }, lR1: { value: new T.Vector4() }, lL1: { value: new T.Vector4() }, lR2: { value: new T.Vector4() }, lL2: { value: new T.Vector4() }, core: { value: 0 }, blink: { value: 0 }, smile: { value: 0 }, talk: { value: 0 }, gripR: { value: 0 }, gripL: { value: 0 }, hot: { value: new T.Color(0xd4231c).convertSRGBToLinear() } };
  const ramp = new T.DataTexture(new Uint8Array([88,88,88,255, 125,125,125,255, 178,178,178,255, 222,222,222,255]), 4, 1); ramp.minFilter = ramp.magFilter = T.NearestFilter; ramp.needsUpdate = true;
  // D.mem: chuyển sáng tối mượt thay cho mảng màu phẳng
  const dem = new T.DataTexture(new Uint8Array(Array.from({ length: 256 }, (_, i) => { const x = Math.min(1, Math.max(0, (Math.floor(i / 4) / 63 - .36) / .56)), y = x * x * (3 - 2 * x); return i % 4 === 3 ? 255 : Math.round(34 + 214 * y); })), 64, 1); dem.minFilter = dem.magFilter = T.LinearFilter; dem.needsUpdate = true;
  if (D.mem) U.lac = { value: new T.Vector3() };
  const LAC = D.toc ? `#include <begin_vertex>\n{float w=1.-smoothstep(${D.toc[1].toFixed(4)},${D.toc[0].toFixed(4)},position.y);transformed+=lac*w*w;}` : '';
  const group = new T.Group(); group.visible = false; parent.add(group); // hiện khi ảnh đã tải đủ
  const sk = new T.Skeleton(bones, N.map(p => new T.Matrix4())); // ma trận xương đã gồm cả phép đưa về gốc
  for (const p of D.parts) {
    const g = new T.BufferGeometry(), a = k => { const [ty, w, o] = p.at[k]; return new TY[ty](raw, o, (k === 'i' ? p.nt : k === 'o' ? p.nto : p.nv) * w); };
    const f = (k, s) => { const x = a(k), y = new Float32Array(x.length); for (let i = 0; i < x.length; i++) y[i] = x[i] * s; return new T.BufferAttribute(y, 3); };
    g.setAttribute('position', f('p', 1.3 / 32767)); g.setAttribute('normal', f('n', 1 / 127)); g.setAttribute('uv', new T.BufferAttribute(a('u'), 2, true)); g.setAttribute('skinIndex', new T.BufferAttribute(a('j'), 4)); g.setAttribute('skinWeight', new T.BufferAttribute(a('w'), 4, true));
    if (p.mus) { g.setAttribute('mA', new T.BufferAttribute(a('a'), 4, true)); g.setAttribute('mB', new T.BufferAttribute(a('b'), 4, true)); g.setAttribute('mC', new T.BufferAttribute(a('c'), 2, true)); g.setAttribute('mD', new T.BufferAttribute(a('bp'), 2, true)); }
    if (p.at.d) { g.setAttribute('shut', f('d', .05 / 32767)); if (p.at.e) { g.setAttribute('cuoi', f('e', .05 / 32767)); g.setAttribute('noi', f('f', .05 / 32767)); g.setAttribute('nam', f('g', .05 / 32767)); } } const du = new T.BufferAttribute(a('i'), 1), duoiAo = p.at.o && new T.BufferAttribute(a('o'), 1); g.setIndex(du); // duoiAo: bỏ phần da nằm dưới áo ba lỗ
    if (p.at.h) HANDS.push(banTay(g, a('h'), a('k'), a('c')));
    const m = new T.MeshStandardMaterial({ map: tex(p.t), roughness: p.r, side: p.ds ? T.DoubleSide : T.FrontSide }); if (p.b) m.normalMap = tex(p.b, false);
    const skin = p.n === 'da'; if (skin) { m.color.setRGB(.86, .77, .73); m.roughness = .5; }
    if (p.al === 1) { m.alphaTest = .42; m.alphaToCoverage = true; } if (p.al === 2) { m.transparent = true; m.depthWrite = false; }
    const gp = p.mus ? { value: tex(D.ten + '-gp-' + p.n, false) } : null;
    if (p.mus || p.at.d) m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U); if (gp) s.uniforms.gp = gp;
      if (skin) s.fragmentShader = s.fragmentShader.replace('#include <output_fragment>', 'float vien=pow(1.-saturate(dot(geometry.normal,geometry.viewDir)),2.);outgoingLight+=diffuseColor.rgb*vec3(.11,.035,.022)*(.45+vien);\n#include <output_fragment>');
      s.vertexShader = (p.mus ? 'attribute vec4 mA;attribute vec4 mB;attribute vec2 mC;attribute vec2 mD;uniform vec4 lR1,lL1,lR2,lL2;uniform vec2 lR3,lL3;uniform float core;varying float vMus;' : '') + (p.at.d ? 'attribute vec3 shut;uniform float blink;' : '') + (p.at.e ? 'attribute vec3 cuoi,noi,nam;uniform float smile,talk,gripR,gripL;' : '') + '\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (p.at.d ? 'transformed+=shut*blink;' : '') + (p.at.e ? 'transformed+=cuoi*smile+noi*talk+nam*mix(gripL,gripR,mC.y);' : '') + (p.mus ? 'vMus=min(1.,mix(dot(mA,lL1)+dot(mB,lL2)+dot(mD,lL3),dot(mA,lR1)+dot(mB,lR2)+dot(mD,lR3),mC.y)+mC.x*core);' : ''));
      if (p.mus) s.fragmentShader = 'varying float vMus;uniform vec3 hot;uniform sampler2D gp;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nfloat mu=smoothstep(.14,.56,vMus);vec4 gpt=texture2D(gp,vUv);vec3 gpc=pow(gpt.rgb,vec3(2.2));mu*=gpt.a;diffuseColor.rgb=mix(diffuseColor.rgb,gpc,mu*.97);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gpc*mu*.09;');
    };
    m.customProgramCacheKey = () => 'nv' + (skin ? 'd' : '') + (p.mus || 0) + (p.at.d ? 1 : 0) + (p.at.e ? 1 : 0);
    const o = new T.SkinnedMesh(g, m); o.bind(sk, new T.Matrix4()); o.frustumCulled = false; o.castShadow = p.al !== 2 && p.n !== 'mat'; o.receiveShadow = p.n !== 'mi' && p.n !== 'mat'; if (p.al === 2) o.renderOrder = 2; group.add(o);
    // kiểu hoạt hình: vật liệu màu phẳng và viền đen (mặt sau nở ra theo pháp tuyến), vẫn là 3D nên xoay được
    const tm = new T.MeshToonMaterial({ map: m.map, gradientMap: D.mem ? dem : ramp, side: m.side, alphaTest: m.alphaTest, alphaToCoverage: m.alphaToCoverage, transparent: m.transparent, depthWrite: m.depthWrite });
    if (m.normalMap) { tm.normalMap = m.normalMap; tm.normalScale.set(1.8, 1.8); } if (skin) D.mem ? tm.color.setRGB(.74, .67, .645) : tm.color.setRGB(.84, .72, .65); if (D.mem && m.normalMap) tm.normalScale.set(1.5, 1.5);
    tm.onBeforeCompile = m.onBeforeCompile; tm.customProgramCacheKey = () => 'toon' + m.customProgramCacheKey();
    if (D.mem && p.al !== 2) { // da bóng nhẹ, tóc có dải sáng dọc lọn, viền sáng tách khỏi phông đen
      const loai = skin ? 'da' : p.n === 'toc' ? 'toc' : p.n === 'mat' ? 'mat' : 'vai', BONG = {
        da: 'float g1=pow(nh,26.)*.085+pow(nh,110.)*.10;outgoingLight+=vec3(1.,.93,.86)*g1*(1.-mu*.6);outgoingLight+=diffuseColor.rgb*vec3(.42,.16,.10)*pow(1.-nv,2.2)*.55;outgoingLight+=vec3(.75,.85,1.)*pow(1.-nv,4.)*.16;',
        vai: 'outgoingLight+=vec3(.8,.88,1.)*pow(1.-nv,3.)*.10;',
        mat: 'outgoingLight+=vec3(1.)*pow(nh,220.)*.9;',
        toc: 'vec3 tt=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);tt=normalize(tt-nn*dot(tt,nn));float th=dot(tt,hh);float s1=pow(max(0.,1.-pow(th+.10,2.)),70.),s2=pow(max(0.,1.-pow(th-.12,2.)),26.);outgoingLight+=(vec3(.95,.80,.70)*s1*.16+diffuseColor.rgb*s2*1.5)*smoothstep(-.1,.5,dot(nn,ld));outgoingLight+=vec3(.85,.8,.8)*pow(1.-nv,3.)*.10;' }[loai];
      tm.onBeforeCompile = s => { if (p.mus || p.at.d) m.onBeforeCompile(s);
        if (skin) s.fragmentShader = s.fragmentShader.replace(/float vien=pow[^\n]*\n/, '');
        s.fragmentShader = s.fragmentShader.replace('#include <output_fragment>', '{vec3 nn=geometry.normal,ld=normalize(vec3(-.35,.75,.55)),hh=normalize(geometry.viewDir+ld);float nv=saturate(dot(nn,geometry.viewDir)),nh=saturate(dot(nn,hh));' + (p.mus ? '' : 'float mu=0.;') + BONG + '}\n#include <output_fragment>');
        if (p.n === 'toc') { s.uniforms.lac = U.lac; s.vertexShader = 'uniform vec3 lac;\n' + s.vertexShader.replace('#include <begin_vertex>', LAC); } };
      tm.customProgramCacheKey = () => 'mem' + loai + m.customProgramCacheKey();
    }
    let line = null;
    if (['da', 'ao', 'quan', 'toc', 'giayP', 'giayT', 'bang'].includes(p.n)) {
      const lm = new T.MeshBasicMaterial({ color: p.n === 'toc' && D.ten === 'nam' ? 0x040405 : 0x14110d, side: T.BackSide }), day = D.mem ? (p.n === 'toc' ? '.0006' : '.0012') : p.n === 'toc' && D.ten === 'nam' ? '.0007' : p.n === 'da' || p.n === 'toc' ? '.0028' : '.004';
      lm.onBeforeCompile = s => { if (p.at.e) Object.assign(s.uniforms, U); if (D.mem && p.n === 'toc') { s.uniforms.lac = U.lac; s.vertexShader = 'uniform vec3 lac;\n' + s.vertexShader.replace('#include <begin_vertex>', LAC); } s.vertexShader = (p.at.e ? 'attribute vec3 cuoi,noi,nam;attribute vec2 mC;uniform float smile,talk,gripR,gripL;' + '\n' : '') + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (p.at.e ? 'transformed+=cuoi*smile+noi*talk+nam*mix(gripL,gripR,mC.y);' : '') + 'transformed+=normalize(normal)*' + day + (p.n === 'da' ? '*(1.-step(' + (D.N[D.bones.indexOf('hea')][1] - .115).toFixed(3) + ',position.y))' + (D.mem ? '*(1.-step(.27,position.y)*(1.-step(.60,position.y))*(1.-smoothstep(.13,.15,abs(position.x))))' : '') : '') + ';'); };
      lm.customProgramCacheKey = () => 'vien' + (D.mem ? 'm' : '') + p.n;
      line = new T.SkinnedMesh(g, lm); line.bind(sk, new T.Matrix4()); line.frustumCulled = false; line.visible = false; group.add(line);
    }
    const mac = () => !p.opt || !!window.AOBALO; // ao tuy chon: chi hien khi nguoi dung bat
    (window.KIEU ||= []).push(h => { o.material = h ? tm : m; o.visible = mac(); if (duoiAo) g.setIndex(window.AOBALO ? duoiAo : du); if (line) line.visible = h && mac(); }); window.KIEU[window.KIEU.length - 1](window.HOATHINH !== false);
  }
  // Khung xoay: Y dọc xương về phía thân, X sang bên
  const m4 = new T.Matrix4(), v = p => new V3(p.x, p.y, -p.z), sub = (a, b) => new V3().subVectors(a, b), X_ = new V3(), Z_ = new V3(), S1 = new V3(1, 1, 1);
  const frame = (y, x) => { const Y = y.clone().normalize(); X_.copy(x).addScaledVector(Y, -x.dot(Y)).normalize(); Z_.crossVectors(X_, Y); return new T.Quaternion().setFromRotationMatrix(m4.makeBasis(X_, Y, Z_)); };
  const inv = q => q.clone().invert(), P = k => N[ID[k]], rest = {}, XR = new V3(1, 0, 0);
  for (const s of ['R', 'L']) {
    const u = sub(P('fa' + s), P('ua' + s)), f = sub(P('han' + s), P('fa' + s)), h = new V3().crossVectors(u, f).normalize(); rest['hin' + s] = h;
    rest['ub' + s] = inv(frame(u.clone().negate(), h)); rest['fa' + s] = inv(frame(f.clone().negate(), h)); rest['ud' + s] = u.normalize();
    rest['th' + s] = inv(frame(sub(P('th' + s), P('sh' + s)), XR)); rest['sh' + s] = inv(frame(sub(P('sh' + s), P('ft' + s)), XR));
  }
  const O = new V3(), t3 = new V3(), rl = (q, a, b) => t3.copy(P(a)).sub(b instanceof V3 ? b : P(b)).applyQuaternion(q);
  const put = (k, pos, q) => { const b = bones[ID[k]]; O.copy(P(k)).applyQuaternion(q); b.matrixWorld.compose(new V3().subVectors(pos, O), q, S1); return q; };
  const tie = D.tie && D.tail ? new T.Mesh(new T.TorusGeometry(.021, .0095, 10, 20), new T.MeshStandardMaterial({ color: new T.Color(D.tie).convertSRGBToLinear(), roughness: .45 })) : null;
  if (tie) group.add(tie);
  const lag = { R: { p: new V3(), v: new V3(), t: -9 }, L: { p: new V3(), v: new V3(), t: -9 } };
  const chest0 = new V3(0, .34, 0), YU = new V3(0, 1, 0); let bt = 2, bl = 0;
  return {
    D, group, hide: v => group.visible = !v,
    // q: khớp từ Pose.solve; tail: các điểm đuôi tóc; now: giây
    // mood: nụ cười 0..1; talking: đang đọc hướng dẫn
    face(mood, talking, now) {
      const k = .12, e = Math.min(1, Math.max(0, (mood - .35) / .65)), base = D.mem ? .10 * e : .07 + .13 * e;
      U.smile.value += ((D.mem ? .38 + .5 * e : .72 + .3 * e) - U.smile.value) * k;
      const t = talking ? Math.max(0, .5 * Math.sin(now * 11) + .35 * Math.sin(now * 17.3 + 1) + .25) : 0;
      U.talk.value += (base + t * (1 - base) - U.talk.value) * .45;
    },
    draw(q, tail, lv, now) {
      const calm = Math.max(0, 1 - (q.live ?? 1)), br = Math.sin(now * 1.55) * calm, swy = Math.sin(now * .85) * calm;
      const pel = v(q.pel), ch = v(q.chest), up = v(q.up), cf = v(q.cf), cr = new V3().crossVectors(cf, up), pu = v(q.pu), pr = new V3().crossVectors(v(q.pf), pu).normalize();
      if (calm > 0) { pel.x += .0022 * swy; ch.x += .0032 * swy; ch.y += .0042 * br; ch.addScaledVector(cf, .0028 * br); }
      const Qp = put('pel', pel, frame(pu, pr)); let Qc = frame(up, cr);
      if (calm > 0) Qc = new T.Quaternion().setFromAxisAngle(cr.clone().normalize(), -.012 * br).multiply(Qc);
      put('che', ch.clone().add(rl(Qc, 'che', chest0)), Qc);
      const Qs = Qp.clone().slerp(Qc, .5); put('spi', pel.clone().add(rl(Qp, 'spi', 'pel')).lerp(ch.clone().add(rl(Qc, 'spi', chest0)), .4), Qs);
      const hu = v(q.hu), Qh = frame(hu, new V3().crossVectors(v(q.hf), hu)), Qn = Qc.clone().slerp(Qh, .5), np = ch.clone().add(rl(Qc, 'nec', chest0)); put('nec', np, Qn);
      const hp = np.clone().add(rl(Qn, 'hea', 'nec')); put('hea', hp, Qh); this.hp = hp; this.hq = Qh;
      if (D.mem) { // đuôi tóc trễ theo chuyển động của đầu (lò xo tắt dần)
        const L = this.lac ||= { p: hp.clone(), x: new V3(), v: new V3(), t: now }, dt = Math.min(.05, now - L.t); if (dt > 0) { L.x.add(L.p).sub(hp).clampLength(0, .032); L.v.addScaledVector(L.x, -190 * dt).multiplyScalar(Math.exp(-11 * dt)); L.x.addScaledVector(L.v, dt).clampLength(0, .032); }
        L.p.copy(hp); L.t = now; U.lac.value.copy(L.x).applyQuaternion(Qh.clone().invert()); U.lac.value.y *= .4; }
      if (tie) { tie.position.fromArray(D.tail.root).applyQuaternion(Qh).add(hp); tie.quaternion.copy(Qh).multiply(new T.Quaternion().setFromAxisAngle(XR, .7)); }
      let dtG = 0;
      for (const s of ['R', 'L']) {
        const a = q.arm[s], sh = v(a.sh), el = v(a.el), ha = v(a.ha), u = sub(el, sh), f = sub(ha, el), h = new V3().crossVectors(u, f), hl = h.length() / (u.length() * f.length()); h.normalize();
        const d0 = rest['ud' + s].clone().applyQuaternion(Qc), sw = new T.Quaternion().setFromUnitVectors(d0, u.clone().normalize()).multiply(Qc);
        const alt = rest['hin' + s].clone().applyQuaternion(sw), w = Math.min(1, hl / .25); h.multiplyScalar(w).addScaledVector(alt, 1 - w).normalize();
        const full = frame(u.clone().negate(), h).multiply(rest['ub' + s]);
        const lift = Math.max(0, u.clone().normalize().dot(up) + .25), qk = new T.Quaternion().setFromAxisAngle(cf, (s === 'R' ? -1 : 1) * (.3 * lift + .018 * Math.sin(now * 1.7) + .02 * br)).multiply(Qc);
        put('cla' + s, ch.clone().add(rl(Qc, 'cla' + s, chest0)), qk); const half = put('ua' + s, sh, sw.clone().slerp(full, .45)); put('ub' + s, sh.clone().add(rl(half, 'ub' + s, 'ua' + s)), full);
        const Qf = put('fa' + s, el, frame(f.clone().negate(), h).multiply(rest['fa' + s])); let Qh2 = Qf, fist = 0, lagQ = null;
        if (a.dir) { const fn = f.clone().normalize(); Qh2 = new T.Quaternion().setFromUnitVectors(fn, v(a.dir)).multiply(Qf);
          if (a.roll) { put('fa' + s, el, new T.Quaternion().setFromAxisAngle(fn, a.roll * .45).multiply(Qf)); Qh2 = new T.Quaternion().setFromAxisAngle(v(a.dir), a.roll).multiply(Qh2); } } // xoay cổ tay cho lòng bàn tay ôm đúng phía
        else {
          const m = lag[s], dt = now - m.t, rel = sub(ha, ch); // vận tốc bàn tay so với ngực
          if (dt > 0 && dt < .25) { dtG = Math.max(dtG, dt); m.v.lerp(rel.clone().sub(m.p).divideScalar(dt), 1 - Math.exp(-dt * 12)); } else if (dt) m.v.set(0, 0, 0);
          m.p.copy(rel); m.t = now;
          const axis = new V3().crossVectors(m.v, f.clone().normalize()), sp = axis.length();
          if (sp > 1e-3) {
            const ct0 = q.tay && q.tay[s], lim = ct0 ? .22 : .32;
            lagQ = new T.Quaternion().setFromAxisAngle(axis.divideScalar(sp), Math.min(lim, sp * (ct0 ? .2 : .28)));
            Qh2 = lagQ.clone().multiply(Qf);
          }
          fist = Math.max(0, Math.min(.22, m.v.dot(cf) * .25));
        }
        const ct = q.tay && q.tay[s];
        if (ct) { const fn = f.clone().normalize(), sg = s === 'R' ? 1 : -1, ng = new V3().crossVectors(fn, h).normalize(), quay = (ax, g) => new T.Quaternion().setFromAxisAngle(ax, g);
          put('fa' + s, el, quay(fn, sg * ct.sap * .45).multiply(Qf));
          Qh2 = quay(fn, sg * ct.sap).multiply(quay(h, ct.gap)).multiply(quay(ng, sg * ct.lac)).multiply(Qf);
          if (lagQ && !a.dir && !ct.dir) Qh2 = lagQ.clone().multiply(Qh2); }
        if (ct && ct.dir) Qh2 = new T.Quaternion().setFromUnitVectors(f.clone().normalize(), new V3().fromArray(ct.dir).normalize()).multiply(Qh2);
        this['fist' + s] = fist; put('han' + s, ha, Qh2);
        const l = q.leg[s], hi = v(l.hip), kn = v(l.kn), an = v(l.an), d1 = sub(kn, hi), d2 = sub(an, kn), c = new V3().crossVectors(d2, d1), k = c.length() / (d1.length() * d2.length()), wk = Math.min(1, Math.max(0, (k - .12) / .4)); const lx = pr.clone().multiplyScalar(1 - wk).addScaledVector(c.normalize(), wk).normalize();
        const Qt = put('th' + s, hi, frame(d1.clone().negate(), lx).multiply(rest['th' + s])); put('ti' + s, hi.clone().add(rl(Qt, 'ti' + s, 'th' + s)), Qt);
        const dir = v(l.dir), fup = v(l.fup), fx = new V3().crossVectors(dir, fup); put('sh' + s, kn, frame(d2.clone().negate(), lx.clone().lerp(fx, .35)).multiply(rest['sh' + s]));
        const Qft = put('ft' + s, an, frame(fup, fx)); put('to' + s, an.clone().add(rl(Qft, 'to' + s, 'ft' + s)), l.toe ? new T.Quaternion().setFromAxisAngle(fx.normalize(), l.toe).multiply(Qft) : Qft);
      }
      if (tail) for (let i = 0; i < 5; i++) { const a = new V3().fromArray(tail, i * 3), b = new V3().fromArray(tail, i * 3 + 3); put('tl' + i, a, frame(a.clone().sub(b), new V3(1, 0, 0).applyQuaternion(Qh))); }
      else for (let i = 0; i < 5; i++) put('tl' + i, hp.clone().add(rl(Qh, 'tl' + i, 'hea')), Qh);
      const g = k => lv[k] || 0; for (const [s, A, B] of [['R', U.lR1, U.lR2], ['L', U.lL1, U.lL2]]) { A.value.set(g('quad' + s), g('ham' + s), g('calf' + s), g('glute' + s)); B.value.set(g('abd' + s), g('hip' + s), g('sho' + s), g('chest')); } U.lR3.value.set(g('biR'), g('triR')); U.lL3.value.set(g('biL'), g('triL')); U.core.value = g('core'); for (const h of HANDS) h(q.tay);
      const gLerp = dtG > 0 ? Math.min(1, dtG * 14) : .32;
      for (const s of ['R', 'L']) { const ct = q.tay && q.tay[s], fist = this['fist' + s] || 0, targetGrip = q.grip?.[s] ?? (ct ? ct.nam + fist * .35 : fist); U['grip' + s].value += (targetGrip - U['grip' + s].value) * gLerp; }
      if (now > bt) { const t = (now - bt) / .17; bl = t >= 1 ? 0 : Math.sin(Math.PI * t); if (t >= 1) bt = now + 2 + Math.random() * 3; } U.blink.value = bl;
    }
  };
}
