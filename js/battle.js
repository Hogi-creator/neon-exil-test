// Rundenkampf mit Tempo-Leiste. Ohne DOM, dadurch testbar und spaeter serverseitig pruefbar.
import { ELEMENTS, STATUS } from './data.js';
export function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const elemMod = (a, b) => ELEMENTS[a].beats === b ? 1.3 : ELEMENTS[b].beats === a ? .8 : 1;

export const FRONT = .75; // Anteil der Einzelangriffe, die auf die vordere Reihe gehen

export class Battle {
  // allies/waves: [{key,name,el,hp,atk,def,spd,crit,skills,...}]
  constructor(allies, waves, { seed = Date.now(), maxTurns = 300, foeTurnLimit = 0 } = {}) {
    this.rand = rng(seed); this.uid = 0; this.turn = 0; this.maxTurns = maxTurns; this.foeTurnLimit = foeTurnLimit; this.foeTurns = 0;
    this.waves = waves; this.wave = 0; this.result = null; this.damageDone = 0;
    this.units = [...allies.map((u, i) => this.make(u, 0, i)), ...waves[0].map((u, i) => this.make(u, 1, i))];
  }
  make(u, side, slot) { return { ...u, id: ++this.uid, side, slot, max: Math.round(u.hp), hp: Math.round(u.hp), tm: this.rand() * 200, energy: side ? 0 : 30, front: slot % 2 === 1, cds: u.skills.map(() => 0), st: [], alive: true }; }
  side(s) { return this.units.filter(u => u.side === s && u.alive); }
  // Anteil der Gegner-LP aller Wellen, der schon weg ist (0..1). Heilung der Gegner zaehlt zurueck.
  progress() {
    const all = this.waves.flat().reduce((a, w) => a + w.hp, 0), rest = this.side(1).reduce((a, u) => a + u.hp, 0) + this.waves.slice(this.wave + 1).flat().reduce((a, w) => a + w.hp, 0);
    return Math.max(0, Math.min(1, 1 - rest / all));
  }
  get(id) { return this.units.find(u => u.id === id); }
  has(u, t) { return u.st.find(s => s.type === t); }
  stat(u, k) { const up = this.has(u, k + 'Up'), dn = this.has(u, k + 'Down'); const p = k === 'spd' ? .25 : k === 'def' ? .5 : .35; return u[k] * (1 + (up ? p : 0) - (dn ? p : 0)); }

  // Bringt die naechste Einheit an den Zug. Liefert {actor, events, skip}
  next() {
    if (this.result) return null;
    const live = this.units.filter(u => u.alive);
    const dt = Math.max(0, Math.min(...live.map(u => (1000 - u.tm) / this.stat(u, 'spd'))));
    for (const u of live) u.tm += this.stat(u, 'spd') * dt;
    const actor = live.reduce((a, b) => b.tm > a.tm ? b : a); actor.tm = 0; this.turn++;
    const events = [];
    for (const s of actor.st) {
      if (s.type === 'burn') this.hurt(actor, Math.min(actor.max * .05, (s.val || actor.max * .05)), events, { dot: true });
      if (s.type === 'poison' && actor.alive) this.hurt(actor, Math.min(actor.max * .04, s.val), events, { dot: true, color: STATUS.poison.color });
      if (s.type === 'regen' && actor.alive) this.heal(actor, actor.max * .08, events);
      if (!actor.alive) break;
    }
    const stunned = actor.alive && this.has(actor, 'stun');
    if (stunned) events.push({ t: 'text', id: actor.id, text: 'Stunned', color: STATUS.stun.color });
    const skip = !actor.alive || !!stunned;
    if (skip) this.endTurn(actor, events);
    return { actor, events, skip };
  }
  ready(u, i) { return i === 2 ? u.energy >= 100 : u.cds[i] === 0; }
  targets(u, sk) {
    const foes = this.side(1 - u.side), mates = this.side(u.side);
    if (sk.target === 'foe') { const t = foes.filter(f => this.has(f, 'taunt')); return t.length ? t : foes; }
    return sk.target === 'foes' ? foes : sk.target === 'self' ? [u] : mates;
  }
  // Einfache KI: liefert [skillIndex, targetId]
  choose(u) {
    const order = u.skills.length > 2 ? [2, 1, 0] : [1, 0];
    for (const i of order) {
      const sk = u.skills[i]; if (!sk || !this.ready(u, i)) continue;
      const mates = this.side(u.side), low = Math.min(...mates.map(m => m.hp / m.max));
      if (i && sk.heal && low > (sk.target === 'ally' ? .7 : .75)) continue;
      return [i, this.bestTarget(u, sk)];
    }
    return [0, this.bestTarget(u, u.skills[0])];
  }
  bestTarget(u, sk) {
    const c = this.targets(u, sk);
    if (sk.target === 'ally') return c.reduce((a, b) => b.hp / b.max < a.hp / a.max ? b : a).id;
    if (sk.target !== 'foe') return c[0].id;
    if (u.side) { // Gegner greifen meist die vordere Reihe an, solange dort jemand steht
      const front = c.filter(t => t.front), row = front.length && this.rand() < FRONT ? front : c.filter(t => !t.front), pool = row.length ? row : c; return pool[Math.floor(this.rand() * pool.length)].id;
    }
    const score = t => elemMod(u.el, t.el) * 1.2 - t.hp / t.max;
    return c.reduce((a, b) => score(b) > score(a) ? b : a).id;
  }
  act(u, i, targetId) {
    const sk = u.skills[i], ev = [], pool = this.targets(u, sk);
    const list = sk.target === 'foe' || sk.target === 'ally' ? [pool.find(t => t.id === targetId) || pool[0]] : pool;
    if (i === 2) u.energy = 0; else { u.energy = Math.min(100, u.energy + 25); if (sk.cd) u.cds[i] = sk.cd + 1; }
    let dealt = 0; for (const t of list) {
      for (let h = 0; h < sk.hits && sk.mult && t.alive; h++) dealt += this.strike(u, t, sk, ev, h);
      if (sk.cleanse) t.st = t.st.filter(s => STATUS[s.type].good);
      if (sk.energy) t.energy = Math.min(100, t.energy + sk.energy);
      if (sk.heal && t.alive) this.heal(t, t.max * sk.heal, ev);
      for (const [type, ch, turns, val] of sk.fx) if (val !== 'self' && t.alive && this.rand() < ch * (type !== 'stun' ? 1 : t.boss ? .3 : t.mini ? .6 : 1)) this.apply(t, type, turns, val, u, ev);
    }
    if (sk.drain && dealt) this.heal(u, dealt * sk.drain, ev);
    for (const [type, , turns, val] of sk.fx) if (val === 'self') this.apply(u, type, turns, 0, u, ev);
    this.endTurn(u, ev); return ev;
  }
  strike(u, t, sk, ev, hit) {
    const atk = this.stat(u, 'atk'), def = this.stat(t, 'def') * (1 - (sk.pierce || 0)), crit = this.rand() < (u.crit || .12) + (sk.critAdd || 0);
    const em = elemMod(u.el, t.el);
    return this.hurt(t, atk * sk.mult * 1.5 * atk / (atk + def) * em * (crit ? 1.6 : 1) * (.93 + this.rand() * .14), ev, { crit, em, hit });
  }
  hurt(t, v, ev, o = {}) {
    if (this.turn > 60) v *= 1 + (this.turn - 60) * .02; // Ermüdung: verhindert endlose Heilkämpfe
    v = Math.max(1, Math.round(v)); const sh = this.has(t, 'shield'); let ab = 0;
    if (sh && !o.dot) { ab = Math.min(sh.val, v); sh.val -= ab; if (sh.val <= 0) t.st = t.st.filter(s => s !== sh); }
    const real = Math.min(t.hp, v - ab); t.hp -= real; if (t.side) this.damageDone += real;
    t.energy = Math.min(100, t.energy + (o.dot ? 0 : 8));
    if (t.hp <= 0) { t.alive = false; t.st = []; }
    ev.push({ t: 'dmg', id: t.id, val: v - ab, absorbed: ab, hp: t.hp, dead: !t.alive, ...o }); return real;
  }
  heal(t, v, ev) { if (this.has(t, 'poison')) v /= 2; v = Math.round(Math.min(t.max - t.hp, v)); t.hp += v; ev.push({ t: 'heal', id: t.id, val: v, hp: t.hp }); }
  apply(t, type, turns, val, src, ev) {
    const v = type === 'shield' ? Math.round(t.max * val) : type === 'burn' ? src.atk * .45 : type === 'poison' ? src.atk * .35 : 0, cur = this.has(t, type);
    if (cur) { cur.turns = Math.max(cur.turns, turns); cur.val = Math.max(cur.val, v); } else t.st.push({ type, turns, val: v });
    ev.push({ t: 'status', id: t.id, type });
  }
  endTurn(u, ev) {
    for (const s of u.st) s.turns--; u.st = u.st.filter(s => s.turns > 0); u.cds = u.cds.map(c => Math.max(0, c - 1));
    if (u.side) this.foeTurns++;
    if (!this.side(0).length) this.result = 'lose';
    else if (!this.side(1).length) {
      if (++this.wave < this.waves.length) {
        this.units = this.units.filter(x => !x.side); this.units.push(...this.waves[this.wave].map((w, i) => this.make(w, 1, i)));
        for (const a of this.side(0)) this.heal(a, a.max * .15, ev); ev.push({ t: 'wave', n: this.wave + 1 });
      } else this.result = 'win';
    } else if (this.turn >= this.maxTurns || (this.foeTurnLimit && this.foeTurns >= this.foeTurnLimit)) this.result = this.foeTurnLimit ? 'time' : 'lose';
    if (this.result) ev.push({ t: 'end', result: this.result });
  }
  // Kompletter Auto-Kampf ohne Darstellung (Tests, Balancing)
  run() { while (!this.result) { const n = this.next(); if (!n.skip) this.act(n.actor, ...this.choose(n.actor)); } return this.result; }
}
