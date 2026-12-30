// Reine Spieldaten. Balancing passiert hier und in state.js.
export const ELEMENTS = {
  chrom: { name: 'Chrome', color: '#ff9a3c', beats: 'neon' },
  neon: { name: 'Neon', color: '#38d8d0', beats: 'virus' },
  virus: { name: 'Virus', color: '#e050d0', beats: 'chrom' },
};
export const RARITY = [
  { name: 'Common', color: '#8c96a8' }, { name: 'Rare', color: '#4aa8ff' },
  { name: 'Epic', color: '#c070ff' }, { name: 'Legendary', color: '#ffb020' },
];
export const STATUS = {
  atkUp: { name: 'Attack +', good: 1, icon: 'A', color: '#ff9a3c' }, defUp: { name: 'Defense +', good: 1, icon: 'V', color: '#6ab0ff' },
  spdUp: { name: 'Speed +', good: 1, icon: 'T', color: '#ffe060' }, regen: { name: 'Regeneration', good: 1, icon: '+', color: '#5dffa8' },
  shield: { name: 'Shield', good: 1, icon: 'S', color: '#a0e8ff' }, taunt: { name: 'Taunt', good: 1, icon: '!', color: '#ffd040' },
  atkDown: { name: 'Attack −', good: 0, icon: 'a', color: '#b06030' }, defDown: { name: 'Defense −', good: 0, icon: 'v', color: '#d05060' },
  spdDown: { name: 'Speed −', good: 0, icon: 't', color: '#8a80c0' }, burn: { name: 'Burn', good: 0, icon: 'B', color: '#ff5020' },
  poison: { name: 'Poison', good: 0, icon: 'G', color: '#9be038' }, stun: { name: 'Stun', good: 0, icon: 'X', color: '#ffff80' },
};
// Skill: target = foe | foes | ally | allies | self; mult = Schaden x Angriff; heal = Anteil der max. LP des Ziels
// drain = Anteil des Schadens als eigene Heilung; energy = Energie fuer Verbuendete; Gift halbiert zusaetzlich Heilung
// fx: [Status, Chance, Runden, Wert]; on: 'self' legt den Effekt auf den Anwender
const S = (name, desc, target, o) => ({ name, desc, target, mult: 0, heal: 0, hits: 1, fx: [], cd: 0, anim: 'shot', ...o });
export const HEROES = {
  vexa: { name: 'Vexa', title: 'The Outcast', rar: 3, el: 'neon', role: 'Attack', hp: 760, atk: 118, def: 62, spd: 104, glow: '#ffa020',
    bio: 'Scrapper from the Rust Docks. She built the arm and stole the eye. Her drone Glimm never leaves her side.',
    skills: [
      S('Glimm Laser', 'Glimm hits one enemy for 100% Attack. 35% chance to Burn (2 turns).', 'foe', { mult: 1, fx: [['burn', .35, 2]], drone: 1 }),
      S('Chrome Fist', 'Punch for 190% Attack that lowers Defense for 2 turns.', 'foe', { mult: 1.9, cd: 3, anim: 'melee', fx: [['defDown', .85, 2]] }),
      S('Overclock Storm', '150% Attack to all enemies. Vexa gains Attack + for 2 turns.', 'foes', { mult: 1.5, anim: 'cast', fx: [['atkUp', 1, 2, 'self']] }) ] },
  orin: { name: 'Orin', title: 'Street Monk', rar: 1, el: 'chrom', role: 'Support', hp: 800, atk: 84, def: 70, spd: 108, glow: '#ffd84a',
    bio: 'Preaches at crossroads and directs traffic on the side.',
    skills: [
      S('Staff Strike', '90% Attack. 30% chance of Speed − (2 turns).', 'foe', { mult: .9, anim: 'melee', fx: [['spdDown', .3, 2]] }),
      S('Green Light', 'All allies gain Speed + for 2 turns.', 'allies', { cd: 4, anim: 'cast', fx: [['spdUp', 1, 2]] }),
      S('Mantra 404', 'Heals everyone for 18% and grants Regeneration for 2 turns.', 'allies', { heal: .18, anim: 'cast', fx: [['regen', 1, 2]] }) ] },
  fuse: { name: 'Fuse', title: 'Demolitionist', rar: 1, el: 'chrom', role: 'Attack', hp: 680, atk: 112, def: 54, spd: 97, glow: '#ff6a1e',
    bio: 'Has eight fingers left. Enough to reload.',
    skills: [
      S('Scattershot', '95% Attack. 40% chance to Burn.', 'foe', { mult: .95, fx: [['burn', .4, 2]] }),
      S('Firebomb', '95% Attack to all, 50% chance to Burn.', 'foes', { mult: .95, cd: 4, fx: [['burn', .5, 2]] }),
      S('Everything at Once', '155% Attack to all, guaranteed Burn for 3 turns.', 'foes', { mult: 1.55, fx: [['burn', 1, 3]] }) ] },
  sable: { name: 'Sable', title: 'Rooftop Sniper', rar: 1, el: 'neon', role: 'Attack', hp: 640, atk: 122, def: 50, spd: 101, crit: .28, glow: '#40c8ff',
    bio: 'Hits a coin at 900 meters. Keeps the coin.',
    skills: [
      S('Single Shot', '105% Attack with increased crit chance.', 'foe', { mult: 1.05, critAdd: .15 }),
      S('Weak Spot', '170% Attack, ignores 50% of Defense.', 'foe', { mult: 1.7, cd: 3, pierce: .5 }),
      S('Last Notice', '360% Attack to one target, ignores 50% of Defense.', 'foe', { mult: 3.6, pierce: .5 }) ] },
  brakk: { name: 'Brakk', title: 'Retired Bouncer', rar: 2, el: 'chrom', role: 'Tank', hp: 1180, atk: 76, def: 104, spd: 92, glow: '#ffb030',
    bio: 'His shield used to be the vault door of the central bank.',
    skills: [
      S('Shield Bash', '100% Attack. 25% chance to Stun.', 'foe', { mult: 1, anim: 'melee', fx: [['stun', .25, 1]] }),
      S('Over My Dead Body', 'Taunts all enemies and gains Defense + for 2 turns.', 'self', { cd: 4, anim: 'cast', fx: [['taunt', 1, 2], ['defUp', 1, 2]] }),
      S('Vault Door', 'All allies gain a Shield worth 22% of their HP.', 'allies', { anim: 'cast', fx: [['shield', 1, 3, .22]] }) ] },
  lumen: { name: 'Lumen', title: 'Field Medic', rar: 2, el: 'neon', role: 'Healer', hp: 820, atk: 82, def: 72, spd: 100, glow: '#5dffc8',
    bio: 'A medical android with no license, but a conscience.',
    skills: [
      S('Scalpel Light', '90% Attack. 30% chance of Attack −.', 'foe', { mult: .9, fx: [['atkDown', .3, 2]] }),
      S('First Aid', 'Heals the weakest ally for 38%.', 'ally', { heal: .38, cd: 3, anim: 'cast' }),
      S('White Noise', 'Heals everyone for 32% and removes negative effects.', 'allies', { heal: .32, cleanse: 1, anim: 'cast' }) ] },
  nyx: { name: 'Nyx', title: 'Netrunner', rar: 2, el: 'virus', role: 'Control', hp: 720, atk: 100, def: 58, spd: 110, glow: '#d06bff',
    bio: 'Was never here. The log says so too.',
    skills: [
      S('Data Spike', '95% Attack. 35% chance of Defense −.', 'foe', { mult: .95, fx: [['defDown', .35, 2]] }),
      S('System Error', '120% Attack, 80% chance to Stun.', 'foe', { mult: 1.2, cd: 4, fx: [['stun', .8, 1]] }),
      S('Blackout', '110% Attack to all, Speed − and 40% chance to Stun.', 'foes', { mult: 1.1, anim: 'cast', fx: [['spdDown', 1, 2], ['stun', .4, 1]] }) ] },
  koji: { name: 'Koji', title: 'Masterless Blade', rar: 3, el: 'virus', role: 'Attack', hp: 720, atk: 128, def: 58, spd: 107, crit: .22, glow: '#ff3c6a',
    bio: 'His corporation no longer exists. He was thorough.',
    skills: [
      S('Double Cut', '2 hits for 58% Attack each.', 'foe', { mult: .58, hits: 2, anim: 'melee' }),
      S('Red Moon', '3 hits for 75% Attack each, increased crit chance.', 'foe', { mult: .75, hits: 3, critAdd: .2, cd: 3, anim: 'melee' }),
      S('Termination', '4 hits for 95% Attack each. Koji gains Speed + for 2 turns.', 'foe', { mult: .95, hits: 4, anim: 'melee', fx: [['spdUp', 1, 2, 'self']] }) ] },
  mirra: { name: 'Mirra', title: 'Poison Mixer', rar: 1, el: 'virus', role: 'Control', hp: 700, atk: 100, def: 56, spd: 103, glow: '#b46bff',
    bio: 'Sells antidotes. The matching poisons come free of charge.',
    skills: [
      S('Free Sample', '90% Attack. 45% chance to Poison (2 turns).', 'foe', { mult: .9, fx: [['poison', .45, 2]] }),
      S('Double Dose', '130% Attack, guaranteed Poison and Attack − for 3 turns.', 'foe', { mult: 1.3, cd: 3, fx: [['poison', 1, 3], ['atkDown', 1, 3]] }),
      S('House Blend', '90% Attack to all, guaranteed Poison and Defense − for 2 turns.', 'foes', { mult: .9, anim: 'cast', fx: [['poison', 1, 2], ['defDown', 1, 2]] }) ] },
  tombo: { name: 'Tombo', title: 'Junkyard Champion', rar: 2, el: 'chrom', role: 'Attack', hp: 980, atk: 108, def: 78, spd: 94, glow: '#ffc928',
    bio: 'Undefeated in 214 fights. Two of them against people.',
    skills: [
      S('Left Digger', '100% Attack. Heals Tombo for 25% of the damage.', 'foe', { mult: 1, drain: .25, anim: 'melee' }),
      S('Digger Slam', '200% Attack. 50% chance to Stun.', 'foe', { mult: 2, cd: 4, anim: 'melee', fx: [['stun', .5, 1]] }),
      S('Grand Finale', '310% Attack to one target. Heals Tombo for 40% of the damage.', 'foe', { mult: 3.1, drain: .4, anim: 'melee' }) ] },
  echo: { name: 'Echo', title: 'Pirate Broadcaster', rar: 2, el: 'neon', role: 'Support', hp: 760, atk: 92, def: 62, spd: 109, glow: '#46d8ff',
    bio: 'Her station is banned. So is her bass.',
    skills: [
      S('Bass Drop', '95% Attack. 30% chance of Defense −.', 'foe', { mult: .95, fx: [['defDown', .3, 2]] }),
      S('Louder!', 'All allies gain 20 energy and Attack + for 2 turns.', 'allies', { cd: 4, anim: 'cast', energy: 20, fx: [['atkUp', 1, 2]] }),
      S('Encore', '120% Attack to all enemies. Echo gains Speed + for 2 turns.', 'foes', { mult: 1.2, anim: 'cast', fx: [['spdUp', 1, 2, 'self']] }) ] },
  kade: { name: 'Kade', title: 'The Defector', rar: 3, el: 'virus', role: 'Tank', hp: 1250, atk: 98, def: 100, spd: 95, glow: '#ff4fd0',
    bio: 'Followed orders for 20 years. Except one. The rest is a manhunt.',
    skills: [
      S('Hammer Blow', '100% Attack. 30% chance of Attack −.', 'foe', { mult: 1, anim: 'melee', fx: [['atkDown', .3, 2]] }),
      S('Order Refused', 'Taunts all enemies and gains a Shield worth 30% of his HP.', 'self', { cd: 4, anim: 'cast', fx: [['taunt', 1, 2], ['shield', 1, 2, .3]] }),
      S('Desertion', '140% Attack to all, heals Kade for 30% of the damage. 40% chance to Stun.', 'foes', { mult: 1.4, drain: .3, anim: 'cast', fx: [['stun', .4, 1]] }) ] },
};
const E = (name, el, hp, atk, def, spd, h, skills, o = {}) => ({ name, el, hp, atk, def, spd, size: h, skills, ...o });
export const ENEMIES = {
  punk: E('Gutter Punk', 'virus', 560, 78, 46, 96, 1, [S('Spiked Club', '', 'foe', { mult: 1, anim: 'melee' })]),
  drone: E('Scout Drone', 'neon', 400, 80, 38, 112, .5, [S('Laser', '', 'foe', { mult: .95 }), S('Mark Target', '', 'foe', { mult: .8, cd: 3, fx: [['defDown', .7, 2]] })], { fly: 58 }),
  spider: E('Scrap Spider', 'chrom', 660, 68, 74, 88, .62, [S('Bolt', '', 'foe', { mult: 1 }), S('Ember Beam', '', 'foe', { mult: 1, cd: 3, fx: [['burn', .7, 2]] })]),
  guard: E('Corporate Guard', 'chrom', 780, 74, 84, 90, 1.02, [S('Burst Fire', '', 'foe', { mult: .5, hits: 2 }), S('Take Cover', '', 'self', { cd: 4, anim: 'cast', fx: [['defUp', 1, 2], ['taunt', .5, 2]] })]),
  ninja: E('Shadow Runner', 'virus', 520, 96, 44, 114, .98, [S('Stab', '', 'foe', { mult: 1, anim: 'melee' }), S('Cutthroat', '', 'foe', { mult: 1.7, cd: 3, critAdd: .3, anim: 'melee' })]),
  rat: E('Sewer Rat', 'virus', 540, 90, 44, 110, .95, [S('Claws', '', 'foe', { mult: .55, hits: 2, anim: 'melee' }), S('Plague Bite', '', 'foe', { mult: 1.2, cd: 3, anim: 'melee', fx: [['poison', .8, 2]] })]),
  chem: E('Chem Trooper', 'chrom', 720, 76, 72, 90, .98, [S('Spray Burst', '', 'foe', { mult: 1, fx: [['poison', .3, 2]] }), S('Toxic Cloud', '', 'foes', { mult: .5, cd: 4, fx: [['poison', .5, 2]] })]),
  warden: E('Conductor', 'neon', 700, 88, 66, 100, 1.06, [S('Ticket Punch', '', 'foe', { mult: 1.05, anim: 'melee' }), S('Final Stop', '', 'foe', { mult: 1.1, cd: 4, anim: 'melee', fx: [['stun', .5, 1]] })]),
  hunter: E('Sky Hunter', 'chrom', 500, 92, 46, 116, .95, [S('Double Shot', '', 'foe', { mult: .52, hits: 2 }), S('Barrage', '', 'foes', { mult: .55, cd: 3 })], { fly: 22 }),
  clone: E('Failed Copy', 'virus', 640, 100, 52, 108, .98, [S('Hollow Claw', '', 'foe', { mult: 1, drain: .3, anim: 'melee' }), S('Copy Error', '', 'foe', { mult: 1.6, cd: 3, drain: .5, anim: 'melee' })]),
  lawyer: E('Lawyer Droid', 'neon', 680, 84, 76, 104, 1.02, [S('Lawsuit', '', 'foe', { mult: 1, fx: [['atkDown', .25, 2]] }), S('Cease and Desist', '', 'foes', { mult: .5, cd: 4, fx: [['spdDown', .6, 2]] })]),
  boss_sludge: E('MOTHER SLUDGE', 'virus', 3900, 104, 78, 92, 1.75, [S('Pressure Jet', '', 'foe', { mult: 1.15, fx: [['poison', .4, 2]] }), S('Backflow', '', 'foes', { mult: .75, cd: 3, fx: [['poison', .6, 2]] })], { boss: 1 }),
  boss_express: E('EXPRESS-13', 'chrom', 3300, 116, 86, 108, 1.75, [S('Rear-End Collision', '', 'foe', { mult: 1.3, anim: 'melee' }), S('Passing Through', '', 'foes', { mult: .8, cd: 3, fx: [['stun', .2, 1]] })], { boss: 1 }),
  boss_zero: E('DIRECTOR ZERO', 'virus', 3900, 120, 88, 106, 1.75, [S('Golden Cut', '', 'foe', { mult: 1.25, drain: .2, anim: 'melee' }), S('Mass Layoff', '', 'foes', { mult: .85, cd: 3, fx: [['defDown', .5, 2]] })], { boss: 1 }),
  boss_crusher: E('PRESS-09', 'chrom', 3300, 104, 82, 94, 1.75, [S('Hydraulic Fist', '', 'foe', { mult: 1.2, anim: 'melee' }), S('Scrap Hail', '', 'foes', { mult: .8, cd: 3, fx: [['defDown', .4, 2]] })], { boss: 1 }),
  boss_oni: E('ONI COLLECTOR', 'virus', 3100, 116, 74, 104, 1.75, [S('Debt Collection', '', 'foe', { mult: 1.25, anim: 'melee' }), S('Compound Interest', '', 'foes', { mult: .85, cd: 3, fx: [['burn', .5, 2]] })], { boss: 1 }),
  boss_titan: E('TITAN CORE-0', 'neon', 3700, 110, 90, 98, 1.75, [S('Icebreaker', '', 'foe', { mult: 1.2 }), S('Meltdown', '', 'foes', { mult: .85, cd: 3, fx: [['atkDown', .4, 2]] })], { boss: 1 }),
};
export const CHAPTERS = [
  { name: 'Rust Docks', bg: 'bg_docks', foes: ['punk', 'drone', 'spider'], boss: 'boss_crusher',
    story: ['Glimm: Beep. Three signals ahead. None of them friendly.', 'Vexa: For weeks the Press has been eating people instead of scrap. Today we pull the plug.'] },
  { name: 'Neon Market', bg: 'bg_market', foes: ['punk', 'ninja', 'drone', 'guard'], boss: 'boss_oni',
    story: ['Vexa: Everything at the market has a price. Us too, apparently.', 'Glimm: Beep. Bounty: 40,000. Glimm’s share: 0. Glimm is offended.'] },
  { name: 'Sluiceworks', bg: 'bg_sluice', foes: ['rat', 'chem', 'spider', 'punk'], boss: 'boss_sludge',
    story: ['Glimm: Beep. Water quality: no.', 'Vexa: This is where the corporation dumps what it wants to forget. By now it has a name and a bad mood.'] },
  { name: 'Skyrail', bg: 'bg_rail', foes: ['warden', 'hunter', 'drone', 'ninja'], boss: 'boss_express',
    story: ['Vexa: The train runs nonstop to the Core Sector. We’re boarding anyway.', 'Glimm: Beep. Tickets: 0. Pursuers: 9. Glimm recommends: run.'] },
  { name: 'Core Sector', bg: 'bg_core', foes: ['guard', 'ninja', 'spider', 'drone'], boss: 'boss_titan',
    story: ['Vexa: Up there is where they took my arm. I’m not getting it back. I’m bringing the new one.', 'Glimm: Beep. Titan signature confirmed. Glimm is staying anyway.'] },
  { name: 'Zero Tower', bg: 'bg_tower', foes: ['clone', 'lawyer', 'guard', 'hunter'], boss: 'boss_zero',
    story: ['Vexa: Those copies up ahead have my face. So that’s what they wanted the arm for.', 'Glimm: Beep. Glimm recognizes Vexa. Vexa is the one with the patches.'] },
];
export const GEAR_SLOTS = {
  weapon: { name: 'Weapon', stat: 'atk', label: 'Attack' }, armor: { name: 'Armor', stat: 'hp', label: 'HP' },
  implant: { name: 'Implant', stat: 'def', label: 'Defense' }, chip: { name: 'Chip', stat: 'spd', label: 'Speed' },
};
export const RATES = { 3: .05, 2: .25, 1: .70 };
export const STAR_COST = [0, 40, 80, 120, 200, 300];
export const QUESTS = [
  { id: 'afk', name: 'Collect AFK loot', need: 1 }, { id: 'win', name: 'Win 3 battles', need: 3 },
  { id: 'level', name: 'Level up heroes 5 times', need: 5 }, { id: 'raid', name: 'Enter the Titan Raid', need: 1 },
  { id: 'recruit', name: 'Send 1 signal', need: 1 },
];
// Sprite-Masse: k = Skalierung auf gemeinsame Koerpergroesse, x/y = Gesicht im Bild (px), w/h = Bildmasse (px)
export const SPR = {
  vexa: { k: 1, w: 141, x: 80, y: 42, h: 376 }, brakk: { k: 1.2, w: 255, x: 162, y: 45, h: 335 }, lumen: { k: 1.2, w: 134, x: 51, y: 45, h: 295 }, koji: { k: 1.2, w: 231, x: 100, y: 45, h: 308 },
  nyx: { k: 1.2, w: 164, x: 108, y: 45, h: 289 }, fuse: { k: 1.18, w: 202, x: 74, y: 48, h: 315 }, sable: { k: 1.2, w: 221, x: 73, y: 38, h: 292 }, orin: { k: 1.18, w: 193, x: 75, y: 70, h: 344 },
  mirra: { k: 1.2, w: 178, x: 66, y: 45, h: 298 }, tombo: { k: 1.2, w: 226, x: 125, y: 42, h: 303 }, echo: { k: 1.18, w: 191, x: 82, y: 45, h: 285 }, kade: { k: 1.26, w: 254, x: 105, y: 38, h: 313 },
  rat: { k: 1.28 }, chem: { k: 1.24 }, warden: { k: 1.14 }, hunter: { k: 1.28 }, clone: { k: 1.18 }, lawyer: { k: 1.2 }, boss_express: { k: 1.12 }, boss_zero: { k: 1.06 },
  punk: { k: 1.26, x: 95 }, guard: { k: 1.48, x: 82 }, ninja: { k: 1.58, x: 72 },
};
