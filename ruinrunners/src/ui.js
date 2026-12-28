// Ruinrunners: menus, HUD, touch controls. DOM + SVG + one minimap canvas per view.
import { DRIVERS, VEHICLES, WHEELS, GLIDERS, ITEMS, CLASSES, TRACKS, ARENA, CUPS, MODES } from './data.js';
import { Track } from './track.js';

const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const by = (list, id) => list.find(o => o.id === id) || list[0];
const wait = ms => new Promise(r => setTimeout(r, ms));
const ord = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
export const fmtTime = t => { if (t == null || !isFinite(t)) return '-:--.--'; const c = Math.round(t * 100), m = Math.floor(c / 6000), s = Math.floor(c / 100) % 60; return `${m}:${String(s).padStart(2, '0')}.${String(c % 100).padStart(2, '0')}`; };
const INK = '#14100e', BONE = '#f3ead8', HOT = '#ff4a1c', TAPE = '#ffcf1f';

/* ------------------------------------------------------------------ cut-metal lettering
   Own alphabet, drawn as polygons, so the identity never depends on a web font. */
const G = {
  A: [58, '0 100 0 28 17 0 41 0 58 28 58 100 38 100 38 74 20 74 20 100', '29 17 38 32 38 55 20 55 20 32'],
  B: [58, '0 0 44 0 56 12 56 40 48 49 58 58 58 88 46 100 0 100', '20 18 36 18 36 40 20 40', '20 58 38 58 38 82 20 82'],
  C: [58, '14 0 44 0 58 14 58 36 38 36 38 20 20 20 20 80 38 80 38 64 58 64 58 86 44 100 14 100 0 86 0 14'],
  D: [58, '0 0 42 0 58 16 58 84 42 100 0 100', '20 20 38 20 38 80 20 80'],
  E: [50, '0 0 50 0 50 20 20 20 20 40 44 40 44 59 20 59 20 80 50 80 50 100 0 100'],
  F: [50, '0 0 50 0 50 20 20 20 20 42 44 42 44 61 20 61 20 100 0 100'],
  G: [58, '14 0 44 0 58 14 58 34 38 34 38 20 20 20 20 80 38 80 38 63 30 63 30 46 58 46 58 100 14 100 0 86 0 14'],
  H: [58, '0 0 20 0 20 40 38 40 38 0 58 0 58 100 38 100 38 60 20 60 20 100 0 100'],
  I: [20, '0 0 20 0 20 100 0 100'],
  J: [50, '30 0 50 0 50 86 36 100 14 100 0 86 0 64 20 64 20 80 30 80'],
  K: [60, '0 0 20 0 20 36 36 0 58 0 39 48 60 100 38 100 20 60 20 100 0 100'],
  L: [48, '0 0 20 0 20 80 48 80 48 100 0 100'],
  M: [78, '0 0 24 0 39 44 54 0 78 0 78 100 58 100 58 46 46 82 32 82 20 46 20 100 0 100'],
  N: [60, '0 0 20 0 40 52 40 0 60 0 60 100 40 100 20 48 20 100 0 100'],
  O: [58, '14 0 44 0 58 14 58 86 44 100 14 100 0 86 0 14', '20 20 38 20 38 80 20 80'],
  P: [58, '0 0 44 0 58 14 58 50 44 64 20 64 20 100 0 100', '20 20 38 20 38 45 20 45'],
  Q: [64, '14 0 44 0 58 14 58 82 64 100 14 100 0 86 0 14', '20 20 38 20 38 80 20 80'],
  R: [60, '0 0 44 0 58 14 58 46 48 58 60 100 38 100 28 62 20 62 20 100 0 100', '20 19 38 19 38 44 20 44'],
  S: [58, '14 0 44 0 58 14 58 32 38 32 38 19 20 19 20 38 44 42 58 56 58 86 44 100 14 100 0 86 0 68 20 68 20 81 38 81 38 62 14 58 0 44 0 14'],
  T: [54, '0 0 54 0 54 20 37 20 37 100 17 100 17 20 0 20'],
  U: [58, '0 0 20 0 20 80 38 80 38 0 58 0 58 86 44 100 14 100 0 86'],
  V: [62, '0 0 21 0 31 66 41 0 62 0 43 100 19 100'],
  W: [84, '0 0 20 0 26 62 34 20 50 20 58 62 64 0 84 0 72 100 50 100 42 56 34 100 12 100'],
  X: [62, '0 0 22 0 31 30 40 0 62 0 43 50 62 100 40 100 31 70 22 100 0 100 19 50'],
  Y: [60, '0 0 21 0 30 36 39 0 60 0 40 62 40 100 20 100 20 62'],
  Z: [52, '0 0 52 0 52 22 22 80 52 80 52 100 0 100 0 78 30 20 0 20'],
  1: [36, '10 0 36 0 36 100 15 100 15 24 0 24 0 12'],
  2: [58, '14 0 44 0 58 14 58 42 24 80 58 80 58 100 0 100 0 76 38 34 38 19 20 19 20 34 0 34 0 14'],
  3: [58, '14 0 44 0 58 14 58 40 49 50 58 60 58 86 44 100 14 100 0 86 0 66 20 66 20 81 38 81 38 59 16 59 16 41 38 41 38 19 20 19 20 34 0 34 0 14'],
  4: [58, '0 0 20 0 20 50 36 50 36 22 56 22 56 100 36 100 36 70 0 70'],
  5: [58, '0 0 54 0 54 20 20 20 20 38 44 38 58 52 58 86 44 100 14 100 0 86 0 68 20 68 20 81 38 81 38 57 0 57'],
  6: [58, '14 0 44 0 58 14 58 30 38 30 38 19 20 19 20 40 44 40 58 54 58 86 44 100 14 100 0 86 0 14', '20 58 38 58 38 81 20 81'],
  7: [56, '0 0 56 0 56 20 34 100 12 100 33 20 0 20'],
  8: [58, '14 0 44 0 58 14 58 40 50 50 58 60 58 86 44 100 14 100 0 86 0 60 8 50 0 40 0 14', '20 19 38 19 38 40 20 40', '20 59 38 59 38 81 20 81'],
  9: [58, '44 100 14 100 0 86 0 70 20 70 20 81 38 81 38 60 14 60 0 46 0 14 14 0 44 0 58 14 58 86', '38 42 20 42 20 19 38 19'],
  "'": [16, '0 0 16 0 12 30 0 30'], '-': [34, '0 42 34 42 34 60 0 60'], '.': [18, '0 82 18 82 18 100 0 100'], ',': [18, '0 82 18 82 12 114 0 114'],
  ':': [18, '0 24 18 24 18 44 0 44', '0 66 18 66 18 86 0 86'], '!': [20, '0 0 20 0 16 66 4 66', '1 80 19 80 19 100 1 100'], '/': [44, '26 0 44 0 18 100 0 100'], '+': [50, '16 26 34 26 34 42 50 42 50 60 34 60 34 76 16 76 16 60 0 60 0 42 16 42'],
};
G[0] = G.O;
let uid = 0;
const glyphs = (word) => { let x = 0, d = ''; for (const ch of word.toUpperCase()) { const g = G[ch]; if (!g) { x += 26; continue; } for (let i = 1; i < g.length; i++) { const n = g[i].split(' '); d += 'M'; for (let k = 0; k < n.length; k += 2) d += (k ? 'L' : '') + (+n[k] + x) + ' ' + n[k + 1]; d += 'Z'; } x += g[0] + 7; } return { d, w: Math.max(1, x - 7) }; };
// a fault line across a w*100 box; returns the points left to right
const fault = (w, y0 = 66, y1 = 38, seed = 1) => { const n = Math.max(3, Math.round(w / 34)), p = []; let r = seed; for (let i = 0; i <= n; i++) { r = (r * 16807 + 11) % 2147483647; const f = i / n; p.push([-8 + (w + 16) * f, y0 + (y1 - y0) * f + ((i % 2 ? 1 : -1) * (4 + (r % 100) / 100 * 7))]); } return p; };
function word(w, crack, seed = 7) {
  const g = glyphs(w), W = g.w;
  if (!crack) return `<svg viewBox="0 0 ${W} 100" style="width:${W / 100}em" aria-hidden="true"><path d="${g.d}"/></svg>`;
  const id = 'f' + (++uid), f = fault(W, crack[0], crack[1], seed), s = crack[2] || 4, pts = f.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L');
  return `<svg viewBox="0 0 ${W} 100" style="width:${W / 100}em" aria-hidden="true"><defs><clipPath id="${id}a"><path d="M-30-30L${pts}L${W + 30}-30Z"/></clipPath><clipPath id="${id}b"><path d="M-30 140L${pts}L${W + 30} 140Z"/></clipPath></defs>`
    + `<path class="fire" d="${g.d}"/><g class="top" transform="translate(${-s * .7} ${-s * .55})"><path clip-path="url(#${id}a)" d="${g.d}"/></g><g class="bot" transform="translate(${s} ${s * .55})"><path clip-path="url(#${id}b)" d="${g.d}"/></g></svg>`;
}
// text in the cut-metal alphabet. opts: crack [yLeft,yRight,shift]
export const slab = (text, cls = '', crack) => { const ws = String(text).split(' '); const n = ws.reduce((a, w) => a + glyphs(w).w / 100, 0) + (ws.length - 1) * .28, m = Math.max(...ws.map(w => glyphs(w).w / 100)); return `<span class="slab ${cls}" style="--n:${n.toFixed(2)};--m:${m.toFixed(2)}" role="img" aria-label="${esc(text)}">${ws.map((w, i) => word(w, crack, i * 31 + 7)).join('')}</span>`; };
const CRACK = [68, 36, 4];

function logo() {
  const a = glyphs('RUIN'), b = glyphs('RUNNERS'), k = b.w / a.w, h = 100 * k, id = 'lg' + (++uid);
  const f = [[-20, h * .70], [40, h * .60], [72, h * .69], [150, h * .50], [176, h * .57], [262, h * .40], [290, h * .47], [360, h * .27], [388, h * .34], [b.w + 20, h * .16]], pts = f.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L');
  const T = `scale(${k.toFixed(4)})`;
  return `<svg class="logo" viewBox="-14 -12 ${b.w + 34} ${h + 136}" role="img" aria-label="Ruinrunners"><defs><clipPath id="${id}a"><path d="M-40-40L${pts}L${b.w + 40}-40Z"/></clipPath><clipPath id="${id}b"><path d="M-40 ${h + 40}L${pts}L${b.w + 40} ${h + 40}Z"/></clipPath></defs>
  <g class="lo-fire"><path transform="${T}" d="${a.d}"/></g>
  <g class="lo-top" transform="translate(-5 -7)"><g clip-path="url(#${id}a)"><path transform="${T}" d="${a.d}"/></g></g>
  <g class="lo-bot" transform="translate(7 6)"><g clip-path="url(#${id}b)"><path transform="${T}" d="${a.d}"/></g></g>
  <g class="lo-bits"><path d="M${b.w - 6} ${h * .3}l14 5-4 13-13-6ZM${b.w + 4} ${h * .5}l9 1-3 9-8-2ZM196 ${h * .56}l10 3-5 9-8-4ZM56 ${h * .74}l8-1 1 8-8 2Z"/></g>
  <g class="lo-run" transform="translate(0 ${h + 18})"><path d="${b.d}"/></g></svg>`;
}

/* ------------------------------------------------------------------ item icons, 64x64 */
const crystal = (c, d, t = '') => `<g transform="${t}"><path d="M32 3l11 17-4 29-7 12-8-12-4-29Z" fill="${c}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M32 3l11 17-4 29-7 12Z" fill="${d}"/><path d="M20 20l12 5 11-5M32 25v36" fill="none" stroke="${INK}" stroke-width="2.4"/><path d="M31 7v15l-9-3Z" fill="#fff" opacity=".85"/></g>`;
const cell = (t = '') => `<g transform="${t}"><path d="M20 10h24l5 6v36l-6 8H21l-6-8V16Z" fill="#2b2420" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M25 3h14v8H25Z" fill="${BONE}" stroke="${INK}" stroke-width="3"/><path d="M20 19h24v30H20Z" fill="#ff9a1f"/><path d="M20 38l8-7 6 5 10-10v23H20Z" fill="#ff4a1c"/><path d="M36 17L25 35h7l-4 15 12-20h-7l5-13Z" fill="#fff6d8"/></g>`;
const ICON = {
  surge: cell(),
  surge3: cell('translate(-5 15) scale(.62) rotate(-16 32 32)') + cell('translate(29 15) scale(.62) rotate(16 32 32)') + cell('translate(11 0) scale(.7)'),
  shard: `<path d="M4 50l14-9M3 38l10-6M14 60l12-10" stroke="#5dff9b" stroke-width="4" stroke-linecap="square"/>` + crystal('#8dffba', '#1fb965', 'rotate(48 32 32) translate(4 -1) scale(.93)'),
  shard3: `<ellipse cx="32" cy="34" rx="26" ry="20" fill="none" stroke="${INK}" stroke-width="7"/><ellipse cx="32" cy="34" rx="26" ry="20" fill="none" stroke="#e8fff1" stroke-width="3" stroke-dasharray="14 8"/>` + crystal('#8dffba', '#1fb965', 'translate(16 -5) scale(.5)') + crystal('#8dffba', '#1fb965', 'translate(-5 26) scale(.55) rotate(-24 32 32)') + crystal('#8dffba', '#1fb965', 'translate(34 26) scale(.55) rotate(24 32 32)'),
  stalker: `<path d="M12 26L3 14M52 26l9-12M13 36L2 38M51 36l11 2M17 46L8 58M47 46l9 12" stroke="${INK}" stroke-width="8" stroke-linecap="square"/><path d="M12 26L4 15M52 26l8-11M13 36L4 38M51 36l9 2M17 46L9 56M47 46l8 10" stroke="#ff3355" stroke-width="4" stroke-linecap="square"/><path d="M32 3l20 26-6 22-14 10-14-10-6-22Z" fill="#ff3355" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M32 3l20 26-6 22-14 10Z" fill="#a8112f"/><path d="M15 33l17-9 17 9-17 11Z" fill="${INK}"/><circle cx="32" cy="34" r="6.4" fill="#fff2c4"/><path d="M32 28.500v11" stroke="${INK}" stroke-width="3"/>`,
  mine: `<path d="M32 38L6 30l8 14-9 6 18 2 5 10 8-9 20 4-8-11 14-8-16-1Z" fill="#54308a" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M33 2l7 18-4 8 9 12-13 18-12-17 7-11-5-9Z" fill="#c792ff" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M33 13l2 9-3 8 5 10-5 11-4-11 4-10-3-8Z" fill="${INK}"/><path d="M12 14l7 4-4 6-6-3ZM47 12l8-3 1 8-7 2Z" fill="#c792ff" stroke="${INK}" stroke-width="3"/>`,
  thumper: `<path d="M7 57h50M2 48l8-6M62 48l-8-6" stroke="${INK}" stroke-width="9"/><path d="M8 57h48M3 48l7-5M61 48l-7-5" stroke="#ffd23e" stroke-width="5"/><g transform="rotate(14 32 28)"><path d="M14 7h36v13l-5 4v21l-6 6H25l-6-6V24l-5-4Z" fill="#ffd23e" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M34 7h16v13l-5 4v21l-6 6h-5Z" fill="#d98a12"/><path d="M19 27h26v9H19Z" fill="${INK}"/><path d="M22 27h6l-5 9h-4v-4ZM34 27h6l-5 9h-6Z" fill="#ffd23e"/><path d="M27 1h10v7H27Z" fill="${BONE}" stroke="${INK}" stroke-width="3"/></g>`,
  nova: `<g fill="#48e0ff" stroke="${INK}" stroke-width="3" stroke-linejoin="round"><path d="M32 0l5 13H27ZM32 64l5-13H27ZM0 32l13-5v10ZM64 32l-13-5v10ZM9 9l13 6-7 7ZM55 9l-6 13-7-7ZM9 55l6-13 7 7ZM55 55l-13-6 7-7Z"/></g><circle cx="32" cy="32" r="16" fill="none" stroke="${INK}" stroke-width="13"/><circle cx="32" cy="32" r="16" fill="none" stroke="#48e0ff" stroke-width="7"/><path d="M16 32a16 16 0 0116-16" fill="none" stroke="#fff" stroke-width="7"/><path d="M32 25l7 7-7 7-7-7Z" fill="#fff" stroke="${INK}" stroke-width="2.500"/>`,
  aegis: `<path d="M32 2l26 15v30L32 62 6 47V17Z" fill="#fff27a" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M32 2l26 15v30L32 62Z" fill="#e0a51c"/><path d="M32 13l16 9.500v19L32 51l-16-9.500v-19Z" fill="${INK}"/><path d="M32 18l4 10 10 4-10 4-4 10-4-10-10-4 10-4Z" fill="#fff"/><path d="M6 17l10 5.500M58 17l-10 5.500M32 62V51" stroke="${INK}" stroke-width="3"/>`,
  comet: `<path d="M61 3L38 12l6-9-22 14L4 40l3 17 17 4 23-17 14-21-9 4Z" fill="#ff7ad9" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M52 12L30 22 14 38l8 14 20-14 10-14-9 3Z" fill="#ffd0f2"/><circle cx="21" cy="43" r="14.500" fill="#fff" stroke="${INK}" stroke-width="4"/><path d="M14 38l8-3 7 5-3 9-8 3-6-6Z" fill="#c92f96"/>`,
  null: `<circle cx="32" cy="32" r="28" fill="#6f8cff" stroke="${INK}" stroke-width="4"/><path d="M32 4a28 28 0 010 56Z" fill="#3b51c4"/><path d="M5 34h10l5-15 8 28 5-13h26" fill="none" stroke="${INK}" stroke-width="10" stroke-linejoin="round"/><path d="M7 34h8l5-15 8 28 5-13h5" fill="none" stroke="#fff" stroke-width="5" stroke-linejoin="round"/><path d="M41 34h16" stroke="#fff" stroke-width="5" stroke-dasharray="4 4"/><path d="M50 2L36 28M28 36L14 62" stroke="${INK}" stroke-width="6"/>`,
  kingfall: `<path d="M61 1L40 9l3-7-15 9-6 14 8 9 15-3 9-13-6 1Z" fill="#ff8a1f" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M27 13l12 1 5 9-6 10-12 1-6-9Z" fill="#ff2b1f" stroke="${INK}" stroke-width="3"/><path d="M27 20l6-2 3 5-5 3Z" fill="#7d0d08"/><path d="M7 38l11 9 5-9 9 9 9-9 5 9 11-9-4 24H11Z" fill="#ffd23e" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M12 54h40" stroke="${INK}" stroke-width="3"/><path d="M36 60l-3-8 5-6-4-3" stroke="${INK}" stroke-width="3" fill="none"/>`,
  ash: `<path d="M15 46C3 45 1 31 11 27 9 14 24 6 33 14c10-7 23 1 20 13 11 4 9 19-3 19Z" fill="#b9b4ae" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M50 46c12 0 14-15 3-19 1-6-1-10-5-13 1 14-8 24-24 25l-13-1c1 5 3 8 9 8Z" fill="#6d6863"/><path d="M14 53l5 3-3 5-5-2ZM29 50l6 2-2 7-6-2ZM45 52l6 1-1 6-6-1Z" fill="${HOT}" stroke="${INK}" stroke-width="2.500"/><path d="M19 27l10 4M44 27l-9 4" stroke="${INK}" stroke-width="5"/>`,
  magpie: `<path d="M8 62C4 38 8 12 30 7c13-2 20 7 21 16l-6 13 3 26Z" fill="#1c2230" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M13 60c-2-14 4-24 16-25 9 0 14 6 16 24Z" fill="${BONE}"/><path d="M17 16c7-6 17-7 23-3-8 1-13 5-16 12Z" fill="#2f8f84"/><path d="M44 18l19 9-16 7-9-3Z" fill="#9df5e6" stroke="${INK}" stroke-width="3.500" stroke-linejoin="round"/><path d="M41 27l19 0" stroke="${INK}" stroke-width="2.500"/><circle cx="37" cy="20" r="5.500" fill="#fff"/><circle cx="38.500" cy="20" r="2.600" fill="${INK}"/><path d="M57 34l6 7-6 8-6-8Z" fill="${TAPE}" stroke="${INK}" stroke-width="3"/>`,
  maw: `<path d="M2 20L14 4l8 6 10-9 10 9 9-6 11 16-4 40H6Z" fill="#2a2630" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M8 28h48l-4 26H12Z" fill="${HOT}"/><path d="M8 28l5 13 6-13 6 16 7-16 7 16 6-16 6 13 5-13ZM12 54l5-9 7 9 8-12 8 12 7-9 5 9Z" fill="${BONE}"/>`,
};
export const itemIcon = id => `<svg viewBox="0 0 64 64" class="ico" aria-hidden="true">${ICON[id] || ''}</svg>`;

/* ------------------------------------------------------------------ driver emblems, 64x64 */
const E = {
  vesper: `<path d="M40 50l24-9-5 11 5 9-22 1Z" fill="#a81f14"/><path d="M10 64l6-15h32l8 15Z" fill="#1d1b26"/><path d="M11 40C8 18 20 6 34 6c15 0 23 13 21 32l-5 9-32 3Z" fill="#e8402a"/><path d="M37 6c12 1 20 13 18 32l-5 9-13 1Z" fill="#a81f14"/><path d="M27 7l9-1 3 20-9 1Z" fill="#fff"/><path d="M12 29l44-5-1 13-13 6-28 1Z" fill="${INK}"/><path d="M17 32l19-2-6 9-12 1Z" fill="#ffb03a"/><path d="M41 29l10-1-1 6-8 4Z" fill="#ffb03a"/>`,
  brugg: `<path d="M5 64L3 34l9-20L29 4l21 5 11 21-2 34Z" fill="#6b6056"/><path d="M50 9l11 21-2 34H39l4-30Z" fill="#3d352f"/><path d="M12 14L29 4l5 17-19 8Z" fill="#8f8274"/><path d="M6 31l52-5 1 10-23 3-29 3Z" fill="#1f1a17"/><path d="M12 35l15-2-1 6-12 1ZM37 32l15-2-2 6-12 2Z" fill="#ff6a1f"/><path d="M12 50l39-3-4 12-31 2Z" fill="#1f1a17"/><path d="M19 50l6 5 6-6 7 6 6-7v11H20Z" fill="#8f8274"/><path d="M34 4l-4 10 7 7M53 42l-7 4 3 8" stroke="#ff6a1f" stroke-width="3" fill="none"/>`,
  pip: `<path d="M20 48h24l5 16H15Z" fill="#2f6fb0"/><path d="M12 28h40v16c0 9-9 14-20 14S12 53 12 44Z" fill="#c98455"/><path d="M42 28h10v16c0 6-4 10-10 12Z" fill="#9c5c35"/><path d="M8 27C8 12 19 5 32 5s24 7 24 22Z" fill="#ffc928"/><path d="M39 6c11 2 17 10 17 21H43Z" fill="#d99407"/><path d="M29 0h6v10h-6Z" fill="${INK}"/><path d="M14 0h36v5H14Z" fill="#fff"/><path d="M4 31h56" stroke="${INK}" stroke-width="6"/><circle cx="20" cy="33" r="13" fill="${INK}"/><circle cx="44" cy="33" r="13" fill="${INK}"/><circle cx="20" cy="33" r="8.500" fill="#8ff0ff"/><circle cx="44" cy="33" r="8.500" fill="#8ff0ff"/><path d="M13 32a7.500 7.500 0 018-6l-5 11ZM37 32a7.500 7.500 0 018-6l-5 11Z" fill="#fff"/><path d="M24 49h17l-3 5H28Z" fill="#fff"/>`,
  moth9: `<path d="M26 14L15 1 5 3l5 3-7 2 7 2-5 4 9-1 9 7ZM38 14L49 1l10 2-5 3 7 2-7 2 5 4-9-1-9 7Z" fill="#39424e"/><path d="M8 30l9-15h30l9 15-4 22-12 9H24l-12-9Z" fill="#eef3f6"/><path d="M47 15l9 15-4 22-12 9h-3l5-46Z" fill="#a9b7c2"/><path d="M8 28h48l-3 16H11Z" fill="#1b222b"/><circle cx="21" cy="36" r="6" fill="#4dffc3"/><circle cx="43" cy="36" r="6" fill="#4dffc3"/><path d="M30 28h4v16h-4Z" fill="#39424e"/><path d="M25 51h14M27 56h10" stroke="#39424e" stroke-width="3"/><path d="M29 17h6v7h-6Z" fill="${HOT}"/>`,
  ondine: `<g fill="#d13f76"><path d="M17 20L3 8l1 9-4 1 12 10ZM13 31L0 26l3 7-3 5 14 1ZM15 42L3 47l6 3-1 7 13-8ZM47 20L61 8l-1 9 4 1-12 10ZM51 31l13-5-3 7 3 5-14 1ZM49 42l12 5-6 3 1 7-13-8Z"/></g><path d="M12 32C12 16 21 9 32 9s20 7 20 23c0 14-9 21-20 21S12 46 12 32Z" fill="#ff9dba"/><path d="M38 10c9 2 14 10 14 22 0 13-7 19-16 21 7-10 8-29 2-43Z" fill="#e56a94"/><path d="M14 55h36l4 9H10Z" fill="#0f7f8c"/><path d="M12 52h40v6H12Z" fill="${TAPE}"/><ellipse cx="19" cy="31" rx="4.500" ry="6" fill="${INK}"/><ellipse cx="45" cy="31" rx="4.500" ry="6" fill="${INK}"/><circle cx="18" cy="28.500" r="1.800" fill="#fff"/><circle cx="44" cy="28.500" r="1.800" fill="#fff"/><path d="M22 40c6 5 14 5 20 0" stroke="${INK}" stroke-width="3.500" fill="none"/>`,
  grizzle: `<circle cx="11" cy="15" r="8" fill="#3a2a1c"/><circle cx="53" cy="15" r="8" fill="#3a2a1c"/><path d="M6 28L16 9h32l10 19-6 20-14 14H26L12 48Z" fill="#f1e6d2"/><path d="M14 11l10-3 3 24-8 18-8-4-5-18ZM50 11l-10-3-3 24 8 18 8-4 5-18Z" fill="#4a3524"/><path d="M37 8l11 1 10 19-6 20-14 14h-3Z" fill="#000" opacity=".16"/><path d="M4 20l54 16" stroke="${INK}" stroke-width="4"/><path d="M36 25l17 4-3 12-10 1-5-7Z" fill="${INK}"/><circle cx="19" cy="33" r="5" fill="#ffd06b"/><circle cx="19.500" cy="33.500" r="2.300" fill="${INK}"/><path d="M12 26l13 4" stroke="${INK}" stroke-width="4"/><path d="M25 48h14l-4 8h-6Z" fill="${INK}"/>`,
  sable: `<path d="M6 2l18 14h16L58 2l1 28-13 22-14 11-14-11L5 30Z" fill="#4c2966"/><path d="M58 2l1 28-13 22-14 11 4-47h4Z" fill="#2c1440"/><path d="M11 11l9 8-7 7ZM53 11l-9 8 7 7Z" fill="#ff4a7d"/><path d="M8 38l16 4 8 20-14-10ZM56 38l-16 4-8 20 14-10Z" fill="${BONE}"/><path d="M4 25l28 7 28-7-4 15-17 4-7-4-7 4-17-4Z" fill="#d3172f"/><path d="M12 31l13 4-4 4-7-2ZM52 31l-13 4 4 4 7-2Z" fill="#fff"/><path d="M27 54h10l-5 9Z" fill="${INK}"/>`,
  cinder: `<path d="M17 2h30l-2 18H19Z" fill="#20242e"/><path d="M36 2h11l-2 18h-9Z" fill="#0f1218"/><path d="M18 13h28l-1 6H19Z" fill="#c22a22"/><path d="M6 19h52v6H6Z" fill="#20242e"/><path d="M14 26h36l3 28H11Z" fill="#ffc45c"/><path d="M14 26h36l3 28H11Z" fill="none" stroke="#20242e" stroke-width="5"/><path d="M32 27c9 8 13 14 10 22l-3 4H25c-9-6-5-13 1-17 1-4 5-6 6-9Z" fill="#ff6a1f"/><path d="M19 35l9 3-7 4ZM45 35l-9 3 7 4Z" fill="${INK}"/><path d="M20 45h24l-4 6-4-3-4 3-4-3-4 3Z" fill="${INK}"/><path d="M8 54h48l-5 10H13Z" fill="#20242e"/>`,
  juno: `<path d="M12 64l5-14h30l6 14Z" fill="#f3f3f0"/><path d="M7 34C6 14 17 5 32 5s26 9 25 29l-3 16-10 5-5-20H25l-5 20-10-5Z" fill="#1f63d6"/><path d="M38 5c12 2 20 11 19 29l-3 16-10 5-4-20Z" fill="#123f94"/><path d="M16 30h32v14l-8 12-8 3-8-3-8-12Z" fill="#8a5436"/><path d="M40 30h8v14l-8 12-4 2Z" fill="#6a3b23"/><path d="M4 18h56v5H4Z" fill="${INK}"/><path d="M8 13h22l-2 14H12ZM34 13h22l-4 14H36Z" fill="${INK}"/><path d="M12 16h14l-1 8H14ZM38 16h14l-2 8H39Z" fill="#ffe14d"/><path d="M20 35h8v4h-8ZM36 35h8v4h-8Z" fill="${INK}"/><path d="M23 46h19l-6 6h-8Z" fill="#fff"/>`,
  tusk: `<path d="M8 30L1 20l13 4ZM56 30l7-10-13 4Z" fill="#5a3a28"/><path d="M10 26h44l2 18-12 17H20L8 44Z" fill="#8a5b3f"/><path d="M42 26h12l2 18-12 17h-6Z" fill="#5f3b27"/><path d="M13 21L18 3l14 4 14-4 5 18Z" fill="#34513a"/><path d="M37 5l9-2 5 18H38Z" fill="#1f3324"/><path d="M0 20l32-3 32 3-7 8H7Z" fill="#c9a35a"/><path d="M32 4l2.500 5 5.500.6-4 3.900 1 5.500-5-2.700-5 2.700 1-5.500-4-3.900 5.500-.6Z" fill="#e9ff70"/><path d="M14 33l12 3-3 4h-8ZM50 33l-12 3 3 4h8Z" fill="#fff"/><path d="M20 35h4v5h-4ZM40 35h4v5h-4Z" fill="${INK}"/><path d="M20 43h24l3 11H17Z" fill="#d79a78"/><path d="M24 46h5v5h-5ZM35 46h5v5h-5Z" fill="${INK}"/><path d="M15 58l-5-18 9 11ZM49 58l5-18-9 11Z" fill="#fff"/>`,
  nib: `<path d="M20 26L0 10l3 22 15 14ZM44 26l20-16-3 22-15 14Z" fill="#56b52a"/><path d="M15 27L5 17l2 13 9 8ZM49 27l10-10-2 13-9 8Z" fill="#3a2a5c"/><path d="M22 14L17 2l12 8ZM42 14l5-12-12 8Z" fill="#3a2a5c"/><path d="M14 30C14 15 22 9 32 9s18 6 18 21c0 17-8 28-18 28S14 47 14 30Z" fill="#7be04b"/><path d="M39 10c7 3 11 9 11 20 0 16-7 26-16 28 9-12 10-32 5-48Z" fill="#4da826"/><circle cx="23" cy="28" r="9.500" fill="#f4ff9c"/><circle cx="43" cy="29" r="6.500" fill="#f4ff9c"/><circle cx="25" cy="29" r="4" fill="${INK}"/><circle cx="42" cy="30" r="2.800" fill="${INK}"/><path d="M18 42l29-1c-3 9-8 12-15 12s-12-4-14-11Z" fill="${INK}"/><path d="M22 42h6l-3 8ZM37 41.500h6l-3 6Z" fill="#fff"/>`,
  oracle: `<g fill="#2a3f8f"><path d="M32 0l6 14H26ZM12 4l13 12-9 5ZM52 4L39 16l9 5ZM0 22l17 1-3 9ZM64 22l-17 1 3 9Z"/></g><path d="M13 26C14 14 22 10 32 10s18 4 19 16l-3 22-16 15-16-15Z" fill="#efe3c4"/><path d="M36 10c9 1 14 5 15 16l-3 22-16 15Z" fill="#c4b184"/><path d="M32 15l8 7-8 7-8-7Z" fill="${INK}"/><circle cx="32" cy="22" r="3.600" fill="#9d7bff"/><path d="M16 33c4 5 8 5 12 1M36 34c4 4 8 4 12-1" stroke="${INK}" stroke-width="4" fill="none"/><path d="M19 40v9M45 40v9" stroke="#9d7bff" stroke-width="3.500"/><path d="M32 36v10h-4" stroke="${INK}" stroke-width="2.500" fill="none"/><path d="M26 53h12" stroke="${INK}" stroke-width="4"/><path d="M51 27l-8 2-2 6-6 2" stroke="${INK}" stroke-width="2.500" fill="none"/>`,
};
const TILE = 'M6 0H64V57L57 64H0V8Z', tileBg = { cinder: '#8d1f1f', brugg: '#ffb27a', tusk: '#e9ff70', sable: '#ff7a9f' };
const emblemInner = id => { const d = by(DRIVERS, id), k = ++uid; return `<clipPath id="e${k}"><path d="${TILE}"/></clipPath><g clip-path="url(#e${k})"><path d="${TILE}" fill="${tileBg[id] || d.c[2]}"/><path d="M64 0v64H0Z" fill="#000" opacity=".1"/><g transform="translate(5 7) scale(.86)">${E[id] || E.vesper}</g></g>`; };
export const emblem = (id, cls = '') => `<svg viewBox="0 0 64 64" class="emb ${cls}" aria-hidden="true">${emblemInner(id)}</svg>`;
const emblemImg = {};
const getEmblemImg = id => { if (!emblemImg[id]) { const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="96" height="96">${emblemInner(id)}</svg>`); emblemImg[id] = im; } return emblemImg[id]; };

const TROPHY = [null, ['#ffcf1f', '#c98a00', '#fff3b8'], ['#dfe6ea', '#8d9aa5', '#ffffff'], ['#e08a4c', '#94491d', '#ffd0a8']];
// a vessel wedged out of broken road, a coal burning in it
export const trophy = (n, cls = '') => { const c = TROPHY[n]; return c ? `<svg viewBox="0 0 100 120" class="tro ${cls}" role="img" aria-label="${ord(n)} place trophy"><path d="M50 2l9 14-4 12 8 10-13 10-13-10 6-13-4-10Z" fill="${HOT}"/><path d="M50 18l4 10-1 12-6 0-2-9Z" fill="${TAPE}"/><path d="M8 30l22 8 20 6 22-8 20-10-10 40-18 18v8H36v-8L16 66Z" fill="${c[0]}"/><path d="M50 44l22-8 20-10-10 40-18 18v8H50Z" fill="${c[1]}"/><path d="M14 36l14 5 4 22-10-3Z" fill="${c[2]}"/><path d="M40 92h20l4 10H36ZM24 102h52l6 16H18Z" fill="${INK}"/><path d="M24 102h26v16H18Z" fill="#332a25"/><path d="M58 46l-6 14 7 7-6 12" fill="none" stroke="${INK}" stroke-width="3"/></svg>` : ''; };

/* small line glyphs */
const S = d => `<svg viewBox="0 0 24 24" class="gl" aria-hidden="true">${d}</svg>`;
const GL = {
  back: S('<path d="M15 3L5 12l10 9v-6h5V9h-5Z"/>'), pause: S('<path d="M5 3h5v18H5ZM14 3h5v18h-5Z"/>'),
  l: S('<path d="M16 3L6 12l10 9Z"/>'), r: S('<path d="M8 3l10 9-10 9Z"/>'),
  drift: S('<path d="M3 19c4-1 5-5 5-8 0-4 3-7 8-7l-2-3 8 5-7 6 0-4c-3 0-4 1-4 4 0 5-3 8-8 9ZM13 21c4-1 6-3 7-6l2 2c-2 4-5 6-9 6Z"/>'),
  brake: S('<path d="M4 4h16v4H4ZM4 11h16v3H4ZM12 23l-7-7h14Z"/>'), look: S('<path d="M12 4L1 12l11 8 11-8ZM12 8a4 4 0 110 8 4 4 0 010-8Z" fill-rule="evenodd"/>'),
  od: S('<path d="M14 0L4 13h6L7 24 20 9h-7l4-9Z"/>'), accel: S('<path d="M12 1l9 10h-5v5H8v-5H3ZM8 18h8v4H8Z"/>'),
  coin: S('<path d="M12 1l7 5 3 8-6 8H7l-5-7 3-9Z" fill="#ff4a1c"/><path d="M12 6l4 4 1 5-4 4H9l-3-4 2-5Z" fill="#ffcf1f"/>'),
  core: S('<path d="M12 0l9 8-3 12-6 4-6-4L3 8Z"/>'), mix: S('<path d="M12 5l7 7-7 7-7-7Z"/>'),
};

/* ------------------------------------------------------------------ track outlines */
const mapCache = {};
function mapData(idx, mirror = false) {
  const key = idx + (mirror ? 'm' : ''); if (mapCache[key]) return mapCache[key];
  const spec = idx < 0 ? ARENA : TRACKS[idx];
  return mapCache[key] = outline(new Track(spec, { mirror }));
}
function outline(t) {
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of t.pos) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }
  const w = x1 - x0, h = z1 - z0, k = 200 / Math.max(w, h), W = w * k, H = h * k, X = p => (p.x - x0) * k, Z = p => (p.z - z0) * k;
  const seg = (s, len) => { let d = ''; for (let q = 0; q <= len; q += 6) { const p = t.pos[Math.floor(t.wrap(s + q) / t.ds) % t.N]; d += (q ? 'L' : 'M') + X(p).toFixed(1) + ' ' + Z(p).toFixed(1); } return d; };
  let d = '', pen = false; for (let i = 0; i <= t.N; i += 2) { const s = i * t.ds, p = t.pos[i % t.N]; if (t.gapAt(s)) { pen = false; continue; } d += (pen ? 'L' : 'M') + X(p).toFixed(1) + ' ' + Z(p).toFixed(1); pen = true; }
  const p0 = t.pos[0], r0 = t.right[0]; const st = [X(p0) - r0.x * 9, Z(p0) - r0.z * 9, X(p0) + r0.x * 9, Z(p0) + r0.z * 9].map(v => v.toFixed(1)), q = t.pos[8], tx = q.x - p0.x, tz = q.z - p0.z, tl = Math.hypot(tx, tz) || 1;
  return { W, H, d, falls: t.collapse.map(c => seg(c.s, c.len)).join(''), start: st, dir: [tx / tl, tz / tl], p0: [X(p0), Z(p0)], x0, z0, k, len: t.length };
}
const mapSvg = (idx, mirror, cls = '') => { const m = mapData(idx, mirror), s = m.start, [dx, dz] = m.dir, [x, z] = m.p0; return `<svg class="map ${cls}" viewBox="-14 -14 ${m.W + 28} ${m.H + 28}" aria-hidden="true"><path class="m1" d="${m.d}"/><path class="m2" d="${m.d}"/><path class="m3" d="${m.falls}"/><path class="m4" d="M${s[0]} ${s[1]}L${s[2]} ${s[3]}"/><path class="m5" d="M${x + dx * 17} ${z + dz * 17}L${x + dx * 6 - dz * 6} ${z + dz * 6 + dx * 6}L${x + dx * 6 + dz * 6} ${z + dz * 6 - dx * 6}Z"/></svg>`; };

/* ------------------------------------------------------------------ torn edges */
let rs = 99; const rnd = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
function tears(el) {
  // one jitter profile per edge; the inner layer sits a few px inside so the paper core shows
  const prof = n => { const a = []; let v = .5; for (let i = 0; i <= n; i++) { v = clamp(v + (rnd() - .5) * .8, 0, 1); a.push([clamp((i + (i && i < n ? (rnd() - .5) * .7 : 0)) / n, 0, 1) * 100, v * 13 + (rnd() < .08 ? 7 : 0), 2.5 + rnd() * 5]); } return a; };
  let w = 0; const P = { r: prof(46), l: prof(46), t: prof(54), b: prof(54), m: prof(38) }, set = (n, v) => el.style.setProperty('--' + n, `polygon(${v})`);
  for (const p of P.m) { w = clamp(w * .55 + (rnd() - .5) * 74, -46, 46); p[3] = w; }
  for (const inner of [0, 1]) {
    const o = p => p[1] + (inner ? p[2] : 0), pc = p => p[0].toFixed(2) + '%', px = v => v.toFixed(1) + 'px';
    set('tear-r' + inner, '0 0,' + P.r.map(p => `calc(100% - ${px(o(p))}) ${pc(p)}`) + ',0 100%');
    set('tear-l' + inner, '100% 0,' + P.l.map(p => `${px(o(p))} ${pc(p)}`) + ',100% 100%');
    set('tear-t' + inner, '0 100%,' + P.t.map(p => `${pc(p)} ${px(o(p))}`) + ',100% 100%');
    set('tear-b' + inner, '0 0,' + P.b.map(p => `${pc(p)} calc(100% - ${px(o(p))})`) + ',100% 0');
    set('tear-tb' + inner, P.t.map(p => `${pc(p)} ${px(o(p) * .7)}`) + ',' + [...P.b].reverse().map(p => `${pc(p)} calc(100% - ${px(o(p) * .7)})`));
    // the wipe seam: a long diagonal fault shared by both halves
    const sm = p => `${pc(p)} calc(${(58 - p[0] * .16).toFixed(1)}% + ${px(p[3])}`;
    set('seam-a' + inner, '0 0,' + P.m.map(p => sm(p) + ` - ${px(inner ? p[2] + 3 : 0)})`) + ',100% 0');
    set('seam-b' + inner, '0 100%,' + P.m.map(p => sm(p) + ` + ${px(inner ? p[2] + 3 : 0)})`) + ',100% 100%');
  }
}
// the Nerve meter: a crack in the road that widens to the right
const NERVE = (() => { rs = 4242; const a = [], b = []; const n = 22; for (let i = 0; i <= n; i++) { const x = i / n * 300, w = 3 + i / n * 11, y = 20 + (i % 2 ? 1 : -1) * (2 + rnd() * 4) - i / n * 2; a.push(`${x.toFixed(1)} ${(y - w * (.6 + rnd() * .5)).toFixed(1)}`); b.unshift(`${x.toFixed(1)} ${(y + w * (.6 + rnd() * .5)).toFixed(1)}`); } return 'M' + a.join('L') + 'L' + b.join('L') + 'Z'; })();
const TEETH = (() => { rs = 777; let d = 'M0 120'; for (let x = 0; x < 1000;) { const w = 14 + rnd() * 34, h = 6 + rnd() * 62; d += `L${x.toFixed(0)} ${(80 + rnd() * 16).toFixed(0)}L${(x + w * (.25 + rnd() * .3)).toFixed(0)} ${h.toFixed(0)}L${(x + w * .72).toFixed(0)} ${(h + 14 + rnd() * 16).toFixed(0)}`; x += w; } return d + 'L1000 120Z'; })();
const CORNER = '<svg viewBox="0 0 200 200" aria-hidden="true"><path d="M0 0L200 0L138 9L112 4L84 22L62 16L52 34L74 58L70 84L58 62L36 46L24 62L30 96L18 124L22 92L10 74L0 200Z"/><path d="M84 22L104 46L128 52L150 74L122 60L98 54Z"/></svg>';

/* ------------------------------------------------------------------ per-view HUD */
const TIER = ['#8f8a80', '#48c8ff', '#ff9a1f', '#ff3fd0'], THREAT = { stalker: 'Stalker', shard: 'Shard', meteor: 'Meteor', comet: 'Comet', maw: 'The Maw' };
class View {
  constructor(ui, i, o) {
    this.ui = ui; this.i = i; this.o = o; this.c = {}; this.n = o.racers.length;
    const el = this.el = document.createElement('div'); el.className = `view m-${o.mode}`;
    this.me = o.racers.find(r => r.player === i) || o.racers[0];
    el.innerHTML = `<div class="v-crk a">${CORNER}</div><div class="v-crk b">${CORNER}</div>
      <div class="v-maw"><svg viewBox="0 0 1000 120" preserveAspectRatio="none" aria-hidden="true"><path d="${TEETH}"/></svg><div class="v-mawl"><b></b><span>to the Maw</span></div></div>
      <div class="v-time"><div class="v-lap">${GLAP}<b></b></div><div class="v-clock"></div><div class="v-delta"></div><div class="v-coin">${GL.coin}<b>0</b></div><div class="v-cores"></div></div>
      <div class="v-rank"></div>
      <div class="v-item"><div class="slot s1"><div class="sl-in"></div><i class="sl-n"></i></div><div class="slot s2"><div class="sl-in"></div></div><span class="sl-name"></span></div>
      <canvas class="v-map"></canvas>
      <div class="v-pos"><div class="v-num"></div><div class="v-gaps"><p class="ga"></p><p class="gb"></p></div></div>
      <div class="v-drive"><div class="v-slip"><i></i><span>Slipstream</span></div><div class="v-row"><div class="v-shards"><i></i><i></i><i></i></div><div class="v-spd"><b></b><span></span></div></div>
        <div class="v-nerve"><svg viewBox="-4 0 310 40" preserveAspectRatio="none" aria-hidden="true"><path class="n0" d="${NERVE}"/><path class="n1" d="${NERVE}"/></svg><svg class="nf" viewBox="-4 0 310 40" preserveAspectRatio="none" aria-hidden="true"><path class="n2" d="${NERVE}"/></svg></div><div class="v-nl"><span></span><kbd>${i ? '/' : 'F'}</kbd></div></div>
      <div class="v-threat"><div class="th-in"><svg class="th-ar" viewBox="0 0 120 40" preserveAspectRatio="none" aria-hidden="true"><path d="M60 0L120 40H86L60 20 34 40H0Z"/></svg><div class="th-p"><div class="th-i"></div><b></b></div></div></div>
      <div class="v-wrong">${slab('Wrong way')}</div>
      <div class="v-toast"></div><div class="v-ban"></div><div class="v-count"></div><div class="v-fin"></div>`;
    const q = s => el.querySelector(s); this.q = q;
    this.r = { lap: q('.v-lap b'), clock: q('.v-clock'), delta: q('.v-delta'), coin: q('.v-coin b'), cores: q('.v-cores'), rank: q('.v-rank'), s1: q('.s1 .sl-in'), sn: q('.sl-n'), s2: q('.s2 .sl-in'), nm: q('.sl-name'), map: q('.v-map'), num: q('.v-num'), ga: q('.ga'), gb: q('.gb'), spd: q('.v-spd b'), unit: q('.v-spd span'), sh: [...el.querySelectorAll('.v-shards i')], slip: q('.v-slip'), slipf: q('.v-slip i'), nf: q('.nf'), nl: q('.v-nl span'), th: q('.v-threat'), thi: q('.th-i'), thb: q('.th-p b'), maw: q('.v-maw svg'), mawb: q('.v-mawl b'), crk: el.querySelectorAll('.v-crk') };
    this.pos = 0; this.rows = {};
    if (o.racers.length > 1) for (const r of o.racers) { const d = document.createElement('div'); d.className = 'rk' + (r.player >= 0 ? ' me' : ''); d.innerHTML = `<i></i>${emblem(r.driver)}<span>${esc(r.player >= 0 && o.views < 2 ? 'You' : r.name)}</span>`; this.r.rank.appendChild(d); this.rows[r.id] = d; }
    this.flash = {}; this.map = o.track ? outline(o.track) : null; this.f = 0;
    for (const r of o.racers) getEmblemImg(r.driver);
    this.byId = Object.fromEntries(o.racers.map(r => [r.id, r]));
  }
  ch(k, v) { if (this.c[k] === v) return false; this.c[k] = v; return true; }
  update(s) {
    const r = this.r, o = this.o, ui = this.ui, el = this.el, battle = o.mode === 'battle', race = !battle && o.mode !== 'trial' && o.mode !== 'roam'; this.f++;
    if (race || battle) { if (this.ch('pos', s.pos | 0) && s.pos) this.setPos(s.pos | 0, s.total || this.n); if (s.pos && this.ch('tot', s.total || this.n)) { const e = r.num.querySelector('.pn:not(.gone) .ps>span:last-child'); if (e) e.textContent = 'of ' + (s.total || this.n); this.el.classList.toggle('plast', s.pos === s.total && s.total > 1); } }
    if (o.mode !== 'roam' && !battle) { if (this.ch('lap', s.lap + '/' + s.laps)) r.lap.textContent = s.laps && s.laps < 99 ? `${clamp(s.lap, 1, s.laps)}/${s.laps}` : Math.max(1, s.lap | 0); }
    const tk = Math.floor((s.time || 0) * 20); if (this.ch('tk', tk)) r.clock.textContent = o.mode === 'roam' ? '' : fmtTime(s.time || 0);
    const gd = s.ghostDelta == null ? null : Math.round(s.ghostDelta * 100); if (this.ch('gd', gd)) { r.delta.textContent = gd == null ? '' : (gd > 0 ? '+' : '\u2212') + (Math.abs(gd) / 100).toFixed(2); r.delta.className = 'v-delta ' + (gd > 0 ? 'slow' : 'fast'); }
    if (this.ch('coin', s.coins | 0)) { r.coin.textContent = s.coins | 0; pop(r.coin.parentNode); }
    if (battle && this.ch('cores', (s.cores | 0) + ':' + (s.score | 0))) { r.cores.innerHTML = [0, 1, 2].map(i => `<i class="${i < s.cores ? 'on' : ''}">${GL.core}</i>`).join('') + `<b>${s.score | 0}</b><span>broken</span>`; pop(r.cores); }
    // item + roulette
    const spin = s.rouletteT > 0 && s.rouletteT < 1; let show = s.item || null;
    if (spin) { const now = performance.now(); if (!this.rn || now > this.rn) { this.rn = now + 55 + s.rouletteT * s.rouletteT * 130; this.ri = ((this.ri || 0) + 1 + (this.f % 3)) % ITEM_IDS.length; } show = ITEM_IDS[this.ri]; }
    if (this.ch('item', show + '|' + spin)) { const h = show ? itemIcon(show) : ''; r.s1.innerHTML = h; el.classList.toggle('has', !!show); el.classList.toggle('spin', spin); r.nm.textContent = !spin && show ? ITEMS[show]?.name || '' : ''; if (!this.i) ui.touchItem(h, spin); if (!spin && show && this.lastSpin) pop(r.s1.parentNode, 'stamp'); this.lastSpin = spin; }
    const nn = !spin && s.item && s.itemN > 1 ? '\u00d7' + s.itemN : ''; if (this.ch('nn', nn)) { r.sn.textContent = nn; if (!this.i) ui.touchN(nn); }
    if (this.ch('i2', s.item2 || '')) { r.s2.innerHTML = s.item2 ? itemIcon(s.item2) : ''; el.classList.toggle('has2', !!s.item2); }
    // speed, drift, slipstream, nerve
    const mph = ui.settings.units === 'mph', v = Math.round(Math.abs(s.speed || 0) * (mph ? 2.237 : 3.6)); if (this.ch('v', v)) r.spd.textContent = v; if (this.ch('un', mph)) r.unit.textContent = mph ? 'mph' : 'km/h';
    const tier = s.tier | 0, cg = Math.round((s.charge || 0) * 20); if (this.ch('ti', tier * 100 + cg)) r.sh.forEach((e, i) => { const f = i < tier ? 1 : i === tier ? cg / 20 : 0; e.style.setProperty('--f', f); e.style.setProperty('--tc', i < tier ? TIER[tier] : TIER[i + 1]); });
    if (this.ch('tup', tier) && tier) pop(r.sh[tier - 1]);
    const sl = Math.round((s.slip || 0) * 20); if (this.ch('sl', sl)) { r.slip.classList.toggle('on', sl > 1); r.slipf.style.transform = `scaleX(${sl / 20})`; }
    const nv = Math.round((s.nerve || 0) * 100), full = nv >= 100 && !s.overdrive; if (this.ch('nv', nv)) { r.nf.style.clipPath = `inset(0 ${100 - nv}% 0 0)`; if (!this.i) ui.touchNerve(nv / 100); }
    if (this.ch('od', (s.overdrive ? 2 : 0) + (full ? 1 : 0))) { el.classList.toggle('ready', full); el.classList.toggle('over', !!s.overdrive); r.nl.textContent = s.overdrive ? 'Overdrive' : full ? 'Overdrive ready' : 'Nerve'; if (!this.i) ui.touchReady(full, !!s.overdrive); }
    // danger
    const t = s.threat; if (this.ch('thk', t ? t.kind : '')) { r.th.classList.toggle('on', !!t); if (t) r.thi.innerHTML = itemIcon(t.kind === 'meteor' ? 'kingfall' : t.kind); }
    if (t) { const near = clamp(1 - t.dist / 60, 0, 1), dm = Math.round(t.dist); if (this.ch('thd', dm)) { r.thb.textContent = `${THREAT[t.kind] || ''} ${dm} m`; r.th.style.setProperty('--near', near.toFixed(2)); } if (this.ch('thx', Math.round(t.dir * 40))) r.th.style.setProperty('--dir', (t.dir || 0).toFixed(3)); const lv = near > .75 ? 2 : near > .4 ? 1 : 0; if (this.ch('thl', lv)) r.th.dataset.lv = lv; }
    const md = s.mawDist == null ? null : Math.max(0, Math.round(s.mawDist)); if (this.ch('md', md)) { el.classList.toggle('maw', md != null); if (md != null) { r.mawb.textContent = md + ' m'; r.maw.style.transform = `translateY(${(clamp((md - 8) / 90, 0, 1) * 84).toFixed(1)}%)`; el.classList.toggle('mawn', md < 35); } }
    if (this.ch('ww', !!s.wrongWay)) el.classList.toggle('wrong', !!s.wrongWay);
    const dg = Math.round((s.danger || 0) * 12); if (this.ch('dg', dg)) r.crk.forEach(c => { c.style.opacity = clamp((dg - 2) / 8, 0, 1); c.style.scale = .6 + dg / 24; });
    if (this.f % 6 === 0) {
      const g = (e, k, nm, gp, sg) => { const on = nm && gp != null && isFinite(gp); if (this.ch(k, on ? nm + gp.toFixed(1) : '')) e.innerHTML = on ? `<b>${sg}${gp.toFixed(1)}</b> ${esc(nm)}` : ''; };
      g(r.ga, 'ga', s.nameA, s.gapA, '+'); g(r.gb, 'gb', s.nameB, s.gapB, '\u2212');
    }
    if (s.order && this.f % 4 === 0) s.order.forEach((id, i) => { const row = this.rows[id]; if (row && this.ch('o' + id, i)) { row.style.setProperty('--i', i); row.firstChild.textContent = i + 1; } });
    if (s.map && this.map && (this.f % (ui.lite ? 3 : 2) === 0)) this.drawMap(s.map);
  }
  setPos(p, total) {
    const r = this.r, old = r.num.firstElementChild, up = this.pos && p < this.pos, first = !this.pos; this.pos = p;
    if (old && !first) { [...r.num.children].forEach((c, i) => { if (i || c.classList.contains('gone')) c.remove(); }); if (old.parentNode) { old.className = 'pn gone ' + (up ? 'up' : 'dn'); setTimeout(() => old.remove(), 240); } }
    const n = document.createElement('div'); n.className = 'pn ' + (first ? '' : up ? 'inup' : 'indn'); const o = ord(p); n.innerHTML = slab(String(p), 'big', [70, 34, 5]) + `<div class="ps">${slab(o.slice(-2))}<span>of ${total}</span></div>`;
    r.num.appendChild(n); this.el.classList.toggle('p1', p === 1); this.el.classList.toggle('plast', p === total);
  }
  drawMap(list) {
    const cv = this.r.map, m = this.map, dpr = Math.min(devicePixelRatio || 1, 2); if (this.f % 40 === 0 || !this.mw) { this.mw = cv.clientWidth; this.mh = cv.clientHeight; }
    const w = Math.round(this.mw * dpr), h = Math.round(this.mh * dpr); if (!w || !h) return;
    if (cv.width !== w || cv.height !== h || !this.base) { cv.width = w; cv.height = h; const b = this.base = document.createElement('canvas'); b.width = w; b.height = h; const pad = 15 * dpr, k = this.mk = Math.min((w - pad * 2) / m.W, (h - pad * 2) / m.H); this.ox = (w - m.W * k) / 2; this.oy = (h - m.H * k) / 2; const g = b.getContext('2d'); g.translate(this.ox, this.oy); g.scale(k, k); g.lineJoin = 'round'; const p = new Path2D(m.d), u = dpr / k; const ln = (path, wd, c) => { g.lineWidth = wd * u; g.strokeStyle = c; g.stroke(path); }; ln(p, 10, 'rgba(20,16,14,.85)'); ln(p, 5, BONE); ln(new Path2D(m.falls), 5, HOT); const q = m.start; g.beginPath(); g.moveTo(+q[0], +q[1]); g.lineTo(+q[2], +q[3]); g.lineWidth = 4 * u; g.strokeStyle = TAPE; g.stroke(); }
    const g = cv.getContext('2d'); g.clearRect(0, 0, w, h); g.drawImage(this.base, 0, 0); const T = this.o.track;
    for (let pass = 0; pass < 2; pass++) for (const it of list) { const rc = this.byId[it.id]; if (!rc) continue; const me = rc.player >= 0; if (me !== !!pass) continue; const p = T.pos[Math.floor(T.wrap(it.s) / T.ds) % T.N], rt = T.right[Math.floor(T.wrap(it.s) / T.ds) % T.N], x = this.ox + (p.x + rt.x * it.lat - m.x0) * m.k * this.mk, y = this.oy + (p.z + rt.z * it.lat - m.z0) * m.k * this.mk, sz = (me ? 25 : 14) * dpr; g.globalAlpha = it.out ? .3 : 1; if (me) { g.fillStyle = rc.player === this.i ? HOT : BONE; g.fillRect(x - sz / 2 - 2.5 * dpr, y - sz / 2 - 2.5 * dpr, sz + 5 * dpr, sz + 5 * dpr); } const im = getEmblemImg(rc.driver); if (im.complete && im.naturalWidth) g.drawImage(im, x - sz / 2, y - sz / 2, sz, sz); else { g.fillStyle = rc.color || BONE; g.fillRect(x - sz / 2, y - sz / 2, sz, sz); } }
    g.globalAlpha = 1;
  }
}
const GLAP = '<span>Lap</span>';
const ITEM_IDS = Object.keys(ITEMS);
const pop = (el, c = 'pop') => { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); };

/* ------------------------------------------------------------------ UI */
const store = { get(k, d) { try { return { ...d, ...JSON.parse(localStorage.getItem('ruinrunners.' + k) || '{}') }; } catch { return { ...d }; } }, set(k, v) { try { localStorage.setItem('ruinrunners.' + k, JSON.stringify(v)); } catch { } } };
const ITEMOPT = [['all', 'All'], ['off', 'Off'], ['mayhem', 'Mayhem']];
const KEYS = {
  one: ['Player 1', [['Accelerate', 'W', 'Up'], ['Brake, reverse', 'S', 'Down'], ['Steer', 'A D', 'Left Right'], ['Hop and drift', 'Space', 'Shift'], ['Use item', 'E', 'Enter'], ['Overdrive', 'F'], ['Look back', 'Q'], ['Pause', 'Esc', 'P']]],
  two: ['Player 2', [['Accelerate', 'Up'], ['Brake, reverse', 'Down'], ['Steer', 'Left Right'], ['Hop and drift', 'Right Shift'], ['Use item', 'Enter'], ['Overdrive', '/'], ['Look back', '.'], ['Pause', 'Esc']]],
  pad: ['Gamepad', [['Accelerate', 'A'], ['Brake, reverse', 'B'], ['Steer', 'Left stick'], ['Hop and drift', 'RB', 'RT'], ['Use item', 'X', 'LB'], ['Overdrive', 'Y'], ['Look back', 'Click right stick'], ['Pause', 'Start']]],
  touch: ['Touch', [['Accelerate', 'Automatic'], ['Brake, reverse', 'Brake button'], ['Steer', 'Drag left thumb'], ['Hop and drift', 'Hold drift'], ['Use item', 'Tap item'], ['Throw backwards', 'Swipe item down'], ['Overdrive', 'Tap when lit'], ['Pause', 'Pause button']]],
};

export class UI {
  constructor(root, hooks = {}) {
    this.root = root; this.h = hooks; root.classList.add('ui'); tears(root);
    const coarse = this.coarse = matchMedia?.('(pointer:coarse)').matches || false; this.lite = coarse;
    this.settings = store.get('settings', { master: .8, music: .7, sfx: .9, quality: 'auto', shake: 1, assist: true, autoAccel: coarse, fov: 'normal', units: 'kmh' });
    const sv = store.get('save', {}); this.save = { ...sv, trophies: sv.trophies || {}, best: sv.best || {} };
    const kit = (d, v) => ({ driver: d, vehicle: v, wheel: 'slick', glider: 'kite' });
    this.last = store.get('last', { mode: 'gp', players: 1, classId: 'blaze', laps: 3, items: 'all', mirror: false, cup: 0, track: 0, p: [kit('vesper', 'mauler'), kit('brugg', 'bulwark')] });
    this.sanitize();
    root.insertAdjacentHTML('beforeend', `<div class="hud" hidden></div><div class="tc" hidden></div><div class="intro" hidden></div><div class="menus"></div><div class="wipe" hidden><div class="wp wa"><i></i></div><div class="wp wb"><i></i></div><div class="wl">${logo()}<p></p></div></div>`);
    const q = s => root.querySelector(s); this.$hud = q('.hud'); this.$tc = q('.tc'); this.$intro = q('.intro'); this.$menus = q('.menus'); this.$wipe = q('.wipe');
    this.stack = []; this.views = []; this.touch = { steer: 0, accel: false, brake: false, drift: false, item: false, itemBack: false, look: false, overdrive: false, pause: false };
    this.buildTouch(); this.font();
    let un = false; const unlock = () => { if (un) return; un = true; this.h.onUnlockAudio?.(); }; for (const e of ['pointerup', 'keydown', 'touchend']) addEventListener(e, unlock, { capture: true, passive: true });
    // pointer: mouse hover moves the highlight, click activates. Buttons never take native focus, so Enter is only ever handled by nav().
    this.$menus.addEventListener('mousedown', e => e.preventDefault());
    this.$menus.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || (!e.movementX && !e.movementY)) return; const f = e.target.closest('[data-f]'); if (f && f !== this.cur && !f.classList.contains('off')) this.focus(f, true); });
    this.$menus.addEventListener('click', e => { const f = e.target.closest('[data-f]'); if (!f || f.classList.contains('off')) { if (e.target.closest('.scr-title')) this.nav('ok'); return; } if (f !== this.cur) this.focus(f, false); this.act(f, e); });
    this.$menus.addEventListener('pointerdown', e => { const s = e.target.closest('.sld'); if (!s) return; const f = s.closest('[data-f]'); this.focus(f, false); const mv = v => { const r = s.getBoundingClientRect(); f._set(Math.round(clamp((v.clientX - r.left) / r.width, 0, 1) * 20) / 20); }; try { s.setPointerCapture(e.pointerId); } catch { } mv(e); s.onpointermove = mv; s.onpointerup = s.onpointercancel = () => { s.onpointermove = null; }; });
    addEventListener('blur', () => this.resetTouch());
  }
  sanitize() { const l = this.last, ok = (a, id) => a.some(o => o.id === id); if (!ok(MODES, l.mode)) l.mode = 'gp'; if (!ok(CLASSES, l.classId)) l.classId = 'blaze'; l.laps = clamp(l.laps | 0 || 3, 1, 5); l.track = clamp(l.track | 0, 0, TRACKS.length - 1); l.cup = clamp(l.cup | 0, 0, CUPS.length - 1); l.players = l.players === 2 ? 2 : 1; if (!ITEMOPT.some(o => o[0] === l.items)) l.items = 'all'; if (!Array.isArray(l.p) || l.p.length < 2) l.p = [{}, {}]; l.p = l.p.slice(0, 2).map(p => ({ driver: by(DRIVERS, p?.driver).id, vehicle: by(VEHICLES, p?.vehicle).id, wheel: by(WHEELS, p?.wheel).id, glider: by(GLIDERS, p?.glider).id })); }
  font() { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@80..110,500..900&display=swap'; document.head.appendChild(l); }
  snd(n) { this.h.onSound?.(n); }
  saveProgress() { store.set('save', this.save); }
  saveSettings() { store.set('settings', this.settings); this.layoutTouch(); this.h.onSettings?.(this.settings); }
  keep() { store.set('last', this.last); }
  get menuOpen() { return this.stack.length > 0; }

  /* ---- screens and navigation ---- */
  show(name, html, o = {}) {
    // replaces the visible screen; o.push keeps the previous one for back
    if (!o.push) this.stack = this.stack.slice(0, o.depth ?? 0);
    this.leave?.(); this.leave = null; this.locked = false;
    this.stack.push({ name, re: o.re }); const s = document.createElement('section'); s.className = 'scr scr-' + name; s.innerHTML = html;
    const old = this.$menus.firstElementChild; this.$menus.replaceChildren(s); if (old && !o.still) s.classList.add('enter'); else if (!old) s.classList.add('enter');
    this.scr = s; this.onBack = o.back; this.cur = null; o.init?.(s); this.leave = o.leave;
    const f = (typeof o.focus === 'string' ? s.querySelector(o.focus) : o.focus) || s.querySelector('[data-f]:not(.bk)'); if (f) this.focus(f, false); this.sync(); return s;
  }
  sync() { this.root.classList.toggle('touching', !!this.tv && this.views.length === 1); const m = this.menuOpen, n = this.stack.at(-1)?.name; this.root.classList.toggle('menu', m); this.$hud.classList.toggle('dim', m); this.$hud.hidden = !this.views.length || n === 'results' || n === 'title'; this.$tc.hidden = !this.tv || m || !this.views.length; if (this.$tc.hidden) this.resetTouch(); }
  hideMenus() { this.leave?.(); this.leave = null; this.stack = []; this.scr = this.cur = null; this.$menus.replaceChildren(); this.sync(); }
  focus(el, snd) { if (!el || el === this.cur) return; this.cur?.classList.remove('on'); this.cur = el; el.classList.add('on'); if (snd) this.snd('ui_move'); el.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }); el._foc?.(); }
  act(el, e) { if (this.locked) return; if (el._set && e) return; if (el._next && !e) { this.snd('ui_ok'); return this.focus(el._next); } if (el._adj) { const i = e?.target?.closest('[data-i]'); if (i) { this.snd('ui_move'); el._pick(+i.dataset.i); } else { const a = e?.target?.closest('[data-a]'); this.adj(el, a ? +a.dataset.a : 1, true); } return; } if (el._ok) { this.snd(el.classList.contains('bk') ? 'ui_back' : 'ui_ok'); pop(el, 'hit'); el._ok(); } }
  adj(el, d, wrap) { if (el._adj(d, wrap) !== false) this.snd('ui_move'); }
  nav(dir, player = 0) {
    if (!this.menuOpen || this.locked) return; const c = this.cur;
    if (dir === 'back') { if (this.onBack) { this.snd('ui_back'); this.onBack(); } return; }
    if (dir === 'ok') { if (c) this.act(c); return; }
    const to = c?._nav?.[dir]; if (to) return this.focus(to, true);
    if (c?._adj && (dir === 'left' || dir === 'right')) return this.adj(c, dir === 'left' ? -1 : 1, false);
    const els = [...this.scr.querySelectorAll('[data-f]:not(.bk):not(.off)')].filter(e => e.offsetParent || e.getClientRects().length); if (!c || !c.isConnected) return this.focus(els[0], true);
    const R = c.getBoundingClientRect(), v = dir === 'up' || dir === 'down', sg = dir === 'down' || dir === 'right' ? 1 : -1; let best = null, bs = 1e9, wr = null, ws = 1e9;
    for (const e of els) { if (e === c) continue; const r = e.getBoundingClientRect(); const main = v ? (r.top + r.bottom - R.top - R.bottom) / 2 : (r.left + r.right - R.left - R.right) / 2; const lo = v ? Math.max(r.left, R.left) - Math.min(r.right, R.right) : Math.max(r.top, R.top) - Math.min(r.bottom, R.bottom), gap = Math.max(0, lo), off = Math.abs(v ? r.left + r.width / 2 - R.left - R.width / 2 : r.top + r.height / 2 - R.top - R.height / 2); const m = main * sg;
      if (m > 4 && !(gap > 0 && !v && gap > 30)) { const sc = m + gap * 3 + off * .25; if (sc < bs) { bs = sc; best = e; } } else if (v && m < -4 && !this.scr.classList.contains('scr-garage')) { const sc = m + gap * 3 + off * .25; if (sc < ws) { ws = sc; wr = e; } } }
    this.focus(best || wr, true);
  }
  // component: pick one of a few
  opt(host, label, list, get, set, note) {
    const d = document.createElement('div'); d.className = 'row'; d.dataset.f = ''; d.innerHTML = `<label>${esc(label)}</label><div class="seg">${list.map((o, i) => `<button tabindex="-1" data-i="${i}">${esc(o[1])}</button>`).join('')}</div>${note ? '<p class="note"></p>' : ''}`;
    const bs = [...d.querySelectorAll('.seg button')], idx = () => Math.max(0, list.findIndex(o => o[0] === get())), pt = () => { const k = idx(); bs.forEach((b, i) => { b.classList.toggle('sel', i === k); b.setAttribute('aria-pressed', i === k); }); if (note) d.querySelector('.note').textContent = note(list[k][0]); };
    d._pick = i => { set(list[i][0]); pt(); }; d._adj = (s, w) => { let i = idx() + s; if (w) i = (i + list.length) % list.length; if (i < 0 || i >= list.length) return false; d._pick(i); }; pt(); host.appendChild(d); return d;
  }
  slide(host, label, get, set) { const d = document.createElement('div'); d.className = 'row'; d.dataset.f = ''; d.innerHTML = `<label>${esc(label)}</label><div class="sld"><div class="trk"><i></i></div></div><output></output>`; const pt = () => { const v = get(); d.querySelector('i').style.width = v * 100 + '%'; d.querySelector('output').textContent = Math.round(v * 100); }; d._set = v => { if (v === get()) return; set(v); pt(); }; d._adj = s => { const v = clamp(Math.round((get() + s * .1) * 20) / 20, 0, 1); if (v === get()) return false; d._set(v); }; pt(); host.appendChild(d); return d; }
  btn(el, ok, foc) { el.dataset.f = ''; el.tabIndex = -1; el._ok = ok; el._foc = foc; return el; }
  head(title) { return `<header><button class="bk" aria-label="Back">${GL.back}</button><h1>${slab(title, 'fit')}</h1></header>`; }
  bindBack(s, fn) { const b = s.querySelector('.bk'); if (b) this.btn(b, fn); }

  showTitle() {
    this.hudEnd(); this.show('title', `<div class="po"><i class="sun"></i><i class="sun s2"></i></div><div class="ti">${logo()}<p class="tl">The road is falling. Do not lift.</p><div class="tb"><button class="cta st">${slab('Press start')}</button><button class="cta alt rn">${slab('Race now')}</button></div></div>`, {
      init: s => { this.btn(s.querySelector('.st'), () => this.modes()); this.btn(s.querySelector('.rn'), () => this.raceNow()); }
    });
  }
  raceNow() { this.start({ mode: 'quick', classId: this.last.classId, cup: null, track: this.last.track, mirror: false, laps: 3, items: 'all', players: 1, p: [this.last.p[0]] }); }
  start(cfg) { this.locked = true; cfg.p = cfg.p.map(p => ({ ...p })); this.keep(); this.h.onStart?.(cfg); }

  modes() {
    const l = this.last, two = ['gp', 'quick', 'battle', 'maw'];
    this.show('modes', `<div class="sheet">${this.head('Choose your ruin')}<div class="list">${MODES.map(m => `<button class="li" data-m="${m.id}">${slab(m.name)}<span>${esc(m.sub)}</span></button>`).join('')}</div></div><div class="side"><div class="pl"></div><button class="mini how">How to drive</button><button class="mini set">Settings</button></div>`, {
      back: () => this.showTitle(), focus: `[data-m=${l.mode}]`, init: s => {
        this.bindBack(s, () => this.showTitle());
        const pl = this.opt(s.querySelector('.pl'), 'Players', [[1, '1'], [2, '2']], () => l.players, v => { l.players = v; this.keep(); vis(); });
        const vis = () => s.querySelectorAll('.li').forEach(b => b.classList.toggle('off', l.players === 2 && !two.includes(b.dataset.m)));
        s.querySelectorAll('.li').forEach(b => this.btn(b, () => { l.mode = b.dataset.m; this.keep(); this.rules(); }, () => { l.mode = b.dataset.m; })); s.querySelectorAll('.li').forEach(b => { b._nav = { right: pl }; }); vis(); if (l.players === 2 && !two.includes(l.mode)) l.mode = 'gp';
        this.btn(s.querySelector('.how'), () => this.how(() => this.modes())); this.btn(s.querySelector('.set'), () => this.settingsScreen(() => this.modes()));
        s.querySelector('.li.off') && l.mode === 'gp' && this.focus(s.querySelector('[data-m=gp]'));
      }
    });
  }
  rules() {
    const l = this.last, m = l.mode, has = { gp: 'cli', quick: 'clim', maw: 'cim', battle: 'ci', trial: 'clm', roam: 'cm' }[m];
    this.show('rules', `<div class="sheet">${this.head(by(MODES, m).name)}<p class="lead">${esc(by(MODES, m).sub)}.</p><div class="rows"></div><button class="cta go">${slab('Garage')}</button></div>`, {
      back: () => this.modes(), init: s => {
        this.bindBack(s, () => this.modes()); const r = s.querySelector('.rows');
        if (has.includes('c')) this.opt(r, 'Class', CLASSES.map(c => [c.id, c.name]), () => l.classId, v => { l.classId = v; }, v => by(CLASSES, v).sub).classList.add('heat');
        if (has.includes('l')) this.opt(r, 'Laps', [1, 2, 3, 4, 5].map(n => [n, String(n)]), () => l.laps, v => { l.laps = v; });
        if (has.includes('i')) this.opt(r, 'Items', m === 'battle' ? ITEMOPT.filter(o => o[0] !== 'off') : ITEMOPT, () => l.items, v => { l.items = v; }, v => ({ all: 'Every item, weighted by position', off: 'Pure driving', mayhem: 'Strong items for everyone, all the time' })[v]);
        if (has.includes('m')) this.opt(r, 'Mirrored', [[false, 'Off'], [true, 'On']], () => l.mirror, v => { l.mirror = v; });
        this.btn(s.querySelector('.go'), () => { this.keep(); this.garage(0); });
      }, focus: '.go'
    });
  }
  garage(n) {
    const l = this.last, p = l.p[n], back = () => n ? this.garage(0) : this.rules(), two = l.players === 2;
    const parts = [['vehicle', 'Vehicle', VEHICLES], ['wheel', 'Wheels', WHEELS], ['glider', 'Glider', GLIDERS]], stats = [['speed', 'Speed'], ['accel', 'Launch'], ['handling', 'Grip'], ['weight', 'Weight'], ['nerve', 'Drift']];
    this.show('garage', `<div class="sheet">${this.head(two ? `Player ${n + 1}` : 'Garage')}<div class="who"><div class="wn"></div><p class="wt"></p></div><div class="gr">${DRIVERS.map(d => `<button class="dr" data-d="${d.id}" aria-label="${esc(d.name)}">${emblem(d.id)}</button>`).join('')}</div><div class="kit">${parts.map(q => `<div class="pt" data-k="${q[0]}"><label>${q[1]}</label><button tabindex="-1" data-a="-1" aria-label="Previous">${GL.l}</button><b></b><button tabindex="-1" data-a="1" aria-label="Next">${GL.r}</button></div>`).join('')}</div><div class="sts">${stats.map(q => `<div class="sb"><label>${q[1]}</label><div><i></i></div></div>`).join('')}</div><button class="cta go">${slab(two && !n ? 'Player 2' : l.mode === 'battle' ? 'Start battle' : l.mode === 'gp' ? 'Pick a cup' : 'Pick a road')}</button></div>`, {
      back, focus: `[data-d=${p.driver}]`, leave: () => this.h.onPreview?.(null), init: s => {
        this.bindBack(s, back); const bars = [...s.querySelectorAll('.sb i')], ds = [...s.querySelectorAll('.dr')], pts = [...s.querySelectorAll('.pt')], go = s.querySelector('.go');
        const upd = () => { const d = by(DRIVERS, p.driver), v = by(VEHICLES, p.vehicle).st, w = by(WHEELS, p.wheel).st; const k = d.weight - .5, st = { speed: v.speed + w.speed + k * .1, accel: v.accel + w.accel - k * .14, handling: v.handling + w.handling - k * .1, weight: v.weight * .55 + d.weight * .45, nerve: v.nerve + w.nerve - k * .06 };
          stats.forEach((q, i) => { bars[i].style.transform = `scaleX(${clamp(st[q[0]], .05, 1).toFixed(3)})`; }); ds.forEach(b => b.classList.toggle('sel', b.dataset.d === p.driver)); s.querySelector('.wn').innerHTML = slab(d.name); s.querySelector('.wt').textContent = d.tag; pts.forEach((e, i) => { e.querySelector('b').textContent = by(parts[i][2], p[parts[i][0]]).name; }); this.h.onPreview?.({ player: n, ...p }); };
        ds.forEach(b => this.btn(b, () => { if (p.driver !== b.dataset.d) { p.driver = b.dataset.d; upd(); } this.keep(); this.focus(pts[0]); }, () => { if (!this.scr || p.driver === b.dataset.d) return; p.driver = b.dataset.d; upd(); }));
        pts.forEach((e, i) => { const [k, , L] = parts[i]; e.dataset.f = ''; e._pick = () => { }; e._adj = d => { const j = L.findIndex(o => o.id === p[k]); p[k] = L[(j + d + L.length) % L.length].id; upd(); pop(e.querySelector('b')); }; e._next = pts[i + 1] || go; e._nav = { down: e._next, ...(i ? { up: pts[i - 1] } : {}) }; });
        this.btn(go, () => { this.keep(); if (two && !n) return this.garage(1); if (l.mode === 'gp') return this.pick(true); if (l.mode === 'battle') return this.launch({ track: 0, cup: null }); this.pick(false); }); go._nav = { up: pts[2] }; upd();
      }
    });
  }
  launch(o) { const l = this.last; this.start({ mode: l.mode, classId: l.classId, cup: null, track: l.track, mirror: l.mode === 'battle' ? false : l.mirror, laps: ['gp', 'quick', 'trial'].includes(l.mode) ? l.laps : 3, items: l.mode === 'trial' ? 'off' : l.mode === 'battle' && l.items === 'off' ? 'all' : l.mode === 'roam' ? 'all' : l.items, players: l.players, p: l.p.slice(0, l.players), ...o }); }
  pick(cup) {
    const l = this.last, back = () => this.garage(l.players - 1), L = cup ? CUPS : TRACKS, k = cup ? 'cup' : 'track', cl = by(CLASSES, l.classId);
    this.show('pick', `<div class="sheet">${this.head(cup ? 'Pick a cup' : 'Pick a road')}<div class="list">${L.map((t, i) => `<button class="li" data-n="${i}">${slab(t.name)}<span>${esc(t.sub)}</span></button>`).join('')}</div></div><div class="poster"><div class="pp"></div></div>`, {
      back, focus: `[data-n="${l[k]}"]`, init: s => {
        this.bindBack(s, back); const pp = s.querySelector('.pp');
        const draw = i => { if (cup) { const c = CUPS[i], w = this.save.trophies[`${c.id}_${l.classId}`]; pp.innerHTML = `<div class="four">${c.tracks.map(t => `<figure>${mapSvg(t, c.mirror)}<figcaption>${esc(TRACKS[t].name)}</figcaption></figure>`).join('')}</div><footer>${w ? trophy(w) : ''}<p><b>${w ? ord(w) + ' place' : 'Not won yet'}</b><span>${cl.name} class, ${l.laps} ${l.laps > 1 ? 'laps' : 'lap'} each</span></p></footer>`; }
          else { const t = TRACKS[i], b = this.save.best[`${t.id}_${l.classId}`]; pp.innerHTML = `<div class="one">${mapSvg(i, l.mirror)}</div><footer><p><b>${(mapData(i, l.mirror).len / 1000).toFixed(1)} km</b><span>${l.mirror ? 'Mirrored lap' : 'Per lap'}</span></p><p><b>${b?.time ? fmtTime(b.time) : 'No time'}</b><span>Best, ${cl.name}</span></p><p><b>${b?.lap ? fmtTime(b.lap) : 'No lap'}</b><span>Best lap</span></p></footer>`; } pop(pp, 'slap'); };
        s.querySelectorAll('.li').forEach((b, i) => this.btn(b, () => { l[k] = i; this.launch(cup ? { cup: i, track: CUPS[i].tracks[0], mirror: CUPS[i].mirror } : { track: i }); }, () => { l[k] = i; draw(i); }));
      }
    });
  }
  settingsScreen(back) {
    const g = this.settings, s1 = k => [() => g[k], v => { g[k] = v; this.saveSettings(); }], yn = [[true, 'On'], [false, 'Off']];
    this.show('settings', `<div class="sheet">${this.head('Settings')}<div class="rows"></div></div>`, {
      back, init: s => {
        this.bindBack(s, back); const r = s.querySelector('.rows');
        this.slide(r, 'Volume', ...s1('master')); this.slide(r, 'Music', ...s1('music')); this.slide(r, 'Effects', ...s1('sfx'));
        this.opt(r, 'Graphics', [['auto', 'Auto'], [0, 'Low'], [1, 'Mid'], [2, 'High']], ...s1('quality')); this.slide(r, 'Camera shake', ...s1('shake'));
        this.opt(r, 'View', [['normal', 'Normal'], ['wide', 'Wide']], ...s1('fov')); this.opt(r, 'Steering assist', yn, ...s1('assist')); this.opt(r, 'Auto accelerate', yn, ...s1('autoAccel')); this.opt(r, 'Speed', [['kmh', 'km/h'], ['mph', 'mph']], ...s1('units'));
      }
    });
  }
  how(back) {
    let tab = this.coarse ? 'touch' : 'one';
    const tips = [[`<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M8 58c18-2 22-14 22-26S36 8 58 6" fill="none" stroke="${BONE}" stroke-width="7" stroke-dasharray="11 5"/><path d="M14 46l9 5-9 7ZM28 28l8-3-1 9ZM40 10l9 4-7 5Z" fill="${HOT}"/></svg>`, 'Drift for boost', 'Hold drift through a corner. Sparks climb three tiers; let go to fire.'],
      [`<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M2 34l10-9 8 7 10-14 10 12 10-16 12 6v22l-13 8-9-9-10 12-10-9-8 6Z" fill="${HOT}"/><path d="M12 34l9 2 9-9 9 8 11-9 6 6-7 8-9-5-9 9-9-6Z" fill="${TAPE}"/></svg>`, 'Risk fills your Nerve', 'Near misses, long drifts and bare edges widen the crack. Full, it buys an Overdrive.'],
      [`<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M4 12h30v40H4Z" fill="${BONE}"/><path d="M34 12h12l-5 9 7 7-8 8 6 8-6 8H34Z" fill="${BONE}"/><path d="M50 18l9 4-4 9-8-4ZM52 38l8 5-6 9-7-7Z" fill="${HOT}"/><path d="M14 16v32" stroke="${INK}" stroke-width="4" stroke-dasharray="8 6"/></svg>`, 'The road will not last', 'Cracked edges drop away as the race goes on. Late laps are narrower.']];
    this.show('how', `<div class="sheet">${this.head('How to drive')}<div class="hw"><div><div class="tabs"></div><dl></dl></div><ul class="tips">${tips.map(t => `<li>${t[0]}<div><b>${t[1]}</b><p>${t[2]}</p></div></li>`).join('')}</ul></div></div>`, {
      back, init: s => { this.bindBack(s, back); const dl = s.querySelector('dl'), draw = () => { dl.innerHTML = KEYS[tab][1].map(k => `<div><dt>${k[0]}</dt><dd>${k.slice(1).map(x => `<kbd>${esc(x)}</kbd>`).join(' or ')}</dd></div>`).join('') + (tab === 'touch' ? '' : `<p class="note">Hold ${tab === 'pad' ? 'brake' : tab === 'two' ? 'Down' : 'S'} while using an item to throw it behind you.</p>`); }; this.opt(s.querySelector('.tabs'), '', Object.entries(KEYS).map(([k, v]) => [k, v[0]]), () => tab, v => { tab = v; draw(); }); draw(); }
    });
  }
  showPause() {
    if (this.stack.at(-1)?.name === 'pause') return; const act = a => () => { this.h.onPauseAction?.(a); if (a === 'resume' && this.stack.at(-1)?.name === 'pause') this.hideMenus(); }, again = () => { this.stack = []; this.showPause(); };
    this.show('pause', `<div class="sheet"><h1>${slab('Paused', '', CRACK)}</h1><div class="list"><button class="li a">${slab('Resume')}</button><button class="li b">${slab('Restart')}</button><button class="li c">${slab('Settings')}</button><button class="li d">${slab('How to drive')}</button><button class="li e">${slab('Quit race')}</button></div></div>`, {
      back: act('resume'), init: s => { const b = (c, f) => this.btn(s.querySelector('.li.' + c), f); b('a', act('resume')); b('b', act('restart')); b('c', () => this.settingsScreen(again)); b('d', () => this.how(again)); b('e', act('quit')); }
    });
  }
  results(o) {
    const rows = o.rows || [], pts = rows.some(r => r.points != null || r.total != null), me = rows.find(r => r.player != null && r.player !== false && r.player !== -1);
    const v = r => r.total != null ? `<em>${r.gain ? '+' + r.gain : ''}</em><b class="tt" data-t="${r.total}" data-g="${r.gain || 0}">${r.total - (r.gain || 0)}</b>` : `<em></em><b>${r.points != null ? r.points : ''}</b>`;
    this.show('results', `<div class="sheet"><h1>${slab(o.title || 'Results', 'fit', CRACK)}</h1>${o.trackName ? `<p class="lead">${esc(o.trackName)}${o.best ? ' <mark>New best time</mark>' : ''}</p>` : o.best ? '<p class="lead"><mark>New best time</mark></p>' : ''}<ol>${rows.map((r, i) => `<li class="${r === me || (r.player != null && r.player !== false && r.player !== -1) ? 'me' : ''}" style="--d:${i}"><i>${r.pos}</i>${emblem(r.driver)}<span>${esc(r.name)}</span><time>${typeof r.time === 'number' ? fmtTime(r.time) : esc(r.time ?? '')}</time>${pts ? v(r) : ''}</li>`).join('')}</ol></div><div class="rs">${o.trophy ? `<div class="tw">${trophy(o.trophy)}<p>${slab(['', 'Champion', 'Second place', 'Third place'][o.trophy], 'fit', CRACK)}</p></div>` : me && !o.final ? `<div class="mp">${slab(String(me.pos), 'big', [70, 34, 5])}${slab(ord(me.pos).slice(-2))}</div>` : ''}<button class="cta nx">${slab(o.nextLabel || 'Continue', 'fit')}</button></div>`, {
      back: null, focus: '.nx', init: s => {
        this.btn(s.querySelector('.nx'), () => { this.locked = true; this.h.onResultsNext?.(); setTimeout(() => { this.locked = false; }, 600); });
        const t0 = performance.now() + 500, els = [...s.querySelectorAll('.tt')], step = () => { if (!s.isConnected) return; const k = clamp((performance.now() - t0) / 700, 0, 1); els.forEach(e => { e.textContent = Math.round(+e.dataset.t - e.dataset.g * (1 - k)); }); if (k < 1) requestAnimationFrame(step); }; if (els.length) step();
      }
    });
  }

  /* ---- race ---- */
  hudStart(o) { this.hudEnd(); this.$hud.className = 'hud n' + (o.views || 1); this.views = []; for (let i = 0; i < (o.views || 1); i++) { const v = new View(this, i, o); this.views.push(v); this.$hud.appendChild(v.el); } this.root.classList.toggle('two', o.views === 2); this.$tc.classList.remove('tcdone'); this.$tc.classList.toggle('noitem', o.mode === 'trial'); this.sync(); }
  hud(i, s) { this.views[i]?.update(s); }
  hudEnd() { this.views = []; this.$hud.replaceChildren(); this.endIntro(); this.touchItem(''); this.touchN(''); this.touchNerve(0); this.touchReady(false, false); this.sync(); }
  vs(view) { return view == null ? this.views : this.views[view] ? [this.views[view]] : []; }
  countdown(n) { this.endIntro(); for (const v of this.views) { const e = v.q('.v-count'); e.innerHTML = `<div class="cn ${n ? '' : 'go'}">${slab(n ? String(n) : 'Go', '', [70, 32, 5])}</div>`; clearTimeout(v.ct); v.ct = setTimeout(() => { e.innerHTML = ''; }, n ? 960 : 700); } }
  banner(title, sub, kind = 'good', view) { for (const v of this.vs(view)) { const e = v.q('.v-ban'); e.innerHTML = `<div class="ban ${kind}"><div>${slab(title, 'fit', kind === 'final' || kind === 'bad' ? CRACK : undefined)}${sub ? `<p>${esc(sub)}</p>` : ''}</div></div>`; clearTimeout(v.bt); v.bt = setTimeout(() => { e.innerHTML = ''; }, 1900); } }
  toast(text, view) { for (const v of this.vs(view)) { const h = v.q('.v-toast'), d = document.createElement('p'); d.textContent = text; h.appendChild(d); while (h.children.length > 3) h.firstChild.remove(); setTimeout(() => d.remove(), 1700); } }
  finish(view, pos) { for (const v of this.vs(view)) { v.el.classList.add('done'); const e = v.q('.v-fin'); e.innerHTML = `<div class="fin">${pos ? `<div class="fp">${slab(String(pos), 'big', [70, 34, 5])}${slab(ord(pos).slice(-2))}</div>` : ''}<div class="fl">${slab('Finished', 'fit')}</div></div>`; } if (this.views.length && this.views.every(v => v.el.classList.contains('done'))) { this.$tc.classList.add('tcdone'); this.resetTouch(); } }
  intro(o) {
    const e = this.$intro; e.hidden = false; const spec = typeof o.track === 'object' ? o.track : TRACKS.find(t => t.id === o.track || t.name === o.track), i = spec ? TRACKS.findIndex(t => t.id === (spec.spec || spec).id) : -1, name = spec ? (spec.spec || spec).name : o.track;
    e.innerHTML = `<div class="ic"><div class="is"><p class="im">${esc(o.mode ? by(MODES, o.mode).id === o.mode ? by(MODES, o.mode).name : o.mode : '')}</p>${slab(name || '', 'fit', CRACK)}<p class="iu">${esc(o.sub ?? (spec?.sub || ''))}</p>${o.line ? `<p class="il">${esc(o.line)}</p>` : ''}</div>${i >= 0 ? mapSvg(i, !!o.mirror || !!spec?.mirror) : ''}</div>`;
    this.root.classList.add('introing'); clearTimeout(this.it); this.it = setTimeout(() => this.endIntro(), 9000);
  }
  endIntro() { clearTimeout(this.it); this.root.classList.remove('introing'); const e = this.$intro; if (!e.hidden) { e.hidden = true; e.innerHTML = ''; } }
  async wipe(cb) {
    const w = this.$wipe, tips = ['Cracked edges fall first. Stay inside after lap one.', 'Let go of a drift late, not early.', 'A full Nerve crack is worth more than any item.', 'Throw a shard backwards when a Stalker is close.', 'Tuck in behind a rival to catch their slipstream.', 'Trick off every ramp. Landing boosts you.'];
    w.querySelector('p').textContent = tips[Math.floor(Math.random() * tips.length)]; w.hidden = false; w.className = 'wipe'; void w.offsetWidth; w.classList.add('shut'); await wait(250);
    try { await cb?.(); } finally { await new Promise(r => { let d = 0; const f = () => { if (!d) { d = 1; r(); } }; requestAnimationFrame(() => requestAnimationFrame(f)); setTimeout(f, 120); }); w.classList.add('open'); await wait(250); w.hidden = true; w.className = 'wipe'; }
  }

  /* ---- touch ---- */
  buildTouch() {
    const t = this.touch, tc = this.$tc, B = (c, g, l) => `<button tabindex="-1" class="tk ${c}" aria-label="${l}"><i></i>${g}<em class="tn">${{'Use item':'Item','Look back':'Behind',Pause:''}[l]??l}</em></button>`;
    tc.innerHTML = `<div class="tz"><div class="th0"><i></i><b></b></div></div>${B('t-drift', GL.drift, 'Drift')}${B('t-item', '<div class="ti-i"></div><u></u>', 'Use item')}${B('t-od', GL.od, 'Overdrive')}${B('t-brake', GL.brake, 'Brake')}${B('t-accel', GL.accel, 'Accelerate')}${B('t-look', GL.look, 'Look back')}${B('t-pause', GL.pause, 'Pause')}`;
    const q = s => tc.querySelector(s), z = q('.tz'), st = q('.th0'), kn = q('.th0 b'); this.tcq = q; let id = null, ox = 0;
    tc.addEventListener('contextmenu', e => e.preventDefault());
    const steer = x => { const R = 58; let d = x - ox; if (Math.abs(d) > R) { ox = x - Math.sign(d) * R; d = Math.sign(d) * R; st.style.left = ox - z.getBoundingClientRect().left + 'px'; } const a = Math.abs(d) < 4 ? 0 : (Math.abs(d) - 4) / (R - 4); t.steer = Math.sign(d) * a; kn.style.transform = `translateX(${d.toFixed(0)}px)`; };
    const rest = () => { id = null; t.steer = 0; st.classList.remove('live'); st.style.left = st.style.top = ''; kn.style.transform = ''; };
    z.addEventListener('pointerdown', e => { if (id !== null) return; e.preventDefault(); id = e.pointerId; try { z.setPointerCapture(id); } catch { } const r = z.getBoundingClientRect(); ox = e.clientX; st.style.left = e.clientX - r.left + 'px'; st.style.top = e.clientY - r.top + 'px'; st.classList.add('live'); steer(ox); });
    z.addEventListener('pointermove', e => { if (e.pointerId === id) steer(e.clientX); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) z.addEventListener(n, e => { if (e.pointerId === id) rest(); });
    const offs = [rest];
    const hold = (sel, key) => { const b = q(sel), ids = new Set(), up = e => { ids.delete(e.pointerId); if (!ids.size) { t[key] = false; b.classList.remove('dn'); } }; b.addEventListener('pointerdown', e => { e.preventDefault(); ids.add(e.pointerId); try { b.setPointerCapture(e.pointerId); } catch { } t[key] = true; b.classList.add('dn'); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, up); offs.push(() => { ids.clear(); t[key] = false; b.classList.remove('dn'); }); };
    hold('.t-drift', 'drift'); hold('.t-brake', 'brake'); hold('.t-look', 'look'); hold('.t-accel', 'accelBtn'); hold('.t-od', 'overdrive');
    Object.defineProperty(t, 'accel', { enumerable: true, get: () => !!t.accelBtn || (this.settings.autoAccel && !this.$tc.hidden && !t.brake), set() { } }); Object.defineProperty(t, 'accelBtn', { enumerable: false, writable: true, value: false });
    // item: tap (on release) throws ahead, a downward flick throws behind; held true for 130 ms and at least three frames, so a slow frame cannot miss it
    const it = q('.t-item'); let iy = null, ii = null, tm; const fire = bk => { t.item = true; t.itemBack = bk; it.classList.add('dn'); it.classList.toggle('bkw', bk); const n = tm = (tm || 0) + 1, end = performance.now() + 130; let f = 0; const step = () => { if (n !== tm) return; if (++f > 3 && performance.now() > end) { t.item = t.itemBack = false; it.classList.remove('dn', 'bkw'); } else requestAnimationFrame(step); }; requestAnimationFrame(step); };
    it.addEventListener('pointerdown', e => { if (ii !== null) return; e.preventDefault(); ii = e.pointerId; iy = e.clientY; try { it.setPointerCapture(ii); } catch { } it.classList.add('dn'); });
    it.addEventListener('pointermove', e => { if (e.pointerId === ii && iy !== null && e.clientY - iy > 26) { iy = null; fire(true); } });
    it.addEventListener('pointerup', e => { if (e.pointerId !== ii) return; if (iy !== null) fire(false); ii = iy = null; }); it.addEventListener('pointercancel', () => { ii = iy = null; it.classList.remove('dn'); }); offs.push(() => { ii = iy = null; tm = (tm || 0) + 1; t.item = t.itemBack = false; it.classList.remove('dn', 'bkw'); });
    const pb = q('.t-pause'); pb.addEventListener('pointerdown', e => e.preventDefault()); pb.addEventListener('click', () => { t.pause = true; if (this.h.onPause) this.h.onPause(); else for (const k of ['keydown', 'keyup']) window.dispatchEvent(new KeyboardEvent(k, { key: 'Escape', code: 'Escape', bubbles: true })); });
    this.offs = offs; this.layoutTouch();
  }
  resetTouch() { this.offs?.forEach(f => f()); }
  layoutTouch() { this.$tc.classList.toggle('manual', !this.settings.autoAccel); }
  touchVisible(b) { this.tv = !!b;  this.sync(); }
  touchItem(h, spin) { const e = this.tcq?.('.ti-i'); if (e) { e.innerHTML = h || ''; e.parentNode.classList.toggle('emp', !h); } }
  touchN(n) { const e = this.tcq?.('.t-item u'); if (e) e.textContent = n; }
  touchNerve(v) { this.tcq?.('.t-od i').style.setProperty('--f', v); }
  touchReady(f, o) { const e = this.tcq?.('.t-od'); if (e) { e.classList.toggle('rdy', f); e.classList.toggle('act', o); } }
}
export default UI;
