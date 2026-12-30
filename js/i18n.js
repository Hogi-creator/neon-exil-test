// Englisch ist die Quellsprache: T`Chapter ${n}` sucht "Chapter {0}" im Woerterbuch der gewaehlten Sprache und faellt sonst auf Englisch zurueck.
// Neue Sprache: www/js/lang/<code>.js anlegen und hier in LANGS und DICT eintragen. npm test meldet fehlende Texte.
import deUi from './lang/de.js'; import deStory from './lang/de.story.js';
const de = { ...deUi, ...deStory };
export const LANGS = { en: 'English', de: 'Deutsch' }, DICT = { de };
const FIELDS = new Set(['name', 'title', 'role', 'desc', 'bio', 'label', 'story', 'lines']), data = [];
export let lang = 'en';
const look = k => DICT[lang]?.[k] ?? k;
export const T = (s, ...v) => look(typeof s === 'string' ? s : s.reduce((a, p, i) => a + `{${i - 1}}` + p)).replace(/\{(\d)\}/g, (_, i) => v[i]);
// Spieldaten werden an Ort und Stelle umgeschaltet
export function localize(...roots) {
  const walk = o => { for (const k in o) { const v = o[k]; if (FIELDS.has(k) && (typeof v === 'string' || Array.isArray(v))) data.push([o, k, v]); else if (v && typeof v === 'object') walk(v); } };
  roots.forEach(walk);
}
export const sources = () => data.flatMap(d => d[2]);
export const detect = (l = globalThis.navigator?.language || 'en') => { const c = l.slice(0, 2).toLowerCase(); return c in LANGS ? c : 'en'; };
export function setLang(l) {
  lang = l in LANGS ? l : 'en'; for (const [o, k, v] of data) o[k] = Array.isArray(v) ? v.map(look) : look(v);
  if (globalThis.document) document.documentElement.lang = lang;
}
export const num = n => new Intl.NumberFormat(lang).format(n);
