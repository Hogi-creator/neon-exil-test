// Spielstand, Fortschritt, Wirtschaft. Ohne DOM.
import { ELEMENTS, HEROES, ENEMIES, CHAPTERS, GEAR_SLOTS, RATES, STAR_COST, QUESTS, WEEKLY, ACHIEVEMENTS } from './data.js';
import { T } from './i18n.js'; import { AD_PLACEMENTS } from './monetize.js'; import { Battle } from './battle.js';
export const KEY = 'neon-exil-save', AFK_CAP = 12 * 3600e3, RAID_TRIES = 3, RAID_LIMIT = 14, GEAR_MAX = 10, BAG_MAX = 80, FUSE = 5, VERSION = '0.7.4';
const H = 3600e3;
export const day = (t = Date.now()) => { const d = new Date(t); return d.getFullYear() * 1e4 + (d.getMonth() + 1) * 100 + d.getDate(); };
export function fresh(now = Date.now()) {
  return { v: 1, credits: 600, cores: 120, scrap: 20, signals: 0, stage: 1, afk: now, heroes: { vexa: H0() }, team: ['vexa'], gear: [], gid: 0,
    boosts: { power: 0, loot: 0 }, pity: { e: 0, l: 0 }, daily: null, weekly: null, life: {}, got: {}, auto: false, speed: 1, sound: true, seen: {}, guide: 0, story: true, told: 0, formed: false };
}
const H0 = () => ({ lvl: 1, star: 1, shards: 0, gear: {} });
export function normalize(s, now = Date.now()) {
  const f = fresh(now); s = { ...f, ...s, boosts: { ...f.boosts, ...s.boosts }, pity: { ...f.pity, ...s.pity }, life: { ...s.life }, got: { ...s.got } };
  if (s.afk > now) s.afk = now; // Uhr zurueckgestellt
  if (!s.formed) s.team = arrange(s.team); // Spielstaende von vor der Aufstellung
  rollDay(s, now); return s;
}
export const week = (t = Date.now()) => { const d = new Date(t); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return day(d); }; // Montag der Woche
export function rollDay(s, now = Date.now()) {
  if (s.daily?.day !== day(now)) { s.daily = { day: day(now), raid: 0, extraRaid: 0, ads: {}, q: {}, claimed: {} }; s.life.days = (s.life.days || 0) + 1; }
  if (s.weekly?.week !== week(now)) s.weekly = { week: week(now), q: {}, claimed: {} }; return s.daily;
}

// Regel: Boosts gelten nur fuer den eigenen Fortschritt. Kaempfe gegen andere Spieler (Arena) nehmen immer arenaUnits().
export const arenaUnits = s => allyUnits(s, Date.now(), false);
export const boosted = (s, k, now = Date.now()) => s.boosts[k] > now;
export const addBoost = (s, [k, ms], now = Date.now()) => { s.boosts[k] = Math.max(now, s.boosts[k]) + ms; };
export const levelCap = h => 20 + h.star * 20;
export const gearValue = g => g.slot === 'chip' ? Math.round(2 + g.rar * 3 + g.lvl * (.4 + g.rar * .3)) : Math.round((5 + g.rar * 6) * (1 + g.lvl * .15));
// Ersatzhelden teilen automatisch das Level des viertstaerksten Helden (hoechstens bis zu ihrer Sterngrenze)
export const sharedLevel = s => Object.values(s.heroes).map(h => h.lvl).sort((a, b) => b - a)[3] || 1;
export const heroLevel = (s, k) => { const h = s.heroes[k]; return h ? Math.max(h.lvl, Math.min(sharedLevel(s), levelCap(h))) : 1; };
export function heroStats(s, key, now = Date.now(), withBoost = true) {
  const b = HEROES[key], h = s.heroes[key] || H0(), m = (1 + .085 * (heroLevel(s, key) - 1)) * (1 + .16 * (h.star - 1)) * (withBoost && boosted(s, 'power', now) ? 2 : 1);
  const g = { atk: 0, hp: 0, def: 0, spd: 0 };
  for (const slot in GEAR_SLOTS) { const it = s.gear.find(x => x.id === h.gear[slot]); if (it) g[GEAR_SLOTS[slot].stat] += gearValue(it); }
  return { hp: Math.round(b.hp * m * (1 + g.hp / 100)), atk: Math.round(b.atk * m * (1 + g.atk / 100)), def: Math.round(b.def * m * (1 + g.def / 100)), spd: b.spd + g.spd, crit: b.crit || .12 };
}
export const power = x => Math.round((x.hp * .3 + x.atk * 3 + x.def * 2) * x.spd / 100 / 5);
export const heroPower = (s, k, now) => power(heroStats(s, k, now));
export const teamPower = (s, now) => s.team.reduce((a, k) => a + heroPower(s, k, now), 0);
export const allyUnits = (s, now, withBoost = true) => s.team.map(k => ({ key: k, ...HEROES[k], ...heroStats(s, k, now, withBoost) }));

// ---- Kampagne: 10 Level je Kapitel, danach endlos ----
export function stageInfo(n) {
  const c = Math.floor((n - 1) / 10), i = (n - 1) % 10 + 1, ch = CHAPTERS[c % CHAPTERS.length], deep = c >= CHAPTERS.length;
  // Im letzten Kapitel (recall) wartet in jedem Level ein frueherer Endboss und bringt sein Element mit
  const guest = ch.recall && i < 10 ? CHAPTERS[i - 1].boss : null, bossKey = guest || ch.boss, el = ENEMIES[bossKey].el;
  return { n, chapter: c + 1, i, ch, guest, bossKey, el, boss: i === 10, mini: i === 5, label: `${c + 1}-${i}`, name: deep ? T`Deep Net: ${ch.name}` : ch.name };
}
// Ab Level 60 waechst die Staerke nur noch sanft, damit Kapitel 7 bis 10 und das Tiefennetz schaffbar bleiben
const foeMult = n => (.42 + .15 * n) * Math.pow(1.016, Math.min(50, Math.max(0, n - 10))) * Math.pow(1.007, Math.max(0, n - 60));
// Gleichmaessiger Anstieg im Kapitel (ab Kapitel 3): frueher war x-6 ein Sprung und x-1 des naechsten Kapitels viel leichter
const EASE = [1.16, 1.18, 1.12, 1.12, 1.18, 1.13, 1.14, 1, 1.02, 1.02], RECALL = [1.1, .98, 1.04, 1, 1.02, .92, 1, .95, .9, .96];
function foe(key, n, k = 1) { const e = ENEMIES[key], m = foeMult(n) * k; return { key, ...e, hp: e.hp * m, atk: e.atk * m, def: e.def * m }; }
export const counter = el => Object.keys(ELEMENTS).find(k => ELEMENTS[k].beats === el);
export function stageWaves(n) {
  // 7 von 10 Plaetzen gehen ans Hauptelement; benachbarte Plaetze bekommen verschiedene Figuren
  const { ch, boss, mini, i, guest, el } = stageInfo(n), main = ch.recall ? ch.recall[el] : ch.foes, mix = ch.recall ? Object.keys(ELEMENTS).filter(e => e !== el).map(e => ch.recall[e][0]) : ch.mix;
  const p = j => { const l = (n * 3 + j * 7) % 10 < 3 ? mix : main; return l[(n + j) % l.length]; }, k = n <= 20 ? 1 : (ch.recall ? RECALL : EASE)[i - 1];
  if (guest) return [[mini ? foe(ch.mini, n, k * .8) : foe(p(0), n, k), foe(p(1), n, k)], [foe(guest, n, k), foe(p(3), n, k * .8)]];
  if (boss) return [[p(0), p(1), p(2)].map(f => foe(f, n, k * .9)), [foe(ch.boss, n, k), foe(p(3), n, k * .8)]];
  if (mini) return [[p(0), p(1)].map(f => foe(f, n, k)), [foe(p(3), n, k * .8), foe(ch.mini, n, k)]];
  const c = n === 1 ? [1, 1] : n === 2 ? [1, 2] : n < 6 ? [2, 2] : i < (n < 20 ? 6 : 3) ? [2, 3] : n < 20 || i < 8 ? [3, 3] : [3, 4];
  return c.map((cnt, w) => Array.from({ length: cnt }, (_, j) => foe(p(j + w * 3), n, k)));
}
// Uebungskampf mit festem Startteam: unabhaengig vom Spielstand, ohne Belohnung
export const trainUnits = () => { const s = { heroes: { vexa: H0() }, team: ['vexa'], gear: [], boosts: { power: 0 } }; return allyUnits(s); };
export const stagePower = n => { const w = stageWaves(n); return Math.round(Math.max(...w.map(x => x.reduce((a, f) => a + power({ ...f }), 0)))); };
export function stageReward(n) { const b = n % 10 === 0, m = n % 10 === 5, k = b ? 3 : m ? 1.8 : 1; return { credits: Math.round((150 + 26 * n) * k), cores: Math.round((26 + 5 * n) * k), signals: b ? 5 : m ? 2 : 0 }; }
export const STORY_HEROES = { 2: 'orin', 4: 'lumen', 5: 'brakk', 12: 'mirra', 25: 'echo' };
export function winStage(s, rand = Math.random) {
  const n = s.stage, r = stageReward(n), out = { ...r, gear: [], hero: null, isNew: false };
  give(s, r); if (n % 10 % 3 === 0 || n % 5 === 0) out.gear.push(dropGear(s, n, rand, n % 10 === 0 ? 1 : 0));
  if (STORY_HEROES[n]) { out.hero = STORY_HEROES[n]; if (!s.heroes[out.hero]) { out.isNew = true; s.heroes[out.hero] = H0(); join(s, out.hero); } else s.heroes[out.hero].shards += 20; }
  if (n === 2 && !s.guide) { out.signals += 5; out.gear.push(...welcome(s, 5)); }
  s.stage++; quest(s, 'win'); return out;
}
// Trostbeute nach einer Niederlage: bis zur Haelfte der Credits und Datenkerne, je nach Schaden. Das Tageslimit verhindert, dass
// absichtliches Verlieren mehr bringt als AFK-Beute. Keine Funkchips, keine Ausruestung.
export const LOSS_TRIES = 10, LOSS_SHARE = .5;
export const lossLeft = s => Math.max(0, LOSS_TRIES - (s.daily.lost || 0));
export function loseStage(s, part) {
  rollDay(s); const r = stageReward(s.stage), k = LOSS_SHARE * Math.max(0, Math.min(1, part)), out = { credits: Math.floor(r.credits * k), cores: Math.floor(r.cores * k) };
  if (!lossLeft(s) || !out.credits) return {}; s.daily.lost = (s.daily.lost || 0) + 1; give(s, out); return out;
}
// Willkommenspaket fuer die Menuefuehrung. guide: 0 = noch nicht, 1 = Funk erklaeren, 2 = Ausruestung erklaeren, 3 = fertig.
// Die Waffe ist immer besser als die getragene, damit das gefuehrte Anlegen nie schadet.
export function welcome(s, chips) {
  const cur = s.gear.find(g => g.id === s.heroes.vexa.gear.weapon), g = { id: ++s.gid, slot: 'weapon', rar: Math.max(1, cur?.rar || 0), lvl: cur ? Math.min(GEAR_MAX, cur.lvl + 1) : 0 };
  const rest = ['armor', 'implant', 'chip'].map(slot => ({ id: ++s.gid, slot, rar: 0, lvl: 0 })); // je ein graues Teil, damit alle Plaetze erklaert werden koennen
  s.gear.push(g, ...rest); s.signals += chips; s.guide = 1; s.gift = g.id; return [g, ...rest];
}
export const give = (s, r) => { for (const k of ['credits', 'cores', 'signals', 'scrap']) s[k] += r[k] || 0; };

// ---- AFK ----
export const afkRate = s => ({ credits: 420 * (1 + s.stage * .16), cores: 72 * (1 + s.stage * .16), signals: .25, scrap: 4 + s.stage * .15 }); // je Stunde
export function afkPending(s, now = Date.now()) {
  const ms = Math.max(0, Math.min(AFK_CAP, now - s.afk)); return { ms, full: ms >= AFK_CAP, ...lootFor(s, ms, now - ms, now) };
}
function lootFor(s, ms, from, to) {
  // Beute-Boost zaehlt nur fuer die Zeit, in der er lief (Dauer vor Ablauf)
  const b = s.boosts.loot, start = s.lootFrom || 0, over = Math.max(0, Math.min(to, b) - Math.max(from, start)), h = (ms + Math.min(ms, over)) / H, r = afkRate(s);
  return { credits: Math.floor(r.credits * h), cores: Math.floor(r.cores * h), scrap: Math.floor(r.scrap * h), signals: Math.floor(r.signals * h), hours: h };
}
export function startLoot(s, ms, now = Date.now()) { if (!boosted(s, 'loot', now)) s.lootFrom = now; addBoost(s, ['loot', ms], now); }
export function collectAfk(s, now = Date.now(), rand = Math.random) {
  const p = afkPending(s, now); if (p.ms < 60e3) return null;
  give(s, p); p.gear = []; for (let h = p.hours; h > 0; h -= 2) if (rand() < Math.min(1, h / 2) * .8) p.gear.push(dropGear(s, s.stage, rand));
  // Restzeit bis zum naechsten Funkchip nicht verfallen lassen
  s.afk = now; s.carry = (s.carry || 0) + afkRate(s).signals * p.hours - p.signals; const extra = Math.floor(s.carry); s.carry -= extra; s.signals += extra; p.signals += extra;
  quest(s, 'afk'); return p;
}
export function warp(s, rand = Math.random, now = Date.now()) {
  const h = boosted(s, 'loot', now) ? 4 : 2, r = afkRate(s), p = { credits: Math.floor(r.credits * h), cores: Math.floor(r.cores * h), scrap: Math.floor(r.scrap * h), signals: Math.floor(r.signals * h), gear: [dropGear(s, s.stage, rand)] };
  give(s, p); return p;
}

// ---- Helden ----
export const levelCost = l => ({ credits: Math.round(55 * Math.pow(l, 1.32)), cores: Math.round(10 * Math.pow(l, 1.3)) });
// Wer ein geteiltes Level hat, tauscht vor dem Aufstieg das eigene mit dem viertstaerksten Helden: Niemand verliert dabei Level.
export function levelUp(s, k) {
  const h = s.heroes[k], l = heroLevel(s, k), c = levelCost(l); if (l >= levelCap(h) || s.credits < c.credits || s.cores < c.cores) return false;
  if (l > h.lvl) { const d = Object.values(s.heroes).find(x => x.lvl === l); d.lvl = h.lvl; h.lvl = l; }
  s.credits -= c.credits; s.cores -= c.cores; h.lvl++; quest(s, 'level'); return true;
}
export function starUp(s, k) { const h = s.heroes[k], c = STAR_COST[h.star]; if (!c || h.shards < c) return false; h.shards -= c; h.star++; return true; }
export function toggleTeam(s, k) { const i = s.team.indexOf(k); if (i >= 0) { if (s.team.length < 2) return false; s.team.splice(i, 1); } else { if (s.team.length >= 4) return false; join(s, k); return true; } if (!s.formed) s.team = arrange(s.team); return true; }
// Aufstellung: Platz 0 und 2 stehen hinten, 1 und 3 vorne. Bis der Spieler selbst umstellt (formed), ordnet das Spiel die Robusten nach vorn.
export const isFront = i => i % 2 === 1;
export function arrange(team) {
  const tough = k => (HEROES[k].tank ? 1e6 : HEROES[k].healer ? -1e6 : 0) + HEROES[k].hp * (100 + HEROES[k].def), n = Math.floor(team.length / 2), front = [...team].sort((a, b) => tough(b) - tough(a)).slice(0, n), back = team.filter(k => !front.includes(k));
  return team.map((_, i) => isFront(i) ? front[(i - 1) / 2] : back[i / 2]);
}
function join(s, k) { if (s.team.length < 4) { s.team.push(k); if (!s.formed) s.team = arrange(s.team); } }
// Direkter Tausch: neu uebernimmt den Platz von alt
export function swapIn(s, k, out) { const i = s.team.indexOf(out); if (i < 0 || s.team.includes(k) || !s.heroes[k]) return false; s.team[i] = k; if (!s.formed) s.team = arrange(s.team); return true; }
export function swapPlaces(s, a, b) { if (!s.team[a] || !s.team[b] || a === b) return false; [s.team[a], s.team[b]] = [s.team[b], s.team[a]]; s.formed = true; return true; }

// ---- Funk (nur erspielbare Funkchips, kein Kauf) ----
// sure = gefuehrter erster Funk: Seltenheit wird normal gewuerfelt, aber es kommt ein Held, der noch fehlt
export function recruit(s, n, rand = Math.random, sure = false) {
  if (s.signals < n) return null; s.signals -= n; const out = [];
  for (let i = 0; i < n; i++) {
    s.pity.e++; s.pity.l++; const r = rand(); let rar = r < RATES[3] ? 3 : r < RATES[3] + RATES[2] ? 2 : 1;
    if (s.pity.l >= 50) rar = 3; else if (s.pity.e >= 10 && rar < 2) rar = 2;
    if (rar >= 2) s.pity.e = 0; if (rar === 3) s.pity.l = 0;
    const all = Object.keys(HEROES).filter(k => HEROES[k].rar === rar), miss = sure ? Object.keys(HEROES).filter(k => !s.heroes[k]) : [], same = miss.filter(k => HEROES[k].rar === rar), pool = same.length ? same : miss.length ? miss : all, key = pool[Math.floor(rand() * pool.length)], isNew = !s.heroes[key];
    if (isNew) { s.heroes[key] = H0(); join(s, key); } else s.heroes[key].shards += 20;
    out.push({ key, rar: HEROES[key].rar, isNew });
  }
  quest(s, 'recruit', n); return out;
}

// ---- Ausruestung ----
export function dropGear(s, n, rand = Math.random, min = 0) {
  const r = rand(), l = Math.min(.12, .01 + n * .002), rar = Math.max(min, r < l ? 3 : r < l * 4 + .04 ? 2 : r < .42 ? 1 : 0), slots = Object.keys(GEAR_SLOTS);
  const g = { id: ++s.gid, slot: slots[Math.floor(rand() * 4)], rar, lvl: 0 }; s.gear.push(g);
  if (s.gear.length > BAG_MAX) { const used = usedGear(s), w = s.gear.filter(x => !used.has(x.id) && x !== g).sort((a, b) => (a.lvl > 0) - (b.lvl > 0) || gearValue(a) - gearValue(b))[0]; if (w) salvage(s, w.id); }
  return g;
}
export const usedGear = s => new Map(Object.entries(s.heroes).flatMap(([k, h]) => Object.values(h.gear).filter(Boolean).map(id => [id, k])));
export function equip(s, k, id) { const g = s.gear.find(x => x.id === id), o = usedGear(s).get(id); if (o) delete s.heroes[o].gear[g.slot]; s.heroes[k].gear[g.slot] = id; }
// Bestes Teil, das k ohne Nachteil fuers Team tragen kann: freie Teile, fuer Teamhelden auch die von Ersatzhelden. null = traegt schon das beste
export function betterGear(s, k, slot, used = usedGear(s)) {
  const cur = s.gear.find(g => g.id === s.heroes[k].gear[slot]), inTeam = s.team.includes(k), free = g => { const o = used.get(g.id); return !o || (inTeam && !s.team.includes(o)); };
  const best = s.gear.filter(g => g.slot === slot && free(g)).sort((a, b) => gearValue(b) - gearValue(a))[0]; return best && (!cur || gearValue(best) > gearValue(cur)) ? best : null;
}
export function autoEquip(s, k) { let ch = 0; for (const slot in GEAR_SLOTS) { const g = betterGear(s, k, slot); if (g) { equip(s, k, g.id); ch++; } } return ch; }
export function strip(s, keys = Object.keys(s.heroes)) { let n = 0; for (const k of keys) { n += Object.values(s.heroes[k].gear).filter(Boolean).length; s.heroes[k].gear = {}; } return n; }
// Alle legen ab, das Team bekommt je Platz die besten Teile: Waffe an den hoechsten Angriff, Panzerung an die meisten LP usw.
export function equipTeam(s) {
  strip(s); for (const slot in GEAR_SLOTS) {
    const st = GEAR_SLOTS[slot].stat, who = [...s.team].sort((a, b) => heroStats(s, b)[st] - heroStats(s, a)[st]);
    s.gear.filter(g => g.slot === slot).sort((a, b) => gearValue(b) - gearValue(a)).slice(0, who.length).forEach((g, i) => { s.heroes[who[i]].gear[slot] = g.id; });
  }
}
// Was lohnt sich gerade? Ersatzhelden teilen das Level, deshalb zaehlen bei ihnen nur Sterne
export function canLevel(s, k) { const l = heroLevel(s, k), c = levelCost(l); return l < levelCap(s.heroes[k]) && s.credits >= c.credits && s.cores >= c.cores; }
export const canStar = (s, k) => { const h = s.heroes[k], c = STAR_COST[h.star]; return !!c && h.shards >= c; };
export const canImprove = (s, k) => !!s.heroes[k] && (canStar(s, k) || (s.team.includes(k) && (canLevel(s, k) || Object.keys(GEAR_SLOTS).some(slot => betterGear(s, k, slot)))));
export const gearCost = g => ({ credits: Math.round(140 * (g.rar + 1) * Math.pow(g.lvl + 1, 1.3)), scrap: (g.rar + 1) * (g.lvl + 1) });
export function upgradeGear(s, id) { const g = s.gear.find(x => x.id === id), c = gearCost(g); if (g.lvl >= GEAR_MAX || s.credits < c.credits || s.scrap < c.scrap) return false; s.credits -= c.credits; s.scrap -= c.scrap; g.lvl++; quest(s, 'gear'); return true; }
export const salvageValue = g => [3, 8, 20, 50][g.rar] + g.lvl * (g.rar + 1) * 2;
export function salvage(s, id) { const i = s.gear.findIndex(x => x.id === id); if (i < 0 || usedGear(s).has(id)) return 0; const v = salvageValue(s.gear[i]); s.gear.splice(i, 1); s.scrap += v; return v; }
// Teile, die das Team noch gebrauchen kann: bessere als die getragenen. Sie werden weder verschmolzen noch gesammelt zerlegt.
export function keepers(s) {
  const u = usedGear(s), keep = new Set();
  for (const slot in GEAR_SLOTS) {
    const worn = s.team.map(k => s.gear.find(g => g.id === s.heroes[k].gear[slot])).map(g => g ? gearValue(g) : -1).sort((a, b) => a - b);
    s.gear.filter(g => g.slot === slot && !u.has(g.id)).sort((a, b) => gearValue(b) - gearValue(a)).forEach((g, i) => { if (i < worn.length && gearValue(g) > worn[i]) keep.add(g.id); });
  } return keep;
}
// Frei verwendbar: nicht getragen, nicht verbessert, vom Team nicht gebraucht
export function spare(s) { const u = usedGear(s), k = keepers(s); return s.gear.filter(g => !g.lvl && !u.has(g.id) && !k.has(g.id)); }
export function salvageJunk(s) { return spare(s).filter(g => g.rar === 0).map(g => salvage(s, g.id)).reduce((a, b) => a + b, 0); }
// Verschmelzen: FUSE gleiche Teile (Art und Seltenheit) werden sicher zu einem der naechsten Seltenheit.
// Ist ein getragenes oder verbessertes dabei, wird es selbst aufgewertet und behaelt Stufe und Traeger; verbraucht werden nur freie Teile.
export function fuseBase(s, slot, rar) {
  const u = usedGear(s), rank = g => (s.team.includes(u.get(g.id)) ? 200 : 0) + g.lvl * 10 + (u.has(g.id) ? 1 : 0);
  return s.gear.filter(g => g.slot === slot && g.rar === rar && (g.lvl || u.has(g.id))).sort((a, b) => rank(b) - rank(a))[0] || null;
}
export function fusable(s, slot, rar) { const base = fuseBase(s, slot, rar), use = spare(s).filter(g => g.slot === slot && g.rar === rar); return { base, use, n: use.length + (base ? 1 : 0) }; }
export function fuse(s, slot, rar) {
  const { base, use, n } = fusable(s, slot, rar); if (rar >= 3 || n < FUSE) return null;
  const g = base || use[0], gone = new Set(use.filter(x => x !== g).slice(0, FUSE - 1).map(x => x.id)); s.gear = s.gear.filter(x => !gone.has(x.id)); g.rar++; quest(s, 'fuse'); return g;
}
// Von unten nach oben, damit frisch Verschmolzenes gleich weiterzaehlt. Liefert nur, was am Ende uebrig ist.
export function fuseAll(s) {
  const made = new Set(); for (let rar = 0; rar < 3; rar++) for (const slot in GEAR_SLOTS) for (let g; (g = fuse(s, slot, rar));) made.add(g);
  return [...made].filter(g => s.gear.includes(g));
}

// ---- Titan-Raid ----
export const RAID_STAGE = 10, raidOpen = s => s.stage > RAID_STAGE; // frei nach Sieg in Level 1-10
export const RAID_TIERS = [.1, .25, .5, .75, 1];
// Der Titan hat eine eigene Stufe, unabhaengig von der Kampagne: schneller Fortschritt macht den Raid nicht schwerer.
// s.titan = hoechste freie Stufe (steigt nur durch einen vollen Sieg darauf), s.titanSel = gewaehlte Stufe.
const titanN = t => 1 + 5 * t, titanAt = t => { const b = foe('boss_titan', titanN(t), 1); return [[{ ...b, hp: b.hp * 2.6 }]]; };
// Startstufe: die hoechste, auf der das Team ohne Boost mindestens die Haelfte schafft
function titanStart(s) {
  const ok = t => { let d = 0; for (let i = 0; i < 5; i++) { const w = titanAt(t), b = new Battle(allyUnits(s, Date.now(), false), w, { seed: i + 1, foeTurnLimit: RAID_LIMIT }); b.run(); d += b.damageDone / w[0][0].hp; } return d / 5 >= .5; };
  let t = 1; while (t < 200 && ok(t + 1)) t++; return t;
}
export const titanMax = s => s.titan ||= titanStart(s);
export const titanLevel = s => Math.max(1, Math.min(titanMax(s), s.titanSel || titanMax(s)));
export const pickTitan = (s, d) => { s.titanSel = Math.max(1, Math.min(titanMax(s), titanLevel(s) + d)); };
export const raidBoss = s => titanAt(titanLevel(s));
// Fruehere Stufen geben hoechstens 1 Funkchip, sonst lohnte sich das Wiederholen leichter Stufen am meisten
export const raidPrize = (s, tier) => ({ credits: Math.round((100 + 45 * titanN(titanLevel(s))) * tier), signals: !tier ? 0 : titanLevel(s) < titanMax(s) ? 1 : tier >= 5 ? 2 : 1 });
export const raidLeft = s => !raidOpen(s) ? 0 : RAID_TRIES + s.daily.extraRaid - s.daily.raid;
export function raidReward(s, frac, rand = Math.random) {
  const tier = RAID_TIERS.filter(t => frac >= t - 1e-9).length, t = titanLevel(s), n = titanN(t);
  const r = { tier, ...raidPrize(s, tier), scrap: 6 * tier, gear: [] }; if (tier >= 5 && t === titanMax(s)) { r.up = s.titan = t + 1; s.titanSel = 0; }
  if (tier) quest(s, 'win'); if (tier >= 5) quest(s, 'raidMax'); give(s, r); if (tier >= 2) r.gear.push(dropGear(s, n + tier * 5, rand, tier >= 4 ? 1 : 0)); return r;
}

// ---- Ziele (Tag, Woche, Erfolge) und Werbung ----
export function quest(s, id, n = 1) { rollDay(s); for (const q of [s.daily.q, s.weekly.q, s.life]) q[id] = (q[id] || 0) + n; }
// Das Raid-Ziel erscheint erst, wenn der Raid frei ist
export const quests = s => QUESTS.filter(q => q.id !== 'raid' || raidOpen(s));
const achieved = {
  stage: s => s.stage - 1, heroes: s => Object.keys(s.heroes).length, lvl: s => Math.max(...Object.values(s.heroes).map(h => h.lvl)), star: s => Math.max(...Object.values(s.heroes).map(h => h.star)),
  leg: s => s.gear.filter(g => g.rar === 3).length, max: s => s.gear.filter(g => g.lvl >= GEAR_MAX).length,
};
// Einheitliche Liste je Art ('day', 'week', 'ach'): n = Fortschritt, need = Ziel, done = abgeholt, ready = abholbar
export const GOALS = ['day', 'week', 'ach'];
export function goals(s, kind) {
  if (kind === 'ach') return ACHIEVEMENTS.map(a => {
    const got = s.got[a.id] || 0, done = got >= a.tiers.length, need = a.tiers[Math.min(got, a.tiers.length - 1)], n = (achieved[a.id] || (x => x.life[a.id] || 0))(s);
    return { id: a.id, name: a.name, n: Math.min(n, need), need, done, ready: !done && n >= need, tier: got + 1, tiers: a.tiers.length, reward: goalReward(s, kind, got + 1) };
  });
  const box = kind === 'day' ? s.daily : s.weekly;
  return (kind === 'day' ? QUESTS : WEEKLY).filter(q => q.id !== 'raid' || raidOpen(s)).map(q => { const n = box.q[q.id] || 0, done = !!box.claimed[q.id]; return { id: q.id, name: q.name, n: Math.min(n, q.need), need: q.need, done, ready: !done && n >= q.need, reward: goalReward(s, kind) }; });
}
export function goalReward(s, kind, tier = 1) {
  if (kind === 'day') return { credits: 200 + 40 * s.stage, signals: 1 };
  if (kind === 'week') return { credits: 600 + 100 * s.stage, signals: 1, scrap: 30 };
  return { credits: (300 + 40 * s.stage) * tier, signals: tier > 1 ? 1 : 0, scrap: 20 * tier };
}
export const goalsReady = (s, kind) => goals(s, kind).some(g => g.ready);
export function claimGoal(s, kind, id) {
  const g = goals(s, kind).find(x => x.id === id); if (!g?.ready) return null;
  if (kind === 'ach') s.got[id] = g.tier; else (kind === 'day' ? s.daily : s.weekly).claimed[id] = 1;
  give(s, g.reward); if (kind === 'day') quest(s, 'daily'); return g.reward;
}
// Alles Fertige einer Art abholen, bei Erfolgen auch mehrere Stufen nacheinander
export function claimAll(s, kind) {
  const sum = { credits: 0, signals: 0, scrap: 0 }; let n = 0, g;
  while ((g = goals(s, kind).find(x => x.ready))) { const r = claimGoal(s, kind, g.id); for (const k in r) sum[k] += r[k]; n++; } return n ? sum : null;
}
export const adsLeft = (s, p) => AD_PLACEMENTS[p].daily - (s.daily.ads[p] || 0);
export const useAd = (s, p) => { s.daily.ads[p] = (s.daily.ads[p] || 0) + 1; };
