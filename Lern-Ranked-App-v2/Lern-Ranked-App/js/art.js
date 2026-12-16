/* Lern-Ranked – alles Gezeichnete: Symbole, Medaillen, Abzeichen, Lernwald */
import { TIERS, APEX, CATS, LEVELS, STAGES, stageOf, labelOf, fmtB, blocksWord, parts, addDays, dowMon, keyOf, MON_S, rangeOf } from "./core.js";

/* ---------- Helfer ---------- */
export function rgbOf(hex) { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
export function shade(hex, p) { const t = p < 0 ? 0 : 255, a = Math.abs(p); return "rgb(" + rgbOf(hex).map(v => Math.round(v + (t - v) * a)).join(",") + ")"; }
export function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
export function rng(seed) { let a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const F = n => (Math.round(n * 10) / 10).toString();
export function sparkle(x, y, r, fill, op) { return `<path d="M${F(x)},${F(y - r)} Q${F(x)},${F(y)} ${F(x + r)},${F(y)} Q${F(x)},${F(y)} ${F(x)},${F(y + r)} Q${F(x)},${F(y)} ${F(x - r)},${F(y)} Q${F(x)},${F(y)} ${F(x)},${F(y - r)} Z" fill="${fill}" opacity="${op == null ? 1 : op}"/>`; }
function ring(n, r, rotDeg, cx = 80, cy = 80) { const p = []; for (let k = 0; k < n; k++) { const a = (rotDeg + k * 360 / n) * Math.PI / 180; p.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return p; }
function star(n, ro, ri, rotDeg, cx = 80, cy = 80) { const p = []; for (let k = 0; k < n * 2; k++) { const a = (rotDeg + k * 180 / n) * Math.PI / 180, r = k % 2 ? ri : ro; p.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return p; }
function rounded(pts, rad) {
  const n = pts.length; let d = "";
  for (let k = 0; k < n; k++) {
    const p0 = pts[(k - 1 + n) % n], p1 = pts[k], p2 = pts[(k + 1) % n];
    const l1 = Math.hypot(p0[0] - p1[0], p0[1] - p1[1]), l2 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const r = Math.min(rad, l1 / 2, l2 / 2);
    const a = [p1[0] + (p0[0] - p1[0]) / l1 * r, p1[1] + (p0[1] - p1[1]) / l1 * r];
    const b = [p1[0] + (p2[0] - p1[0]) / l2 * r, p1[1] + (p2[1] - p1[1]) / l2 * r];
    d += (k ? "L" : "M") + F(a[0]) + "," + F(a[1]) + "Q" + F(p1[0]) + "," + F(p1[1]) + " " + F(b[0]) + "," + F(b[1]);
  }
  return d + "Z";
}
const circleD = (R, c = 80) => `M${c - R},${c}a${R},${R} 0 1,0 ${2 * R},0a${R},${R} 0 1,0 ${-2 * R},0Z`;
export const reduced = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- Symbole (24er-Raster, Strich wie SF Symbols) ---------- */
const CLOUD = '<path d="M7 18.5h10a4 4 0 0 0 .6-8A5.5 5.5 0 0 0 7 9.3a4.6 4.6 0 0 0 0 9.2z"/>';
export const ICON = {
  today: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.5 1.5M17.2 17.2l1.5 1.5M5.3 18.7l1.5-1.5M17.2 6.8l1.5-1.5"/>',
  tree: '<path d="M12 21v-5.5"/><path d="M12 3c3.6 0 6 2.6 6 5.6 0 1.2-.4 2.3-1.1 3.1A3.8 3.8 0 0 1 14 17.5H10a3.8 3.8 0 0 1-2.9-6.3A4.7 4.7 0 0 1 6 8.6C6 5.6 8.4 3 12 3z"/>',
  trees: '<path d="M8 21v-4.2M16.5 21v-5"/><path d="M8 7.2c2.2 0 3.7 1.7 3.7 3.6 0 2-1.5 3.8-3.7 3.8s-3.7-1.8-3.7-3.8c0-1.9 1.5-3.6 3.7-3.6z"/><path d="M16.5 3l3.8 6.4h-1.9l2.4 4.6h-8.6l2.4-4.6h-1.9z"/>',
  trophy: '<path d="M8 4h8v5.5a4 4 0 0 1-8 0V4z"/><path d="M8 6.5H5.5a2.8 2.8 0 0 0 2.8 3.6M16 6.5h2.5a2.8 2.8 0 0 1-2.8 3.6M12 13.5v3.5M8.5 20h7M10 17h4"/>',
  chart: '<path d="M4 20h16"/><rect x="5.5" y="11" width="3" height="6" rx="1"/><rect x="10.5" y="5.5" width="3" height="11.5" rx="1"/><rect x="15.5" y="13" width="3" height="4" rx="1"/>',
  flame: '<path d="M12 21.2c3.9 0 6.5-2.6 6.5-6.3 0-3.3-2.2-5.4-3.6-7.6-.4 1.7-1.3 2.8-2.4 3.3.3-2.8-.8-5.6-3.2-7.4.1 3.2-1.6 5.2-3 7.2-1.1 1.6-1.8 3-1.8 4.5 0 3.7 3.1 6.3 7.5 6.3z"/><path d="M12 21.2c-1.8 0-3-1.2-3-2.9 0-1.6 1.3-2.6 2-4 .7 1 1.4 1.3 2.1 1.1.1.8.9 1.4.9 2.9 0 1.7-.9 2.9-2 2.9z"/>',
  sprout: '<path d="M12 20v-8.2"/><path d="M12 11.8c0-3.5-2.5-6-6.5-6 0 3.6 2.6 6 6.5 6zM12 13.6c0-3.3 2.4-5.8 6.5-5.8 0 3.5-2.6 5.8-6.5 5.8z"/><path d="M7.5 20h9"/>',
  bolt: '<path d="M13 2.5L5 13.5h6l-1 8 8-11h-6z"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.4"/>',
  medal: '<circle cx="12" cy="14.6" r="5.6"/><path d="M8.6 10.4L6 3.5h4l2 4.6 2-4.6h4l-2.6 6.9"/><path d="M12 12.4l.8 1.6 1.7.2-1.2 1.2.3 1.7-1.6-.8-1.6.8.3-1.7-1.2-1.2 1.7-.2z"/>',
  crown: '<path d="M4.2 17.5L3 7.5l5 4 4-6.5 4 6.5 5-4-1.2 10z"/><path d="M4.5 20.5h15"/>',
  stack: '<path d="M12 4l8 4-8 4-8-4 8-4z"/><path d="M4 12l8 4 8-4M4 16l8 4 8-4"/>',
  weekend: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 9.8h17M8 3v4M16 3v4"/><path d="M7.6 15h.01M12 15h.01M16.4 15h.01" stroke-width="3"/>',
  comeback: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  laurel: '<path d="M12 20.5c-4.5-1-7-4.6-7-9.5M12 20.5c4.5-1 7-4.6 7-9.5"/><path d="M5.4 13.6c-1.6-.3-2.6-1.4-2.8-3 1.6.1 2.7.9 3.1 2.2M6.8 17.2c-1.5.3-2.8-.3-3.5-1.6 1.5-.4 2.8 0 3.6 1M5 9.8c-1.3-.8-1.8-2.2-1.4-3.6 1.4.6 2.1 1.8 2 3.2M18.6 13.6c1.6-.3 2.6-1.4 2.8-3-1.6.1-2.7.9-3.1 2.2M17.2 17.2c1.5.3 2.8-.3 3.5-1.6-1.5-.4-2.8 0-3.6 1M19 9.8c1.3-.8 1.8-2.2 1.4-3.6-1.4.6-2.1 1.8-2 3.2"/><path d="M12 6.3l1.1 2.2 2.4.4-1.7 1.7.4 2.4-2.2-1.1-2.2 1.1.4-2.4-1.7-1.7 2.4-.4z"/>',
  lock: '<rect x="5.5" y="11" width="13" height="9" rx="2.5"/><path d="M8.5 11V8.2a3.5 3.5 0 0 1 7 0V11"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  cloudOk: CLOUD + '<path d="M9.5 14.2l2 2 3.6-3.6"/>',
  cloudUp: CLOUD + '<path d="M12 16.6v-5M9.8 13.6l2.2-2.2 2.2 2.2"/>',
  cloudOff: CLOUD + '<path d="M3.5 3.5l17 17"/>',
  device: '<rect x="6" y="3" width="12" height="18" rx="2.5"/><path d="M10.5 18h3"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  up: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  down: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  x: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  pencil: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  download: '<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19.5h14"/>',
  logout: '<path d="M15 4h3.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H15"/><path d="M10 16.5L5.5 12 10 7.5M5.5 12H15"/>',
  trash: '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/>',
  flower: '<circle cx="12" cy="9" r="2.3"/><path d="M12 6.7c0-2.6 3.2-3.1 3.6-.6M14.2 8.4c2.4-.9 3.9 1.9 1.7 3.1M13.3 11.1c1.3 2.2-1.3 4.2-2.6 2.1M10.7 11.1c-1.3 2.2-4 .2-2.6-2.1M9.8 8.4C7.4 7.5 8 4.3 10.5 5"/><path d="M12 13.5V20M12 17.5c1.6-1.8 3.4-2 4.6-1.6"/>',
  star: '<path d="M12 3.5c.7 4.4 2.3 6 6.7 6.7-4.4.7-6 2.3-6.7 6.7-.7-4.4-2.3-6-6.7-6.7 4.4-.7 6-2.3 6.7-6.7z"/><path d="M18.5 15.5v4M16.5 17.5h4"/>',
  moon: '<path d="M19 14.6A7.6 7.6 0 0 1 9.4 5a7.6 7.6 0 1 0 9.6 9.6z"/>',
  firefly: '<circle cx="12" cy="12" r="2.6"/><path d="M12 4.5v2M12 17.5v2M4.5 12h2M17.5 12h2M6.7 6.7l1.4 1.4M15.9 15.9l1.4 1.4M6.7 17.3l1.4-1.4M15.9 8.1l1.4-1.4"/>',
  aurora: '<path d="M3 14c3-6 6 2 9-4s6 2 9-4"/><path d="M3 19c3-4 6 1 9-3s6 1 9-3"/>',
  comet: '<path d="M20 4L10 14M15.5 4.5L8.5 11.5M19.5 8.5l-7 7"/><circle cx="7.5" cy="16.5" r="3"/>',
  snow: '<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9"/><path d="M9.6 4.6L12 7l2.4-2.4M9.6 19.4L12 17l2.4 2.4"/>',
  leaf: '<path d="M5 19c0-8 5-13.5 14.5-14.5C19 13 13.5 19 5 19z"/><path d="M5 19l7.5-7.5"/>',
  sun: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.5 1.5M17.2 17.2l1.5 1.5M5.3 18.7l1.5-1.5M17.2 6.8l1.5-1.5"/>',
  blossom: '<circle cx="12" cy="12" r="2"/><path d="M12 10c-2.5-2.2-1.7-6 0-6.5 1.7.5 2.5 4.3 0 6.5zM13.9 11.4c.7-3.3 4.4-4.3 5.5-2.9-.3 1.8-3.6 3.6-5.5 2.9zM13.2 13.7c3.3 1 3.5 4.9 2 5.7-1.6-.6-2.8-4.2-2-5.7zM10.8 13.7c.8 1.5-.4 5.1-2 5.7-1.5-.8-1.3-4.7 2-5.7zM10.1 11.4c-1.9.7-5.2-1.1-5.5-2.9 1.1-1.4 4.8-.4 5.5 2.9z"/>',
  flag: '<path d="M5.5 21V3.5"/><path d="M5.5 4h11.5l-2.4 4.2 2.4 4.3H5.5"/>',
  mountain: '<path d="M2.5 19.5l7-12 4.2 7 2.6-4.3 5.2 9.3z"/><path d="M7.6 10.8l1.9 1.6 1.8-1.6"/>',
  month: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 9.8h17M8 3v4M16 3v4M7.5 14h9M7.5 17.2h5.5"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.8h.01"/>',
  share: '<path d="M12 3.5v11M8 7.5l4-4 4 4"/><path d="M8.5 11H7a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2h-1.5"/>'
};
export const icon = (n, cls = "") => `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n] || ""}</svg>`;

/* ---------- Medaille ---------- */
const SHAPES = [
  () => circleD(56),
  () => rounded(star(30, 58.5, 55.5, -90), .8),
  () => rounded(ring(6, 61, -90), 12),
  () => rounded(ring(8, 60, -67.5), 9),
  () => rounded(star(12, 63, 54, -90), 4),
  () => rounded(star(16, 64, 56, -90), 3),
  () => rounded(star(8, 69, 51, -90), 6),
  () => rounded(star(10, 66, 54, -90), 7),
  () => rounded(star(20, 66, 56.5, -90), 2.5),
  () => rounded(star(24, 67, 57.5, -90), 2)
];
const ROUNDF = "ui-rounded, -apple-system, BlinkMacSystemFont, Inter, Segoe UI, sans-serif";
const metalStops = L => `<stop offset="0" stop-color="${L(.84)}"/><stop offset=".28" stop-color="${L(.16)}"/><stop offset=".55" stop-color="${L(-.52)}"/><stop offset=".78" stop-color="${L(.06)}"/><stop offset="1" stop-color="${L(.72)}"/>`;

function guilloche(L, cx, cy, rMax) {
  let s = "";
  for (let r = 7; r < rMax; r += 2.6) s += `<circle cx="${cx}" cy="${cy}" r="${F(r)}"/>`;
  let p = "";
  for (let k = 0; k < 12; k++) p += `<ellipse cx="${cx}" cy="${cy}" rx="${F(rMax * .86)}" ry="${F(rMax * .34)}" transform="rotate(${k * 15} ${cx} ${cy})"/>`;
  return `<g fill="none" stroke="${L(.55)}" stroke-width=".45" opacity=".13">${s}</g><g fill="none" stroke="${L(.7)}" stroke-width=".5" opacity=".1">${p}</g>`;
}
function sheenAnim(P, clipD, dur = 6.5) {
  if (reduced()) return "";
  return `<clipPath id="${P}s"><path d="${clipD}"/></clipPath><linearGradient id="${P}sg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <g clip-path="url(#${P}s)" style="mix-blend-mode:overlay"><g><rect x="-30" y="-40" width="34" height="240" fill="url(#${P}sg)" transform="rotate(24 0 80)"/><animateTransform attributeName="transform" type="translate" values="-60 0;220 0;220 0" keyTimes="0;.32;1" dur="${dur}s" repeatCount="indefinite"/></g></g>`;
}

export function medal(r, uid, o = {}) {
  const glyph = o.glyph !== false, i = r.i, c = r.tier.c, P = "md" + uid, L = p => shade(c, p);
  let s = `<defs>
    <linearGradient id="${P}a" x1="0" y1="0" x2="1" y2="1">${metalStops(L)}</linearGradient>
    <linearGradient id="${P}b" x1="1" y1="1" x2="0" y2="0">${metalStops(L)}</linearGradient>
    <radialGradient id="${P}f" cx=".36" cy=".28" r=".92"><stop offset="0" stop-color="${L(-.04)}"/><stop offset=".55" stop-color="${L(-.52)}"/><stop offset="1" stop-color="${L(-.86)}"/></radialGradient>
    <linearGradient id="${P}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="${L(.4)}"/></linearGradient>
    <radialGradient id="${P}h"><stop offset="0" stop-color="${c}" stop-opacity="${F(.18 + i * .045)}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>
    <clipPath id="${P}c"><circle cx="80" cy="80" r="40.5"/></clipPath>
  </defs>`;
  if (o.halo !== false) s += `<circle cx="80" cy="80" r="80" fill="url(#${P}h)"/>`;
  if (i >= 6) {
    let rays = "";
    for (let k = 0; k < 32; k++) { const a = k * Math.PI / 16 - Math.PI / 2, r1 = k % 2 ? 71 : 79; rays += `M${F(80 + 58 * Math.cos(a))},${F(80 + 58 * Math.sin(a))}L${F(80 + r1 * Math.cos(a))},${F(80 + r1 * Math.sin(a))}`; }
    s += `<path d="${rays}" stroke="${L(.55)}" stroke-width="1.3" stroke-linecap="round" opacity=".38"/>`;
  }
  if (i >= 7) {
    const cnt = 6 + (i - 7);
    let side = `<path d="M${F(80 + 72 * Math.cos(1.95))},${F(80 + 72 * Math.sin(1.95))} A72,72 0 0 1 ${F(80 + 72 * Math.cos(3.75))},${F(80 + 72 * Math.sin(3.75))}" fill="none" stroke="${L(-.35)}" stroke-width="1.8" stroke-linecap="round"/>`;
    for (let j = 0; j < cnt; j++) {
      const a = 1.95 + (3.75 - 1.95) * j / (cnt - 1), x = 80 + 72 * Math.cos(a), y = 80 + 72 * Math.sin(a), deg = a * 180 / Math.PI + 62;
      side += `<ellipse cx="${F(x)}" cy="${F(y)}" rx="9" ry="3.6" transform="rotate(${F(deg)} ${F(x)} ${F(y)}) translate(-4 0)" fill="url(#${P}a)" stroke="${L(-.65)}" stroke-width=".6"/>`;
    }
    s += side + `<g transform="translate(160 0) scale(-1 1)">${side}</g>`;
  }
  const d = SHAPES[i]();
  s += `<path d="${d}" fill="url(#${P}a)" stroke="${L(-.74)}" stroke-width="1"/>`;
  s += `<path d="${d}" transform="translate(80 80) scale(.9) translate(-80 -80)" fill="url(#${P}b)"/>`;
  s += `<circle cx="80" cy="80" r="45.5" fill="url(#${P}a)" stroke="${L(-.72)}" stroke-width=".8"/>`;
  s += `<circle cx="80" cy="80" r="40.5" fill="url(#${P}f)"/>`;
  s += `<g clip-path="url(#${P}c)">${guilloche(L, 80, 80, 41)}</g>`;
  s += `<circle cx="80" cy="80" r="36.5" fill="none" stroke="${L(.4)}" stroke-width=".8" opacity=".38"/>`;
  if (glyph) {
    let g = o.glyphSvg || "";
    if (!g) {
      if (i < APEX && r.div) g = `<text x="80" y="92" text-anchor="middle" font-family="${ROUNDF}" font-weight="800" font-size="${r.div.length > 2 ? 30 : 34}" letter-spacing="-.5">${r.div}</text>`;
      else if (i === APEX) g = `<path d="${rounded(star(5, 21, 9, -90, 80, 81), 1.6)}"/>`;
      else if (i === APEX + 1) g = `<path d="${rounded(star(5, 17, 7.4, -90, 80, 76), 1.4)}"/><path d="${rounded(star(5, 7.5, 3.3, -90, 63, 95), .8)}"/><path d="${rounded(star(5, 7.5, 3.3, -90, 97, 95), .8)}"/>`;
      else if (i > APEX + 1) g = `<path d="M59,92 L55,66 L67.5,77 L80,59 L92.5,77 L105,66 L101,92 Z" stroke-linejoin="round"/><rect x="58" y="93.5" width="44" height="6.5" rx="2.5"/>`;
    }
    if (g) s += `<g transform="translate(0 1.8)" fill="${L(-.9)}" opacity=".55">${g}</g><g fill="url(#${P}g)">${g}</g>`;
    if (i > APEX + 1 && !o.glyphSvg) s += [[55, 66], [80, 59], [105, 66]].map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="2.6" fill="#fff"/>`).join("");
  }
  s += `<g clip-path="url(#${P}c)"><ellipse cx="64" cy="56" rx="38" ry="20" transform="rotate(-28 64 56)" fill="#fff" opacity=".11"/></g>`;
  s += `<path d="M39.6,65.3 A43,43 0 0 1 91.1,38.5" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".45"/>`;
  if (o.sheen) s += sheenAnim(P, d);
  if (i >= APEX + 1) s += sparkle(130, 28, 7, "#fff", .95) + sparkle(28, 126, 5, "#fff", .8) + sparkle(138, 116, 4, "#fff", .7);
  return `<svg viewBox="0 0 160 160" role="img" aria-label="${r.name}">${s}</svg>`;
}

/* ---------- Erfolgs-Abzeichen ---------- */
export const LEVEL_COL = ["#c8814f", "#c9d3dd", "#ecb23c", "#7fe3d6"];
export function badgeColor(a) { return a.cat === "rang" ? TIERS[a.tier].c : CATS[a.cat].c; }
export function badge(a, uid, unlocked, o = {}) {
  const lv = Math.max(1, Math.min(4, a.lv || 1));
  const rim = unlocked ? LEVEL_COL[lv - 1] : "#5d5d64", col = unlocked ? badgeColor(a) : "#4a4a50", P = "bd" + uid;
  const L = p => shade(rim, p), M = p => shade(col, p);
  const outer = rounded(ring(6, 54, -90, 60, 60), 11), face = rounded(ring(6, 41, -90, 60, 60), 8);
  let s = `<defs>
    <linearGradient id="${P}a" x1="0" y1="0" x2="1" y2="1">${metalStops(L)}</linearGradient>
    <linearGradient id="${P}b" x1="1" y1="1" x2="0" y2="0">${metalStops(L)}</linearGradient>
    <radialGradient id="${P}f" cx=".36" cy=".26" r=".95"><stop offset="0" stop-color="${M(unlocked ? .05 : -.1)}"/><stop offset=".6" stop-color="${M(-.42)}"/><stop offset="1" stop-color="${M(-.8)}"/></radialGradient>
    <radialGradient id="${P}h"><stop offset="0" stop-color="${col}" stop-opacity=".45"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient>
    <clipPath id="${P}c"><path d="${face}"/></clipPath>
  </defs>`;
  if (unlocked) s += `<circle cx="60" cy="60" r="60" fill="url(#${P}h)"/>`;
  if (unlocked && lv >= 3) s += `<path d="${rounded(star(6, 62, 50, -60, 60, 60), 3)}" fill="url(#${P}a)" opacity=".55"/>`;
  s += `<path d="${outer}" fill="url(#${P}a)" stroke="${L(-.78)}" stroke-width="1"/>`;
  s += `<path d="${outer}" transform="translate(60 60) scale(.88) translate(-60 -60)" fill="url(#${P}b)"/>`;
  s += `<path d="${face}" fill="url(#${P}f)" stroke="${L(-.7)}" stroke-width=".8"/>`;
  s += `<g clip-path="url(#${P}c)">${guilloche(M, 60, 60, 42)}<ellipse cx="46" cy="38" rx="34" ry="16" transform="rotate(-28 46 38)" fill="#fff" opacity=".12"/></g>`;
  const ic = ICON[a.icon] || "";
  s += `<g transform="translate(60 61.5) scale(1.58) translate(-12 -12)" fill="none" stroke="${M(-.9)}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" opacity=".6">${ic}</g>`;
  s += `<g transform="translate(60 60) scale(1.58) translate(-12 -12)" fill="none" stroke="${unlocked ? "#fff" : "#9a9aa0"}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${ic}</g>`;
  if (unlocked) for (let k = 0; k < lv; k++) { const x = 60 + (k - (lv - 1) / 2) * 9; s += `<circle cx="${x}" cy="108" r="2.6" fill="url(#${P}a)" stroke="${L(-.8)}" stroke-width=".6"/>`; }
  s += `<path d="M18.5,40 A48,48 0 0 1 46,12.6" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity="${unlocked ? .55 : .18}"/>`;
  if (!unlocked) s += `<circle cx="92" cy="92" r="13" fill="#2c2c2e" stroke="#000" stroke-width="2"/><g transform="translate(92 92) scale(.72) translate(-12 -12)" fill="none" stroke="#c7c7cc" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${ICON.lock}</g>`;
  if (unlocked && o.sheen) s += sheenAnim(P, outer, 5.5);
  return `<svg viewBox="0 0 120 120" role="img" aria-label="${a.name}">${s}</svg>`;
}

/* ---------- Jahreszeiten ---------- */
export const SEASONS = {
  spring: { n: "Frühling", icon: "blossom",
    round: [["#c9f39a", "#5fb357", "#205a36"], ["#e3f6a0", "#8cc04a", "#3a6623"], ["#b0f0d8", "#3fb08f", "#155446"]],
    pine: [["#7ed9a4", "#24784f", "#0d3626"], ["#8ce0cc", "#247368", "#0c3533"]], pop: ["#e6f59a", "#86b545", "#33561e"],
    ground: ["#285a40", "#1b4330", "#0b2017"], ridge: ["#16284c", "#173749"], line: "#11292b", haze: "#2c4a6a", shadow: "#000",
    bloom: s => (s >>> 3) % 2 === 0, flowers: 1.5, fall: "petal", fallCol: ["#ffd3e4", "#ffe9f1", "#f7b3cf"] },
  summer: { n: "Sommer", icon: "sun",
    round: [["#a8e889", "#3f9f52", "#174f30"], ["#d2ec7a", "#6aa83c", "#2c5a22"], ["#97e6cd", "#2e9f84", "#124c40"]],
    pine: [["#7ad6a0", "#23744f", "#0d3626"], ["#86dcc9", "#237068", "#0c3533"]], pop: ["#e0f08a", "#7cab3c", "#31521d"],
    ground: ["#1e4a39", "#153626", "#0a1d15"], ridge: ["#14244a", "#163347"], line: "#0f2729", haze: "#2c4a6a", shadow: "#000",
    bloom: s => (s >>> 3) % 3 === 0, flowers: 1, fall: null },
  autumn: { n: "Herbst", icon: "leaf",
    round: [["#ffd889", "#e8892f", "#7a3214"], ["#ffb878", "#d4582e", "#6a2014"], ["#f6e486", "#c99f2f", "#5e4a17"]],
    pine: [["#79cf9c", "#22704c", "#0d3424"], ["#84d6c4", "#226c63", "#0c3331"]], pop: ["#ffe88e", "#d4a53a", "#614615"],
    ground: ["#3a4a2c", "#2a3920", "#131c0f"], ridge: ["#1a2446", "#22303f"], line: "#1c2620", haze: "#3a4a64", shadow: "#000",
    bloom: () => false, flowers: .4, fall: "leaf", fallCol: ["#f0a040", "#d9622b", "#f2cf5b", "#b8461f"] },
  winter: { n: "Winter", icon: "snow",
    round: [["#a9d8c2", "#3f816b", "#163b33"], ["#bcdac8", "#5b8c6e", "#223e2e"], ["#acd2da", "#3f7b88", "#16373f"]],
    pine: [["#6fbf9b", "#1f5a47", "#0b2b22"], ["#7cc4b8", "#215855", "#0b2a2a"]], pop: ["#9ccfaa", "#3d7556", "#173424"],
    ground: ["#6f88b0", "#495f86", "#232f4b"], ridge: ["#22355c", "#2f4a74"], line: "#1b2a46", haze: "#6a82aa", shadow: "#0b1430",
    bloom: () => false, flowers: 0, fall: "snow", snow: true }
};
export function seasonOfMonth(m) { return m === 12 || m <= 2 ? "winter" : m <= 5 ? "spring" : m <= 8 ? "summer" : "autumn"; }

/* ---------- Baum-Sprites (einmal pro Jahreszeit) ---------- */
const RC = [[0, -66, 25], [-18, -55, 17.5], [18, -57, 18], [-9, -82, 17], [10, -81, 16], [0, -50, 17]];
const TRUNK = ["#9a7254", "#5e4130", "#38261a"];
export function spriteDefs(seasonKey) {
  const S = SEASONS[seasonKey];
  const lg = (id, c, x1, y1, x2, y2) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${c[0]}"/><stop offset=".5" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></linearGradient>`;
  let d = lg("gT", TRUNK, 5, 0, -5, 0) + lg("gRb", ["#ffe6ef", "#f39cc2", "#a8487a"], 34, -100, -30, -34) + lg("gL", S.pop, 18, -100, -18, -12);
  S.round.forEach((p, k) => { d += lg("gR" + k, p, 34, -100, -30, -34); });
  S.pine.forEach((p, k) => { d += lg("gP" + k, p, 28, -98, -26, -8); });
  d += `<linearGradient id="gSnow" gradientUnits="userSpaceOnUse" x1="22" y1="-104" x2="-20" y2="-58"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#b9c9e8"/></linearGradient>`;
  d += `<radialGradient id="gGlow"><stop offset="0" stop-color="#ffe7a3" stop-opacity=".4"/><stop offset="1" stop-color="#ffe7a3" stop-opacity="0"/></radialGradient>`;
  const trunk = `<path d="M-4.6,0 C-4,-16 -3.4,-32 -2.8,-50 L2.8,-50 C3.4,-32 4,-16 4.6,0Z" fill="url(#gT)"/><path d="M0,-37 L-10,-50 M0,-33 L11,-47" stroke="#5e4130" stroke-width="2.6" stroke-linecap="round"/>`;
  const roundTree = (gid, pal) => `${trunk}<g fill="url(#${gid})">${RC.map(c => `<circle cx="${c[0]}" cy="${c[1]}" r="${c[2]}"/>`).join("")}</g>`
    + `<g fill="${pal[2]}" opacity=".35"><circle cx="-22" cy="-48" r="7"/><circle cx="-5" cy="-43" r="5"/></g>`
    + `<g fill="${pal[0]}" opacity=".55"><circle cx="13" cy="-86" r="5.5"/><circle cx="25" cy="-62" r="4.5"/><circle cx="5" cy="-72" r="3"/><circle cx="-6" cy="-91" r="3"/></g>`;
  S.round.forEach((p, k) => { d += `<g id="tR${k}">${roundTree("gR" + k, p)}</g>`; });
  const bl = rng(4242); let petals = "";
  for (let j = 0; j < 16; j++) { const a = bl() * 6.283, rr = bl() * 26; petals += `<circle cx="${F(rr * Math.cos(a))}" cy="${F(-66 + rr * Math.sin(a) * .9)}" r="${F(1.6 + bl() * 1.2)}" fill="${j % 3 ? "#fff" : "#ffd3e4"}"/>`; }
  d += `<g id="tRb">${roundTree("gRb", ["#ffe6ef", "#f39cc2", "#a8487a"])}${petals}</g>`;
  let fl = ""; for (let j = 0; j < 10; j++) { const a = bl() * 6.283, rr = bl() * 24; fl += `<circle cx="${F(rr * Math.cos(a))}" cy="${F(-66 + rr * Math.sin(a) * .9)}" r="2" fill="${seasonKey === "winter" ? "#ffd978" : ["#fff3b0", "#ffd6e5", "#fff"][j % 3]}"/>`; }
  d += `<g id="tRx">${fl}</g>`;
  const pineTiers = [0, 1, 2, 3].map(j => ({ yb: -12 - j * 19, w: 30 - j * 6.6, th: 34 - j * 2 }));
  const pine = k => {
    const pal = S.pine[k];
    let s = `<path d="M-3,0 L-2.5,-17 L2.5,-17 L3,0Z" fill="url(#gT)"/>`;
    pineTiers.forEach(({ yb, w, th }) => {
      s += `<path d="M${F(-w)},${yb} Q0,${yb + 5} ${F(w)},${yb} L1.6,${F(yb - th + 2.5)} Q0,${yb - th} -1.6,${F(yb - th + 2.5)} Z" fill="url(#gP${k})"/>`;
      s += `<path d="M0,${yb + 2.5} Q${F(w * .5)},${yb + 2} ${F(w)},${yb} L1.6,${F(yb - th + 2.5)} Z" fill="${pal[0]}" opacity=".26"/>`;
    });
    return s;
  };
  d += `<g id="tP0">${pine(0)}</g><g id="tP1">${pine(1)}</g>`;
  d += `<g id="tPx">${[[-15, -16], [11, -20], [-7, -38], [12, -40], [-4, -58], [7, -63], [0, -80]].map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="2" fill="#ffd978"/>`).join("")}${sparkle(0, -101, 6, "#fff3c4")}</g>`;
  d += `<g id="tL"><path d="M-2.6,0 L-2.2,-16 L2.2,-16 L2.6,0Z" fill="url(#gT)"/><path d="M0,-100 C17,-80 19,-32 0,-12 C-19,-32 -17,-80 0,-100Z" fill="url(#gL)"/><path d="M2,-95 C14,-78 15,-35 2,-17 C9,-37 9,-76 2,-95Z" fill="${S.pop[0]}" opacity=".45"/></g>`;
  d += `<g id="tLx">${[[-6, -30], [5, -44], [-4, -58], [6, -70], [-2, -84], [8, -26]].map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="1.9" fill="#ffd978"/>`).join("")}</g>`;
  // Schneekappen
  const cap = (cx, cy, r) => `<path d="M${F(cx - r * .93)},${F(cy - r * .22)} A${r},${r} 0 0 1 ${F(cx + r * .93)},${F(cy - r * .22)} Q${F(cx + r * .45)},${F(cy - r * .02)} ${F(cx + r * .1)},${F(cy - r * .2)} Q${F(cx - r * .35)},${F(cy + .02 * r)} ${F(cx - r * .93)},${F(cy - r * .22)} Z"/>`;
  d += `<g id="tRs" fill="url(#gSnow)">${cap(-9, -82, 17)}${cap(10, -81, 16)}<ellipse cx="-30" cy="-61" rx="5" ry="2.4"/><ellipse cx="31" cy="-63" rx="5" ry="2.4"/></g>`;
  d += `<g id="tPs" fill="url(#gSnow)">${pineTiers.map(({ yb, w, th }) => { const f = .46, y = yb - th + th * f, hw = w * f; return `<path d="M0,${F(yb - th + 1)} L${F(hw)},${F(y)} Q${F(hw * .45)},${F(y - 3)} ${F(hw * .1)},${F(y + 1.6)} Q${F(-hw * .45)},${F(y - 2.6)} ${F(-hw)},${F(y)} Z"/>`; }).join("")}</g>`;
  d += `<g id="tLs" fill="url(#gSnow)"><path d="M0,-100 C8,-92 11,-82 10.5,-73 Q5,-77 1,-72 Q-5,-77 -10.5,-73 C-11,-82 -8,-92 0,-100Z"/></g>`;
  d += `<g id="tS"><ellipse cx="0" cy="0" rx="11" ry="3" fill="${S.snow ? "#dfe8f7" : "#3b2a1e"}"/><path d="M0,0 Q-1,-8 0,-15" stroke="#6fcf7a" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M0,-15 Q-11,-22 -14,-12 Q-6,-9 0,-15Z" fill="#55bd66"/><path d="M0,-15 Q10,-24 14,-14 Q6,-10 0,-15Z" fill="#9be29a"/></g>`;
  d += S.snow
    ? `<g id="tG"><ellipse cx="-1" cy=".6" rx="10" ry="2.6" fill="#0b1430" opacity=".28"/><path d="M-9,.4 Q-5,-2.6 0,-2.8 Q5,-2.6 9,.4 Z" fill="#dbe5f6"/><path d="M-9,.4 Q-5,-2.6 0,-2.8 L-1,.4 Z" fill="#aebfe0"/><path d="M-3,-2.2 Q1,-3 4.5,-2" fill="none" stroke="#fff" stroke-width=".8" stroke-linecap="round"/></g>`
    : `<g id="tG"><ellipse cx="0" cy=".5" rx="10" ry="3.6" fill="#000" opacity=".25"/><ellipse cx="0" cy="0" rx="9" ry="3.2" fill="#4a3426"/><ellipse cx="0" cy="-.4" rx="6.6" ry="2.1" fill="#2e2017"/><path d="M-6.6,-.4 Q0,-3.2 6.6,-.4" fill="none" stroke="#6b4b36" stroke-width=".9"/><circle cx="-7" cy=".6" r="1.1" fill="#8c8780"/><circle cx="6.8" cy="1" r=".8" fill="#a29d97"/></g>`;
  return d;
}

const ST_SCALE = [0, 0, .42, .62, .82, 1];
export function treeInner(st, seed, S, extra = "") {
  if (st === 0) return `<g transform="scale(1.5)" opacity=".6"><use href="#tG"/></g>`;
  if (st === 1) return `<g transform="scale(1.3)" class="tr${extra}"><use href="#tS"/></g>`;
  const sp = seed % 3, pk = seed >>> 5;
  const bloom = sp === 0 && st >= 4 && S.bloom(seed) && (st === 5 || S.n === "Frühling");
  const id = sp === 0 ? (bloom ? "tRb" : "tR" + (pk % 3)) : sp === 1 ? "tP" + (pk % 2) : "tL";
  const sw = sp === 0 ? 32 : sp === 1 ? 27 : 15;
  let s = `<g transform="scale(${ST_SCALE[st]})">`;
  if (st === 5) s += `<ellipse cx="0" cy="-58" rx="62" ry="56" fill="url(#gGlow)"/>`;
  s += `<ellipse cx="-7" cy="1" rx="${sw}" ry="5" fill="${S.shadow}" opacity=".36"/><g class="tr${extra}"><use href="#${id}"/>`;
  if (S.snow) s += `<use href="#${sp === 0 ? "tRs" : sp === 1 ? "tPs" : "tLs"}"/>`;
  const x = st === 5 ? (sp === 0 ? (id === "tRb" ? "" : "tRx") : sp === 1 ? "tPx" : "tLx") : "";
  if (x) s += `<use href="#${x}"/>`;
  return s + "</g></g>";
}

/* ---------- Lernwald ---------- */
function forestRows(mode, tk) {
  const rows = [];
  if (mode === "year") {
    const p = parts(tk);
    for (let i = 11; i >= 0; i--) {
      const d0 = new Date(p.y, p.m - 1 - i, 1), y = d0.getFullYear(), m = d0.getMonth(), n = new Date(y, m + 1, 0).getDate();
      const days = []; for (let d = 1; d <= n; d++) days.push(keyOf(new Date(y, m, d)));
      rows.push({ label: MON_S[m], days, cur: i === 0 });
    }
  } else {
    const mon = addDays(tk, -dowMon(tk)), n = mode === "strip" ? 1 : 6;
    for (let i = n - 1; i >= 0; i--) {
      const st = addDays(mon, -7 * i), days = []; for (let d = 0; d < 7; d++) days.push(addDays(st, d));
      rows.push({ label: i === 0 ? "Diese Woche" : rangeOf(st, addDays(st, 6)), days, cur: i === 0 });
    }
  }
  return rows;
}
function ridge(W, base, amp, seed, steps, bottom) {
  const r = rng(seed), p = [];
  for (let k = 0; k <= steps; k++) p.push([W * k / steps, base - amp * (.3 + .7 * r())]);
  let d = `M0,${F(bottom)} L0,${F(p[0][1])}`;
  for (let k = 0; k < steps; k++) {
    const p0 = p[Math.max(0, k - 1)], p1 = p[k], p2 = p[k + 1], p3 = p[Math.min(steps, k + 2)];
    d += ` C${F(p1[0] + (p2[0] - p0[0]) / 6)},${F(p1[1] + (p2[1] - p0[1]) / 6)} ${F(p2[0] - (p3[0] - p1[0]) / 6)},${F(p2[1] - (p3[1] - p1[1]) / 6)} ${F(p2[0])},${F(p2[1])}`;
  }
  return d + ` L${F(W)},${F(bottom)} Z`;
}

export function forestSVG(o) {
  const { W, H, mode, tk, entries, ri, tc, season, grow } = o;
  const S = SEASONS[season], year = mode === "year", strip = mode === "strip", narrow = W < 560, motion = !reduced();
  const HOR = Math.round(H * (strip ? .44 : .3)), R = rng(77123 + (strip ? 9 : 0));
  const gr = S.ground;
  let s = `<defs>
    <linearGradient id="fs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#03061a"/><stop offset=".55" stop-color="#0b1838"/><stop offset="1" stop-color="${S.snow ? "#2a4a73" : "#20405f"}"/></linearGradient>
    <linearGradient id="fg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${gr[0]}"/><stop offset=".42" stop-color="${gr[1]}"/><stop offset="1" stop-color="${gr[2]}"/></linearGradient>
    <linearGradient id="fh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${S.haze}" stop-opacity="0"/><stop offset=".25" stop-color="${S.haze}"/><stop offset=".85" stop-color="${S.haze}"/><stop offset="1" stop-color="${S.haze}" stop-opacity="0"/></linearGradient>
    <radialGradient id="fm"><stop offset="0" stop-color="#f8f1d6" stop-opacity=".45"/><stop offset="1" stop-color="#f8f1d6" stop-opacity="0"/></radialGradient>
    <radialGradient id="fv" cx=".5" cy=".35" r=".8"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient>
    <linearGradient id="fa" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#43e5a3"/><stop offset=".5" stop-color="#58c8f2"/><stop offset="1" stop-color="#a57bea"/></linearGradient>
    <linearGradient id="fc" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff"/></linearGradient>
    <radialGradient id="fcl"><stop offset="0" stop-color="#b9c8e6" stop-opacity=".16"/><stop offset="1" stop-color="#b9c8e6" stop-opacity="0"/></radialGradient>
    <filter id="fb" x="-20%" y="-100%" width="140%" height="300%"><feGaussianBlur stdDeviation="${F(Math.max(6, H * .022))}"/></filter>
  </defs>`;
  s += `<rect width="${W}" height="${HOR + 4}" fill="url(#fs)"/>`;
  if (ri >= 6) s += `<g filter="url(#fb)" fill="none" stroke="url(#fa)" stroke-linecap="round"><path d="M${-W * .05},${F(HOR * .55)} C${F(W * .17)},${F(HOR * .12)} ${F(W * .33)},${F(HOR * .72)} ${F(W * .52)},${F(HOR * .36)} S${F(W * .85)},${F(HOR * .24)} ${F(W * 1.05)},${F(HOR * .5)}" stroke-width="${F(H * .05)}" opacity=".42"/><path d="M${-W * .05},${F(HOR * .34)} C${F(W * .2)},${F(HOR * .55)} ${F(W * .37)},${F(HOR * .12)} ${F(W * .58)},${F(HOR * .44)} S${F(W * .87)},${F(HOR * .52)} ${F(W * 1.05)},${F(HOR * .22)}" stroke-width="${F(H * .03)}" opacity=".3"/></g>`;
  const nStars = Math.round(90 * W / 900) + 30;
  for (let j = 0; j < nStars; j++) { const x = R() * W, y = R() * (HOR - 14), r = .4 + R() * 1.1, op = .3 + R() * .7, tw = R() < .2, dl = R() * 5; if (ri >= 2) s += `<circle ${tw && motion ? `class="tw" style="animation-delay:${F(dl)}s" ` : ""}cx="${F(x)}" cy="${F(y)}" r="${F(r)}" fill="#fff" opacity="${F(op)}"/>`; }
  const mx = W * (narrow ? .8 : .84), my = HOR * (strip ? .36 : .42), mr = Math.max(11, Math.min(24, H * (strip ? .07 : .045)));
  if (ri >= 3) s += `<circle cx="${F(mx)}" cy="${F(my)}" r="${F(mr * 3.2)}" fill="url(#fm)"/><path d="M${F(mx)},${F(my - mr)} A${F(mr)},${F(mr)} 0 1 1 ${F(mx)},${F(my + mr)} A${F(mr * .72)},${F(mr)} 0 1 0 ${F(mx)},${F(my - mr)} Z" fill="#f8f1d6"/>`;
  // ziehende Wolkenschleier
  for (let j = 0; j < 2; j++) {
    const cx = W * (.25 + j * .45), cy = HOR * (.3 + j * .25), cw = W * .22;
    s += `<g opacity=".9"><ellipse cx="${F(cx)}" cy="${F(cy)}" rx="${F(cw)}" ry="${F(HOR * .09)}" fill="url(#fcl)"/>${motion ? `<animateTransform attributeName="transform" type="translate" values="0 0;${F(W * .06)} 0;0 0" dur="${70 + j * 25}s" repeatCount="indefinite"/>` : ""}</g>`;
  }
  if (ri >= 7) {
    const sx = W * .36, sy = HOR * .12, ex = W * .22, ey = HOR * .42, ang = Math.atan2(ey - sy, ex - sx) * 180 / Math.PI, len = Math.hypot(ex - sx, ey - sy);
    s += `<g opacity="${motion ? 0 : 1}" transform="translate(${F(sx)} ${F(sy)}) rotate(${F(ang)})"><rect x="0" y="-1" width="${F(len)}" height="2" rx="1" fill="url(#fc)"/><circle cx="${F(len)}" cy="0" r="1.9" fill="#fff"/>${motion ? `<animate attributeName="opacity" values="0;0;1;0" keyTimes="0;.82;.88;1" dur="11s" begin="2s" repeatCount="indefinite"/>` : ""}</g>`;
  }
  s += `<path d="${ridge(W, HOR - 2, H * (strip ? .14 : .1), 31, narrow ? 5 : 8, HOR + 6)}" fill="${S.ridge[0]}"/>`;
  if (S.snow) s += `<path d="${ridge(W, HOR - 2, H * (strip ? .14 : .1), 31, narrow ? 5 : 8, HOR + 6)}" fill="#dfe8f7" opacity=".08"/>`;
  s += `<path d="${ridge(W, HOR + 3, H * (strip ? .08 : .055), 57, narrow ? 6 : 10, HOR + 8)}" fill="${S.ridge[1]}"/>`;
  let line = ""; for (let x = -4; x < W + 8; x += 6 + R() * 5) { const h = 5 + R() * 9; line += `M${F(x - 3.5)},${HOR + 6} L${F(x)},${F(HOR + 6 - h)} L${F(x + 3.5)},${HOR + 6} Z `; }
  s += `<path d="${line}" fill="${S.line}"/>`;
  s += `<rect y="${HOR + 4}" width="${W}" height="${H - HOR - 4}" fill="url(#fg)"/>`;
  if (ri >= 3) s += `<ellipse cx="${F(mx)}" cy="${F(HOR + 24)}" rx="${F(W * .22)}" ry="${F(H * .05)}" fill="#f8f1d6" opacity="${S.snow ? .1 : .05}"/>`;
  for (let j = 0; j < 14; j++) { const t = R(), y = HOR + 12 + (H - HOR - 16) * t; s += `<ellipse cx="${F(R() * W)}" cy="${F(y)}" rx="${F((50 + R() * 120) * (.4 + t) * W / 900)}" ry="${F(2 + 5 * t)}" fill="${S.snow ? (j % 2 ? "#a9bbd8" : "#1b2740") : (j % 2 ? "#2f6048" : "#0c1d15")}" opacity="${S.snow ? .16 : .22}"/>`; }
  if (S.snow) for (let j = 0; j < Math.round(60 * W / 900); j++) { const t = R(); s += `<circle cx="${F(R() * W)}" cy="${F(HOR + 10 + (H - HOR - 14) * t)}" r="${F(.5 + t * .9)}" fill="#fff" opacity="${F(.25 + R() * .5)}"/>`; }
  const fcol = ["#ffffff", "#ffd978", "#f6b8d0", "#b9a5f2", "#ffa98a"], nFl = Math.round((50 * W / 900 + 12) * S.flowers);
  for (let j = 0; j < nFl; j++) {
    const t = Math.pow(R(), .8), x = R() * W, y = HOR + 16 + (H - HOR - 22) * t, sc = (.5 + .9 * t) * Math.min(1.2, H / 420), col = fcol[Math.floor(R() * fcol.length)];
    if (ri >= 1) s += `<g transform="translate(${F(x)},${F(y)}) scale(${F(sc)})" opacity="${F(.55 + .45 * t)}"><path d="M0,0V-5" stroke="#3f7f52" stroke-width="1.1"/><circle cy="-6.5" r="2.3" fill="${col}"/><circle cy="-6.5" r=".9" fill="#ffd978"/></g>`;
  }
  // Bäume, Reihe für Reihe von hinten nach vorn
  const rows = forestRows(mode, tk), n = rows.length, cols = year ? 31 : 7;
  const labelW = strip ? 0 : year ? (narrow ? 30 : 42) : (narrow ? 70 : 104);
  const left = labelW + (strip ? 14 : 6), right = W - (narrow ? 10 : 16), cx0 = (left + right) / 2, dxF = (right - left) / cols;
  const y0 = HOR + H * .075, y1 = H - (year ? 20 : narrow ? 28 : 32);
  const s1 = strip ? Math.min(dxF * (narrow ? 1.25 : .92) / 84, (y1 - 14) / 100 * .95) : Math.min(dxF * (year ? 1.3 : .98) / 84, (H - HOR) * .33 / 100);
  const s0 = s1 * (year ? .5 : .52), sway = motion && !year;
  let labels = "", prevY = 0;
  rows.forEach((row, r) => {
    const t = n > 1 ? r / (n - 1) : 1, y = strip ? y1 : y0 + (y1 - y0) * Math.pow(t, 1.15), sc = s0 + (s1 - s0) * t, dx = dxF * sc / s1;
    if (r > 0) s += `<rect y="${F(HOR - 30)}" width="${W}" height="${F(prevY - HOR + 36)}" fill="url(#fh)" opacity="${year ? .07 : .12}"/>`;
    prevY = y;
    if (!strip) labels += `<text x="${narrow ? 10 : 16}" y="${F(y + 4)}" font-size="${year ? 11 : 12}" fill="${row.cur ? "#fff" : "#d6e0ee"}" fill-opacity="${row.cur ? 1 : F(.45 + .4 * t)}" font-weight="${row.cur ? 600 : 500}">${row.label}</text>`;
    row.days.forEach((k, c) => {
      if (k > tk) return;
      const seed = hashStr(k), x = cx0 + (c - (cols - 1) / 2) * dx + (strip ? 0 : (((seed >>> 9) % 100) / 100 - .5) * dx * .14);
      const js = strip ? 1 : .93 + ((seed >>> 13) % 100) / 100 * .13, v = entries.get(k) || 0, st = stageOf(v);
      if (k === tk) s += `<ellipse class="today" cx="${F(x)}" cy="${F(y)}" rx="${F(36 * sc)}" ry="${F(9 * sc)}" fill="${tc}" fill-opacity=".16" stroke="${tc}" stroke-width="1.5"/>`;
      const extra = (k === grow ? " grow" : "") + (sway && st >= 2 ? " sw" : "");
      const swayStyle = sway ? ` style="--d:${F(-((seed >>> 4) % 50) / 10)}s;--t:${F(5 + ((seed >>> 7) % 30) / 10)}s"` : "";
      s += `<g data-k="${k}" data-v="${v}" transform="translate(${F(x)},${F(y)}) scale(${F(sc * js)})"${swayStyle}><rect x="${F(-dx / sc / 2)}" y="-96" width="${F(dx / sc)}" height="102" fill="transparent"/>${treeInner(st, seed, S, extra)}</g>`;
      if (k === grow && motion) {
        for (let j = 0; j < 10; j++) { const a = j / 10 * 6.283, rr = 46 * sc; s += `<circle cx="${F(x)}" cy="${F(y - 40 * sc)}" r="2" fill="${j % 2 ? "#fff" : tc}" opacity="0"><animate attributeName="cx" values="${F(x)};${F(x + Math.cos(a) * rr)}" dur=".9s" begin=".45s" fill="freeze"/><animate attributeName="cy" values="${F(y - 40 * sc)};${F(y - 40 * sc + Math.sin(a) * rr)}" dur=".9s" begin=".45s" fill="freeze"/><animate attributeName="opacity" values="0;1;0" dur=".9s" begin=".45s" fill="freeze"/></circle>`; }
      }
    });
  });
  if (!year) ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"].forEach((w, c) => { labels += `<text x="${F(cx0 + (c - 3) * dxF)}" y="${H - 9}" text-anchor="middle" font-size="12" font-weight="${rows[n - 1].days[c] === tk ? 700 : 500}" fill="${rows[n - 1].days[c] === tk ? "#fff" : "#d6e0ee"}" fill-opacity="${rows[n - 1].days[c] === tk ? 1 : .62}">${w}</text>`; });
  else [1, 10, 20, 31].forEach(d => { labels += `<text x="${F(cx0 + (d - 16) * dxF)}" y="${H - 6}" text-anchor="middle" font-size="11" fill="#d6e0ee" fill-opacity=".55">${d}.</text>`; });
  // Glühwürmchen ab Platin
  const nFF = Math.round(16 * W / 900) + 6;
  for (let j = 0; j < nFF; j++) {
    const x = R() * W, y = HOR + 14 + R() * (H - HOR - 50), dl = R() * 3.6, dx = (R() - .5) * 14, dy = (R() - .5) * 10;
    if (ri >= 4) s += `<g${motion ? ` class="ff" style="animation-delay:${F(dl)}s"` : ""}><circle cx="${F(x)}" cy="${F(y)}" r="5.5" fill="#f6f3a0" opacity=".2"/><circle cx="${F(x)}" cy="${F(y)}" r="1.6" fill="#fbf8c4"/>${motion ? `<animateTransform attributeName="transform" type="translate" values="0 0;${F(dx)} ${F(dy)};${F(-dy)} ${F(dx * .5)};0 0" dur="${F(7 + R() * 5)}s" repeatCount="indefinite"/>` : ""}</g>`;
  }
  // Wetter der Jahreszeit
  if (S.fall && motion) {
    const cnt = S.fall === "snow" ? Math.round(70 * W / 900) + 20 : Math.round(18 * W / 900) + 6;
    for (let j = 0; j < cnt; j++) {
      const x = R() * W * 1.1 - W * .05, dur = S.fall === "snow" ? 7 + R() * 9 : 9 + R() * 8, b = R() * dur, drift = (R() - .3) * 60, z = R();
      if (S.fall === "snow") s += `<circle cx="${F(x)}" cy="-8" r="${F(.7 + z * 1.8)}" fill="#fff" opacity="${F(.35 + z * .55)}"><animateTransform attributeName="transform" type="translate" values="0 0;${F(drift)} ${F(H + 20)}" dur="${F(dur)}s" begin="-${F(b)}s" repeatCount="indefinite"/></circle>`;
      else {
        const col = S.fallCol[j % S.fallCol.length], rx = S.fall === "leaf" ? 3.4 : 2.4;
        s += `<g><animateTransform attributeName="transform" type="translate" values="0 0;${F(drift * 1.5)} ${F(H + 20)}" dur="${F(dur)}s" begin="-${F(b)}s" repeatCount="indefinite"/><ellipse cx="${F(x)}" cy="-8" rx="${rx}" ry="${F(rx * .5)}" fill="${col}" opacity=".9"><animateTransform attributeName="transform" type="rotate" values="0 ${F(x)} -8;360 ${F(x)} -8" dur="${F(2.5 + R() * 2)}s" repeatCount="indefinite"/></ellipse></g>`;
      }
    }
  }
  s += `<rect width="${W}" height="${H}" fill="url(#fv)" pointer-events="none"/>`;
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Lernwald: für jeden Lerntag ein Baum, je mehr Blöcke, desto größer.">${s}${labels}</svg>`;
}

export const stageName = st => STAGES[st];
export function treeTip(k, v) { const st = stageOf(v); return { title: labelOf(k), line: v ? fmtB(v) + " " + blocksWord(v) + " · " + STAGES[st] : "Nichts eingetragen" }; }

/* ---------- App-Icon-Motiv (Medaille mit Baum) ---------- */
export function appIconSvg(size = 1024) {
  const r = { i: 5, tier: TIERS[5], name: "Lern-Ranked", div: "" };
  const tree = `<rect x="77" y="78" width="6" height="22" rx="2"/><rect x="63" y="99" width="34" height="4.5" rx="2.2"/><circle cx="80" cy="63" r="14.5"/><circle cx="67.5" cy="72" r="10.5"/><circle cx="92.5" cy="71" r="11"/><circle cx="80" cy="78" r="9.5"/>`;
  const m = medal(r, "ico", { glyphSvg: tree, halo: false }).replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="${size}" height="${size}">
    <defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d1c3e"/><stop offset=".6" stop-color="#07102a"/><stop offset="1" stop-color="#03060f"/></linearGradient>
    <radialGradient id="gl"><stop offset="0" stop-color="#34c76f" stop-opacity=".5"/><stop offset="1" stop-color="#34c76f" stop-opacity="0"/></radialGradient></defs>
    <rect width="1024" height="1024" fill="url(#bg)"/>
    <circle cx="512" cy="540" r="440" fill="url(#gl)"/>
    ${[[160, 170, 3], [300, 110, 2], [820, 150, 2.6], [880, 300, 2], [120, 360, 2], [700, 90, 1.8], [930, 520, 2]].map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="${q[2] * 2}" fill="#fff" opacity=".75"/>`).join("")}
    <g transform="translate(512 530) scale(4.6) translate(-80 -80)">${m}</g>
  </svg>`;
}
