/* Lern-Ranked – Rang-Symbole: Münzen aus gebürstetem Metall, ab Smaragd mit gefasstem Edelstein */
import { APEX } from "./core.js";
import { F, rgbOf, rng, reduced } from "./art.js";

const C = 100, R = 76, FACE = 64;
const hex = c => "#" + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
const mix = (a, b, t) => { const x = rgbOf(a), y = rgbOf(b); return hex(x.map((v, i) => v + (y[i] - v) * t)); };

/* Material je Rang: Metall der Münze (dunkel, mittel, hell) und Stein */
const MAT = [
  { metal: ["#2b2d31", "#6b6e74", "#c9ccd2"] },                                     // Eisen – Stahl
  { metal: ["#4a2814", "#a8673a", "#f3c79c"] },                                     // Bronze
  { metal: ["#6d737c", "#b8bfc8", "#fbfcfe"] },                                     // Silber
  { metal: ["#6b4a17", "#c99a45", "#fff0c8"] },                                     // Gold
  { metal: ["#4f6e6b", "#a9cfca", "#f4fffd"], ring: true },                         // Platin
  { metal: ["#5f646b", "#b9c0c8", "#fbfcfe"], gem: "emerald",  stone: ["#032b18", "#12a05a", "#9ff5c6"] },   // Smaragd
  { metal: ["#5f646b", "#b9c0c8", "#fbfcfe"], gem: "round",    stone: ["#1e3a66", "#a9c9f2", "#ffffff"], fire: .16 },  // Diamant
  { metal: ["#5f646b", "#b9c0c8", "#fbfcfe"], gem: "round",    stone: ["#2a0b45", "#9b4fe0", "#efd9ff"], ring: true },  // Meister
  { metal: ["#5f646b", "#b9c0c8", "#fbfcfe"], gem: "princess", stone: ["#3d0309", "#e0243a", "#ffc4cb"], ring: true },  // Großmeister
  { metal: ["#6b4a17", "#d3a854", "#fff4d6"], gem: "round",    stone: ["#3a3f58", "#dde6f7", "#ffffff"], fire: .32, ring: true, iris: true } // Herausforderer
];

/* Gebürstetes Metall: viele schmale Keile, deren Helligkeit mit dem Winkel wechselt */
function conic(cx, cy, r, m, seed, phase = 0) {
  const rnd = rng(seed), n = 90;
  let s = "";
  for (let k = 0; k < n; k++) {
    const a0 = (k / n) * 2 * Math.PI, a1 = ((k + 1.15) / n) * 2 * Math.PI;
    const t = .5 + .38 * Math.cos(2 * (a0 - .78 + phase)) + .1 * Math.cos(6 * a0 + 1) + (rnd() - .5) * .06;
    const col = t < .5 ? mix(m[0], m[1], t * 2) : mix(m[1], m[2], (t - .5) * 2);
    s += `<path d="M${cx},${cy}L${F(cx + r * Math.cos(a0))},${F(cy + r * Math.sin(a0))}A${r},${r} 0 0 1 ${F(cx + r * Math.cos(a1))},${F(cy + r * Math.sin(a1))}Z" fill="${col}"/>`;
  }
  return s;
}

/* Facetten-Schattierung: Licht von oben links, dazu etwas Funkeln */
function facetFill(stone, ang, rnd, fire, iris, bias = 0) {
  let t = .5 + .42 * Math.cos(ang + 2.36) + (rnd() - .5) * .5 + bias;
  t = Math.max(0, Math.min(1, t));
  let c = t < .5 ? mix(stone[0], stone[1], t * 2) : mix(stone[1], stone[2], (t - .5) * 2);
  if (fire && rnd() < fire) c = mix(c, ["#ffb8d9", "#ffe58a", "#9fe8ff", "#b9a6ff"][Math.floor(rnd() * 4)], iris ? .5 : .38);
  return c;
}
const poly = pts => pts.map(p => F(p[0]) + "," + F(p[1])).join(" ");

function roundGem(r, stone, P, o) {
  const rnd = rng(31 + r), rt = r * .54, rs = r * .78;
  const at = (rad, deg) => [C + rad * Math.cos(deg * Math.PI / 180), C + rad * Math.sin(deg * Math.PI / 180)];
  const T = k => at(rt, 22.5 + 45 * k), S = k => at(rs, 45 * k), G = k => at(r, 22.5 + 45 * k), H = k => at(r, 45 * k);
  const edge = `stroke="${mix(stone[2], "#ffffff", .4)}" stroke-opacity=".45" stroke-width=".45" stroke-linejoin="round"`;
  let s = "";
  for (let k = 0; k < 8; k++) {
    const a = (45 * k) * Math.PI / 180, b = (22.5 + 45 * k) * Math.PI / 180;
    s += `<polygon points="${poly([S(k), G(k - 1), H(k)])}" fill="${facetFill(stone, a - .2, rnd, o.fire, o.iris, -.1)}" ${edge}/>`;
    s += `<polygon points="${poly([S(k), H(k), G(k)])}" fill="${facetFill(stone, a + .2, rnd, o.fire, o.iris, -.1)}" ${edge}/>`;
    s += `<polygon points="${poly([T(k), S(k + 1), G(k), S(k)])}" fill="${facetFill(stone, b, rnd, o.fire, o.iris, .05)}" ${edge}/>`;
    s += `<polygon points="${poly([T(k - 1), S(k), T(k)])}" fill="${facetFill(stone, a, rnd, o.fire, o.iris, .15)}" ${edge}/>`;
  }
  const tbl = []; for (let k = 0; k < 8; k++) tbl.push(T(k));
  s += `<polygon points="${poly(tbl)}" fill="url(#${P}t)" ${edge}/>`;
  s += `<polygon points="${poly([T(5), T(6), [C, C]])}" fill="#fff" opacity=".22"/>`;
  return s;
}
function emeraldGem(stone, P) {
  const rect = (w, h, ch) => [[C - w + ch, C - h], [C + w - ch, C - h], [C + w, C - h + ch], [C + w, C + h - ch], [C + w - ch, C + h], [C - w + ch, C + h], [C - w, C + h - ch], [C - w, C - h + ch]];
  const steps = [[34, 44, 11], [28, 37.5, 9], [22, 31, 7], [16, 24.5, 5]];
  let s = "";
  steps.forEach((st, j) => {
    const o = rect(...st), inn = j < steps.length - 1 ? rect(...steps[j + 1]) : null;
    if (!inn) return;
    for (let k = 0; k < 8; k++) {
      const ang = Math.atan2((o[k][1] + o[(k + 1) % 8][1]) / 2 - C, (o[k][0] + o[(k + 1) % 8][0]) / 2 - C);
      let t = .5 + .4 * Math.cos(ang + 2.36) + (j % 2 ? .12 : -.12);
      t = Math.max(0, Math.min(1, t));
      const col = t < .5 ? mix(stone[0], stone[1], t * 2) : mix(stone[1], stone[2], (t - .5) * 2);
      s += `<polygon points="${poly([o[k], o[(k + 1) % 8], inn[(k + 1) % 8], inn[k]])}" fill="${col}" stroke="${stone[2]}" stroke-opacity=".35" stroke-width=".45"/>`;
    }
  });
  s += `<polygon points="${poly(rect(16, 24.5, 5))}" fill="url(#${P}t)" stroke="${stone[2]}" stroke-opacity=".5" stroke-width=".5"/>`;
  s += `<polygon points="${poly([[C - 16, C - 19.5], [C - 11, C - 24.5], [C - 4, C - 24.5], [C - 16, C + 2]])}" fill="#fff" opacity=".28"/>`;
  return { svg: s, outline: poly(rect(34, 44, 11)), setting: poly(rect(38.5, 48.5, 12.5)) };
}
function princessGem(stone, P) {
  const h = 41, t = 21, rnd = rng(77);
  const O = [[C - h, C - h], [C + h, C - h], [C + h, C + h], [C - h, C + h]], I = [[C - t, C - t], [C + t, C - t], [C + t, C + t], [C - t, C + t]];
  const M = [[C, C - h], [C + h, C], [C, C + h], [C - h, C]];
  let s = "";
  for (let k = 0; k < 4; k++) {
    const a = O[k], b = O[(k + 1) % 4], m = M[k], ia = I[k], ib = I[(k + 1) % 4];
    const ang = Math.atan2(m[1] - C, m[0] - C);
    s += `<polygon points="${poly([a, m, ia])}" fill="${facetFill(stone, ang - .3, rnd)}" stroke="${stone[2]}" stroke-opacity=".4" stroke-width=".45"/>`;
    s += `<polygon points="${poly([m, b, ib])}" fill="${facetFill(stone, ang + .3, rnd)}" stroke="${stone[2]}" stroke-opacity=".4" stroke-width=".45"/>`;
    s += `<polygon points="${poly([m, ib, ia])}" fill="${facetFill(stone, ang, rnd, false, false, .15)}" stroke="${stone[2]}" stroke-opacity=".4" stroke-width=".45"/>`;
  }
  s += `<polygon points="${poly(I)}" fill="url(#${P}t)" stroke="${stone[2]}" stroke-opacity=".5" stroke-width=".5"/>`;
  s += `<path d="M${C - t},${C - t}L${C + t},${C + t}M${C + t},${C - t}L${C - t},${C + t}" stroke="${stone[2]}" stroke-opacity=".25" stroke-width=".5"/>`;
  s += `<polygon points="${poly([[C - t, C - t], [C + 4, C - t], [C - t, C + 4]])}" fill="#fff" opacity=".3"/>`;
  return { svg: s, outline: poly(O), setting: poly([[C - h - 4.5, C - h - 4.5], [C + h + 4.5, C - h - 4.5], [C + h + 4.5, C + h + 4.5], [C - h - 4.5, C + h + 4.5]]) };
}

/* o: { glyph:false (ohne Division), halo:false (ohne Leuchten), anim:true (Lichtstreif) } */
export function emblem(r, uid, o = {}) {
  const i = r.i, mt = MAT[i], m = mt.metal, P = "em" + uid, apex = i >= APEX, glyph = o.glyph !== false;
  const sans = "-apple-system, BlinkMacSystemFont, SF Pro Display, InterVar, Inter, Segoe UI, sans-serif";
  let d = `<defs>
    <linearGradient id="${P}r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${m[2]}"/><stop offset=".45" stop-color="${m[1]}"/><stop offset="1" stop-color="${m[0]}"/></linearGradient>
    <linearGradient id="${P}ri" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${m[2]}"/><stop offset=".5" stop-color="${m[1]}"/><stop offset="1" stop-color="${m[0]}"/></linearGradient>
    <radialGradient id="${P}v" cx=".5" cy=".42" r=".6"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".38"/></radialGradient>
    <linearGradient id="${P}gl" x1=".15" y1="0" x2=".6" y2=".9"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".45" stop-color="#fff" stop-opacity=".06"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <clipPath id="${P}c"><circle cx="${C}" cy="${C}" r="${R}"/></clipPath>
    <clipPath id="${P}f"><circle cx="${C}" cy="${C}" r="${FACE}"/></clipPath>
    <filter id="${P}b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter>`;
  if (mt.stone) d += `<linearGradient id="${P}t" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${mix(mt.stone[1], mt.stone[2], .55)}"/><stop offset=".5" stop-color="${mt.stone[1]}"/><stop offset="1" stop-color="${mix(mt.stone[1], mt.stone[0], .45)}"/></linearGradient>
    <radialGradient id="${P}h"><stop offset="0" stop-color="${mt.stone[1]}" stop-opacity=".55"/><stop offset="1" stop-color="${mt.stone[1]}" stop-opacity="0"/></radialGradient>`;
  if (mt.iris) d += `<linearGradient id="${P}ir" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff9bd2"/><stop offset=".25" stop-color="#ffd86b"/><stop offset=".5" stop-color="#7ef0c6"/><stop offset=".75" stop-color="#7cb8ff"/><stop offset="1" stop-color="#c79bff"/></linearGradient>`;
  d += `</defs>`;
  let s = d;
  // Umgebungslicht und Schatten
  if (o.halo !== false && mt.stone) s += `<circle cx="${C}" cy="${C}" r="100" fill="url(#${P}h)" opacity="${F(.35 + (i - 5) * .08)}"/>`;
  s += `<ellipse cx="${C}" cy="${C + R - 2}" rx="${R * .78}" ry="7" fill="#000" opacity=".55" filter="url(#${P}b)"/>`;
  // feiner Außenring ab Platin
  if (mt.ring) s += `<circle cx="${C}" cy="${C}" r="${R + 9}" fill="none" stroke="${mt.iris ? `url(#${P}ir)` : `url(#${P}r)`}" stroke-width="${mt.iris ? 2.4 : 1.6}"/><circle cx="${C}" cy="${C}" r="${R + 9}" fill="none" stroke="#fff" stroke-width=".5" opacity=".5" stroke-dasharray="0 1.4"/>`;
  // Münzrand
  s += `<circle cx="${C}" cy="${C}" r="${R}" fill="url(#${P}r)"/>`;
  s += `<g clip-path="url(#${P}c)" opacity=".55">${conic(C, C, R, m, 11 + i, .4)}</g>`;
  s += `<circle cx="${C}" cy="${C}" r="${R - .6}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.1"/>`;
  s += `<circle cx="${C}" cy="${C}" r="${FACE + 2.2}" fill="none" stroke="url(#${P}ri)" stroke-width="3.2"/>`;
  s += `<circle cx="${C}" cy="${C}" r="${FACE + .4}" fill="none" stroke="#000" stroke-opacity=".45" stroke-width="1"/>`;
  // Fläche: gebürstet
  s += `<g clip-path="url(#${P}f)">${conic(C, C, FACE, m, 97 + i)}`;
  let rings = ""; for (let rr = 3; rr < FACE; rr += 1.7) rings += `<circle cx="${C}" cy="${C}" r="${F(rr)}"/>`;
  s += `<g fill="none" stroke="#fff" stroke-width=".35" opacity=".07">${rings}</g><circle cx="${C}" cy="${C}" r="${FACE}" fill="url(#${P}v)"/></g>`;
  // Edelstein oder graviertes Zeichen
  if (mt.gem === "round") {
    const gr = 44;
    s += `<circle cx="${C}" cy="${C + 1.5}" r="${gr + 5}" fill="#000" opacity=".35" filter="url(#${P}b)"/>`;
    s += `<circle cx="${C}" cy="${C}" r="${gr + 4.5}" fill="url(#${P}r)"/><circle cx="${C}" cy="${C}" r="${gr + 4.5}" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width=".8"/>`;
    s += `<circle cx="${C}" cy="${C}" r="${gr + .8}" fill="url(#${P}ri)"/>`;
    s += roundGem(gr, mt.stone, P, { fire: mt.fire, iris: mt.iris });
    s += `<circle cx="${C}" cy="${C}" r="${gr}" fill="none" stroke="#000" stroke-opacity=".35" stroke-width=".8"/>`;
  } else if (mt.gem) {
    const g = mt.gem === "emerald" ? emeraldGem(mt.stone, P) : princessGem(mt.stone, P);
    s += `<polygon points="${g.setting}" fill="#000" opacity=".35" filter="url(#${P}b)" transform="translate(0 1.5)"/>`;
    s += `<polygon points="${g.setting}" fill="url(#${P}r)" stroke="#fff" stroke-opacity=".6" stroke-width=".8" stroke-linejoin="round"/>`;
    s += `<polygon points="${g.outline}" fill="url(#${P}ri)" transform="translate(${C} ${C}) scale(1.04) translate(${-C} ${-C})"/>`;
    s += g.svg + `<polygon points="${g.outline}" fill="none" stroke="#000" stroke-opacity=".35" stroke-width=".8"/>`;
  } else if (glyph && r.div) {
    const txt = r.div, fs = txt.length > 2 ? 40 : 46, y = C + fs * .36;
    const t = (dy, fill, op) => `<text x="${C}" y="${F(y + dy)}" text-anchor="middle" font-family="${sans}" font-weight="600" font-size="${fs}" letter-spacing="1.5" fill="${fill}" opacity="${op}">${txt}</text>`;
    s += t(1.1, "#fff", .55) + t(-.9, "#000", .55) + t(0, mix(m[0], m[1], .45), 1);
  }
  // Division klein in den Rand graviert (bei Steinen)
  if (glyph && mt.gem && !apex && r.div) {
    const t = (dy, fill, op) => `<text x="${C}" y="${F(C + R - 3.6 + dy)}" text-anchor="middle" font-family="${sans}" font-weight="700" font-size="8.5" letter-spacing="2.2" fill="${fill}" opacity="${op}">${r.div}</text>`;
    s += t(.6, "#fff", .6) + t(-.5, "#000", .45) + t(0, m[0], .9);
  }
  // Glas-Reflex über allem
  s += `<g clip-path="url(#${P}c)"><ellipse cx="${C - 22}" cy="${C - 34}" rx="${R * .95}" ry="${R * .62}" transform="rotate(-24 ${C - 22} ${C - 34})" fill="url(#${P}gl)" opacity=".55"/></g>`;
  if (o.anim && !reduced()) s += `<linearGradient id="${P}sg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".32"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><g clip-path="url(#${P}c)"><g><rect x="-40" y="-20" width="30" height="240" fill="url(#${P}sg)" transform="rotate(22 0 100)"/><animateTransform attributeName="transform" type="translate" values="-40 0;260 0;260 0" keyTimes="0;.28;1" dur="7s" repeatCount="indefinite"/></g></g>`;
  return `<svg class="emblem t${i}" viewBox="0 0 200 200" role="img" aria-label="${r.name}">${s}</svg>`;
}
