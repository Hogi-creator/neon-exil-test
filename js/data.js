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
  brakk: { name: 'Brakk', title: 'Retired Bouncer', rar: 2, el: 'chrom', role: 'Tank', tank: 1, hp: 1180, atk: 76, def: 104, spd: 92, glow: '#ffb030',
    bio: 'His shield used to be the vault door of the central bank.',
    skills: [
      S('Shield Bash', '100% Attack. 25% chance to Stun.', 'foe', { mult: 1, anim: 'melee', fx: [['stun', .25, 1]] }),
      S('Over My Dead Body', 'Taunts all enemies and gains Defense + for 2 turns.', 'self', { cd: 4, anim: 'cast', fx: [['taunt', 1, 2], ['defUp', 1, 2]] }),
      S('Vault Door', 'All allies gain a Shield worth 22% of their HP.', 'allies', { anim: 'cast', fx: [['shield', 1, 3, .22]] }) ] },
  lumen: { name: 'Lumen', title: 'Field Medic', rar: 2, el: 'neon', role: 'Healer', healer: 1, hp: 820, atk: 82, def: 72, spd: 100, glow: '#5dffc8',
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
  kade: { name: 'Kade', title: 'The Defector', rar: 3, el: 'virus', role: 'Tank', tank: 1, hp: 1250, atk: 98, def: 100, spd: 95, glow: '#ff4fd0',
    bio: 'Followed orders for 20 years. Except one. The rest is a manhunt.',
    skills: [
      S('Hammer Blow', '100% Attack. 30% chance of Attack −.', 'foe', { mult: 1, anim: 'melee', fx: [['atkDown', .3, 2]] }),
      S('Order Refused', 'Taunts all enemies and gains a Shield worth 30% of his HP.', 'self', { cd: 4, anim: 'cast', fx: [['taunt', 1, 2], ['shield', 1, 2, .3]] }),
      S('Desertion', '140% Attack to all, heals Kade for 30% of the damage. 40% chance to Stun.', 'foes', { mult: 1.4, drain: .3, anim: 'cast', fx: [['stun', .4, 1]] }) ] },
  amara: { name: 'Amara', title: 'Golden Hand', rar: 3, el: 'chrom', role: 'Healer', healer: 1, hp: 880, atk: 88, def: 78, spd: 103, glow: '#ffd060',
    bio: 'Spent 20 years operating on corporate bosses. Now she only operates out of conviction.',
    skills: [
      S('Golden Needle', '95% Attack. 35% chance of Attack −.', 'foe', { mult: .95, fx: [['atkDown', .35, 2]] }),
      S('Six Hands', 'Heals the weakest ally for 45%, removes negative effects and grants Regeneration for 2 turns.', 'ally', { heal: .45, cleanse: 1, cd: 3, anim: 'cast', fx: [['regen', 1, 2]] }),
      S('Golden Hour', 'Heals everyone for 36%, removes negative effects and grants a Shield worth 15% of their HP.', 'allies', { heal: .36, cleanse: 1, anim: 'cast', fx: [['shield', 1, 2, .15]] }) ] },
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
  hound: E('Junk Hound', 'virus', 500, 84, 42, 113, .66, [S('Bite', '', 'foe', { mult: 1, anim: 'melee' }), S('Pack Instinct', '', 'foe', { mult: 1.3, cd: 3, anim: 'melee', fx: [['defDown', .5, 2]] })]),
  firebug: E('Firebug', 'virus', 540, 84, 44, 102, .92, [S('Molotov', '', 'foe', { mult: .95, fx: [['burn', .3, 2]] }), S('Sea of Flames', '', 'foes', { mult: .5, cd: 4, fx: [['burn', .5, 2]] })]),
  vending: E('Vending Brawler', 'neon', 800, 72, 80, 88, .98, [S('Coin Return', '', 'foe', { mult: 1.05, anim: 'melee' }), S('Out of Order', '', 'foe', { mult: 1.2, cd: 4, anim: 'melee', fx: [['stun', .4, 1]] })]),
  skater: E('Glitch Skater', 'neon', 520, 90, 44, 117, .97, [S('Data Whip', '', 'foe', { mult: 1 }), S('Lag', '', 'foe', { mult: 1.2, cd: 3, fx: [['spdDown', .8, 2]] })]),
  crawler: E('Drain Crawler', 'virus', 820, 72, 70, 86, .58, [S('Tongue Lash', '', 'foe', { mult: 1.05 }), S('Bile', '', 'foes', { mult: .5, cd: 4, fx: [['poison', .5, 2]] })]),
  plague: E('Plague Doctor', 'virus', 640, 86, 56, 101, 1.12, [S('Censer', '', 'foe', { mult: 1, anim: 'melee', fx: [['poison', .25, 2]] }), S('Bloodletting', '', 'foe', { mult: 1.4, cd: 3, drain: .5 })]),
  brute: E('Rail Brute', 'chrom', 860, 82, 78, 88, 1.1, [S('Wrench', '', 'foe', { mult: 1.05, anim: 'melee' }), S('Tighten the Screws', '', 'foe', { mult: 1.4, cd: 4, anim: 'melee', fx: [['defDown', .7, 2]] })]),
  walker: E('Sentry Walker', 'chrom', 760, 80, 82, 92, .92, [S('Twin Cannon', '', 'foe', { mult: .52, hits: 2 }), S('Suppressing Fire', '', 'foes', { mult: .5, cd: 3, fx: [['spdDown', .4, 2]] })]),
  shock: E('Shock Trooper', 'neon', 780, 82, 80, 98, 1.02, [S('Stun Baton', '', 'foe', { mult: 1, anim: 'melee', fx: [['stun', .15, 1]] }), S('Energy Shield', '', 'self', { cd: 4, anim: 'cast', fx: [['shield', 1, 2, .25], ['taunt', .5, 2]] })]),
  acolyte: E('Core Acolyte', 'neon', 620, 92, 54, 103, 1.02, [S('Ring of Light', '', 'foe', { mult: 1.05 }), S('Communion', '', 'allies', { heal: .12, cd: 4, anim: 'cast', fx: [['atkUp', .6, 2]] })]),
  butler: E('Combat Butler', 'chrom', 600, 96, 58, 114, 1.02, [S('Serving Tray', '', 'foe', { mult: 1, anim: 'melee' }), S('Dinner Is Served', '', 'foe', { mult: 1.7, cd: 3, critAdd: .3, anim: 'melee' })]),
  marble: E('Marble Guardian', 'chrom', 960, 78, 92, 84, 1.14, [S('Marble Fist', '', 'foe', { mult: 1.1, anim: 'melee' }), S('Monument', '', 'self', { cd: 4, anim: 'cast', fx: [['defUp', 1, 2], ['taunt', .6, 2]] })]),
  // Mini-Bosse: eigene Figuren, dritte Attacke laedt sich ueber Energie auf
  rivetking: E('Rivet King', 'virus', 1340, 86, 51, 96, 1.22, [S('Rivet Shot', '', 'foe', { mult: 1.05 }), S('Belly Laugh', '', 'self', { cd: 4, anim: 'cast', fx: [['atkUp', 1, 2]] }), S('Rivet Rain', '', 'foes', { mult: .75, anim: 'cast', fx: [['defDown', .5, 2]] })], { mini: 1 }),
  nightshade: E('Nightshade', 'neon', 1300, 104, 50, 114, 1.22, [S('Fan Strike', '', 'foe', { mult: .52, hits: 2, anim: 'melee' }), S('Fox Fire', '', 'foe', { mult: 1.6, cd: 3, critAdd: .3 }), S('Night of Blades', '', 'foes', { mult: .75, anim: 'cast', fx: [['spdDown', .6, 2]] })], { mini: 1 }),
  alpharat: E('Alpha Rat', 'virus', 1400, 99, 50, 108, 1.06, [S('Steel Claws', '', 'foe', { mult: .55, hits: 2, anim: 'melee' }), S('Plague Bite', '', 'foe', { mult: 1.2, cd: 3, anim: 'melee', fx: [['poison', .8, 2]] }), S('Plague Wave', '', 'foes', { mult: .75, anim: 'cast', fx: [['poison', .8, 2]] })], { mini: 1 }),
  conductor: E('Chief Conductor', 'chrom', 1700, 96, 74, 100, 1.36, [S('Claw Punch', '', 'foe', { mult: 1.05, anim: 'melee' }), S('Fare Dodger', '', 'foe', { mult: 1.3, cd: 4, anim: 'melee', fx: [['stun', .5, 1]] }), S('All Aboard', '', 'foes', { mult: .75, anim: 'cast', fx: [['stun', .25, 1]] })], { mini: 1 }),
  kessler: E('Captain Kessler', 'neon', 1800, 90, 86, 98, 1.26, [S('Plasma Saber', '', 'foe', { mult: 1.05, anim: 'melee' }), S('Riposte', '', 'self', { cd: 4, anim: 'cast', fx: [['defUp', 1, 2], ['shield', 1, 2, .15]] }), S('Covering Fire', '', 'foes', { mult: .75, anim: 'cast', fx: [['atkDown', .6, 2]] })], { mini: 1 }),
  vexa2: E('Vexa 2.0', 'chrom', 1560, 110, 60, 108, 1.16, [S('Golden Fist', '', 'foe', { mult: 1.05, anim: 'melee' }), S('Perfect Copy', '', 'foe', { mult: 1.7, cd: 3, anim: 'melee', fx: [['defDown', .85, 2]] }), S('Copied Storm', '', 'foes', { mult: .75, anim: 'cast', fx: [['burn', .7, 2]] })], { mini: 1 }),
  boss_sludge: E('MOTHER SLUDGE', 'virus', 3900, 104, 78, 92, 1.75, [S('Pressure Jet', '', 'foe', { mult: 1.15, fx: [['poison', .4, 2]] }), S('Backflow', '', 'foes', { mult: .75, cd: 3, fx: [['poison', .6, 2]] })], { boss: 1 }),
  boss_express: E('EXPRESS-13', 'chrom', 3300, 116, 86, 108, 1.75, [S('Rear-End Collision', '', 'foe', { mult: 1.3, anim: 'melee' }), S('Passing Through', '', 'foes', { mult: .8, cd: 3, fx: [['stun', .2, 1]] })], { boss: 1 }),
  boss_zero: E('DIRECTOR ZERO', 'chrom', 3900, 120, 88, 106, 1.75, [S('Golden Cut', '', 'foe', { mult: 1.25, drain: .2, anim: 'melee' }), S('Mass Layoff', '', 'foes', { mult: .85, cd: 3, fx: [['defDown', .5, 2]] })], { boss: 1 }),
  boss_crusher: E('PRESS-09', 'virus', 3300, 104, 82, 94, 1.75, [S('Hydraulic Fist', '', 'foe', { mult: 1.2, anim: 'melee' }), S('Scrap Hail', '', 'foes', { mult: .8, cd: 3, fx: [['defDown', .4, 2]] })], { boss: 1 }),
  boss_oni: E('ONI COLLECTOR', 'neon', 3100, 116, 74, 104, 1.75, [S('Debt Collection', '', 'foe', { mult: 1.25, anim: 'melee' }), S('Compound Interest', '', 'foes', { mult: .85, cd: 3, fx: [['burn', .5, 2]] })], { boss: 1 }),
  boss_titan: E('TITAN CORE-0', 'neon', 3700, 110, 90, 98, 1.75, [S('Icebreaker', '', 'foe', { mult: 1.2 }), S('Meltdown', '', 'foes', { mult: .85, cd: 3, fx: [['atkDown', .4, 2]] })], { boss: 1 }),
};
// el = Hauptelement: rund 70 % der Gegner kommen aus foes (alle vom Hauptelement), der Rest aus mix. Mini-Boss und Boss haben es auch.
export const CHAPTERS = [
  { name: 'Rust Docks', bg: 'bg_docks', el: 'virus', foes: ['punk', 'hound', 'firebug'], mix: ['spider', 'drone'], boss: 'boss_crusher',
    mini: 'rivetking',
    lines: [
      "Glimm: Beep. Arm online, pulse steady. Someone up ahead is guarding scrap.\nVexa: Good. I need spare parts.",
      "Vexa: They wear the mark of the Press. It isn’t just eating scrap anymore. It takes people.",
      "Orin: Three workers vanished last night. Their shoes are still standing on the pier.",
      "Glimm: Beep. Weak distress call. A medic is trapped behind the containers.",
      "Rivet King: This pier is mine. The toll is everything you have.\nVexa: I’ll pay in punches.",
      "Brakk: I know the way to the Press. I used to guard its door. Not proud of it.",
      "Lumen: These drag marks are fresh. If we hurry, someone is still alive.",
      "Glimm: Beep. The ground is shaking, 12 times a minute. That’s the Press.",
      "Vexa: This is where I woke up. One arm, one drone, one plan.\nGlimm: Beep. The plan was bad.",
      "PRESS-09: INTAKE OPEN. PLEASE STEP INSIDE.\nVexa: You first.",
    ],
    story: ['Glimm: Beep. Three signals ahead. None of them friendly.', 'Vexa: For weeks the Press has been eating people instead of scrap. Today we pull the plug.'] },
  { name: 'Neon Market', bg: 'bg_market', el: 'neon', foes: ['vending', 'skater', 'drone'], mix: ['ninja', 'guard'], boss: 'boss_oni',
    mini: 'nightshade',
    lines: [
      "Vexa: The Press shipped its cargo to the market. Someone here is buying people.",
      "Orin: Smile, but don’t stop walking. Every stall has a camera.",
      "Mirra: The buyer calls himself the Collector. He lends money and takes people as interest.",
      "Glimm: Beep. Bounty raised to 50,000. Glimm’s share: still 0.",
      "Nightshade: Nobody ever sees me coming.\nGlimm: Beep. Behind the noodle stand.",
      "Brakk: I’ve been thrown out of better places. I’ve also thrown people out of better places.",
      "Lumen: These implants have serial numbers. They were cut out of living people.",
      "Vexa: 0-7-7-3. That’s my number. They sold my arm here.",
      "Mirra: The Collector’s gate. I’ve delivered here before. Don’t drink anything.",
      "ONI COLLECTOR: Your debt: one arm, one eye, one life.\nVexa: Then read me the small print.",
    ],
    story: ['Vexa: Everything at the market has a price. Us too, apparently.', 'Glimm: Beep. Bounty: 40,000. Glimm’s share: 0. Glimm is offended.'] },
  { name: 'Sluiceworks', bg: 'bg_sluice', el: 'virus', foes: ['rat', 'crawler', 'plague'], mix: ['chem', 'spider'], boss: 'boss_sludge',
    mini: 'alpharat',
    lines: [
      "Orin: The Collector’s books lead down here. What he couldn’t sell went down the drain.",
      "Glimm: Beep. Methane level: high. No sparks, please. Glimm is looking at Vexa’s arm.",
      "Lumen: The rats down here have surgical scars. Someone practiced on them first.",
      "Vexa: A radio signal? Down here?\nGlimm: Beep. Pirate station. The bass makes the pipes rattle.",
      "Alpha Rat: My tunnels. My rules. My cheese.\nVexa: Keep the cheese.",
      "Echo: I’ve been on air down here for two years. The corporation thinks the pipes are just loud.",
      "Mirra: I know this mixture. It’s mine. I sold it as a cleaning agent.",
      "Brakk: Something big is breathing behind that wall.\nGlimm: Beep. Correction: the wall is breathing.",
      "Vexa: An old lab door. Project Zero. That’s what they called it when they took my arm.",
      "MOTHER SLUDGE: You threw me away. Everyone throws me away.\nVexa: Me too. But I don’t eat people for it.",
    ],
    story: ['Glimm: Beep. Water quality: no.', 'Vexa: This is where the corporation dumps what it wants to forget. By now it has a name and a bad mood.'] },
  { name: 'Skyrail', bg: 'bg_rail', el: 'chrom', foes: ['hunter', 'brute', 'walker'], mix: ['warden', 'ninja'], boss: 'boss_express',
    mini: 'conductor',
    lines: [
      "Echo: I cracked the timetable. Project Zero travels by night train, without a single stop.",
      "Vexa: Don’t look down.\nGlimm: Beep. Glimm looked down. 412 meters.",
      "Orin: I used to direct traffic. This isn’t traffic. This is a getaway.",
      "Lumen: The freight cars are refrigerated. Those aren’t groceries in there.",
      "Chief Conductor: Tickets, please. Or jump.\nBrakk: I’ll take the window seat.",
      "Glimm: Beep. Freight list found. 40 boxes. Contents: arms.",
      "Vexa: Forty mechanical arms. Every single one is a copy of mine.",
      "Mirra: I put something in the guards’ coffee machine. You’re welcome.",
      "Echo: I’m on their frequency. They know we’re here. And they’re scared.",
      "EXPRESS-13: NEXT STOP: NONE.\nVexa: Glimm, pull the emergency brake.",
    ],
    story: ['Vexa: The train runs nonstop to the Core Sector. We’re boarding anyway.', 'Glimm: Beep. Tickets: 0. Pursuers: 9. Glimm recommends: run.'] },
  { name: 'Core Sector', bg: 'bg_core', el: 'neon', foes: ['shock', 'acolyte', 'drone'], mix: ['guard', 'ninja'], boss: 'boss_titan',
    mini: 'kessler',
    lines: [
      "Vexa: The lab is still behind the same door. They didn’t even change the lock.",
      "Brakk: Corporate guards. Good boots, bad bosses.",
      "Glimm: Beep. Glimm remembers this place. Glimm was built here.",
      "Vexa: You never told me that.\nGlimm: Beep. You never asked.",
      "Captain Kessler: Subject 0773. You were supposed to be scrap.\nVexa: I was. Then I had time to tinker.",
      "Lumen: My serial number is in these files. I was meant to patch up their experiments. I ran.",
      "Orin: Pray if you like. But pray while walking.",
      "Echo: We’re live on every screen in the city. Smile.",
      "Glimm: Beep. The Titan is waking up. Its core runs on Vexa’s old arm.",
      "TITAN CORE-0: INTRUDER IDENTIFIED. WELCOME BACK, 0773.\nVexa: Keep the arm. I like the new one better.",
    ],
    story: ['Vexa: Up there is where they took my arm. I’m not getting it back. I’m bringing the new one.', 'Glimm: Beep. Titan signature confirmed. Glimm is staying anyway.'] },
  { name: 'Zero Tower', bg: 'bg_tower', el: 'chrom', foes: ['butler', 'marble', 'guard'], mix: ['clone', 'lawyer'], boss: 'boss_zero',
    mini: 'vexa2',
    lines: [
      "Echo: The whole city is watching. The Director has locked himself in at the very top.",
      "Glimm: Beep. 88 floors. Elevator: out of order. Of course.",
      "Vexa: That copy fights like me.\nOrin: Not quite. She doesn’t know what for.",
      "Mirra: Lawyers. At last, someone I don’t need to feel sorry for.",
      "Vexa 2.0: I am the improved version.\nVexa: No patches. So you’ve never had to learn anything.",
      "Lumen: Some of the copies are waking up. They’re putting down their weapons.",
      "Brakk: I’ve guarded a lot of doors. This is the first one I’m looking forward to breaking.",
      "Orin: Whatever is waiting up there, you won’t face it alone.",
      "Glimm: Beep. Chance of success: 4 percent. Yesterday it was 0. Glimm likes the trend.",
      "DIRECTOR ZERO: I made you.\nVexa: You threw me away. I made myself.",
    ],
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
export const WEEKLY = [
  { id: 'daily', name: 'Complete 18 daily goals', need: 18 }, { id: 'afk', name: 'Collect AFK loot 10 times', need: 10 }, { id: 'win', name: 'Win 8 battles', need: 8 },
  { id: 'level', name: 'Level up heroes 25 times', need: 25 }, { id: 'gear', name: 'Improve gear 10 times', need: 10 }, { id: 'raid', name: 'Enter the Titan Raid 12 times', need: 12 },
];
// Erfolge: laufen dauerhaft, jede Stufe gibt einmal eine Belohnung. Die Werte dazu stehen in state.js (achieved)
export const ACHIEVEMENTS = [
  { id: 'stage', name: 'Campaign levels cleared', tiers: [10, 20, 30, 40, 50, 60, 100] }, { id: 'heroes', name: 'Heroes found', tiers: [5, 8, 11, 13] },
  { id: 'lvl', name: 'Highest hero level', tiers: [20, 40, 60, 80, 100] }, { id: 'star', name: 'Most stars on one hero', tiers: [2, 3, 4, 5] },
  { id: 'raid', name: 'Raid attempts', tiers: [5, 25, 75, 200] }, { id: 'raidMax', name: 'Titan defeated', tiers: [1, 5, 20] },
  { id: 'fuse', name: 'Items fused', tiers: [1, 10, 40, 100] }, { id: 'leg', name: 'Legendary items owned', tiers: [1, 4, 8, 16] },
  { id: 'max', name: 'Items at the highest level', tiers: [1, 4, 8, 16] }, { id: 'days', name: 'Days played', tiers: [3, 7, 14, 30, 60] },
];
// Sprite-Masse: k = Skalierung auf gemeinsame Koerpergroesse, x/y = Gesicht im Bild (px), w/h = Bildmasse (px)
export const SPR = {
  vexa: { k: 1, w: 141, x: 80, y: 42, h: 376 }, brakk: { k: 1.2, w: 255, x: 162, y: 45, h: 335 }, lumen: { k: 1.2, w: 134, x: 51, y: 45, h: 295 }, koji: { k: 1.2, w: 231, x: 100, y: 45, h: 308 },
  nyx: { k: 1.2, w: 164, x: 108, y: 45, h: 289 }, fuse: { k: 1.18, w: 202, x: 74, y: 48, h: 315 }, sable: { k: 1.2, w: 221, x: 73, y: 38, h: 292 }, orin: { k: 1.18, w: 193, x: 75, y: 70, h: 344 },
  mirra: { k: 1.2, w: 178, x: 66, y: 45, h: 298 }, tombo: { k: 1.2, w: 226, x: 125, y: 42, h: 303 }, echo: { k: 1.18, w: 191, x: 82, y: 45, h: 285 }, kade: { k: 1.26, w: 254, x: 105, y: 38, h: 313 },
  amara: { k: 1.3, w: 166, x: 88, y: 58, h: 300 },
  rat: { k: 1.28 }, chem: { k: 1.24 }, warden: { k: 1.14 }, hunter: { k: 1.28 }, clone: { k: 1.18 }, lawyer: { k: 1.2 }, boss_express: { k: 1.12 }, boss_zero: { k: 1.06 },
  punk: { k: 1.26, x: 95 }, guard: { k: 1.48, x: 82 }, ninja: { k: 1.58, x: 72 },
};
// Story ausserhalb der Level: Einstieg und Vorstellung der Helden, die sich in der Kampagne anschliessen
export const INTRO = { lines: [
  "Vexa: My name is Vexa. The corporation took my arm and threw me into the Rust Docks, onto the scrap heap.",
  "Vexa: So I built myself a new one. Out of what others throw away.",
  "Glimm: Beep. And this is Glimm. Glimm finds things. Mostly trouble.",
  "Vexa: Tonight we start settling the score. Just the two of us. For now.",
] };
export const JOIN = {
  orin: { lines: [
    "Orin: You alone against all of them, and you’re the one still standing. Impressive.",
    "Vexa: Who wants to know?",
    "Orin: Orin. I preach at the crossroads. Since the Press came, nobody is left to listen. Take me with you.",
  ] },
  lumen: { lines: [
    "Lumen: Thank you. I’m Lumen, a medic. The license is missing, the conscience isn’t.",
    "Glimm: Beep. Vexa is leaking at the elbow.",
    "Lumen: That’s oil. I’ll take a look anyway. From now on, every time.",
  ] },
  brakk: { lines: [
    "Brakk: The King owed me three months’ pay. You just settled that for me.",
    "Vexa: And what now?",
    "Brakk: Now I stand in front of you. That’s what I do best.",
  ] },
  mirra: { lines: [
    "Mirra: That cough? From my competitor’s stall. Here’s the antidote. Free of charge.",
    "Vexa: What’s the catch?",
    "Mirra: The Collector ruined my business. I want to be there when you return the favor.",
  ] },
  echo: { lines: [
    "Echo: You just took out my noisiest neighbor. The next song is for you.",
    "Glimm: Beep. This bass is illegal.",
    "Echo: Exactly. And that’s why I’m coming with you.",
  ] },
};
