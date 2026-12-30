// Kleine synthetische Soundeffekte, keine Audiodateien noetig
let ctx, on = true; export const setSound = v => { on = v; };
function tone(f, to, d, type = 'square', v = .05, delay = 0) {
  if (!on) return; try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state !== 'running') ctx.resume(); /* iPhone meldet nach App-Wechsel 'interrupted' */
    const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + d);
  } catch { /* Ton ist optional */ }
}
export const sfx = {
  tap: () => tone(520, 700, .05, 'square', .025), hit: () => tone(190, 60, .12, 'sawtooth', .06), crit: () => { tone(320, 50, .2, 'sawtooth', .08); tone(900, 200, .1, 'square', .03); },
  laser: () => tone(1300, 220, .14, 'square', .03), heal: () => { tone(520, 780, .16, 'triangle', .07); tone(780, 1040, .16, 'triangle', .06, .08); }, ult: () => { tone(110, 880, .4, 'sawtooth', .06); },
  up: () => [523, 659, 784].forEach((f, i) => tone(f, f, .1, 'square', .035, i * .06)), win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, .18, 'square', .045, i * .11)), lose: () => [392, 330, 262].forEach((f, i) => tone(f, f * .97, .24, 'triangle', .07, i * .18)),
};
