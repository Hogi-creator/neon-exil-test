// Zeichnet den Kampf auf ein Canvas und spielt die Ereignisse der Engine ab.
import { ELEMENTS, STATUS, SPR } from './data.js'; import { elemMod } from './battle.js'; import { sfx } from './audio.js'; import { ANIM } from './anim.js'; import { T } from './i18n.js';
const W = 420, IDLE = 0, WIND = 1, STRIKE = 2, POWER = 3, HURT = 4, imgs = {}, white = {};
// Laedt nur, was gebraucht wird: Figuren (anim) und Kulisse. Schon Geladenes kostet nichts, Fehlgeschlagenes wird neu versucht.
const get = (k, tries = 2) => imgs[k] ||= new Promise(r => { const i = new Image(); i.onload = () => { imgs[k] = i; r(true); }; i.onerror = () => { imgs[k] = null; tries ? setTimeout(() => get(k, tries - 1).then(r), 500) : r(false); }; i.src = `assets/${k}.png`; });
export const loadFor = (units, bg, cb) => { const ks = [...new Set([...units.map(k => 'anim/' + k), 'glimm', bg])]; let n = 0; return Promise.all(ks.map(async k => { const v = imgs[k] instanceof Image || await get(k); cb?.(++n / ks.length); return v; })).then(a => a.every(Boolean)); };
function flash(k) { if (white[k]) return white[k]; const i = imgs[k], c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); return white[k] = c; }
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Wetter je Kulisse: f = Farbe, w/h = Tropfengroesse, v = Tempo (negativ steigt auf), wind = seitlich.
// path = nur in diesem Bereich des Hintergrundbilds (0..1), z. B. hinter dem Fenster; ohne Eintrag kein Wetter (Innenraeume)
const RAIN = { f: 'rgba(170,200,235,.2)', w: 1, h: 9, v: 1, wind: 0 };
const SKY = { bg_docks: RAIN, bg_market: RAIN, bg_rail: { ...RAIN, f: 'rgba(190,215,245,.34)', path: [[0, 0], [1, 0], [1, .15], [.4, .27], [.4, .39], [0, .47]] },
  bg_tower: { ...RAIN, f: 'rgba(190,215,245,.45)', path: { x: .5, y: .378, r: .185 } },
  bg_waste: { f: 'rgba(220,205,200,.3)', w: 3, h: 2, v: .22, wind: -.9 }, bg_abyss: { f: 'rgba(150,235,245,.35)', w: 3, h: 3, v: -.22, wind: 0, dot: 1 }, bg_origin: { f: 'rgba(255,90,100,.4)', w: 2, h: 5, v: -.3, wind: 0, dot: 1 } };
export class BattleView {
  constructor(cv, battle, bg) {
    Object.assign(this, { cv, b: battle, bg, x: cv.getContext('2d'), v: new Map(), fx: [], txt: [], speed: 1, shake: 0, active: null, targets: [], dead: false, t0: performance.now(), last: performance.now(), banner: null });
    this.rain = Array.from({ length: 46 }, () => [Math.random(), Math.random(), .6 + Math.random() * .8]);
    this.resize(); this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(cv); this.sync(); this.loop = this.loop.bind(this); requestAnimationFrame(this.loop);
  }
  destroy() { this.dead = true; this.ro.disconnect(); }
  resize() { const r = this.cv.getBoundingClientRect(), d = Math.min(3, devicePixelRatio || 1); if (!r.width) return; this.cv.width = r.width * d; this.cv.height = r.height * d; this.k = this.cv.width / W; this.H = this.cv.height / this.k; const hud = this.cv.parentElement.querySelector('.bt > .info')?.getBoundingClientRect(); this.top = ((hud ? hud.bottom - r.top : 50) + 5) * W / r.width; for (const v of this.v.values()) this.place(v); }
  sync() { // neue Einheiten (Welle) aufnehmen
    const ids = new Set(this.b.units.map(u => u.id)); for (const id of [...this.v.keys()]) if (!ids.has(id)) this.v.delete(id);
    for (const u of this.b.units) if (!this.v.has(u.id)) { const v = { u, hp: u.hp, off: u.side ? 160 : -160, ox: 0, oy: 0, flash: 0, alpha: 1, seed: u.id * 1.7, st: [] }; this.place(v); this.v.set(u.id, v); }
  }
  place(v) {
    const { u } = v, H = this.H, base = H * .57, step = Math.min(100, (H * .95 - base) / 2.6), n = u.slot;
    v.h = Math.min(182, H * .3) * (u.size || 1);
    if (u.boss) { v.x = 306; v.y = base + step * 1.15; }
    else { const col = [0, 1, 0, 1][n] ? 152 : 64; v.x = u.side ? W - col : col; v.y = base + step * [.35, 1.05, 1.75, 2.45][n]; if (u.side && this.b.waves[this.b.wave]?.some(w => w.boss)) { v.x = 366; v.y = base + step * 2.4; } }
    // Platz fuer Attackenname (30), Statussymbole und Balken ueber dem Kopf freihalten
    const tall = ANIM[u.key].f[0][2] * this.scale(v) + (u.fly || 0), room = v.y - this.top - 30 - 32; if (tall > room) v.h *= room / tall;
  }
  wait(ms) { return new Promise(r => setTimeout(r, ms / this.speed)); }
  tween(ms, f) { return new Promise(r => { const s = performance.now(), d = ms / this.speed, st = () => { if (this.dead) return r(); const t = Math.min(1, (performance.now() - s) / d); f(t); t < 1 ? requestAnimationFrame(st) : r(); }; st(); }); }
  // Skalierung der Posenbilder und Lage der ausgestreckten Hand/Muendung
  scale(v) { const { u } = v; return v.h / (u.boss ? 451 : u.key === 'drone' ? 150 : u.key === 'spider' ? 172 : 390) * (SPR[u.key]?.k || 1) * ANIM[u.key].s; }
  reach(v) { const f = ANIM[v.u.key].f[STRIKE]; return (f[1] - f[3]) * this.scale(v); }
  pose(v, p) { if (v.dying && p !== HURT) return; const n = ANIM[v.u.key].f.length; v.pose = p < n ? p : IDLE; v.pop = 1; }
  mid(v) { return [v.x + v.ox, v.y - v.h * (v.u.key === 'drone' ? .9 : .55)]; }
  burst(x, y, c, n = 12, sp = 3) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, s = (.3 + Math.random()) * sp; this.fx.push({ k: 'p', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1, c, l: 1, d: .03 + Math.random() * .03, s: 2 + (Math.random() * 3 | 0) }); } }
  say(id, text, color, big) { const v = this.v.get(id); if (!v) return; const [x, y] = this.mid(v); this.txt.push({ x: x + (Math.random() * 24 - 12), y: y - v.h * (v.u.boss ? .02 : .3), text, color, l: 1, big }); }

  async enter() { await this.tween(420, t => { for (const v of this.v.values()) v.off = (v.u.side ? 160 : -160) * (1 - t) ** 3; }); }
  async play(actor, i, ev) {
    const sk = actor.skills[i], v = this.v.get(actor.id), col = actor.glow || '#ff4a5a', dir = actor.side ? -1 : 1;
    this.banner = !actor.side || i ? { text: sk.name, l: 1, side: actor.side, color: col } : null;
    if (i === 2) { sfx.ult(); this.dim = 1; this.focus = actor.id; this.pose(v, POWER); for (let k = 0; k < 24; k++) this.fx.push({ k: 'p', x: v.x + Math.random() * 90 - 45, y: v.y, vx: 0, vy: -2 - Math.random() * 4, c: col, l: 1, d: .025, s: 3 }); await this.wait(560); }
    const hits = ev.filter(e => e.t === 'dmg'), rest = ev.filter(e => e.t !== 'dmg'), ids = [...new Set(hits.map(e => e.id))], single = ids.length === 1 && this.v.get(ids[0]);
    if (hits.length && sk.anim === 'melee' && single) {
      const dx = single.x - v.x - dir * (this.reach(v) * .8 + single.h * .1), dy = single.y - v.y + 1, rounds = hits.length;
      this.pose(v, WIND); await this.tween(170, t => { v.ox = -dir * 14 * t; });
      let g = 0; await this.tween(170, t => { const e = t * t; v.ox = -dir * 14 * (1 - e) + dx * e; v.oy = dy * e; if (t > g) { g += .22; this.ghost(v, col); } });
      for (let n = 0; n < rounds; n++) {
        if (n) { this.pose(v, WIND); await this.wait(70); } this.pose(v, STRIKE); await this.wait(45);
        this.fx.push({ k: 'slash', x: single.x, y: this.mid(single)[1], c: col, l: 1, d: .09, r: n % 2 ? 3 : Math.random() }); this.hit(hits[n], col); v.ox += dir * 4; await this.wait(rounds > 1 ? 110 : 230);
      }
      this.pose(v, IDLE); const ex = v.ox; await this.tween(210, t => { v.ox = ex * (1 - t); v.oy = dy * (1 - t) - Math.sin(t * Math.PI) * 16; });
    } else if (hits.length) {
      const cast = sk.anim === 'cast', brawler = actor.boss && actor.skills[0].anim === 'melee', p = sk.drone || cast || brawler ? POWER : STRIKE; // Nahkampf-Bosse feuern aus der Brust
      if (i !== 2) { this.pose(v, WIND); await this.tween(190, t => { v.ox = -dir * 6 * t; }); }
      const rounds = Math.max(...hits.map(h => (h.hit || 0))) + 1;
      for (let r = 0; r < rounds; r++) {
        const now = hits.filter(h => (h.hit || 0) === r); this.pose(v, p); sfx.laser(); if (p === STRIKE) v.ox = -dir * 12;
        for (const h of now) {
          const t = this.v.get(h.id), [tx, ty] = this.mid(t); let sx = v.x + v.ox + dir * this.reach(v) * .9, sy = v.y - v.h * (actor.fly ? .8 : actor.boss ? .8 : .62); if (sk.drone) [sx, sy] = this.drone(v); if (brawler) [sx, sy] = this.mid(v);
          this.fx.push(cast ? { k: 'pillar', x: tx, y: t.y, c: col, l: 1, d: .045 } : { k: 'beam', x: sx, y: sy, x2: tx, y2: ty, c: col, l: 1, d: .08 }); if (!cast) this.burst(sx, sy, col, 6, 2);
        }
        await this.wait(cast ? 140 : 60); now.forEach(h => this.hit(h, col)); if (rounds > 1) { await this.wait(90); this.pose(v, WIND); await this.wait(60); }
      }
      await this.wait(120); const ex = v.ox; await this.tween(150, t => { v.ox = ex * (1 - t); });
    } else { this.pose(v, POWER); this.burst(...this.mid(v), col, 14); await this.wait(280); }
    this.effects(rest); this.dim = 0; this.focus = null; await this.wait(hits.length > 1 || rest.length ? 330 : 240); this.pose(v, IDLE); v.ox = v.oy = 0;
  }
  ghost(v, c) { if (!still) this.fx.push({ k: 'ghost', v, x: v.x + v.ox, y: v.y + v.oy, p: v.pose, c, l: .6, d: .05 }); }
  hit(e, col) {
    const v = this.v.get(e.id); if (!v) return; v.hp = e.hp; v.flash = 1; this.pose(v, HURT); clearTimeout(v.back); v.back = setTimeout(() => { if (!v.dying) this.pose(v, IDLE); }, 340 / this.speed); v.kick = v.u.boss ? 3 : e.crit ? 14 : 8; this.shake = still ? 0 : e.crit ? 7 : 3; e.crit ? sfx.crit() : sfx.hit(); this.burst(...this.mid(v), col, e.crit ? 18 : 9);
    this.say(e.id, e.val || !e.absorbed ? String(e.val) : T('Blocked'), e.dot ? e.color || '#ff7a30' : e.em > 1 ? '#ffe060' : e.em < 1 ? '#a8b0c0' : '#ffffff', e.crit); if (!e.dot && e.val && e.em !== 1) this.txt.at(-1).em = e.em; if (e.dead) { v.dying = 1; v.pose = ANIM[v.u.key].f[HURT] ? HURT : IDLE; this.burst(...this.mid(v), '#ffffff', 22, 5); }
  }
  effects(ev) {
    let healed = 0; const off = {};
    for (const e of ev) {
      if (e.t === 'dmg') this.hit(e, '#ff5020');
      if (e.t === 'heal' && e.val) { const v = this.v.get(e.id); if (v) { v.hp = e.hp; this.say(e.id, '+' + e.val, '#5dffa8'); this.burst(...this.mid(v), '#5dffa8', 8, 2); healed = 1; } }
      if (e.t === 'status') { off[e.id] = (off[e.id] || 0) + 1; this.say(e.id, STATUS[e.type].name, STATUS[e.type].color); this.txt[this.txt.length - 1].y += off[e.id] * 16; }
      if (e.t === 'text') this.say(e.id, T(e.text), e.color);
    } if (healed) sfx.heal();
  }
  drone(v) { const t = (performance.now() - this.t0) / 1000; return [v.x + v.ox + 46, v.y + v.oy - v.h * .84 + (still ? 0 : Math.sin(t * 2.2) * 5)]; }
  pick(cx, cy) { const r = this.cv.getBoundingClientRect(), x = (cx - r.left) / r.width * W, y = (cy - r.top) / r.height * this.H; let best = null, bd = 75; for (const v of this.v.values()) { if (!this.targets.includes(v.u.id)) continue; const [mx, my] = this.mid(v), d = Math.hypot((mx - x) * (v.u.boss ? .5 : 1), (my - y) * .7); if (d < bd) { bd = d; best = v.u.id; } } return best; }

  loop(now) {
    if (this.dead) return; const x = this.x, dt = Math.min(3, (now - this.last) / 16.7) * Math.max(1, this.speed * .8), t = (now - this.t0) / 1000; this.last = now; const H = this.H;
    x.setTransform(this.k, 0, 0, this.k, 0, 0); x.imageSmoothingEnabled = false;
    this.shake *= .85 ** dt; if (this.shake > .3) x.translate((Math.random() - .5) * this.shake, (Math.random() - .5) * this.shake);
    const bg = imgs[this.bg]; const sky = SKY[this.bg]; { const s = Math.max(W / bg.width, H / bg.height) * 1.02, X = (W - bg.width * s) / 2, Y = (H * .53) - bg.height * s * .521 > 0 ? 0 : Math.max(H - bg.height * s, H * .53 - bg.height * s * .521), w = bg.width * s, h = bg.height * s; x.drawImage(bg, X, Y, w, h);
      if (sky?.path) { const p = sky.path; x.save(); x.beginPath(); if (p.r) x.arc(X + p.x * w, Y + p.y * h, p.r * w, 0, 7); else p.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](X + a * w, Y + b * h)); x.clip(); this.weather(x, sky, dt); x.restore(); } }
    this.dimA = (this.dimA || 0) + ((this.dim ? .62 : 0) - (this.dimA || 0)) * .2 * dt; if (this.dimA > .02) { x.fillStyle = `rgba(6,6,16,${this.dimA})`; x.fillRect(-9, -9, W + 18, H + 18); }
    // Reihenfolge nur nach Bodenhoehe: wer weiter hinten steht, bleibt auch beim Angriff hinter den Vorderen
    const list = [...this.v.values()].sort((a, b) => a.y + a.oy - b.y - b.oy);
    for (const v of list) this.unit(x, v, t, dt);
    this.fx = this.fx.filter(p => (p.l -= p.d * dt) > 0);
    for (const p of this.fx) {
      x.globalAlpha = Math.min(1, p.l * 1.6); x.fillStyle = x.strokeStyle = p.c;
      if (p.k === 'p') { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += .12 * dt; x.fillRect(p.x | 0, p.y | 0, p.s, p.s); }
      if (p.k === 'ghost') { x.globalAlpha = p.l * .5; this.sprite(x, p.v, p.x, p.y, p.p, 1); }
      if (p.k === 'beam') { const n = Math.hypot(p.x2 - p.x, p.y2 - p.y) / 4; for (let i = 0; i < n; i++) { const q = i / n, s = 3 + p.l * 4; x.fillStyle = p.c; x.fillRect((p.x + (p.x2 - p.x) * q - s / 2) | 0, (p.y + (p.y2 - p.y) * q - s / 2) | 0, s, s); x.fillStyle = '#fff'; x.fillRect((p.x + (p.x2 - p.x) * q - 1) | 0, (p.y + (p.y2 - p.y) * q - 1) | 0, 3, 3); } }
      if (p.k === 'pillar') { const w = 44 * p.l; x.globalAlpha *= .6; x.fillRect(p.x - w / 2, p.y - 190, w, 194); x.fillStyle = '#fff'; x.fillRect(p.x - w / 6, p.y - 190, w / 3, 194); }
      if (p.k === 'slash') { x.save(); x.translate(p.x, p.y); x.rotate(-.9 + p.r * .5); for (let i = -9; i < 9; i++) { const s = (9 - Math.abs(i)) * p.l; x.fillStyle = i % 3 ? p.c : '#fff'; x.fillRect(i * 6, -s / 2, 6, s); } x.restore(); }
    } x.globalAlpha = 1;
    if (sky && !sky.path) this.weather(x, sky, dt);
    x.textAlign = 'center'; this.txt = this.txt.filter(p => (p.l -= .018 * dt) > 0);
    for (const p of this.txt) { p.y -= .7 * dt; x.globalAlpha = Math.min(1, p.l * 2.5); const X = Math.max(44, Math.min(W - 44, p.x)), z = p.big ? 27 : /^\+?\d/.test(p.text) ? 20 : 14; this.text(p.text, X, p.y, z, p.color); if (p.em) this.mark(x, X - x.measureText(p.text).width / 2 - 10, p.y - z * .38, p.em > 1); } x.globalAlpha = 1;
    if (this.banner && (this.banner.l -= .016 * dt) > 0) { const n = this.banner, a = Math.min(1, n.l * 3); x.globalAlpha = a; x.fillStyle = 'rgba(10,11,20,.8)'; x.fillRect(0, this.top, W, 30); x.fillStyle = n.color; x.fillRect(0, this.top, W, 2); x.fillRect(0, this.top + 28, W, 2); this.text(n.text, W / 2, this.top + 21, 19, '#fff'); x.globalAlpha = 1; }
    requestAnimationFrame(this.loop);
  }
  weather(x, k, dt) {
    if (still) return; x.fillStyle = k.f; for (const r of this.rain) { r[1] += .02 * r[2] * k.v * dt; r[0] += .008 * r[2] * k.wind * dt; if (r[1] > 1 || r[1] < 0) { r[1] = r[1] < 0 ? 1 : 0; r[0] = Math.random(); } if (r[0] < 0) r[0] = 1; const s = k.dot ? r[2] : 1; x.fillRect(r[0] * W | 0, r[1] * this.H | 0, k.w * s, k.h * r[2]); }
  }
  // Elementvorteil: gruener Pfeil hoch, Nachteil: roter Pfeil runter
  mark(x, X, Y, up) { for (const [o, c] of [[2, '#0a0b12'], [0, up ? '#5dffa8' : '#ff6a6a']]) { x.fillStyle = c; for (let k = 0; k < 4; k++) x.fillRect(X - 2 - k * 2 - o, Y + (up ? k * 2 - 6 : 4 - k * 2) - o, 4 + k * 4 + o * 2, 2 + o * 2); x.fillRect(X - 2 - o, Y + (up ? 2 : -6) - o, 4 + o * 2, 4 + o * 2); } }
  text(s, X, Y, size, c) { const x = this.x; x.font = `${size * 1.25 | 0}px "Jersey 10", monospace`; x.lineWidth = 4; x.lineJoin = 'round'; x.strokeStyle = '#0a0b12'; x.strokeText(s, X, Y); x.fillStyle = c; x.fillText(s, X, Y); }
  sprite(x, v, X, Y, p, white, sy = 1) {
    const { u } = v, A = ANIM[u.key], f = A.f[p] || A.f[0], s = this.scale(v), k = 'anim/' + u.key;
    x.save(); x.translate(X, Y); x.scale(u.side ? -1 : 1, 1); x.drawImage(white ? flash(k) : imgs[k], f[0], A.H - f[2], f[1], f[2], -f[3] * s, -f[2] * s * sy, f[1] * s, f[2] * s * sy); x.restore();
  }
  unit(x, v, t, dt) {
    const { u } = v, live = u.alive || !v.dying; if (v.dying) { v.alpha -= .03 * dt; if (v.alpha <= 0) return; }
    const p = v.pose || 0, f0 = ANIM[u.key].f[0], s = this.scale(v), w = f0[1] * s, h = f0[2] * s, dir = u.side ? -1 : 1; v.kick = (v.kick || 0) * .86 ** dt; v.pop = (v.pop || 0) * .8 ** dt;
    const X = v.x + v.ox + v.off - dir * v.kick, Y = v.y + v.oy, br = still || !live ? 0 : (p ? 0 : Math.sin(t * 2.3 + v.seed) * .012) - v.pop * .05, fly = u.fly ? u.fly + (still ? 0 : Math.sin(t * 2 + v.seed) * 5) : 0;
    x.globalAlpha = v.alpha * .45; x.fillStyle = '#05060c'; for (let k = 0; k < 4; k++) x.fillRect(X - w * (.42 - k * .07), Y - 5 + k * 3 - 3, w * (.84 - k * .14), 3); x.globalAlpha = v.alpha;
    if (this.active === u.id && !v.ox && !p) { x.fillStyle = u.glow || '#ffa020'; const q = 1 + (still ? 0 : Math.sin(t * 6) * .06); for (const j of [-1, 1]) x.fillRect(X - w * .5 * q, Y + 3 * j, w * q, 2); }
    this.sprite(x, v, X, Y - fly, p, 0, 1 + br); if (v.flash > .3) { x.globalAlpha = v.alpha * (u.boss || still ? .2 : .32); this.sprite(x, v, X, Y - fly, p, 1, 1 + br); x.globalAlpha = v.alpha; } v.flash -= .11 * dt;
    if (u.key === 'vexa' && live) { const [dx, dy] = this.drone(v), g = imgs.glimm, q = v.h / 390; x.drawImage(g, dx + v.off - 12, dy - 14, g.width * q * 1.15, g.height * q * 1.15); }
    if (live && this.coach && this.focusTarget === u.id) { x.strokeStyle = '#ffe060'; x.lineWidth = 3; const q = still ? 6 : 6 + Math.sin(t * 6) * 4; x.strokeRect(X - w / 2 - q, Y - fly - h - q, w + q * 2, h + q * 2); }
    if (live && this.targets.includes(u.id)) { const yy = Y - fly - h - 34 + (still ? 0 : Math.sin(t * 7) * 3), c = this.focusTarget === u.id ? '#ffe060' : '#ff4a5a'; x.fillStyle = c; for (let k = 0; k < 6; k++) x.fillRect(X - 12 + k * 2, yy + k * 2, 24 - k * 4, 2);
      const a = u.side && this.b.get(this.active), em = a ? elemMod(a.el, u.el) : 1; if (em !== 1) { x.textAlign = 'center'; this.text(em > 1 ? '+30%' : '-20%', X, yy - 5, 15, em > 1 ? '#5dffa8' : '#ff8a90'); } }
    if (live) this.bars(x, u, v, X, Y - fly - h - 9); x.globalAlpha = 1;
  }
  bars(x, u, v, X, Y) {
    const bw = u.boss ? 130 : 62, l = X - bw / 2; v.show = (v.show ?? v.hp) + (v.hp - (v.show ?? v.hp)) * .12;
    x.fillStyle = '#0a0b12'; x.fillRect(l - 2, Y - 2, bw + 4, 13); x.fillStyle = '#e8e0d0'; x.fillRect(l, Y, bw * v.show / u.max, 6); x.fillStyle = u.side ? '#ff4a5a' : '#4fd88a'; x.fillRect(l, Y, bw * Math.max(0, v.hp) / u.max, 6);
    const sh = u.st.find(s => s.type === 'shield'); if (sh) { x.fillStyle = '#a0e8ff'; x.fillRect(l, Y, bw * Math.min(1, sh.val / u.max), 2); }
    x.fillStyle = '#ffc040'; x.fillRect(l, Y + 7, bw * Math.min(1, u.tm / 1000), 2);
    x.fillStyle = '#0a0b12'; x.fillRect(l - 13, Y - 3, 12, 14); x.fillStyle = ELEMENTS[u.el].color; x.fillRect(l - 11, Y - 1, 8, 10);
    u.st.slice(0, 5).forEach((s, i) => { const S = STATUS[s.type]; x.fillStyle = '#0a0b12'; x.fillRect(l + i * 14, Y - 17, 13, 14); x.fillStyle = S.color; x.fillRect(l + i * 14 + 1, Y - 16, 11, 12); x.fillStyle = '#0a0b12'; x.font = '700 11px "Chakra Petch", sans-serif'; x.textAlign = 'center'; x.fillText(S.icon, l + i * 14 + 6.5, Y - 6); });
  }
}
