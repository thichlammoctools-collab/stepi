// Đồng hồ nhịp, nhạc tự tạo, giọng nhắc.
const Sound = (() => {
  let ctx, master, music, noise; let duck = 1; const set = { music: .7, vvol: 1, voice: true, track: 'remix' };
  const midi = n => 440 * 2 ** ((n - 69) / 12);
  // Vòng hoà âm 32 nhịp: mỗi 8 nhịp một hợp âm, để tai nghe ra lúc đổi cụm.
  const CH = [[57, 60, 64], [53, 57, 60], [48, 55, 64], [55, 59, 62]];
  function init() {
    if (ctx) { ctx.resume().catch(() => {}); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    ctx = new A(); master = ctx.createDynamicsCompressor(); master.connect(ctx.destination);
    music = ctx.createGain(); music.gain.value = set.music * duck; music.connect(master);
    noise = ctx.createBuffer(1, ctx.sampleRate * .3, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    ctx.resume().catch(() => {});
  }
  function tone(t, f, dur, vol, type = 'sine', f2, dest = music) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur * .6);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(g).connect(dest); o.start(t); o.stop(t + dur + .02);
  }
  function hiss(t, dur, vol, freq, type = 'highpass') { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; s.loop = true; f.type = type; f.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(f).connect(g).connect(music); s.start(t); s.stop(t + dur); }
  // Remix kiểu sàn nhảy, tự tạo nên không vướng bản quyền. d: số giây một nhịp.
  const RIFF = [0, -1, 2, 1, -1, 0, 2, -1, 3, -1, 2, 1, 0, -1, 1, 2];
  function remix(t, half, beat, off, c, d, soft) {
    const in32 = beat % 32, roll = !soft && in32 >= 28, q = d / 4;
    if (!off) {
      if (!roll || in32 < 30) tone(t, 150, .24, soft ? .45 : .95, 'sine', 45);
      if (beat % 2 && !soft) { hiss(t, .16, .42, 1700, 'bandpass'); hiss(t + .014, .12, .3, 1200, 'bandpass'); }
      if (in32 === 0 && !soft) hiss(t, 1.1, .22, 5000);
    } else hiss(t, d * .32, .17, 8000);
    hiss(t + q, .03, .09, 9500);
    const root = c[0] - 24;
    if (off) tone(t, midi(root), d * .42, soft ? .2 : .42, 'sawtooth'); else tone(t + q, midi(root + 12), q * .8, .1, 'square');
    if (off) c.forEach(n => { tone(t, midi(n + 12) * 1.004, d * .34, .032, 'sawtooth'); tone(t, midi(n + 12) * .996, d * .34, .032, 'sawtooth'); });
    const k = RIFF[half % 16];
    if (k >= 0 && !soft && !roll) { const n = k === 3 ? c[0] + 36 : c[k] + 24; tone(t, midi(n), d * .42, .07, 'square'); tone(t + d * .375, midi(n), d * .2, .022, 'square'); }
    if (roll) { // dồn trống và tiếng rít trước khi đổ
      const p = (in32 - 28) * 2 + off; hiss(t, .09, .12 + p * .035, 2200, 'bandpass'); if (in32 >= 30) { hiss(t + q, .07, .14 + p * .03, 2200, 'bandpass'); }
      hiss(t, d / 2, .05 + p * .012, 900 + p * 1100);
    }
  }
  // Bài trong máy: phát bằng thẻ audio, chỉnh tốc độ cho khớp nhịp tập.
  // Hai chỗ chứa bài: 'rieng' là bài người tập chọn, 'remix' là bài đi kèm ứng dụng.
  const song = { el: null, bpm: 0, name: '' }, kem = { el: null, bpm: 0, name: '' };
  const cur = () => set.track === 'rieng' ? song : set.track === 'remix' ? kem : null;
  // iPhone không cho chỉnh volume của thẻ audio, nên ở đó cho tiếng đi qua nút chỉnh âm lượng.
  function route(s) { if (s.gain || !s.el || !ctx) return; s.el.volume = .5; if (s.el.volume === .5) { loud(); return; } try { const g = ctx.createGain(); ctx.createMediaElementSource(s.el).connect(g); g.connect(ctx.destination); s.gain = g; } catch (e) {} loud(); }
  function loud() { for (const s of [song, kem]) { const v = Math.min(1, set.music * duck); if (s.gain) s.gain.gain.value = v; else if (s.el) s.el.volume = v; } }
  // Cắt mp3 theo từng khung để bài dài (mix vài chục phút) không làm điện thoại hết bộ nhớ.
  function mp3Chunks(u8) {
    let i = 0; if (u8[0] === 73 && u8[1] === 68 && u8[2] === 51) i = 10 + ((u8[6] << 21) | (u8[7] << 14) | (u8[8] << 7) | u8[9]);
    const BR1 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], BR2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160], SR = [44100, 48000, 32000];
    const out = []; let from = -1, n = 0, time = 0, t0 = 0, end = 0;
    while (i + 4 < u8.length) {
      const b1 = u8[i + 1], b2 = u8[i + 2], ver = (b1 >> 3) & 3, br = b2 >> 4, si = (b2 >> 2) & 3;
      if (u8[i] !== 255 || (b1 & 224) !== 224 || ver === 1 || ((b1 >> 1) & 3) !== 1 || !br || br === 15 || si === 3) { i++; continue; }
      const v1 = ver === 3, sr = SR[si] / (v1 ? 1 : ver === 2 ? 2 : 4), len = Math.floor((v1 ? 144 : 72) * (v1 ? BR1 : BR2)[br] * 1000 / sr) + ((b2 >> 1) & 1);
      if (from < 0) { from = i; t0 = time; n = 0; }
      time += (v1 ? 1152 : 576) / sr; i += len; end = Math.min(i, u8.length); n++;
      if (n >= 1500) { out.push({ from, to: end, t: t0 }); from = -1; }
    }
    if (from >= 0) out.push({ from, to: end, t: t0 });
    return { list: out, secs: time };
  }
  const FPS = 22050 / 256;
  function onsets(x, env, low, at) { // độ đập: tiếng trống trầm là chính
    const hop = 256, a = 1 - Math.exp(-2 * Math.PI * 160 / 22050); let l = 0, pl = null, pa = null;
    for (let i = 0, k = at; i + hop <= x.length && k < env.length; i += hop, k++) {
      let el = 0, ea = 0; for (let j = i; j < i + hop; j++) { l += a * (x[j] - l); el += l * l; ea += x[j] * x[j]; }
      el = Math.log(1e-4 + el / hop); ea = Math.log(1e-4 + ea / hop);
      env[k] = pl === null ? 0 : Math.max(0, el - pl) + .5 * Math.max(0, ea - pa); low[k] = Math.sqrt(Math.max(0, Math.exp(el) - 1e-4)); pl = el; pa = ea;
    }
  }
  function beatGrid(env, low) {
    const n = env.length, W = Math.round(16 * FPS), H = W >> 1, per = [];
    for (let s = 0; s < n; s += H) { // nhịp của từng đoạn 16 giây
      const a = Math.max(0, Math.min(s - (H >> 1), n - W)), b = Math.min(n, a + W); let mean = 0; for (let i = a; i < b; i++) mean += env[i]; mean /= b - a;
      const ac = lag => { const l = Math.floor(lag), f = lag - l; let v = 0; for (let i = a; i + l + 1 < b; i++) v += (env[i] - mean) * ((env[i + l] - mean) * (1 - f) + (env[i + l + 1] - mean) * f); return v / Math.max(1, b - a - l); };
      let best = 128, top = -1e18;
      for (let bpm = 90; bpm <= 180; bpm += .5) { const L = FPS * 60 / bpm, v = (ac(L) + .5 * ac(2 * L) + .5 * ac(4 * L)) * Math.exp(-.5 * (Math.log2(bpm / 128) / .45) ** 2); if (v > top) { top = v; best = bpm; } }
      per.push(FPS * 60 / best);
    }
    const P = per.map((_, i) => { const a = per.slice(Math.max(0, i - 2), i + 3).sort((x, y) => x - y); return a[a.length >> 1]; });
    let sq = 0; for (let i = 0; i < n; i++) sq += env[i] * env[i]; const norm = 1 / (Math.sqrt(sq / n) || 1);
    const score = new Float32Array(n), back = new Int32Array(n);
    for (let i = 0; i < n; i++) { // chuỗi phách đều nhất đi qua các cú đập
      const p = P[Math.min(P.length - 1, Math.floor(i / H))]; let best = 0, bj = -1;
      for (let j = Math.max(0, Math.round(i - 1.8 * p)), e = Math.round(i - .55 * p); j <= e; j++) { const d = Math.log((i - j) / p), v = score[j] - 200 * d * d; if (bj < 0 || v > best) { best = v; bj = j; } }
      score[i] = env[i] * norm + (bj < 0 ? 0 : best); back[i] = bj;
    }
    let e = n - 1; for (let i = Math.max(0, n - Math.round(P[P.length - 1]) - 1); i < n; i++) if (score[i] > score[e]) e = i;
    const idx = []; for (let i = e; i >= 0; i = back[i]) idx.push(i); idx.reverse();
    const beats = Float32Array.from(idx, i => i / FPS), off = [];
    for (let b = 0; b < idx.length; b += 32) { const sum = [0, 0, 0, 0]; for (let k = Math.max(0, b - 16); k < Math.min(idx.length, b + 48); k++) sum[k & 3] += (low[idx[k]] || 0) + (low[idx[k] + 1] || 0); off.push(sum.indexOf(Math.max(...sum))); }
    const d = []; for (let i = 1; i < beats.length; i++) d.push(beats[i] - beats[i - 1]); d.sort((x, y) => x - y);
    return { bpm: 60 / (d[d.length >> 1] || .5), beats, off };
  }
  async function tempo(blob, progress) {
    const u8 = new Uint8Array(await blob.arrayBuffer()), OC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const dec = ab => new Promise((ok, no) => new OC(1, 1, 22050).decodeAudioData(ab, ok, no));
    let parts = mp3Chunks(u8);
    if (parts.secs < 20 || /m4a|mp4|wav|ogg/.test(blob.type)) parts = null;
    let env, low;
    if (parts) {
      env = new Float32Array(Math.ceil(parts.secs * FPS)); low = new Float32Array(env.length);
      for (let k = 0; k < parts.list.length; k++) { const c = parts.list[k], buf = await dec(u8.slice(c.from, c.to).buffer); onsets(buf.getChannelData(0), env, low, Math.round(c.t * FPS)); progress && progress((k + 1) / parts.list.length); }
    } else {
      const buf = await dec(u8.buffer); env = new Float32Array(Math.floor(buf.length / 256)); low = new Float32Array(env.length); onsets(buf.getChannelData(0), env, low, 0);
    }
    return beatGrid(env, low);
  }
  // Bài đi kèm "Find The Pace": 320 phách (10 cụm 32), 110 nhịp/phút, đã cắt để lặp liền mạch.
  // Mỗi dòng [từ phách, lệch giây]: bản thu xê dịch nhẹ ở ba chỗ nối.
  const KEM = { file: 'nhac/find-the-pace.mp3', name: 'Find The Pace', bpm: 110, count: 320, lech: [[0, 0], [114, .055], [176, .03], [218, .108]] };
  let playing = false; // buổi tập đang chạy
  function run(on) { // chạy hoặc dừng bài theo buổi tập
    playing = on; if (set.track === 'remix') loadKem(); const s = cur(), go = on && mine() && set.music > 0;
    for (const x of [song, kem]) if (x.el && !(go && x === s)) x.el.pause();
    if (go) { route(s); s.el.play().catch(() => {}); }
  }
  function loadKem() { // tải cả tệp rồi mới phát; chưa tải xong hoặc lỗi thì dùng tạm nhạc tự tạo
    if (kem.el || kem.wait) return kem.wait; const beats = new Float32Array(KEM.count + 1); let o = 0;
    for (let k = 0; k <= KEM.count; k++) { for (const [a, s] of KEM.lech) if (k >= a) o = s; beats[k] = k * 60 / KEM.bpm + o; }
    return kem.wait = fetch(KEM.file).then(r => { if (!r.ok) throw r.status; return r.blob(); }).then(b => useSong(b, KEM.name, { bpm: KEM.bpm, beats, off: [] }, kem)).then(() => { if (playing) run(true); }).catch(() => { kem.wait = null; });
  }
  function useSong(blob, name, info, to = song) { // to: chỗ chứa bài
    if (to.el) { to.el.pause(); URL.revokeObjectURL(to.el.src); } to.gain = null;
    const el = new Audio(URL.createObjectURL(blob)); el.loop = true; el.preload = 'auto'; el.preservesPitch = el.webkitPreservesPitch = true;
    Object.assign(to, { el, bpm: info.bpm, beats: info.beats || null, off: info.off || [], name }); loud(); route(to);
  }
  const mine = () => { const s = cur(); return s && s.el; };
  // Phách của bài ngay lúc này. Bài chỉnh tốc độ về gần nhịp chính của buổi (0,82 đến 1,2 lần), đồng hồ tập chạy đúng theo phách của bài.
  // Bài chỉ có MỘT tốc độ cho cả buổi (chỉ đổi khi người tập bấm nhanh/chậm), không đổi theo từng đoạn.
  function speed(mul, base = 112) {
    let r = base * mul / cur().bpm, mult = 1; if (r > 1.45) { r /= 2; mult = .5; } else if (r < .72) { r *= 2; mult = 2; }
    return { r: Math.min(1.2, Math.max(.82, r)), mult };
  }
  // Mỗi đoạn có bước đều bám phách của bài, kể cả khởi động, hướng dẫn, học chậm và hạ nhịp, để nhịp bước không lên xuống so với nhạc.
  // f: số phách nhạc cho một bước. Học chậm, và phần hướng dẫn khi nhạc nhanh hơn nhiều, đi nửa nhịp (hai phách một bước).
  function stepEvery(g, full, mul) {
    if (g.slow) return full / 2 >= 40 ? 2 : 1;
    const want = g.bpm * (g.watch ? 1 : mul), half = Math.abs(Math.log(full / 2 / want)) < Math.abs(Math.log(full / want));
    if (half) return 2;
    if (g.talk && g.count * 60 / full < g.talk + .5) return 2; // phần hướng dẫn: đủ thời gian đọc hết câu
    return 1;
  }
  function sync(mul, g, base) {
    const song = cur(), el = mine(), b = el && song.beats; if (!el || !b || b.length < 16 || el.paused || set.music <= 0) return null;
    const { r, mult } = speed(mul, base); if (Math.abs(el.playbackRate - r) > .005) el.playbackRate = r;
    const t = el.currentTime, hi = b.length - 1; if (!g || t < b[0]) return null;
    const f = stepEvery(g, song.bpm * r / mult, mul), k = mult * f;
    if (t >= b[hi]) { const per = (b[hi] - b[hi - 8]) / 8; return { dur: per * k / r, beat: (hi + (t - b[hi]) / per) / k, bpm: song.bpm * r / k, k }; } // phần đuôi trước khi bài lặp lại
    let lo = 0, up = hi; while (up - lo > 1) { const m = (lo + up) >> 1; if (b[m] <= t) lo = m; else up = m; }
    const x = Math.max(0, lo - 4), y = Math.min(hi, lo + 4), per = (b[y] - b[x]) / (y - x);
    return { dur: per * k / r, beat: (lo + (t - b[lo]) / (b[lo + 1] - b[lo]) - (song.off[lo >> 5] || 0)) / k, bpm: song.bpm * r / k, k };
  }
  return {
    sync, song, tempo, useSong, set, init, get ok() { return ctx && ctx.state === 'running'; },
    vol(v) { set.music = v; if (music) music.gain.value = v * duck; loud(); },
    // Đang có giọng hướng dẫn thì nhạc còn 25%, nói xong trở lại từ từ.
    duck(talking) { const t = talking ? .25 : 1; if (duck === t) return; duck += Math.max(-.2, Math.min(.06, t - duck)); if (Math.abs(t - duck) < .005) duck = t; this.vol(set.music); },
    get level() { return duck; },
    run, loadKem, kem,
    get ctx() { return ctx; },
    // half: chỉ số nửa nhịp trong đoạn; in: còn bao nhiêu giây nữa thì tới
    half(g, half, inS, d = .5) {
      if (!this.ok) return; const t = ctx.currentTime + Math.max(0, inS), beat = half >> 1, off = half & 1, c = CH[(beat >> 3) & 3];
      if (g.kind === 'hold') { if (off) return; if (beat % 4 === 0 && g.stretch) c.forEach(n => tone(t, midi(n), 4.4, .05)); if ((!g.stretch || g.guide) && g.count - beat <= 3 && beat < g.count) tone(t, 880, .12, .12, 'sine', 0, master); return; }
      if (g.watch) { if (!off) tone(t, beat % 4 ? 660 : 990, .07, .16, 'square'); return; }
      const soft = g.phase === 'Hạ nhịp';
      if (mine() && !mine().paused) return;
      if (set.track === 'remix') return remix(t, half, beat, off, c, d, soft);
      if (!off) { tone(t, 135, .22, soft ? .4 : .8, 'sine', 46); if (beat % 2 && !soft) hiss(t, .13, .28, 1500, 'bandpass'); if (beat % 8 === 0) tone(t, midi(c[2] + 24), .5, .1); }
      else hiss(t, .045, .13, 7500);
      tone(t, midi(c[0] - 24 + (off ? 12 : 0)), .2, .22, 'triangle'); if (!soft || !off) tone(t, midi(c[(half * 2 + (beat >> 2)) % 3] + 12), .16, .045, 'sawtooth');
      if (off) c.forEach(n => tone(t, midi(n), .12, .035, 'square'));
    },
    tick(inS, hi) { if (this.ok) tone(ctx.currentTime + Math.max(0, inS), hi ? 1320 : 990, .09, .2, 'sine', 0, master); }
  };
})();

const Voice = (() => {
  const sy = window.speechSynthesis; let v = null;
  const find = () => { if (!sy) return; const a = sy.getVoices().filter(x => /^vi/i.test(x.lang)); v = a.find(x => /linh|natural|google/i.test(x.name)) || a[0] || null; };
  if (sy) { find(); try { sy.addEventListener('voiceschanged', find); } catch (e) { sy.onvoiceschanged = find; } }
  // Huấn luyện viên nam đọc bằng file đã thu (giong.js); giọng nữ, hoặc câu chưa thu, dùng giọng của máy.
  const norm = s => s.normalize('NFC').toLowerCase().trim();
  const bank = new Map(Object.entries(window.GIONG || {}).map(([k, n]) => [norm(k), n]));
  const keys = [...bank.keys()].sort((a, b) => b.length - a.length);
  const split = t => { // tách câu thành các đoạn đã thu; thiếu một đoạn thì trả về null
    const out = [];
    for (let s of norm(t).split(/\.(?:\s+|$)/)) while ((s = s.trim())) { const k = keys.find(k => s === k || s.startsWith(k + ' ')); if (!k) return null; out.push(bank.get(k)); s = s.slice(k.length); }
    return out.length ? out : null;
  };
  let out = null; // nút chỉnh âm lượng giọng thu sẵn
  const talk = new Map(); let said = 0; // câu giọng máy đang đọc (kèm hạn chót, phòng máy không báo đọc xong)
  setInterval(() => { const now = Date.now(); for (const [n, end] of talk) if (now > end) talk.delete(n); Sound.duck(talk.size > 0 || (!!Sound.ctx && live.size > 0 && Sound.ctx.currentTime < tail)); }, 60);
  const cache = new Map(), live = new Set(); let gen = 0, tail = 0, chain = Promise.resolve();
  const load = n => { if (!cache.has(n)) { const p = fetch(`giong/nam/${n}.mp3`).then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); }).then(b => new Promise((ok, no) => Sound.ctx.decodeAudioData(b, ok, no))); p.catch(() => cache.delete(n)); cache.set(n, p); } return cache.get(n); };
  const tts = (t, now) => { if (!sy) return; find(); if (!v) return; if (now !== false) sy.cancel(); const u = new SpeechSynthesisUtterance(t); u.voice = v; u.lang = v.lang; u.rate = 1.08; u.volume = Math.min(1, Sound.set.vvol); if (t.trim()) { const n = ++said; talk.set(n, Date.now() + 1500 + t.length * 90); u.onend = u.onerror = () => talk.delete(n); } sy.speak(u); };
  function stop() { gen++; tail = 0; talk.clear(); chain = Promise.resolve(); live.forEach(s => { try { s.stop(); } catch (e) {} }); live.clear(); sy && sy.cancel(); }
  return {
    who: () => 'nu',
    get male() { return this.who() === 'nam' && bank.size > 0 && !!(window.AudioContext || window.webkitAudioContext); },
    get has() { find(); return this.male || !!v; },
    say(t, now) {
      if (!Sound.set.voice || !Sound.set.vvol || !t) return;
      const ids = this.male && split(t); if (ids) Sound.init();
      if (now !== false) stop();
      if (!ids || !Sound.ctx) return tts(t, now);
      const g = gen;
      chain = chain.then(() => Promise.all(ids.map(load))).then(bufs => {
        if (g !== gen) return; const c = Sound.ctx; let at = Math.max(c.currentTime + .02, tail);
        bufs.forEach(b => { const s = c.createBufferSource(); s.buffer = b; if (!out) { out = c.createGain(); out.connect(c.destination); } out.gain.value = Sound.set.vvol; s.connect(out); s.onended = () => live.delete(s); live.add(s); s.start(at); at += b.duration + .18; });
        tail = at;
      }).catch(() => { if (g === gen) tts(t, false); });
    },
    volume(v) { Sound.set.vvol = v; if (out) out.gain.value = v; },
    stop
  };
})();

// Máy chạy đoạn: giữ vị trí theo nhịp, tạm dừng, đổi nhịp mượt.
const Engine = (() => {
  let segs = [], st = [], i = 0, t0 = 0, mul = 1, paused = true, pAt = 0, sched = -1, opt = {}, timer = 0, h = 0, said = -1, clk = 0;
  let sd = 0, last = 0, tb = 0, lk = 0, adj = 0; // sd: độ dài một phách theo bài đang phát; tb: nhịp bước thật lúc bám theo bài
  const now = () => performance.now() / 1000, dur = g => sd && g.kind === 'beat' ? sd : 60 / (g.bpm * (g.kind === 'hold' || g.watch ? 1 : mul));
  const pos = () => ((paused ? pAt : now()) - t0) / dur(segs[i]);
  function runs(g) { // gộp các nhịp liền nhau của cùng một động tác
    if (g.kind !== 'beat') return; let end = g.count; for (let k = g.count - 1; k >= 0; k--) { const b = g.beats[k]; if (k < g.count - 1 && g.beats[k + 1].id !== b.id) end = k + 1; b.end = end; }
  }
  const words = (g, k) => { const b = g.beats[k], m = MOVES[b.id]; return b.lead === 'L' && m.sayL || m.say; };
  function cue(g, p) {
    const k = Math.floor(p); if (k === said) return; said = k;
    if (opt.silent) return;
    const nx = segs[i + 1];
    if (g.guide || g.ready) { if (k === 0) Voice.say(g.say); return; }
    if (nx && (nx.guide || nx.ready) && g.count - k <= 4 && g.kind === 'beat') { if (g.count - k === 4) Voice.say(nx.guide ? 'Xong. Nghỉ chân, xem động tác tiếp theo.' : 'Tốt lắm.'); return; }
    if (g.count - k === (g.kind === 'hold' ? 2 : 4) && nx && !nx.guide && !nx.ready) { Voice.say(nx.kind === 'beat' ? (nx.watch || nx.slow || nx.say ? (nx.say || '') + (nx.watch ? '' : ' ' + words(nx, 0)) : words(nx, 0)) : nx.stretch || g.phase !== nx.phase ? '' : nx.say); return; }
    if (g.kind === 'hold') { if (k === 0) Voice.say(g.say); return; }
    if (g.watch) return;
    const b = g.beats[k], n = b.end; if (n - k === 4 && n < g.count) { const r = Math.floor(n / 32), nb = g.beats[n]; Voice.say(g.combo && r > 1 ? MOVES[nb.id].name : words(g, n)); }
    else if (k === 6 && g.tip) Voice.say(g.tip, false);
    else if (g.combo && k === (g.count >> 1) + 2) Voice.say('Được nửa đường rồi, giữ nhịp này.', false);
  }
  function tick() {
    if (paused || !segs.length) return; let g = segs[i], p = pos();
    while (p >= g.count) {
      if (i + 1 >= segs.length) { if (opt.loop) { t0 += g.count * dur(g); i = 0; } else { api.pause(); opt.onEnd && opt.onEnd(); return; } }
      else { t0 += g.count * dur(g); i++; }
      g = segs[i]; sched = -1; said = -1; p = pos(); opt.onSeg && opt.onSeg(i);
      if (p > g.count) { t0 = now(); p = 0; }
    }
    const m = opt.silent ? null : Sound.sync(mul, g.kind === 'beat' ? g : null, opt.base), nd = m ? m.dur : 0, t = now(), dt = Math.min(.1, t - last); last = t; tb = m ? m.bpm : 0;
    if (Math.abs(nd - sd) > .001) { const q = pos(); sd = nd; t0 = t - q * dur(g); p = pos(); }
    // Vừa bắt đầu bám bài (sau lúc nghỉ, giãn cơ) hoặc vừa đổi số phách cho một bước: lấy luôn phách nhạc gần nhất làm mốc,
    // không kéo đồng hồ cả vài nhịp để đuổi đầu ô nhịp, vì kéo như vậy làm nhịp bước nhanh chậm thấy rõ.
    if (m && m.k !== lk) { const e = ((m.beat - p) % 4 + 6) % 4 - 2; adj = -Math.round(e * m.k) / m.k; } lk = m ? m.k : 0;
    if (m) { // kéo nhẹ đồng hồ (tối đa 12%) cho phách tập trùng phách nhạc và đầu ô nhịp
      const err = ((m.beat + adj - p) % 4 + 6) % 4 - 2, lim = (Math.abs(err) > .5 ? .22 : .12) * dt / sd; t0 -= Math.max(-lim, Math.min(lim, err * .15)) * sd; p = pos(); }
    cue(g, p);
    if (!opt.silent) { const d = dur(g), lim = Math.min(g.count * 2 - 1, Math.floor((p + .13 / d) * 2)); if (sched < p * 2 - 2) sched = Math.ceil(p * 2) - 1; while (sched < lim) { sched++; Sound.half(g, sched, (sched / 2 - p) * d, d); const left = g.count - sched / 2; if (g.kind === 'beat' && g.ready && !(sched & 1) && left <= 4 && left > 0 && segs[i + 1] && !opt.loop) Sound.tick((sched / 2 - p) * d, left === 1); } }
  }
  function at(a, k) { // trạng thái ở nhịp k của đoạn a, tràn sang đoạn trước hoặc sau
    for (let n = 0; n < 4; n++) {
      if (k < 0) { if (a > 0) { a--; k += segs[a].count; } else if (opt.loop) { a = segs.length - 1; k += segs[a].count; } else return st[a][0]; }
      else if (k >= segs[a].count) { if (a + 1 < segs.length) { k -= segs[a].count; a++; } else if (opt.loop) { k -= segs[a].count; a = 0; } else return st[a][st[a].length - 1]; }
      else break;
    }
    return st[a][Math.min(k, st[a].length - 1)];
  }
  const api = {
    load(list, o = {}) { segs = list; opt = o; h = o.h || 0; mul = o.mul || 1; segs.forEach(runs); st = segs.map(g => Pose.compile(g, h)); i = Math.min(o.start || 0, segs.length - 1); t0 = pAt = now(); paused = true; sched = said = -1; clearInterval(timer); timer = setInterval(tick, 25); opt.onSeg && opt.onSeg(i); },
    play() { if (!paused) return; const d = now() - pAt; t0 += d; paused = false; if (!opt.silent) Sound.run(true); tick(); },
    pause() { if (paused) return; pAt = now(); paused = true; Voice.stop(); Sound.run(false); },
    stop() { api.pause(); clearInterval(timer); segs = []; },
    go(n) { if (n < 0) n = 0; if (n >= segs.length) { api.pause(); opt.onEnd && opt.onEnd(); return; } i = n; t0 = pAt = now(); sched = said = -1; Voice.stop(); opt.onSeg && opt.onSeg(i); },
    mul(m) { if (segs.length) { const p = pos(); mul = m; t0 = (paused ? pAt : now()) - p * dur(segs[i]); sched = Math.floor(p * 2); } else mul = m; },
    height(v) { h = v; st = segs.map(g => Pose.compile(g, h)); },
    get bpm() { return tb; }, get paused() { return paused; }, get seg() { return segs[i]; }, get i() { return i; }, get segs() { return segs; }, get live() { return segs.length > 0; },
    seek(k) { t0 = (paused ? pAt : now()) - k * dur(segs[i]); sched = Math.floor(k * 2); },
    frame(ms) { tick(); if (ms && !paused) clk = Math.min(ms / 1000, now()); const g = segs[i], p = Math.min(g.count - .0001, Math.max(0, ((paused ? pAt : ms ? clk : now()) - t0) / dur(g))), k = Math.floor(p); return { g, p, k, u: p - k, get: j => at(i, k + j), a: at(i, k), b: at(i, k + 1), beat: g.kind === 'beat' ? g.beats[k] : null, next: segs[i + 1], left: g.count - p, secs: (g.count - p) * dur(g) }; },
    remain() { let s = (segs[i].count - pos()) * dur(segs[i]); for (let k = i + 1; k < segs.length; k++) s += segs[k].count * dur(segs[k]); return s; }
  };
  return api;
})();
