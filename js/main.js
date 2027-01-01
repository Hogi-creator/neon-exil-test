import { HEROES, ELEMENTS, RARITY, STATUS, ENEMIES, CHAPTERS, GEAR_SLOTS, STAR_COST, QUESTS, WEEKLY, ACHIEVEMENTS, RATES, SPR, INTRO, JOIN } from './data.js';
import * as G from './state.js'; import * as Mo from './monetize.js'; import { Battle } from './battle.js'; import { BattleView, loadFor } from './view.js';
import { T, LANGS, lang, setLang, localize, detect, num as nf } from './i18n.js'; import { icon } from './icons.js'; import { sfx, setSound } from './audio.js';
const $ = s => document.querySelector(s);
const fmt = n => n >= 1e6 ? T`${nf(Math.floor(n / 1e5) / 10)}M` : n >= 1e5 ? T`${Math.floor(n / 1e3)}K` : nf(Math.floor(n));
localize(HEROES, ELEMENTS, RARITY, STATUS, ENEMIES, CHAPTERS, GEAR_SLOTS, QUESTS, WEEKLY, ACHIEVEMENTS, INTRO, JOIN, Mo.AD_PLACEMENTS, Mo.PRODUCTS);
const NAME = { get credits() { return T('Credits'); }, get cores() { return T('Data Cores'); }, get signals() { return T('Signal Chips'); }, get scrap() { return T('Scrap'); } };
let S, tab = 'home', busy = false, sheet = null;

// ---- Speichern ----
function load() { try { return JSON.parse(localStorage.getItem(G.KEY)) || {}; } catch { return {}; } }
function save() { try { localStorage.setItem(G.KEY, JSON.stringify(S)); } catch { /* privates Fenster: Spiel laeuft ohne Speicherung weiter */ } }
const dur = ms => { const m = Math.max(0, Math.ceil(ms / 60e3)), h = Math.floor(m / 60); return h >= 24 ? T`${Math.floor(h / 24)} d ${h % 24} h` : h ? `${h} h ${m % 60} min` : `${m} min`; };
function toast(t) { const p = document.createElement('p'); p.textContent = t; $('#toast').replaceChildren(p); setTimeout(() => p.remove(), 2200); }
const gains = r => ['credits', 'cores', 'signals', 'scrap'].filter(k => r[k]).map(k => `<span class="cost" title="${NAME[k]}">${icon(k)} +${fmt(r[k])}</span>`).join('') + (r.gear || []).map(g => `<span class="cost" style="color:${RARITY[g.rar].color}">${icon(g.slot)} ${GEAR_SLOTS[g.slot].name}</span>`).join('');
const cost = (k, n) => `<span class="cost ${S[k] < n ? 'no' : ''}" title="${NAME[k]}">${icon(k, 20)}${fmt(n)}</span>`;
const elTag = k => `<span class="tag" style="--el:${ELEMENTS[k].color}">${ELEMENTS[k].name}</span>`;
const stars = n => `<span class="stars" aria-label="${T`${n} stars`}">${icon('star', 14).repeat(n)}</span>`;
const crew = k => `--s:${SPR[k].k * SPR[k].h / 376};--ax:${-SPR[k].x / SPR[k].w * 100}%`; // Koerpermitte statt Bildmitte ausrichten
const fig = k => { const p = SPR[k]; return `<img class="fig" alt="" src="assets/${k}.png" style="--k:${p.k};--x:${p.x};--y:${p.y};--h:${p.h}">`; };
const ROLE = { attack: 'weapon', tank: 'armor', healer: 'heal', control: 'control', support: 'support' };
const UP = '<i class="up"></i>'; // gruener Pfeil: hier geht gerade etwas
function heroCard(k, act = 'hero', extra = '') {
  const h = HEROES[k], own = S.heroes[k];
  return `<button class="hero ${own ? '' : 'locked'}" data-act="${act}" data-k="${k}" style="--c1:${RARITY[h.rar].color}66;--rc:${RARITY[h.rar].color};--el:${ELEMENTS[h.el].color}">${fig(k)}<i class="el" title="${ELEMENTS[h.el].name}"></i><i class="role" title="${h.role}">${icon(ROLE[h.cls], 18)}</i>${extra}${G.canImprove(S, k) ? UP : ''}<span class="cap"><span>${h.name}</span><span>${own ? G.heroLevel(S, k) : ''}</span></span></button>`;
}

// Prozentwerte fett und hell: wer Texte nur ueberfliegt, soll die Zahlen sehen. Zahl und Zeichen bleiben in einer Zeile.
const pct = t => t.replace(/([+−-]?\d+(?:[.,]\d+)?)\s?%/g, (m, n) => `<b class="pc">${m.replace(/\s/, '\u00a0')}</b>`);
const recBox = (el, label) => `<div id="rec"><p>${label} ${elTag(el)} <b>${T('Recommended')}</b> ${elTag(G.counter(el))}</p><p class="dim">${pct(T`${ELEMENTS[G.counter(el)].name} deals 30% more damage to ${ELEMENTS[el].name}.` + ' ' + T`${ELEMENTS[ELEMENTS[el].beats].name} deals 20% less.`)}</p></div>`;
let filt = null; const fits = k => !filt || HEROES[k].el === filt || HEROES[k].cls === filt; // Filter der Heldenuebersicht: Element oder Rolle
// ---- Bildschirme ----
const questOpen = () => G.GOALS.some(k => G.goalsReady(S, k));
function chrome() {
  $('#top').innerHTML = ['credits', 'cores', 'signals', 'scrap'].map(k => `<div title="${NAME[k]}" aria-label="${NAME[k]}">${icon(k, 24)}<span class="num">${fmt(S[k])}</span></div>`).join('');
  const tabs = [['home', T('Base'), G.afkPending(S).ms > 4 * 3600e3 || questOpen()], ['battle', T('Campaign'), 0], ['heroes', T('Heroes'), Object.keys(S.heroes).some(k => G.canImprove(S, k))], ['signals', T('Signals'), S.signals >= 1], [G.raidOpen(S) ? 'raid' : 'lock', T('Raid'), G.raidLeft(S) > 0, 'raid']];
  $('#nav').innerHTML = tabs.map(([ic, n, d, id = ic]) => `<button data-act="tab" data-k="${id}" class="${d ? 'dot' : ''}" ${tab === id ? 'aria-current="page"' : ''}>${icon(ic, 24)}${n}</button>`).join('');
}
const lootHtml = p => p.ms < 60e3 ? `<span class="dim">${T('Your team is still searching. First loot after 1 minute.')}</span>` : ['credits', 'cores', 'scrap', 'signals'].filter(k => p[k]).map(k => `<span class="cost">${icon(k)}${fmt(p[k])}</span>`).join('');
const screens = {
  home() {
    const i = G.stageInfo(S.stage), p = G.afkPending(S), pos = [47, 18, 77, 33], lead = S.team.includes('vexa') ? 'vexa' : S.team[0], rest = S.team.filter(k => k !== lead);
    const b = ['power', 'loot'].filter(k => G.boosted(S, k)).map(k => `<span class="active">${icon(k === 'power' ? 'bolt' : 'gift', 20)} ×2 <span data-until="${k}">${dur(S.boosts[k] - Date.now())}</span></span>`).join('<br>');
    return `<div class="base" style="background-image:url(assets/${i.ch.bg}.png)"><div class="where"><div><h2>${i.name}</h2><p>${T('Power')} <b class="num">${fmt(G.teamPower(S))}</b></p>${b}</div>
      <div class="side"><button data-act="boosts">${icon('bolt', 28)}${T('Boosts')}</button><button data-act="quests" class="${questOpen() ? 'dot' : ''}">${icon('gift', 28)}${T('Goals')}</button><button data-act="settings">${icon('sound', 28)}${T('Options')}</button></div></div>
      <div class="crew">${rest.map((k, j) => `<img alt="" class="${j === 2 ? 'back' : ''}" src="assets/${k}.png" style="${crew(k)};left:${pos[j + 1]}%;animation-delay:-${j * .7}s">`).join('')}<img class="lead" alt="${HEROES[lead].name}" src="assets/${lead}.png" style="${crew(lead)};left:47%">${lead === 'vexa' ? `<img class="glimm" alt="${T('Drone Glimm')}" src="assets/glimm.png" style="left:66%">` : ''}</div>
      <div class="loot card"><div class="row sp"><h3>${T('AFK loot')}</h3><span class="dim num" id="afkT"></span></div><div class="bar"><i id="afkB"></i></div><div class="amt num" id="afkA">${lootHtml(p)}</div>
      <div class="two"><button class="btn teal" data-act="collect" id="afkC">${T('Collect')}</button><button class="btn go big" data-act="fight">${icon('battle', 26)}${T`Level ${i.label}`}</button></div></div></div>`;
  },
  battle() {
    const i = G.stageInfo(S.stage), c0 = (i.chapter - 1) * 10, r = G.stageReward(S.stage), me = G.teamPower(S), need = G.stagePower(S.stage), hero = G.STORY_HEROES[S.stage];
    return `<div class="chap" style="background-image:url(assets/${i.ch.bg}.png)"><img alt="" src="assets/${i.bossKey}.png"><p>${T`Chapter ${i.chapter}`}</p><h1>${i.name}</h1></div><div class="stack">
      <div class="path" aria-label="${T('Progress')}">${Array.from({ length: 10 }, (_, j) => `<i class="${c0 + j + 1 < S.stage ? 'done' : c0 + j + 1 === S.stage ? 'now' : ''} ${j === 9 ? 'boss' : j === 4 ? 'mini' : ''}">${j + 1}</i>`).join('')}</div>
      <div class="card story">${i.ch.story.map(t => `<p><b>${t.split(':')[0]}:</b>${t.slice(t.indexOf(':') + 1)}</p>`).join('')}</div>
      <div class="card stack" style="padding:12px"><div class="row sp"><h2>${T`Level ${i.label}`}${i.boss || i.guest ? ' · Boss' : i.mini ? ' · ' + T('Mini-boss') : ''}</h2><span>${T('Power')} <b class="num" style="color:${me >= need ? '#5dffa8' : '#ff8a90'}">${fmt(me)}</b> / ${fmt(need)}</span></div>
      ${recBox(i.el, T('Main element'))}
      <div class="team">${teamSlots()}</div><button class="btn wide" data-act="form">${icon('armor', 20)}${T('Formation')}</button><div class="amt row" style="flex-wrap:wrap"><span class="dim">${T('Reward')}</span>${gains(r)}${hero ? `<b style="color:var(--amber)">${T`${HEROES[hero].name} joins you`}</b>` : ''}</div>
      <button class="btn go big wide" data-act="fight">${icon('battle', 26)}${T('Fight')}</button>${S.stage > 3 ? `<button class="btn wide" data-act="replay">${T('Practice a cleared level')}</button>` : ''}</div></div>`;
  },
  heroes() {
    const ks = heroOrder().filter(fits);
    return `<div class="stack"><div class="row sp"><h1>${T('Heroes')}</h1><span>${T('Power')} <b class="num">${fmt(G.teamPower(S))}</b></span></div><div class="team">${teamSlots()}</div><button class="btn wide" data-act="form">${icon('armor', 20)}${T('Formation')}</button>
      <div class="card"><div class="elems">${['chrom', 'neon', 'virus', 'chrom'].map(k => `<button data-act="filter" data-k="${k}" class="${filt === k ? 'on' : ''}" aria-pressed="${filt === k}">${elTag(k)}</button>`).join('<i></i>')}</div><div class="roles">${Object.keys(ROLE).map(c => `<button data-act="filter" data-k="${c}" class="${filt === c ? 'on' : ''}" aria-pressed="${filt === c}">${icon(ROLE[c], 24)}${Object.values(HEROES).find(h => h.cls === c).role}</button>`).join('')}</div><p class="dim">${pct(T('In arrow direction +30% damage, against it −20%. Tap an element or a role to filter.'))} ${UP} ${T('Can be improved')}</p></div>
      <div class="two"><button class="btn teal" data-act="equip-team">${T('Equip team')}</button><button class="btn" data-act="strip">${T('Take off all gear')}</button></div>
      <div class="grid">${ks.map(k => heroCard(k, 'hero', S.team.includes(k) ? `<span class="in">${T('Team')}</span>` : '')).join('')}</div>
      <div class="row sp"><span class="dim">${T`Storage: ${S.gear.length} / ${G.BAG_MAX} items`}</span><button class="btn teal" data-act="fuse">${T('Fuse and salvage')}</button></div></div>`;
  },
  signals() {
    return `<div class="radio" style="background-image:url(assets/bg_market.png)"><img class="fig" alt="" src="assets/nyx.png" style="left:34%"><img class="fig" alt="" src="assets/koji.png" style="left:60%"><div><h1>${T('Distress Signal')}</h1><p><b>${T('Who is still listening?')}</b></p></div></div><div class="stack">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button class="btn big" data-act="pull" data-n="1" ${S.signals < 1 ? 'disabled' : ''}>1× ${cost('signals', 1)}</button><button class="btn go big" data-act="pull" data-n="10" ${S.signals < 10 ? 'disabled' : ''}>10× ${cost('signals', 10)}</button></div>
      <p>${T('Signal Chips are only earned by playing: campaign, AFK loot, raid and daily goals. Duplicate heroes turn into 20 shards.')}</p>
      <div class="card"><h3>${T('Odds per signal')}</h3><table>${[3, 2, 1].map(r => { const p = Object.keys(HEROES).filter(k => HEROES[k].rar === r); return `<tr><td><b style="color:${RARITY[r].color}">${RARITY[r].name}</b><br><span class="dim">${p.map(k => HEROES[k].name).join(', ')}<br>${T`Each of them: ${nf(Math.round(RATES[r] / p.length * 1e4) / 100)}%`}</span></td><td>${T`${Math.round(RATES[r] * 100)}%`}</td></tr>`; }).join('')}
      <tr><td>${T('Epic or better guaranteed in')}</td><td>${10 - S.pity.e}</td></tr><tr><td>${T('Legendary guaranteed in')}</td><td>${50 - S.pity.l}</td></tr></table></div></div>`;
  },
  raid() {
    const l = G.raidLeft(S), ad = G.adsLeft(S, 'raid'), free = G.raidOpen(S), left = G.RAID_STAGE + 1 - S.stage;
    const top = `<div class="chap" style="height:300px;background-image:url(assets/bg_core.png)"><img alt="" src="assets/boss_titan.png" style="height:290px;bottom:0${free ? '' : ';filter:brightness(0) opacity(.8)'}"><p>${T('Daily raid')}</p><h1>${free ? ENEMIES.boss_titan.name : '???'}</h1></div><div class="stack">`;
    if (!free) return top + `<div class="card stack"><div class="row">${icon('lock', 36)}<h2>${T`Unlocks after Level ${G.stageInfo(G.RAID_STAGE).label}`}</h2></div><p>${T('Something huge is sleeping below the city. Beat the first boss and Glimm will find the way down.')}</p><div class="bar"><i style="width:${(S.stage - 1) / G.RAID_STAGE * 100}%"></i></div><p class="dim">${left > 1 ? T`${left} levels to go` : T('1 level to go')}</p></div><button class="btn go big wide" data-act="fight">${icon('battle', 26)}${T`Level ${G.stageInfo(S.stage).label}`}</button></div>`;
    return top + `
      <p>${T`Deal as much damage as you can within ${G.RAID_LIMIT} boss turns. You can’t lose: every share earns loot.`}</p>
      <div class="card" id="tlvl"><div class="step"><button class="btn" data-act="titan" data-d="-1" aria-label="${T('Easier level')}" ${G.titanLevel(S) < 2 ? 'disabled' : ''}>‹</button><h2>${T`Titan level ${G.titanLevel(S)}`}</h2><button class="btn" data-act="titan" data-d="1" aria-label="${T('Harder level')}" ${G.titanLevel(S) >= G.titanMax(S) ? 'disabled' : ''}>›</button></div><p class="dim">${G.titanLevel(S) < G.titanMax(S) ? T('Earlier levels give 1 Signal Chip at most.') : T`Defeat this Titan completely to unlock level ${G.titanMax(S) + 1}.`}</p></div>
      <div class="card">${recBox(ENEMIES.boss_titan.el, T('Titan’s element'))}</div>
      <div class="card" id="chests"><table>${G.RAID_TIERS.map((t, i) => `<tr><td>${T`Chest ${i + 1}: ${Math.round(t * 100)}% damage`}</td><td><span class="cost">${icon('signals', 20)}${G.raidPrize(S, i + 1).signals}</span> <span class="cost">${icon('credits', 20)}${fmt(G.raidPrize(S, i + 1).credits)}</span></td></tr>`).join('')}</table></div>
      <button class="btn go big wide" data-act="raid" ${l < 1 ? 'disabled' : ''}>${icon('raid', 26)}${T`Attack (${l} left)`}</button>
      ${l < 1 && ad ? `<button class="btn wide" data-act="ad" data-k="raid">${icon('ad')}${T('Watch ad: +1 attempt')}</button>` : l < 1 ? `<p class="dim">${T('New attempts at midnight.')}</p>` : ''}</div>`;
  },
};
const rowTag = i => `<span class="in ${G.isFront(i) ? 'front' : ''}">${G.isFront(i) ? T('Front') : T('Back')}</span>`, ORDER = [0, 2, 1, 3]; // erst die hintere Reihe, dann die vordere
const teamSlots = () => ORDER.map(i => S.team[i] ? heroCard(S.team[i], 'hero', rowTag(i)) : `<button class="hero empty" data-act="tab" data-k="heroes">${T('Empty slot')}</button>`).join('');
function render() { G.rollDay(S); const sc = $('#screen').scrollTop; chrome(); $('#screen').innerHTML = screens[tab](); $('#screen').scrollTop = sc; tick(); if (sheet) sheets[sheet[0]](sheet[1]); if (!busy) loadFor(...need()); }
function tick() {
  if (!S || tab !== 'home' || !$('#afkT')) return; const p = G.afkPending(S); $('#afkT').textContent = p.full ? T('Full (12 h)') : T`${dur(p.ms)} of 12 h`; $('#afkB').style.width = p.ms / G.AFK_CAP * 100 + '%';
  $('#afkA').innerHTML = lootHtml(p); $('#afkC').disabled = p.ms < 60e3; for (const e of document.querySelectorAll('[data-until]')) { const l = S.boosts[e.dataset.until] - Date.now(); if (l <= 0) return render(); e.textContent = dur(l); }
}

// Reihenfolge der Heldenuebersicht. Beim Blaettern bleibt sie fest, auch wenn sich die Kampfkraft aendert.
const heroOrder = () => Object.keys(HEROES).sort((a, b) => !!S.heroes[b] - !!S.heroes[a] || G.heroPower(S, b) - G.heroPower(S, a));
let order = [], heroTop = 0;
function flip(dir) {
  const slot = sheet?.[0] === 'slot'; if (tour || busy || (!slot && sheet?.[0] !== 'hero')) return;
  const k = slot ? sheet[1][0] : sheet[1], l = order.filter(x => !slot || S.heroes[x]), n = l[(l.indexOf(k) + dir + l.length) % l.length]; sfx.tap(); slot ? show('slot', [n, sheet[1][1]]) : show('hero', n);
  $('#modal .sheet').classList.add(dir > 0 ? 'next' : 'prev');
}
const flipBtns = () => `<button class="flip l" data-act="flip" data-d="-1" aria-label="${T('Previous hero')}">‹</button><button class="flip r" data-act="flip" data-d="1" aria-label="${T('Next hero')}">›</button>`;
{ let at = null; const m = $('#modal'); // Wischen: klar waagerecht und kurz, sonst ist es Blaettern in der Liste
  m.addEventListener('touchstart', e => { at = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY, Date.now()] : null; }, { passive: true });
  m.addEventListener('touchend', e => { if (!at) return; const t = e.changedTouches[0], x = t.clientX - at[0], y = t.clientY - at[1]; if (Math.abs(x) > 50 && Math.abs(x) > Math.abs(y) * 1.8 && Date.now() - at[2] < 700) flip(x < 0 ? 1 : -1); at = null; }, { passive: true });
  addEventListener('keydown', e => { if (e.key === 'ArrowRight') flip(1); else if (e.key === 'ArrowLeft') flip(-1); }); }
// ---- Dialoge ----
function open(html, keep) { const m = $('#modal'), o = m.querySelector('.sheet'), sc = o ? o.scrollTop : 0; m.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" ${o ? 'style="animation:none"' : ''}>${html}</div>`; m.hidden = false; if (keep) m.firstChild.scrollTop = sc; }
function close() { $('#modal').hidden = true; $('#modal').innerHTML = ''; sheet = null; }
const head = t => `<div class="row sp"><h2>${t}</h2><button class="x" data-act="close" aria-label="${T('Close')}">×</button></div>`;
const who = k => `<p><b>${HEROES[k].title}</b> · ${HEROES[k].role}<br>${HEROES[k].bio}</p>`; // Kurzvorstellung eines neuen Helden
const ICON = (sk, i) => i === 2 ? 'star' : sk.heal ? 'gift' : !sk.mult ? 'armor' : sk.anim === 'melee' ? 'weapon' : 'bolt';
const WINS = () => T('Practice battles and raids from chest 1 also count as won battles.');
const sheets = {
  hero(k) {
    const h = HEROES[k], o = S.heroes[k], st = G.heroStats(S, k), top = `<div class="show" style="--c1:${RARITY[h.rar].color}70"><img class="fig" alt="${h.name}" src="assets/${k}.png"><div class="t"><h1>${h.name}</h1><p>${h.title}</p><p style="margin-top:6px">${o ? stars(o.star) : ''}</p></div>${flipBtns()}<button class="x" data-act="close" aria-label="${T('Close')}">×</button></div>
      <div><span class="tag" style="--el:${ELEMENTS[h.el].color}">${ELEMENTS[h.el].name}</span><span class="tag" style="--el:${RARITY[h.rar].color}">${RARITY[h.rar].name}</span><span class="tag" style="--el:#c9cfe6">${h.role}</span><p style="margin-top:8px">${h.bio}</p></div>`;
    const skills = `<h3>${T('Skills')}</h3>${h.skills.map((s, i) => `<div class="skill"><span class="k">${icon(ICON(s, i), 28)}</span><div><b>${s.name}</b> <span class="dim">${i === 2 ? T('100 energy') : s.cd ? T`Cooldown ${s.cd}` : T('Base')}</span><p>${pct(s.desc)}</p></div></div>`).join('')}`;
    if (!o) return open(top + `<div class="card">${Object.values(G.STORY_HEROES).includes(k) ? T('Not found yet. Available through signals or the campaign.') : T('Not found yet. Available through signals.')}</div>` + skills);
    const lvl = G.heroLevel(S, k), c = G.levelCost(lvl), cap = G.levelCap(o), sc = STAR_COST[o.star], inT = S.team.includes(k);
    open(top + `<div class="row sp"><h2>${T`Hero level ${lvl}`}<span class="dim"> / ${cap}</span></h2><span>${T('Power')} <b class="num">${fmt(G.heroPower(S, k))}</b></span></div>${lvl > o.lvl ? `<p class="dim">${T('Shares the level of your fourth strongest hero. Swapping heroes costs nothing.')}</p>` : ''}
      <div class="stats">${[[T('HP'), st.hp], [T('Attack'), st.atk], [T('Defense'), st.def], [T('Speed'), st.spd]].map(([n, v]) => `<div><b class="num">${fmt(v)}</b>${n}</div>`).join('')}</div>
      <button class="btn go wide" data-act="level" data-k="${k}" ${G.canLevel(S, k) ? '' : 'disabled'}>${lvl >= cap ? T('Max level: add a star first') : `${T('Level up')} ${cost('credits', c.credits)} ${cost('cores', c.cores)}`}</button>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button class="btn ${G.canStar(S, k) ? 'go' : ''}" data-act="star" data-k="${k}" ${sc && o.shards >= sc ? '' : 'disabled'}>${sc ? T`Star + (${o.shards}/${sc})` : T('All stars')}</button><button class="btn ${inT ? '' : 'teal'}" data-act="team" data-k="${k}">${inT ? T('Remove from team') : T('Add to team')}</button></div>
      <div class="row sp"><h3>${T('Gear')}</h3><div class="row"><button class="btn" data-act="strip" data-k="${k}" ${Object.values(o.gear).some(Boolean) ? '' : 'disabled'}>${T('Take off')}</button><button class="btn ${Object.keys(GEAR_SLOTS).some(x => G.betterGear(S, k, x)) ? 'teal' : ''}" data-act="auto-equip" data-k="${k}">${T('Equip best')}</button></div></div>
      <div class="gear">${Object.entries(GEAR_SLOTS).map(([s, d]) => { const g = S.gear.find(x => x.id === o.gear[s]); return `<button data-act="slot" data-k="${k}" data-slot="${s}" ${g ? `style="--rc:${RARITY[g.rar].color}"` : ''}>${G.betterGear(S, k, s) ? UP : ''}${icon(s, 30)}${g ? `<b>+${s === 'chip' ? G.gearValue(g) : T`${G.gearValue(g)}%`}</b>` : ''}<span>${d.name}</span></button>`; }).join('')}</div>` + skills, true);
  },
  swap(k) {
    open(head(T`${HEROES[k].name} joins the team`) + `<p>${T('Your team is full. Who makes room?')}</p><div class="team">${ORDER.map(i => heroCard(S.team[i], 'swap-out', rowTag(i))).join('')}</div><button class="btn wide" data-act="hero" data-k="${k}">${T`Back to ${HEROES[k].name}`}</button>`);
  },
  form(sel = -1) {
    const cell = i => S.team[i] ? heroCard(S.team[i], 'place', `<span class="in">${HEROES[S.team[i]].role}</span>`).replace('class="hero', `data-i="${i}" class="${i === sel ? 'sel ' : ''}hero`) : `<div class="hero empty">${T('Empty slot')}</div>`;
    open(head(T('Formation')) + `<p>${pct(T`${75}% of single attacks hit the front row. Put tanks there and keep damage dealers and healers in the back. Attacks on everyone hit both rows.`)}</p><div class="form" id="form"><div><b>${T('Back')}</b>${cell(0)}${cell(2)}</div><div><b>${T('Front')}</b>${cell(1)}${cell(3)}</div><i>${icon('battle', 28)}</i></div>
      <p class="dim">${sel < 0 ? T('Tap two heroes to swap their places.') : T`Who should ${HEROES[S.team[sel]].name} swap with?`}</p><button class="btn wide" data-act="arrange">${T('Arrange automatically')}</button>`, true);
  },
  slot([k, slot]) {
    const used = G.usedGear(S), cur = S.heroes[k].gear[slot], d = GEAR_SLOTS[slot], list = S.gear.filter(g => g.slot === slot).sort((a, b) => (b.id === cur) - (a.id === cur) || G.gearValue(b) - G.gearValue(a));
    open(head(T`${d.name} for ${HEROES[k].name}`) + `<div class="who">${heroCard(k, 'none')}<div class="gear">${Object.entries(GEAR_SLOTS).map(([x, e]) => `<button data-act="slot" data-k="${k}" data-slot="${x}" class="${x === slot ? 'on' : ''}" aria-label="${e.name}">${G.betterGear(S, k, x) ? UP : ''}${icon(x, 26)}</button>`).join('')}</div>${flipBtns()}</div>` + (list.map(g => { const c = G.gearCost(g), u = used.get(g.id); return `<div class="item" style="--rc:${RARITY[g.rar].color}"><span class="q">${icon(slot, 30)}</span><div><b style="color:${RARITY[g.rar].color}">${RARITY[g.rar].name} +${g.lvl}</b><br>${d.label} +${slot === 'chip' ? G.gearValue(g) : T`${G.gearValue(g)}%`}${u ? `<br><span class="dim">${T`Worn by ${HEROES[u].name}`}</span>` : ''}</div><div style="display:grid;gap:6px">${g.id === cur ? `<button class="btn go" data-act="g-up" data-id="${g.id}" ${g.lvl >= G.GEAR_MAX || S.credits < c.credits || S.scrap < c.scrap ? 'disabled' : ''}>${g.lvl >= G.GEAR_MAX ? T('Maxed') : cost('credits', c.credits) + cost('scrap', c.scrap)}</button>` : `<button class="btn teal" data-act="g-on" data-id="${g.id}">${T('Equip')}</button>`}${u ? '' : `<button class="btn" data-act="g-del" data-id="${g.id}">${icon('scrap', 18)}+${G.salvageValue(g)}</button>`}</div></div>`; }).join('') || `<p>${T('Nothing found yet. Gear drops from every third level, bosses, the raid and AFK loot.')}</p>`) + `<button class="btn wide" data-act="hero" data-k="${k}">${T`Back to ${HEROES[k].name}`}</button>`, true);
  },
  fuse() {
    const sp = G.spare(S), kept = G.keepers(S).size, used = G.usedGear(S), rows = [0, 1, 2].flatMap(rar => Object.keys(GEAR_SLOTS).map(slot => ({ rar, slot, ...G.fusable(S, slot, rar) }))).filter(x => x.use.length).sort((a, b) => (b.n >= G.FUSE) - (a.n >= G.FUSE)), grey = sp.filter(g => !g.rar), can = rows.some(x => x.n >= G.FUSE), tag = r => `<b style="color:${RARITY[r].color}">${RARITY[r].name}</b>`;
    open(head(T('Fuse gear')) + `<p>${T`${G.FUSE} items of the same type and rarity become one better item. It always works.`}</p><button class="btn go big wide" data-act="fuse-all" ${can ? '' : 'disabled'}>${T('Fuse everything')}</button>` +
      (rows.map(x => `<div class="item" style="--rc:${RARITY[x.rar].color}"><span class="q">${icon(x.slot, 30)}</span><div><b>${GEAR_SLOTS[x.slot].name}</b><br>${tag(x.rar)} → ${tag(x.rar + 1)}${x.base ? `<br><span class="dim">${used.has(x.base.id) ? T`${HEROES[used.get(x.base.id)].name} keeps +${x.base.lvl}` : T`Keeps +${x.base.lvl}`}</span>` : ''}</div><button class="btn teal" data-act="fuse-one" data-slot="${x.slot}" data-r="${x.rar}" ${x.n < G.FUSE ? 'disabled' : ''}>${x.n}/${G.FUSE}</button></div>`).join('') || `<p>${T('No spare items right now.')}</p>`) +
      `<p class="dim">${T('Worn and improved items are never used up. They get better and keep their level.')}${kept ? ' ' + T`${kept} more are held back because your team can use them. Equip them first.` : ''}</p><button class="btn wide" data-act="junk" ${grey.length ? '' : 'disabled'}>${T`Salvage ${grey.length} commons`} <span class="cost">${icon('scrap', 20)}+${grey.reduce((a, g) => a + G.salvageValue(g), 0)}</span></button>`, true);
  },
  boosts() {
    const row = (k, a) => { const l = G.adsLeft(S, k), on = a.boost && G.boosted(S, a.boost[0]); return `<div class="item"><span class="q">${icon(k === 'power' ? 'bolt' : k === 'loot' ? 'gift' : 'home', 30)}</span><div><b>${a.name}</b><br>${pct(a.desc)}${on ? `<br><b style="color:var(--amber)">${T`Active: ${dur(S.boosts[a.boost[0]] - Date.now())}`}</b>` : ''}</div><button class="btn go" data-act="ad" data-k="${k}" ${l < 1 ? 'disabled' : ''}>${icon('ad', 20)}${l}/${a.daily}</button></div>`; };
    open(head(T('Boosts')) + `<p>${T('Optional: watch a short video, get a boost. Durations add up.')}</p>` + ['power', 'loot', 'warp'].map(k => row(k, Mo.AD_PLACEMENTS[k])).join('') +
      `<h3>${T('Longer boosts')}</h3><p class="dim">${T('Planned as a purchase in the final app. Free in this test, no money is charged.')}</p>` + Object.entries(Mo.PRODUCTS).map(([k, p]) => `<div class="item"><span class="q">${icon(p.boost[0] === 'power' ? 'bolt' : 'gift', 30)}</span><div><b>${p.name}</b><br>${pct(p.desc)}</div><button class="btn" data-act="buy" data-k="${k}">${T('Try')}</button></div>`).join('') + `<p class="dim">${T('Boosts only speed up your own progress. They will never count in battles against other players.')}</p>`, true);
  },
  quests(kind) {
    kind ||= G.GOALS.find(k => G.goalsReady(S, k)) || 'day'; sheet = ['quests', kind]; const list = G.goals(S, kind).sort((a, b) => b.ready - a.ready || a.done - b.done), ready = list.filter(g => g.ready).length;
    open(head(T('Goals')) + `<div class="tabs" role="tablist">${[['day', T('Today')], ['week', T('This week')], ['ach', T('Achievements')]].map(([k, n]) => `<button class="btn ${k === kind ? 'teal' : ''} ${G.goalsReady(S, k) ? 'dot' : ''}" role="tab" aria-selected="${k === kind}" data-act="goals" data-k="${k}">${n}</button>`).join('')}</div>
      <p class="dim">${{ day: T('New every day at midnight.') + ' ' + WINS(), week: T('New every Monday.') + ' ' + WINS(), ach: T('Achievements never expire. Every tier gives a reward.') }[kind]}</p>` + (ready > 1 ? `<button class="btn go big wide" data-act="claim-all">${T('Claim all')}</button>` : '') + list.map(g => `<div class="item" style="grid-template-columns:1fr auto"><div><b>${g.name}</b>${g.tiers ? ` <span class="dim">${T`Tier ${Math.min(g.tier, g.tiers)}/${g.tiers}`}</span>` : ''}<div class="bar" style="margin:6px 0 4px"><i style="width:${g.n / g.need * 100}%"></i></div>${g.done ? '' : `<div class="row num" style="flex-wrap:wrap;gap:2px 10px;font-size:14px">${gains(g.reward)}</div>`}</div><button class="btn ${g.ready ? 'go' : ''}" data-act="claim" data-k="${g.id}" ${g.ready ? '' : 'disabled'}>${g.done ? T('Done') : g.ready ? T('Claim') : `${fmt(g.n)}/${fmt(g.need)}`}</button></div>`).join(''), true);
  },
  // Geschaffte Level noch einmal spielen: keine Beute, zaehlt aber fuer die Ziele
  replay(c) {
    c = +c; const last = G.stageInfo(S.stage - 1).chapter, i = G.stageInfo(c * 10); sheet = ['replay', c];
    open(head(T('Practice')) + `<p>${T('Pick a level you have cleared. There is no loot, but every win counts for your goals.')}</p><div class="row sp"><button class="x" data-act="replay" data-c="${c - 1}" ${c < 2 ? 'disabled' : ''} aria-label="${T('Previous chapter')}">‹</button><b style="text-align:center">${T`Chapter ${c}`}<br>${i.name}</b><button class="x" data-act="replay" data-c="${c + 1}" ${c >= last ? 'disabled' : ''} aria-label="${T('Next chapter')}">›</button></div>
      <div class="lvls">${Array.from({ length: 10 }, (_, j) => { const n = (c - 1) * 10 + j + 1, e = G.stageInfo(n); return `<button class="btn ${e.boss || e.guest ? 'go' : e.mini ? 'teal' : ''}" data-act="again" data-n="${n}" ${n < S.stage ? '' : 'disabled'}>${e.label}</button>`; }).join('')}</div>`, true);
  },
  settings(ask) {
    open(head(T('Options')) + `<button class="btn wide" data-act="sound">${S.sound ? T('Sound: on') : T('Sound: off')}</button><button class="btn wide" data-act="story" aria-pressed="${S.story}">${S.story ? T('Story texts: on') : T('Story texts: off')}</button><button class="btn wide" data-act="train">${T('Play tutorial')}</button><h3>${T('Language')}</h3><div class="two">${Object.entries(LANGS).map(([k, n]) => `<button class="btn ${lang === k ? 'teal' : ''}" data-act="lang" data-k="${k}" aria-pressed="${lang === k}" lang="${k}">${n}</button>`).join('')}</div><p class="dim">${T('Your progress is stored only on this device.')} ${T`Version ${G.VERSION}`}</p>` + (ask ? `<div class="card stack"><p>${T('Really delete everything? Heroes, gear and progress will be lost.')}</p><button class="btn go wide" data-act="reset">${T('Delete for good')}</button><button class="btn wide" data-act="settings">${T('Cancel')}</button></div>` : `<button class="btn wide" data-act="ask-reset">${T('Delete progress')}</button>`));
  },
};
const show = (n, a) => { sheet = [n, a]; sheets[n](a); };

// ---- Testanbieter fuer Werbung/Kauf ----
Mo.setProvider({
  showRewarded: p => new Promise(res => {
    const d = document.createElement('div'); d.className = 'ad'; d.style.zIndex = 50; let n = 5;
    d.innerHTML = `${icon('ad', 96)}<h1>${T('Test ad')}</h1><p>${T('The video will play here.')}<br>${T`Reward: ${Mo.AD_PLACEMENTS[p].name}`}</p><h2 class="num">${n}</h2><button class="btn">${T('Cancel (no reward)')}</button>`;
    const t = setInterval(() => { d.querySelector('h2').textContent = --n; if (!n) end(true); }, 1000), end = v => { clearInterval(t); d.remove(); res(v); };
    d.querySelector('button').onclick = () => end(false); $('#app').append(d);
  }), purchase: async () => true,
});

const fused = m => { sfx.win(); render(); const best = m.reduce((a, g) => g.rar > a.rar ? g : a); toast(m.length > 1 ? T`${m.length} new items, best: ${RARITY[best.rar].name}` : T`New: ${GEAR_SLOTS[best.slot].name}, ${RARITY[best.rar].name}`); };

const got = r => { if (!r) return; sfx.up(); toast(['credits', 'signals', 'scrap'].filter(k => r[k]).map(k => `+${fmt(r[k])} ${NAME[k]}`).join(', ')); render(); };
// ---- Aktionen ----
const acts = {
  tab: d => { tab = d.k; $('#screen').scrollTop = 0; render(); }, flip: d => flip(+d.d),
  // Schliessen fuehrt aus Ausruestung und Tausch zurueck zum Helden, nicht in die Uebersicht
  close() { const [n, a] = sheet || []; if (n === 'slot' || n === 'swap') { show('hero', n === 'slot' ? a[0] : a); $('#modal .sheet').scrollTop = heroTop; } else close(); },
  hero(d) { if (!sheet) { order = heroOrder().filter(fits); if (!order.includes(d.k)) order = heroOrder(); } const back = sheet?.[0] === 'slot' || sheet?.[0] === 'swap'; show('hero', d.k); if (back) $('#modal .sheet').scrollTop = heroTop; },
  goals: d => show('quests', d.k), filter(d) { filt = filt === d.k ? null : d.k; render(); },
  replay: d => show('replay', d.c ?? G.stageInfo(S.stage - 1).chapter), again: d => battle('stage', 0, +d.n), boosts: () => show('boosts'), quests: () => show('quests'), settings: () => show('settings'), 'ask-reset': () => show('settings', true),
  slot(d) { if (sheet?.[0] === 'hero') heroTop = $('#modal .sheet').scrollTop; show('slot', [d.k, d.slot]); $('#modal .sheet').scrollTop = 0; },
  strip(d) { const n = G.strip(S, d.k ? [d.k] : undefined); sfx.tap(); toast(n ? T`${n} items taken off` : T('Nobody is wearing gear')); render(); },
  'equip-team'() { G.equipTeam(S); sfx.up(); toast(T('Your team wears the best gear')); render(); },
  collect() { const r = G.collectAfk(S); if (!r) return; sfx.win(); render(); open(head(T('AFK loot')) + `<div class="gain num">${gains(r)}</div><button class="btn go big wide" data-act="close">${T('Continue')}</button>`); },
  level(d) { if (G.levelUp(S, d.k)) { sfx.up(); render(); } }, star(d) { if (G.starUp(S, d.k)) { sfx.win(); toast(T`${HEROES[d.k].name} now has ${S.heroes[d.k].star} stars`); render(); } },
  team(d) { if (!S.team.includes(d.k) && S.team.length >= 4) return show('swap', d.k); if (!G.toggleTeam(S, d.k)) toast(T('At least one hero must stay')); render(); },
  'swap-out'(d) { const k = sheet[1]; if (G.swapIn(S, k, d.k)) { sfx.up(); toast(T`${HEROES[k].name} replaces ${HEROES[d.k].name}`); sheet = ['hero', k]; } render(); },
  form: () => show('form'), arrange() { S.formed = false; S.team = G.arrange(S.team); sfx.up(); show('form'); render(); },
  place(d) { const i = +d.i, sel = sheet[1] ?? -1; if (sel < 0 || sel === i) return show('form', sel === i ? -1 : i); if (G.swapPlaces(S, sel, i)) sfx.up(); show('form'); render(); },
  story() { S.story = !S.story; render(); },
  'auto-equip'(d) { const n = G.autoEquip(S, d.k); toast(n > 1 ? T`${n} items equipped` : n ? T('1 item equipped') : T('Already wearing the best gear')); render(); },
  'g-on'(d) { G.equip(S, sheet[1][0], +d.id); if (S.guide === 2) S.guide = 3; sfx.up(); render(); }, 'g-up'(d) { if (G.upgradeGear(S, +d.id)) { sfx.up(); render(); } }, 'g-del'(d) { G.salvage(S, +d.id); render(); },
  fuse: () => show('fuse'), 'fuse-one'(d) { const g = G.fuse(S, d.slot, +d.r); if (g) fused([g]); }, 'fuse-all'() { const m = G.fuseAll(S); if (m.length) fused(m); },
  junk() { const n = G.salvageJunk(S); toast(n ? T`+${n} Scrap` : T('Nothing to salvage')); render(); },
  pull(d) {
    const r = G.recruit(S, +d.n, Math.random, S.guide === 1); if (!r) return; if (S.guide === 1) { S.guide = 2; pulled = r[0]; } r.some(x => x.rar === 3) ? sfx.win() : sfx.up(); render();
    open(head(T('Signal received')) + `<div class="pull">${r.map((x, i) => heroCard(x.key, 'none', `<span class="in">${x.isNew ? T('New') : '+20'}</span>`).replace('style="', `style="--i:${i};`)).join('')}</div>${r.length === 1 && r[0].isNew ? who(r[0].key) : ''}<button class="btn go big wide" data-act="close">${T('Continue')}</button>`);
  },
  async ad(d) { if (G.adsLeft(S, d.k) < 1 || busy) return; busy = true; const ok = await Mo.showRewarded(d.k); busy = false; if (!ok) return; G.useAd(S, d.k); grant(d.k, Mo.AD_PLACEMENTS[d.k]); },
  async buy(d) { if (await Mo.purchase(d.k)) grant(d.k, Mo.PRODUCTS[d.k]); },
  claim(d) { got(G.claimGoal(S, sheet[1], d.k)); }, 'claim-all'() { got(G.claimAll(S, sheet[1])); },
  lang(d) { S.lang = d.k; setLang(d.k); labels(); render(); },
  sound() { S.sound = !S.sound; setSound(S.sound); render(); }, reset() { const l = lang; S = G.normalize({}); S.lang = l; setSound(true); close(); tab = 'home'; render(); intro(); },
  fight: () => battle('stage'), train: () => battle('stage', 1), raid: () => { if (G.raidLeft(S) > 0) battle('raid'); }, titan(d) { G.pickTitan(S, +d.d); render(); }, none() {}, async begin() { close(); S.seen.intro = 1; busy = true; await scene(INTRO.lines); busy = false; battle('stage'); },
};
// ---- Story ----
// Eine Zeile je Sprecher ("Name: Text", mehrere mit Zeilenumbruch). Tippen blaettert weiter; auto = laeuft nach Lesezeit von selbst weiter.
const faces = () => Object.fromEntries([['Glimm', 'glimm'], ...Object.keys(HEROES).map(k => [HEROES[k].name, k]), ...CHAPTERS.flatMap(c => [[ENEMIES[c.mini].name, c.mini], [ENEMIES[c.boss].name, c.boss]])]);
function scene(lines, auto) {
  if (!S.story) return Promise.resolve(); const el = $('#scene'), all = lines.flatMap(l => l.split('\n')), face = faces(); let i = 0, timer;
  return new Promise(res => {
    const end = () => { clearTimeout(timer); el.hidden = true; el.innerHTML = ''; el.onclick = null; res(); };
    const next = () => {
      clearTimeout(timer); if (i >= all.length) return end(); const l = all[i++], c = l.indexOf(': '), name = l.slice(0, c), text = l.slice(c + 2), k = face[name];
      el.innerHTML = `<div class="box ${k === 'glimm' ? 'drone' : ''} ${i === 1 ? 'first' : ''}">${k ? `<img alt="" src="assets/${k}.png">` : ''}<div><b>${name}</b><p role="status">${text}</p></div><footer><span class="dim">${T('Tap to continue')}</span><button data-s="skip">${T('Skip')}</button></footer></div>`;
      if (auto) timer = setTimeout(next, 1800 + text.length * 55);
    };
    el.onclick = e => { e.stopPropagation(); sfx.tap(); e.target.closest('[data-s]') ? end() : next(); }; el.hidden = false; next();
  });
}
function grant(k, p) {
  if (k === 'warp') toast(T`+${fmt(G.warp(S).credits)} Credits and more`); else if (k === 'raid') { S.daily.extraRaid++; toast(T('+1 raid attempt')); }
  else { p.boost[0] === 'loot' ? G.startLoot(S, p.boost[1]) : G.addBoost(S, p.boost); toast(T`${p.name} active`); } sfx.up(); render();
}
document.addEventListener('click', e => {
  if (e.target.id === 'modal' && S.seen.intro) return close();
  const b = e.target.closest('[data-act]'); if (!b || b.disabled || !acts[b.dataset.act]) return; const hit = tour && b.matches(tour.steps[0].at()); // vor der Aktion pruefen: render() ersetzt die Schaltflaeche
  sfx.tap(); acts[b.dataset.act](b.dataset); if (hit) nextStep(); save();
});
document.addEventListener('keydown', e => { if (!$('#scene').hidden) { if (['Enter', ' ', 'Escape'].includes(e.key)) { e.preventDefault(); $('#scene').click(); } return; } if (e.key === 'Escape' && !$('#modal').hidden && S.seen.intro && !tour) close(); });

// ---- Menuefuehrung nach Level 1-2: Funk, dann Ausruestung. at = einzige erlaubte Schaltflaeche, spot = heller Bereich (sonst at), ok = nur lesen ----
// 'raid' folgt nach dem Sieg in Level 1-10 (S.seen.raid merkt sich, dass sie lief)
let tour = null, pulled = null;
const toVexa = text => [{ at: () => '#nav [data-k=heroes]', text }, { at: () => '.grid [data-k=vexa]', text: () => T('Tap Vexa.') }];
const SLOTS = [
  { at: () => '#modal [data-slot=weapon]', ok: 1, text: () => T('Weapon: more Attack. Every hit deals more damage. Great for damage dealers.') },
  { at: () => '#modal [data-slot=armor]', ok: 1, text: () => T('Armor: more HP. The hero survives longer. Heals and shields grow with it too.') },
  { at: () => '#modal [data-slot=implant]', ok: 1, text: () => T('Implant: more Defense. Every hit taken hurts less. Great for tanks.') },
  { at: () => '#modal [data-slot=chip]', ok: 1, text: () => T('Chip: more Speed. The hero gets a turn more often. Good for everyone.') },
  { at: () => '#modal [data-act=auto-equip]', text: () => T('Now put everything on at once with Equip best!') },
  { at: () => '#modal .stats', ok: 1, text: () => T('All set! These values just went up. You find new gear in every third level and always at mini-bosses and bosses.') }];
const weapon = () => GEAR_SLOTS.weapon.name, TOURS = {
  1: [{ at: () => '#nav [data-k=signals]', text: () => T('Beep! We found Signal Chips. They call new heroes to your team. Open Signals.') },
    { at: () => '[data-act=pull][data-n="1"]', text: () => Object.keys(HEROES).every(k => S.heroes[k]) ? T('One chip sends one signal. Send it!') : T('One chip sends one signal. Your first one always brings a hero you don’t have yet. Send it!') },
    { at: () => '#modal .btn.go', spot: '#modal .sheet', text: () => pulled.isNew ? T`${HEROES[pulled.key].name} heard you! If a hero answers twice, you get shards. They add stars and make the hero stronger.` : T('You know this hero already, so you get shards. They add stars and make the hero stronger.') }],
  2: [{ at: () => '#nav [data-k=heroes]', text: () => T('We found a weapon too. Lying in storage, it helps nobody. Open Heroes.') },
    { at: () => '.grid [data-k=vexa]', text: () => T('Vexa should carry it. Tap her.') },
    { at: () => '#modal [data-slot=weapon]', text: () => T`Every hero has four gear slots. Tap ${weapon()}.` },
    { at: () => `#modal [data-act=g-on][data-id="${S.gift}"]`, text: () => T('This is the new one. Equip it!') },
    { at: () => '#modal [data-act=hero]', text: () => T('Done, Vexa hits harder now! We found three more parts. Go back to Vexa.') }],
  slots: [...toVexa(() => T('Beep! Every hero can wear four kinds of gear. Glimm explains them. Open Heroes.')), ...SLOTS],
  up: [...toVexa(() => T('Beep! We have enough Credits and Scrap to improve your weapon. Open Heroes.')),
    { at: () => '#modal [data-slot=weapon]', text: () => T('Tap the weapon Vexa is wearing.') },
    { at: () => '#modal [data-act=g-up]', text: () => T('This is the price in Credits and Scrap. Tap it to improve the weapon!') },
    { at: () => '#modal .item', ok: 1, text: () => T`Every level makes the item stronger, up to +${G.GEAR_MAX}. You get Scrap by salvaging spare items. Five equal items can also be fused into a better one.` }],
  form: [{ at: () => '#nav [data-k=heroes]', text: () => T('Beep! The team is growing. Now it matters who stands where. Open Heroes.') },
    { at: () => '#screen [data-act=form]', text: () => T('Open the formation.') },
    { at: () => '#form', ok: 1, text: () => S.team.some(k => HEROES[k].tank) ? T('Most attacks hit the front row. Tanks can take it, so they belong there. Damage dealers and healers are safer in the back.') : T('Most attacks hit the front row. Put your toughest heroes there and keep the others in the back.') }],
  el: [{ at: () => '#nav [data-k=battle]', text: () => T('Beep! New district, new enemies. Open Campaign.') },
    { at: () => '#rec', ok: 1, text: () => { const e = G.stageInfo(S.stage).ch.el; return T`Most enemies here are ${ELEMENTS[e].name}. Heroes with the ${ELEMENTS[G.counter(e)].name} element hit them 30% harder.`; } },
    { at: () => '#nav [data-k=heroes]', ok: 1, text: () => T('Swap heroes whenever you like. Those on the bench share the level of your fourth strongest hero, so you never start from scratch.') }],
  raid: [{ at: () => '#nav [data-k=raid]', text: () => T('Beep! With the boss gone, the way down is open. The Titan Raid is unlocked. Open Raid.') },
    { at: () => '#chests', ok: 1, text: () => T('You don’t have to defeat the Titan. What counts is your damage: the more you deal, the better the chest.') },
    { at: () => '[data-act=raid]', text: () => T`You get ${G.RAID_TRIES} attempts every day, fresh at midnight. Try the first one!` }],
};
const canUp = () => { const g = S.gear.find(x => x.id === S.heroes.vexa.gear.weapon), c = g && G.gearCost(g); return g && g.lvl < G.GEAR_MAX && S.credits >= c.credits && S.scrap >= c.scrap; };
const tourDue = () => TOURS[S.guide] ? S.guide : S.guide !== 3 ? 0 : !S.seen.raid && G.raidLeft(S) > 0 ? 'raid' : !S.seen.slots ? 'slots' : !S.seen.up && S.stage > 3 && canUp() ? 'up' : !S.seen.form && S.stage > 5 && S.team.length > 2 ? 'form' : !S.seen.el && S.stage > 10 && Object.keys(S.heroes).length > 4 ? 'el' : 0;
function startTour() { const id = tourDue(); if (busy || tour || !id) return; tour = { id, steps: [...TOURS[id], ...(id === 1 ? TOURS[2] : []), ...(id === 1 || id === 2 ? SLOTS : [])] }; tab = 'home'; filt = null; close(); render(); showTour(); requestAnimationFrame(follow); }
function endTour() { const main = tour.id === 1 || tour.id === 2; if (main) { S.guide = 3; S.seen.slots = 1; } else S.seen[tour.id] = 1; const go = !busy && tour.id !== 'raid'; tour = null; save(); $('#tip').hidden = $('#spot').hidden = true; if (go) { tab = 'home'; close(); render(); } }
function nextStep() { tour.steps.shift(); tour.steps.length ? showTour() : endTour(); }
function showTour() {
  const s = tour.steps[0], t = $('#tip'); t.hidden = $('#spot').hidden = false; document.querySelector(s.at())?.scrollIntoView({ block: 'center' });
  t.innerHTML = `<img alt="Glimm" src="assets/glimm.png"><p role="status">${pct(s.text())}</p><div>${s.ok ? `<button class="btn go" data-t="ok">${T('Got it')}</button>` : `<button data-t="skip">${T('Skip')}</button>`}</div>`;
}
// Rahmen und Hinweis folgen der Schaltflaeche, auch beim Scrollen oder Drehen
function follow() {
  if (!tour) return; const s = tour.steps[0], b = document.querySelector(s.spot || s.at()), t = $('#tip'), a = $('#app').getBoundingClientRect(), o = $('#spot').style;
  if (b) { const r = b.getBoundingClientRect(), y = r.top - a.top, h = t.offsetHeight, up = y - h - 12; o.left = r.left - a.left + 'px'; o.top = y + 'px'; o.width = r.width + 'px'; o.height = r.height + 'px'; t.style.top = (up >= 8 ? up : Math.min(y + r.height + 12, a.height - h - 8)) + 'px'; }
  requestAnimationFrame(follow);
}
document.addEventListener('click', e => {
  if (!tour) return; const k = e.target.closest('[data-t]')?.dataset.t, s = tour.steps[0]; if (k) { e.stopPropagation(); sfx.tap(); return k === 'ok' ? nextStep() : endTour(); }
  if (!s.ok && e.target.closest(s.at())) return; e.stopPropagation(); e.preventDefault(); const t = $('#tip'); t.classList.remove('nope'); void t.offsetWidth; t.classList.add('nope');
}, true);

// ---- Kampf ----
// Lektionen fuer Level 1 und 2: when = passt der Schritt zu dieser Figur, only = erlaubte Eingabe ('foe' oder Tastennummer)
const LESSONS = {
  1: [{ only: 0, when: u => u.skills[0].target === 'foe', text: u => T`Beep! ${u.name} is up. Tap ${u.skills[0].name} to attack the marked enemy.` },
    { only: 'foe', when: u => u.skills[0].target === 'foe', text: () => T('Good! You can also choose the enemy yourself. Tap it directly.') },
    { only: 1, when: u => u.key === 'vexa', text: u => T`${u.skills[1].name} hits harder but needs a break afterwards. First tap selects, second tap strikes.` }],
  2: [{ only: 2, when: u => u.key === 'vexa' && u.energy >= 100, text: u => T`${u.skills[2].name} is the special attack. It charges with every turn and every hit taken. It’s full now: tap twice!` },
    { only: 'ok', when: () => true, mark: '[data-b=auto]', text: () => T('That’s it! With Auto your team fights on its own, 1× speeds things up. Or keep playing by hand.') }],
};
// Im ersten Raid erklaert Glimm einmal das Zuglimit
const RAID_LESSON = [{ only: 'ok', when: () => true, mark: '.bt .info', text: () => T`The Titan is huge, but you have ${G.RAID_LIMIT} of its turns. The number up here shows your damage. Hit it with everything!` }];
// Was der naechste Kampf an Bildern braucht: [Figuren, Kulisse]
const need = (raid, n = S.stage) => [[...S.team, 'vexa', ...(raid ? G.raidBoss(S) : G.stageWaves(n)).flat().map(f => f.key)], raid ? 'bg_core' : G.stageInfo(n).ch.bg];
async function battle(mode, train = 0, again = 0) { // train = Uebung mit Startteam, again = geschafftes Level ohne Beute
  if (busy) return; busy = true; const slow = setTimeout(() => toast(T('Connecting to the net')), 400), ready = await loadFor(...need(mode === 'raid', again || train || S.stage)); clearTimeout(slow); if (!ready) { busy = false; return toast(T('No connection. Please try again.')); } busy = false;
  if (busy) return; busy = true; close(); G.rollDay(S); const raid = mode === 'raid', info = G.stageInfo(again || train || S.stage), waves = raid ? G.raidBoss(S) : G.stageWaves(info.n), hp0 = waves[0][0].hp;
  if (raid) { S.daily.raid++; G.quest(S, 'raid'); save(); }
  const lesson = train || (!raid && !again && !S.seen['tut' + info.n] && LESSONS[info.n] && S.team.includes('vexa') ? info.n : 0), auto = u => S.auto && !steps[0]?.when(u); let steps = [...(raid && !S.seen.raidFight ? RAID_LESSON : LESSONS[lesson] || [])];
  const B = new Battle(train ? G.trainUnits() : G.allyUnits(S), waves, { foeTurnLimit: raid ? G.RAID_LIMIT : 0 }), el = $('#battle'); let quit = false, input = null;
  el.innerHTML = `<canvas aria-label="${T('Battlefield')}"></canvas><div class="bt"><button class="btn" data-b="quit">${T('Flee')}</button><div class="info"><b>${raid ? T('Titan Raid') : T`Level ${info.label}`}</b><br><span id="bw" class="num"></span></div><div class="row"><button class="btn" data-b="speed"></button><button class="btn" data-b="auto">Auto</button></div></div><div class="hud"><div class="coach" id="coach" hidden><img alt="Glimm" src="assets/glimm.png"><p></p><div><button data-b="skip">${T('Skip')}</button><button class="btn go" data-b="ok">${T('Got it')}</button></div></div><p class="say" id="bs"></p><div class="skills" id="bk"></div></div>`;
  if (lesson === 2) for (const u of B.side(0)) if (u.key === 'vexa') { u.energy = 100; u.tm = 999; } // Spezialattacke gleich zeigen
  if (lesson === 1) for (const u of B.side(0)) if (u.key === 'vexa') u.tm = 999;
  el.hidden = false; const V = new BattleView(el.querySelector('canvas'), B, raid ? 'bg_core' : info.ch.bg);
  const ctl = () => { V.speed = S.speed; el.querySelector('[data-b=speed]').textContent = S.speed + '×'; el.querySelector('[data-b=auto]').classList.toggle('on', S.auto); el.querySelector('[data-b=auto]').setAttribute('aria-pressed', S.auto); };
  const head = () => { $('#bw').textContent = raid ? T`Turn ${Math.min(B.foeTurns + 1, G.RAID_LIMIT)}/${G.RAID_LIMIT} · ${Math.floor(B.damageDone / hp0 * 100)}%` : T`Wave ${Math.min(B.wave + 1, waves.length)}/${waves.length}`; };
  const hud = (u, sel, live, quiet) => {
    $('#bk').innerHTML = u.skills.map((s, i) => { const ok = B.ready(u, i); return `<button class="sk ${i === sel && live ? 'sel' : ''} ${i === 2 ? 'ult' : ''} ${i === 2 && ok ? 'full' : ''}" data-s="${i}" ${ok && live ? '' : 'disabled'}>${icon(ICON(s, i), 26)}${s.name}${u.cds[i] ? `<span class="cd">${u.cds[i]}</span>` : ''}${i === 2 ? `<span class="fill"><i style="width:${u.energy}%"></i></span>` : ''}</button>`; }).join('');
    const s = u.skills[sel]; $('#bs').innerHTML = live ? `<b>${u.name}:</b> ${pct(s.desc)}${quiet ? '' : ` <b style="color:var(--amber)">${s.target === 'foe' ? T('Tap again or pick an enemy.') : s.target === 'ally' ? T('Tap again or pick an ally.') : T('Tap again to use.')}</b>`}` : T`${'<b>' + u.name + '</b>'}’s turn.`;
  };
  const ask = u => new Promise(res => {
    let sel = 0; const upd = () => { const sk = u.skills[sel]; V.targets = B.targets(u, sk).map(t => t.id); V.focusTarget = B.bestTarget(u, sk); hud(u, sel, true, step); if (step) { el.querySelectorAll('.sk').forEach((b, i) => b.classList.toggle('off', i !== only)); el.querySelector(mark)?.classList.add('pulse'); } };
    let step = steps[0]?.when(u) ? steps[0] : null, only = step ? step.only : null; const lock = step, mark = step && (step.mark || (only === 'foe' ? '#none' : `[data-s="${only}"]`)), coach = $('#coach');
    if (step) { coach.hidden = false; coach.querySelector('p').innerHTML = pct(step.text(u)); coach.querySelector('[data-b=ok]').hidden = only !== 'ok'; V.coach = only === 'foe'; }
    // Waehrend einer Lektion zaehlt nur die erklaerte Handlung, alles andere laesst den Hinweis wackeln
    const nope = () => { coach.classList.remove('nope'); void coach.offsetWidth; coach.classList.add('nope'); };
    const learned = () => { steps.shift(); if (!steps.length && !train) { S.seen[raid ? 'raidFight' : 'tut' + lesson] = 1; save(); } };
    const calm = () => { coach.hidden = true; coach.classList.remove('nope'); V.coach = false; if (lock) el.querySelector(mark)?.classList.remove('pulse'); };
    const done = v => { if (step) learned(); calm(); input = null; V.targets = []; V.focusTarget = null; res(v); };
    input = { skill(i) { if (step && i !== only) return nope(); if (!B.ready(u, i)) return; if (i === sel) return done([i, V.focusTarget]); sel = i; sfx.tap(); upd(); }, point(x, y) { const id = V.pick(x, y); if (!id) return; if (step && only !== 'foe') return nope(); done([sel, id]); }, go() { step ? nope() : done([sel, V.focusTarget]); }, auto() { done(B.choose(u)); }, free() { step = only = null; calm(); S.auto ? done(B.choose(u)) : upd(); }, ok() { learned(); this.free(); }, nope, get locked() { return !!step && only !== 'ok'; } }; upd();
  });
  el.onclick = e => {
    const b = e.target.closest('button'); if (e.target.tagName === 'CANVAS') return input?.point(e.clientX, e.clientY); if (!b || b.disabled) return;
    if (b.dataset.s) input?.skill(+b.dataset.s); if (b.dataset.b === 'skip') { steps = []; if (raid) S.seen.raidFight = 1; else if (!train) S.seen.tut1 = S.seen.tut2 = 1; save(); return input?.free(); } if (b.dataset.b === 'ok') return input?.ok(); if (b.dataset.b === 'auto') { if (input?.locked) return input.nope(); S.auto = !S.auto; ctl(); save(); if (S.auto) input?.auto(); } if (b.dataset.b === 'speed') { S.speed = S.speed % 3 + 1; ctl(); save(); } if (b.dataset.b === 'quit') { quit = true; input?.auto(); }
  };
  const keys = e => { if (e.repeat || !input) return; if ('123'.includes(e.key)) input.skill(e.key - 1); else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') input.go(); }; addEventListener('keydown', keys);
  ctl(); head(); hud(B.side(0)[0], 0, false); await V.enter();
  const tale = !train && !again && !raid && info.n <= CHAPTERS.length * 10 && S.told < info.n && info.ch.lines[(info.n - 1) % 10]; // Storytext einmal je Level
  if (tale) { await scene([tale], S.auto); S.told = info.n; save(); }
  while (!B.result && !quit) {
    const n = B.next(), u = n.actor; V.active = u.id; if (n.events.length) { V.effects(n.events); await V.wait(380); } if (B.result) break;
    if (!n.skip) { let c; if (u.side) c = B.choose(u); else { hud(u, 0, false); c = auto(u) ? B.choose(u) : await ask(u); if (quit) break; hud(u, c[0], false); } const ev = B.act(u, ...c); await V.play(u, c[0], ev); }
    V.active = null; head(); if ([...V.v.values()].some(v => v.u.side && !B.units.includes(v.u)) && !B.result) { await V.wait(380); V.sync(); V.banner = { text: B.wave + 1 === waves.length && (info.boss || info.guest) && !raid ? T('Warning: Boss') : info.mini && !raid ? T`Mini-boss: ${ENEMIES[info.ch.mini].name}` : T`Wave ${B.wave + 1}`, l: 1.4, side: 1, color: '#ff4a5a' }; await V.enter(); } await V.wait(70);
  }
  $('#coach').hidden = true; removeEventListener('keydown', keys); const won = B.result === 'win' && !quit; await V.wait(500); let r, t, sub = '', next = '';
  if (raid) { const f = B.result === 'win' ? 1 : B.damageDone / hp0; r = G.raidReward(S, f); r.tier ? sfx.win() : sfx.lose(); t = T`${Math.floor(f * 100)}%`; sub = r.up ? `<b>${T`Titan level ${r.up} unlocked!`}</b>` : r.tier ? T`Chest ${r.tier} reached` : T('Below 10% damage: no chest yet.'); }
  else if (train) { r = {}; won ? sfx.win() : sfx.lose(); t = T('Training complete'); next = train === 1 && won ? `<button class="btn go big" data-b="next">${T('On to the special attack')}</button>` : ''; }
  else if (again) { r = {}; if (won) { G.quest(S, 'win'); sfx.win(); } else sfx.lose(); t = won ? T('Victory') : quit ? T('Retreat') : T('Defeat'); sub = won ? T('Practice: no loot, but it counts for your goals.') : ''; next = `<button class="btn go big" data-b="next">${T('Again')}</button>`; }
  else if (won) { if (lesson) S.seen['tut' + lesson] = 1; r = G.winStage(S); sfx.win(); t = T('Victory'); sub = r.isNew ? T`${HEROES[r.hero].name} joins your team` : r.hero ? T`${HEROES[r.hero].name}: +20 shards` : info.n === G.RAID_STAGE ? T('The Titan Raid is unlocked') : T`Level ${info.label} cleared`; next = tourDue() ? `<button class="btn go big" data-b="back">${T('Continue')}</button>` : `<button class="btn go big" data-b="next">${T`Level ${G.stageInfo(S.stage).label}`}</button>`; }
  else { if (!quit) sfx.lose(); t = quit ? T('Retreat') : T('Defeat'); r = quit ? {} : G.loseStage(S, B.progress()); sub = quit ? '' : `<b>${T`${Math.floor(B.progress() * 100)}% done`}</b><br>${r.credits ? T`Partial loot, ${G.lossLeft(S)} of ${G.LOSS_TRIES} left today.` : G.lossLeft(S) ? '' : T('Partial loot is used up for today.')}<br>${T('Level up heroes, equip gear or start an Overdrive.')}`; next = quit ? '' : `<button class="btn go big" data-b="heroes">${T('Upgrade heroes')}</button>`; }
  save(); if (quit && !raid) return leave(); if (r.isNew && JOIN[r.hero]) await scene(JOIN[r.hero].lines);
  const d = document.createElement('div'); d.className = 'end'; d.innerHTML = `${r.hero ? `<img alt="" src="assets/${r.hero}.png" height="240">` : ''}<h1 style="color:${won || r.tier ? 'var(--amber)' : '#ff8a90'}">${t}</h1><p>${sub}</p>${r.isNew ? who(r.hero) : ''}<div class="gain num">${gains(r)}</div>${next}${won && !train && !again && !raid && tourDue() ? '' : `<button class="btn" data-b="back">${T('To base')}</button>`}`; el.append(d);
  el.onclick = e => { const b = e.target.closest('.end [data-b]'); if (!b) return; sfx.tap(); if (b.dataset.b === 'heroes') tab = 'heroes'; if (b.dataset.b === 'back') tab = 'home'; leave(); if (b.dataset.b === 'next') battle('stage', train ? 2 : 0, again); else startTour(); };
  function leave() { V.destroy(); el.hidden = true; el.innerHTML = ''; el.onclick = null; busy = false; render(); }
}

function intro() {
  open(`<div class="show" style="--c1:#d9552a90"><img class="fig" alt="Vexa" src="assets/vexa.png"><div class="t"><h1>Neon-Exil</h1></div></div><p><b>${T('How to play:')}</b> ${T('Your drone Glimm shows you how to fight in the first two levels. Your team keeps collecting loot even while you are away.')}</p><button class="btn go big wide" data-act="begin">${T('Start first battle')}</button>`);
}
// ---- App-Huelle ----
// Zurueck-Taste: erst Dialog schliessen, dann zur Basis, dann App in den Hintergrund. Im Kampf und in Fuehrungen nie versehentlich abbrechen.
function goBack() {
  if (!$('#scene').hidden) return $('#scene').click();
  const end = $('.end [data-b=back]'); if (tour) return; if (end) return end.click();
  if (busy) return toast(T('Tap Flee to leave the battle'));
  if (!$('#modal').hidden) return S.seen.intro ? acts.close() : 0;
  if (tab !== 'home') return acts.tab({ k: 'home' }); native?.minimizeApp();
}
const native = globalThis.Capacitor?.isNativePlatform?.() ? globalThis.Capacitor.Plugins.App : null;
native?.addListener('backButton', goBack); native?.addListener('pause', save);
// ---- Start ----
S = G.normalize(load()); S.lang ||= detect(); setLang(S.lang); setSound(S.sound);
function labels() { $('#nav').setAttribute('aria-label', T('Main menu')); $('#battle').setAttribute('aria-label', T('Battle')); }
labels(); $('#boot').textContent = T('Connecting to the net');
await Promise.all([loadFor(...need(), p => { const l = $('#load'); if (l) l.textContent = T`${Math.round(p * 100)}%`; }), document.fonts?.load('20px "Jersey 10"').catch(() => {})]);
render(); save(); for (const k in HEROES) new Image().src = `assets/${k}.png`; // Menuebilder vorwaermen
if (!S.guide && S.stage > 2) { G.welcome(S, 1); save(); } // Spielstaende von vor der Menuefuehrung
if (!S.seen.intro) intro(); else startTour(); setInterval(tick, 1000); setInterval(() => { const d = S.daily.day; if (G.rollDay(S).day !== d && !busy) render(); }, 30e3);
