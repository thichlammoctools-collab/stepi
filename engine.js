// Đồng hồ nhịp, nhạc tự tạo, giọng nhắc.
const Sound = (() => {
  let ctx, master, music, noise; const set = { music: .7, voice: true, track: 'remix' };
  const midi = n => 440 * 2 ** ((n - 69) / 12);
  // Vòng hoà âm 32 nhịp: mỗi 8 nhịp một hợp âm, để tai nghe ra lúc đổi cụm.
  const CH = [[57, 60, 64], [53, 57, 60], [48, 55, 64], [55, 59, 62]];
  function init() {
    if (ctx) { ctx.resume().catch(() => {}); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    ctx = new A(); master = ctx.createDynamicsCompressor(); master.connect(ctx.destination);
    music = ctx.createGain(); music.gain.value = set.music; music.connect(master);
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
  const song = { el: null, bpm: 0, name: '' };
  async function tempo(blob) { // đo số nhịp mỗi phút từ độ đập của tiếng
    init(); const buf = await new Promise(async (ok, no) => ctx.decodeAudioData(await blob.arrayBuffer(), ok, no));
    const x = buf.getChannelData(0), sr = buf.sampleRate, hop = 512, fps = sr / hop;
    const from = buf.duration > 40 ? Math.floor(15 * sr) : 0, len = Math.min(x.length - from, Math.floor(60 * sr)), env = [];
    let low = 0, prev = 0; const a = 1 - Math.exp(-2 * Math.PI * 200 / sr);
    for (let i = from; i + hop <= from + len; i += hop) { let e = 0; for (let j = i; j < i + hop; j++) { low += a * (x[j] - low); e += low * low; } e = Math.sqrt(e / hop); env.push(Math.max(0, e - prev)); prev = e; }
    const mean = env.reduce((s, v) => s + v, 0) / env.length; for (let i = 0; i < env.length; i++) env[i] -= mean;
    const ac = lag => { const l = Math.floor(lag), f = lag - l; let s = 0; for (let i = 0; i + l + 1 < env.length; i++) s += env[i] * (env[i + l] * (1 - f) + env[i + l + 1] * f); return s / (env.length - l); };
    let best = 120, top = -1e9;
    for (let b = 80; b <= 175; b += .5) { const L = fps * 60 / b, v = ac(L) + .5 * ac(2 * L) + .25 * ac(4 * L); if (v > top) { top = v; best = b; } }
    return best;
  }
  function useSong(blob, name, bpm) {
    if (song.el) { song.el.pause(); URL.revokeObjectURL(song.el.src); }
    const el = new Audio(URL.createObjectURL(blob)); el.loop = true; el.preload = 'auto'; el.preservesPitch = el.webkitPreservesPitch = true;
    Object.assign(song, { el, bpm, name }); el.volume = set.music * .7;
  }
  const rate = target => { let r = target / song.bpm; while (r > 1.41) r /= 2; while (r < .71) r *= 2; return Math.min(1.2, Math.max(.85, r)); };
  const mine = () => set.track === 'rieng' && song.el;
  return {
    song, tempo, useSong, set, init, get ok() { return ctx && ctx.state === 'running'; },
    vol(v) { set.music = v; if (music) music.gain.value = v; if (song.el) song.el.volume = v * .7; },
    // chạy hoặc dừng bài trong máy theo buổi tập
    run(on) { if (!song.el) return; if (on && mine() && set.music > 0) song.el.play().catch(() => {}); else song.el.pause(); },
    get ctx() { return ctx; },
    // half: chỉ số nửa nhịp trong đoạn; in: còn bao nhiêu giây nữa thì tới
    half(g, half, inS, d = .5) {
      if (!this.ok) return; const t = ctx.currentTime + Math.max(0, inS), beat = half >> 1, off = half & 1, c = CH[(beat >> 3) & 3];
      if (g.kind === 'hold') { if (off) return; if (beat % 4 === 0 && g.stretch) c.forEach(n => tone(t, midi(n), 4.4, .05)); if ((!g.stretch || g.guide) && g.count - beat <= 3 && beat < g.count) tone(t, 880, .12, .12, 'sine', 0, master); return; }
      if (g.watch) { if (!off) tone(t, beat % 4 ? 660 : 990, .07, .16, 'square'); return; }
      const soft = g.phase === 'Hạ nhịp';
      if (mine()) { if (!off) { const r = rate(60 / d); if (Math.abs(song.el.playbackRate - r) > .005) song.el.playbackRate = r; } return; }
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
  const cache = new Map(), live = new Set(); let gen = 0, tail = 0, chain = Promise.resolve();
  const load = n => { if (!cache.has(n)) { const p = fetch(`giong/nam/${n}.mp3`).then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); }).then(b => new Promise((ok, no) => Sound.ctx.decodeAudioData(b, ok, no))); p.catch(() => cache.delete(n)); cache.set(n, p); } return cache.get(n); };
  const tts = (t, now) => { if (!sy) return; find(); if (!v) return; if (now !== false) sy.cancel(); const u = new SpeechSynthesisUtterance(t); u.voice = v; u.lang = v.lang; u.rate = 1.08; u.volume = 1; sy.speak(u); };
  function stop() { gen++; tail = 0; chain = Promise.resolve(); live.forEach(s => { try { s.stop(); } catch (e) {} }); live.clear(); sy && sy.cancel(); }
  return {
    who: () => 'nu',
    get male() { return this.who() === 'nam' && bank.size > 0 && !!(window.AudioContext || window.webkitAudioContext); },
    get has() { find(); return this.male || !!v; },
    say(t, now) {
      if (!Sound.set.voice || !t) return;
      const ids = this.male && split(t); if (ids) Sound.init();
      if (now !== false) stop();
      if (!ids || !Sound.ctx) return tts(t, now);
      const g = gen;
      chain = chain.then(() => Promise.all(ids.map(load))).then(bufs => {
        if (g !== gen) return; const c = Sound.ctx; let at = Math.max(c.currentTime + .02, tail);
        bufs.forEach(b => { const s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.onended = () => live.delete(s); live.add(s); s.start(at); at += b.duration + .18; });
        tail = at;
      }).catch(() => { if (g === gen) tts(t, false); });
    },
    stop
  };
})();

// Máy chạy đoạn: giữ vị trí theo nhịp, tạm dừng, đổi nhịp mượt.
const Engine = (() => {
  let segs = [], st = [], i = 0, t0 = 0, mul = 1, paused = true, pAt = 0, sched = -1, opt = {}, timer = 0, h = 0, said = -1, clk = 0;
  const now = () => performance.now() / 1000, dur = g => 60 / (g.bpm * (g.kind === 'hold' || g.watch ? 1 : mul));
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
    get paused() { return paused; }, get seg() { return segs[i]; }, get i() { return i; }, get segs() { return segs; }, get live() { return segs.length > 0; },
    seek(k) { t0 = (paused ? pAt : now()) - k * dur(segs[i]); sched = Math.floor(k * 2); },
    frame(ms) { tick(); if (ms && !paused) clk = Math.min(ms / 1000, now()); const g = segs[i], p = Math.min(g.count - .0001, Math.max(0, ((paused ? pAt : ms ? clk : now()) - t0) / dur(g))), k = Math.floor(p); return { g, p, k, u: p - k, get: j => at(i, k + j), a: at(i, k), b: at(i, k + 1), beat: g.kind === 'beat' ? g.beats[k] : null, next: segs[i + 1], left: g.count - p, secs: (g.count - p) * dur(g) }; },
    remain() { let s = (segs[i].count - pos()) * dur(segs[i]); for (let k = i + 1; k < segs.length; k++) s += segs[k].count * dur(segs[k]); return s; }
  };
  return api;
})();
