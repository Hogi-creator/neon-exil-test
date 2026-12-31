// 12x12-Pixel-Icons als Text; Buchstabe = Farbe
const C = { o: '#0a0b12', w: '#f2efe6', g: '#8c96a8', d: '#4a5266', y: '#ffc040', a: '#ff8a2a', r: '#ff4a5a', c: '#38d8d0', t: '#1f8a86', p: '#c070ff', b: '#4aa8ff', n: '#5dffa8' };
const I = {
  credits: '....oooo....|..ooyyyyoo..|.oyywwyyyyo.|.oywyooyyao.|oyywoyyoyyao|oyyyoyyyyyao|oyyyoyyyyyao|oyyyoyyoyyao|.oyyyooyyao.|.oyyyyyyaao.|..ooaaaaoo..|....oooo....',
  cores: '.....oo.....|....occo....|...occcco...|..occwccco..|.occwwcccto.|occcwccccto.|occccccctto.|.occccctto..|..occctto...|...octto....|....oto.....|.....o......',
  signals: '.....oo.....|...ooppoo...|..opppppwo..|.oppoooopwo.|.opo....opo.|....oooo....|...opppwo...|...opoopo...|......o.....|.....opo....|.....opo....|......o.....',
  scrap: '....oo......|...oggoo....|.oooggggooo.|oggggddggwgo|oggdoooodggo|.ogo.oo.ogo.|.ogo.oo.ogo.|oggdoooodggo|oggggddggggo|.oooggggooo.|...ooggo....|......oo....',
  home: '.....oo.....|....oaao....|...oaaaao...|..oaaaaaao..|.oaaaaaaaao.|oooooooooooo|.oggggggggo.|.ogyyggoogo.|.ogyyggo.go.|.oggggggo.o.|.oggggggo.o.|.oooooooooo.',
  battle: 'oo........oo|owo......owo|.owo....owo.|..owo..owo..|...owoowo...|....owwo....|....owwo....|.o.owoowo.o.|.oawo..owao.|..oao..oao..|.oaoao.oaoao|.oo.o..o.oo.',
  heroes: '....oooo....|...occcco...|..occccwco..|..ocwwwwco..|..owowwowo..|..owwwwwwo..|...owwwwo...|..ooaaaaoo..|.oaaaddaaao.|oaaoaddaoaao|oao.oddo.oao|.oo.oooo.oo.',
  raid: '..oooooooo..|.owwwwwwwwo.|owwwwwwwwwwo|owwwwwwwwwwo|oworrowwrrow|oworrowworro|owwoowwoowwo|.owwwoowwwo.|..owwwwwwo..|..owowowwo..|..owowowwo..|...oooooo...',
  lock: '....oooo....|...oggggo...|..oggooggo..|..ogo..ogo..|..ogo..ogo..|.oooooooooo.|.oyyyyyyyyo.|.oyyyooyyyo.|.oyyyooyyyo.|.oyyyooyyao.|.oyaaaaaaao.|.oooooooooo.',
  ad: '............|oooooooooooo|obbbbbbbbbbo|obbowbbbbbbo|obbowwobbbbo|obbowwwwobbo|obbowwobbbbo|obbowbbbbbbo|obbbbbbbbbbo|oooooooooooo|....oddo....|...oooooo...',
  bolt: '......ooo...|.....oyyo...|....oyyo....|...oyyo.....|..oyyyoooo..|.oyyyyyyyo..|.ooooyyyo...|....oyyo....|...oyyo.....|..oyyo......|..oyo.......|..oo........',
  weapon: '.........ooo|........owwo|.......owgo.|......owgo..|.....owgo...|.oo.owgo....|.oaowgo.....|..oago......|..oaao......|.oaoao......|oao.oo......|oo..........',
  armor: '.oo......oo.|oggooooooggo|ogwggggggdgo|ogwggggggdgo|.owgcccgggo.|.owgcccgdgo.|.owggggggdo.|.owgggggddo.|..owggggdo..|..oogggdoo..|...oooooo...|............',
  implant: '...oooooo...|..oppppppo..|.oppwpppppo.|.opwoooopppo|.oppo.yoppo.|.opo.yy.opo.|.opo.yy.opo.|.oppooooppo.|.opppppppdo.|..opppppdo..|...oooooo...|............',
  chip: '..o.o..o.o..|.oooooooooo.|ootttttttto.|.otnnnnnntoo|ootnootont..|.otnotttntoo|ootntttonto.|.otntoottnto|ootnnnnnnto.|.otttttttto.|.oooooooooo.|..o.o..o.o..',
  gift: '...oo..oo...|..oyyooyyo..|..oyoyyoyo..|oooooyyooooo|orrrryyrrrro|orrrryyrrrro|oooooyyooooo|.orrryyrrro.|.orrryyrrro.|.orrryyrrro.|.orrryyrrro.|.oooooooooo.',
  heal: '...oooooo...|...onnnno...|...onnnno...|oooonnnnoooo|onnnnwwnnnno|onnnwwwwnnno|onnnwwwwnnno|onnnnwwnnnno|oooonnnnoooo|...onnnno...|...onnnno...|...oooooo...',
  control: '............|...oooooo...|..oppppppo..|.oppwwwwppo.|oppwwppwwppo|opwwpoopwwpo|opwwpoopwwpo|oppwwppwwppo|.oppwwwwppo.|..oppppppo..|...oooooo...|............',
  support: '.....oo.....|....obbo....|...obbbbo...|..obbwwbbo..|.obbbwwbbbo.|obbooooooobo|.oo..oo..oo.|....obbo....|...obbbbo...|..obbwwbbo..|.obbooooobbo|.oo......oo.',
  star: '.....oo.....|.....oo.....|....oyyo....|....oyyo....|ooooyyyyoooo|.oyyywyyyao.|..oyyyyyao..|..oyyyyyao..|..oyyooyao..|.oyoo..ooao.|.oo......oo.|............',
  sound: '......oo..o.|.....owo...o|....owwo.o.o|.ooowwwo..oo|.owwwwwo.o.o|.owwwwwo.o.o|.owwwwwo.o.o|.ooowwwo..oo|....owwo.o.o|.....owo...o|......oo..o.|............',
};
const cache = {};
export function iconUrl(n) {
  if (cache[n]) return cache[n]; const c = document.createElement('canvas'); c.width = c.height = 12; const x = c.getContext('2d');
  (I[n] || I.star).split('|').forEach((row, j) => [...row].forEach((ch, i) => { if (C[ch] && i < 12) { x.fillStyle = C[ch]; x.fillRect(i, j, 1, 1); } }));
  return cache[n] = c.toDataURL();
}
export const icon = (n, s = 24) => `<img class="ic" alt="" src="${iconUrl(n)}" width="${s}" height="${s}">`;
