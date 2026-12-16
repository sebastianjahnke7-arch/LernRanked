/* Lern-Ranked – Kernlogik: Ränge, Datum, Auswertung, Erfolge */

export const BLOCK = 50;
export const TIERS = [
  { n: "Eisen",          t: 0,  c: "#a29d97" },
  { n: "Bronze",         t: 4,  c: "#d0844e" },
  { n: "Silber",         t: 8,  c: "#c4ced8" },
  { n: "Gold",           t: 12, c: "#eaa935" },
  { n: "Platin",         t: 16, c: "#4fd1c5" },
  { n: "Smaragd",        t: 20, c: "#34c76f" },
  { n: "Diamant",        t: 25, c: "#5b9dff" },
  { n: "Meister",        t: 30, c: "#bf6cf2" },
  { n: "Großmeister",    t: 38, c: "#ff5a4f" },
  { n: "Herausforderer", t: 45, c: "#ffdd6e" }
];
export const APEX = 7;
export const DIVS = ["IV", "III", "II", "I"];

export function rankOf(min) {
  const b = min / BLOCK;
  let i = 0;
  for (let k = 0; k < TIERS.length; k++) if (b >= TIERS[k].t - 1e-9) i = k;
  const tier = TIERS[i];
  if (i < APEX) {
    const span = TIERS[i + 1].t - tier.t;
    const pos = Math.max(0, (b - tier.t) / span * 4);
    const d = Math.min(3, Math.floor(pos + 1e-9));
    const lp = Math.min(99, Math.floor((pos - d) * 100 + 1e-6));
    const nextB = tier.t + (d + 1) * span / 4;
    const nextName = d < 3 ? tier.n + " " + DIVS[d + 1] : TIERS[i + 1].n + (i + 1 < APEX ? " IV" : "");
    return { i, tier, name: tier.n + " " + DIVS[d], div: DIVS[d], lp, frac: pos - d,
             needMin: Math.max(1, Math.ceil((nextB - b) * BLOCK - 1e-6)), nextName, total: i * 400 + pos * 100 };
  }
  const lp = Math.round((b - TIERS[APEX].t) * 20);
  const nxt = TIERS[i + 1];
  const frac = nxt ? (b - tier.t) / (nxt.t - tier.t) : 1;
  return { i, tier, name: tier.n, div: "", lp, frac,
           needMin: nxt ? Math.max(1, Math.ceil((nxt.t - b) * BLOCK - 1e-6)) : 0,
           nextName: nxt ? nxt.n : "", total: 2800 + (b - TIERS[APEX].t) * 20 };
}
export const tierRank = i => ({ i, tier: TIERS[i], name: TIERS[i].n, div: "" });

/* ---------- Datum ---------- */
export function keyOf(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
export function parts(key) { const [y, m, d] = key.split("-").map(Number); return { y, m, d }; }
export function addDays(key, n) { const p = parts(key); return keyOf(new Date(p.y, p.m - 1, p.d + n)); }
export function todayKey() { return keyOf(new Date()); }
export function dayNum(key) { const p = parts(key); return Math.round(Date.UTC(p.y, p.m - 1, p.d) / 86400000); }
export function dowMon(key) { const p = parts(key); return (new Date(p.y, p.m - 1, p.d).getDay() + 6) % 7; }
export const WD = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
export const WD_LONG = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];
export const MONTHS = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
export const MON_S = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
export function labelOf(key) { const p = parts(key); const dt = new Date(p.y, p.m - 1, p.d); return WD[dt.getDay()] + " " + String(p.d).padStart(2, "0") + "." + String(p.m).padStart(2, "0") + "."; }
export function longDate(key) { const p = parts(key); const dt = new Date(p.y, p.m - 1, p.d); return WD_LONG[dt.getDay()] + ", " + p.d + ". " + MONTHS[p.m - 1]; }
export function shortDate(key) { const p = parts(key); return p.d + ". " + MON_S[p.m - 1] + " " + p.y; }
export function rangeOf(a, b) { const p = parts(a), q = parts(b); return p.m === q.m ? p.d + ".–" + q.d + "." + q.m + "." : p.d + "." + p.m + ".–" + q.d + "." + q.m + "."; }
export const KEY_RE = /^\d{4}-\d{2}-\d{2}$/;
export function relDay(key, tk) { const d = dayNum(tk) - dayNum(key); return d === 0 ? "Heute" : d === 1 ? "Gestern" : labelOf(key); }

/* ---------- Format ---------- */
export const nf = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 2 });
export const nf1 = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 1 });
export function fmtB(min) { return nf.format(min / BLOCK); }
export function fmtH(min) { const h = Math.floor(min / 60), m = Math.round(min % 60); return h ? (m ? h + " h " + m + " min" : h + " h") : m + " min"; }
export const blocksWord = min => Math.abs(min - BLOCK) < 1e-6 ? "Block" : "Blöcke";
export const plural = (n, one, many) => n + " " + (n === 1 ? one : many);

/* ---------- Lernwald-Stufen ---------- */
export const STAGES = ["nichts", "Keimling", "Setzling", "junger Baum", "großer Baum", "Prachtbaum"];
export function stageOf(min) { const b = min / BLOCK; return min <= 0 ? 0 : b < 1 ? 1 : b < 2 ? 2 : b < 4 ? 3 : b < 6 ? 4 : 5; }

export function rolling(entries, key) { let s = 0; for (let k = 0; k < 7; k++) s += entries.get(addDays(key, -k)) || 0; return s; }

/* ---------- Saisons ---------- */
export function seasonStats(entries, y, m, tk) {
  let first = null;
  entries.forEach((v, k) => { if (v > 0 && (!first || k < first)) first = k; });
  if (!first) return null;
  const start = keyOf(new Date(y, m - 1, 1)), end = keyOf(new Date(y, m, 0));
  const from = first > start ? first : start, to = end < tk ? end : tk;
  if (from > to) return null;
  let total = 0, days = 0;
  for (let k = from; k <= to; k = addDays(k, 1)) { total += entries.get(k) || 0; days++; }
  const avg = total / (Math.max(days, 7) / 7);
  return { y, m, total, days, avg, rank: rankOf(avg), done: end < tk };
}

/* ---------- Erfolge ---------- */
export const CATS = {
  tag:     { n: "Lerntage",  c: "#ff9f0a" },
  serie:   { n: "Serien",    c: "#ff6b3d" },
  rang:    { n: "Ränge",     c: "#5b9dff" },
  summe:   { n: "Summe",     c: "#0a84ff" },
  wald:    { n: "Lernwald",  c: "#30d158" },
  spezial: { n: "Besonders", c: "#bf6cf2" }
};
const dayGoal = (id, name, blocks, icon) => ({ id, cat: "tag", name, desc: blocks + " Blöcke an einem Tag", icon,
  hit: c => c.v >= blocks * BLOCK, prog: c => [c.maxDay / BLOCK, blocks, "Blöcke an einem Tag"] });
const streakGoal = (id, name, n) => ({ id, cat: "serie", name, desc: n + " Lerntage in Folge", icon: "flame",
  hit: c => c.streak >= n, prog: c => [c.curStreak, n, "Tage in Folge"] });
const rankGoal = (id, name, blocks, tierI) => ({ id, cat: "rang", tier: tierI, name, desc: blocks + " Blöcke in 7 Tagen", icon: tierI >= APEX ? "crown" : "medal",
  hit: c => c.roll >= blocks * BLOCK - 1e-6, prog: c => [c.peakRoll / BLOCK, blocks, "Blöcke in 7 Tagen"] });
const sumGoal = (id, name, blocks) => ({ id, cat: "summe", name, desc: blocks + " Blöcke insgesamt", icon: "stack",
  hit: c => c.cum >= blocks * BLOCK - 1e-6, prog: c => [c.cum / BLOCK, blocks, "Blöcke insgesamt"] });
const treeGoal = (id, name, n) => ({ id, cat: "wald", name, desc: n + " Bäume im Lernwald", icon: "trees",
  hit: c => c.trees >= n, prog: c => [c.trees, n, "Bäume"] });

export const ACH = [
  { id: "first", cat: "tag", name: "Erster Schritt", desc: "Deinen ersten Lerntag eintragen", icon: "sprout", hit: c => c.cum > 0, prog: c => [c.cum > 0 ? 1 : 0, 1, ""] },
  dayGoal("d2", "Doppelschicht", 2, "bolt"),
  dayGoal("d4", "Tiefenfokus", 4, "target"),
  dayGoal("d6", "Prachtbaum", 6, "tree"),
  streakGoal("s3", "Drei am Stück", 3),
  streakGoal("s7", "Volle Woche", 7),
  streakGoal("s14", "Zwei Wochen stark", 14),
  streakGoal("s30", "Monatsserie", 30),
  rankGoal("r12", "Gold", 12, 3),
  rankGoal("r20", "Wochenziel", 20, 5),
  rankGoal("r25", "Diamant", 25, 6),
  rankGoal("r40", "Prüfungsmodus", 40, 8),
  rankGoal("r45", "Herausforderer", 45, 9),
  sumGoal("t50", "Fundament", 50),
  sumGoal("t100", "Dreistellig", 100),
  sumGoal("t250", "Ausdauer", 250),
  sumGoal("t500", "Lebenswerk", 500),
  treeGoal("w10", "Lichtung", 10),
  treeGoal("w30", "Kleiner Wald", 30),
  treeGoal("w100", "Großer Wald", 100),
  { id: "weekend", cat: "spezial", name: "Wochenendschicht", desc: "Freitag, Samstag und Sonntag am selben Wochenende gelernt", icon: "weekend",
    hit: c => c.weekend, prog: c => [c.weekendNow, 3, "Tage an diesem Wochenende"] },
  { id: "comeback", cat: "spezial", name: "Wieder da", desc: "Nach mindestens 7 Tagen Pause wieder eingestiegen", icon: "comeback",
    hit: c => c.comeback, prog: () => [0, 1, ""] },
  { id: "season", cat: "spezial", name: "Starke Saison", desc: "Einen Monat mit Gold-Schnitt abgeschlossen", icon: "laurel",
    hit: c => c.seasonGold, prog: c => [c.bestSeason, 12, "Blöcke pro Woche im Monatsschnitt"] }
];

/* Alles, was die Oberfläche braucht, in einem Durchlauf */
export function analyze(entries, tk) {
  const nowMin = rolling(entries, tk);
  const rank = rankOf(nowMin), prev = rankOf(rolling(entries, addDays(tk, -1)));
  let first = null, total = 0, planted = 0;
  entries.forEach((v, k) => { if (v > 0) { total += v; planted++; if (!first || k < first) first = k; } });
  let days7 = 0; for (let k = 0; k < 7; k++) if ((entries.get(addDays(tk, -k)) || 0) > 0) days7++;
  const c = { v: 0, roll: 0, cum: 0, trees: 0, streak: 0, best: 0, maxDay: 0, peakRoll: 0, weekend: false, comeback: false, seasonGold: false, bestSeason: 0, curStreak: 0, weekendNow: 0 };
  const unlocked = {};
  let last = null, peakKey = null;
  if (first) {
    for (let k = first; k <= tk; k = addDays(k, 1)) {
      const v = entries.get(k) || 0;
      c.v = v;
      c.roll += v - (entries.get(addDays(k, -7)) || 0);
      if (c.roll > c.peakRoll + 1e-9) { c.peakRoll = c.roll; peakKey = k; }
      c.cum += v; c.maxDay = Math.max(c.maxDay, v);
      if (v > 0) {
        c.trees++; c.streak++;
        if (last && dayNum(k) - dayNum(last) - 1 >= 7) c.comeback = true;
        if (dowMon(k) === 6 && (entries.get(addDays(k, -1)) || 0) > 0 && (entries.get(addDays(k, -2)) || 0) > 0) c.weekend = true;
        last = k;
      } else c.streak = 0;
      c.best = Math.max(c.best, c.streak);
      const p = parts(k);
      if (addDays(k, 1).slice(8) === "01" && k < tk) {
        const st = seasonStats(entries, p.y, p.m, tk);
        if (st) { c.bestSeason = Math.max(c.bestSeason, st.avg / BLOCK); if (st.rank.i >= 3) c.seasonGold = true; }
      }
      ACH.forEach(a => { if (!unlocked[a.id] && a.hit(c)) unlocked[a.id] = k; });
    }
  }
  const todayV = entries.get(tk) || 0;
  let cur = 0; for (let k = todayV > 0 ? tk : addDays(tk, -1); (entries.get(k) || 0) > 0; k = addDays(k, -1)) cur++;
  c.curStreak = cur;
  const dw = dowMon(tk);
  if (dw >= 4) { const fri = addDays(tk, 4 - dw); for (let j = 0; j < 3; j++) { const k = addDays(fri, j); if (k <= tk && (entries.get(k) || 0) > 0) c.weekendNow++; } }
  const ach = ACH.map(a => {
    const at = unlocked[a.id] || null, pr = a.prog(c);
    return { ...a, at, cur: Math.min(pr[0], pr[1]), goal: pr[1], unit: pr[2], frac: at ? 1 : Math.max(0, Math.min(1, pr[0] / pr[1])) };
  });
  return { tk, nowMin, rank, prev, total, planted, days7, first,
           peak: first ? rankOf(c.peakRoll) : null, peakKey, streak: cur, streakOpen: todayV <= 0 && cur > 0, best: c.best, ach };
}
