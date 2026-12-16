/* Lern-Ranked – Oberfläche */
import * as C from "./core.js";
import * as A from "./art.js";
import { createStore, cleanImport } from "./store.js";
import { emblem } from "./emblem.js";

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ls = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
const MINUS = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 12h12"/></svg>';
const PLUS = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 6v12M6 12h12"/></svg>';
const VIEWS = ["heute", "wald", "erfolge", "statistik"];

/* ---------- Zustand ---------- */
let entries = new Map(), store = null, an = C.analyze(entries, C.todayKey());
let view = "heute", chartRange = 28, forestMode = "weeks", seasonPref = ls.get("lr-season", "auto");
let growKey = null, dataReady = false, syncState = { state: "local", text: "" }, lastTk = C.todayKey();
let shownMedal = "", shownLp = null, ceremonyOpen = false;
const toastQueue = [];
const seasonKey = () => seasonPref === "auto" ? A.seasonOfMonth(C.parts(C.todayKey()).m) : seasonPref;
let spriteSeason = null;
function ensureSprite() { const s = seasonKey(); if (s !== spriteSeason) { $("spriteDefs").innerHTML = A.spriteDefs(s); spriteSeason = s; } }

/* ---------- Navigation ---------- */
function go(v, push = true) {
  if (!VIEWS.includes(v)) v = "heute";
  view = v;
  document.querySelectorAll(".view").forEach(s => s.classList.toggle("on", s.id === "v-" + v));
  document.querySelectorAll("#tabbar button").forEach(b => b.setAttribute("aria-current", b.dataset.v === v ? "page" : "false"));
  $("viewTitle").textContent = $("v-" + v).dataset.title;
  if (push && location.hash !== "#" + v) history.replaceState(null, "", "#" + v);
  lastW = {};
  renderView();
  scrollTo({ top: 0 });
}
$("tabbar").addEventListener("click", e => { const b = e.target.closest("button[data-v]"); if (b) go(b.dataset.v); });
document.addEventListener("click", e => { const b = e.target.closest("[data-go]"); if (b) go(b.dataset.go); });
addEventListener("hashchange", () => go(location.hash.slice(1), false));

/* ---------- Gesamt-Render ---------- */
function render() {
  const tk = C.todayKey();
  an = C.analyze(entries, tk);
  document.documentElement.style.setProperty("--tier", an.rank.tier.c);
  $("todayTxt").textContent = C.longDate(tk);
  checkRank();
  checkAchievements();
  renderView();
}
function renderView() {
  ensureSprite();
  if (view === "heute") renderHeute();
  else if (view === "wald") renderWald();
  else if (view === "erfolge") renderErfolge();
  else renderStat();
}

/* ---------- Heute ---------- */
function animateNum(el, from, to, dur = 900) {
  if (from == null || from === to || A.reduced()) { el.textContent = to; return; }
  const t0 = performance.now();
  const step = t => { const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3); el.textContent = Math.round(from + (to - from) * e); if (p < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
const pill = (cls, ic, txt) => `<span class="pill ${cls}">${ic ? A.icon(ic) : ""}${txt}</span>`;
function stat(ic, bg, label, value) { return `<div class="stat"><div class="ico" style="background:${bg}">${A.icon(ic)}</div><span>${label}</span><b>${value}</b></div>`; }

function renderHeute() {
  const r = an.rank, tk = an.tk;
  if (shownMedal !== r.name) { $("emblem").innerHTML = emblem(r, "main", { anim: true }); shownMedal = r.name; }
  $("rankName").textContent = r.name;
  animateNum($("rankLp"), shownLp, r.lp); shownLp = r.lp;
  $("barFill").style.width = Math.max(2, Math.min(100, r.frac * 100)) + "%";
  $("nextTxt").textContent = r.nextName ? "Noch " + C.fmtH(r.needMin) + " bis " + r.nextName : "Höchster Rang erreicht";
  const delta = Math.round(r.total - an.prev.total);
  let ch = pill("", "clock", C.fmtB(an.nowMin) + " " + C.blocksWord(an.nowMin) + " · " + C.fmtH(an.nowMin));
  ch += pill(delta > 0 ? "up" : delta < 0 ? "down" : "", delta < 0 ? "down" : "up", (delta > 0 ? "+" : "") + delta + " LP seit gestern");
  if (an.streak > 0) ch += pill("flame", "flame", C.plural(an.streak, "Tag", "Tage") + " Serie" + (an.streakOpen ? " · heute offen" : ""));
  if (an.prev.i !== r.i || an.prev.div !== r.div) { const up = r.total > an.prev.total; ch += pill(up ? "up" : "down", up ? "up" : "down", (up ? "Aufgestiegen von " : "Abgestiegen von ") + an.prev.name); }
  $("chips").innerHTML = ch;
  const pc = an.peak ? an.peak.tier.c : C.TIERS[0].c;
  $("stats").innerHTML =
    stat("flame", "linear-gradient(#ffb340,#ff5f1f)", "Aktuelle Serie", an.streak + "<small>" + (an.streak === 1 ? "Tag" : "Tage") + "</small>") +
    stat("weekend", "linear-gradient(#3b9dff,#0a6fe0)", "Lerntage in 7 Tagen", an.days7 + "<small>/ 7</small>") +
    stat("trophy", `linear-gradient(${A.shade(pc, .12)},${A.shade(pc, -.32)})`, "Höchster Rang", `<span style="color:${pc}">${an.peak ? an.peak.name : "–"}</span>`) +
    stat("stack", "linear-gradient(#4cdc74,#1fa646)", "Blöcke insgesamt", C.fmtB(an.total));
  const tv = entries.get(tk) || 0;
  $("stripCap").textContent = tv ? "Heute gepflanzt: " + C.STAGES[C.stageOf(tv)] + " (" + C.fmtB(tv) + " " + C.blocksWord(tv) + ")" : "Heute wartet der markierte Platz auf deinen Baum.";
  drawForest("stripForest", "strip");
  const next = an.ach.filter(a => !a.at).sort((a, b) => b.frac - a.frac).slice(0, 3);
  $("nextAch").innerHTML = next.length ? next.map(a => `<button type="button" class="na" data-a="${a.id}" style="--c:${A.badgeColor(a)}">${A.badge(a, "n" + a.id, false)}<b>${a.name}</b><span>${progText(a)}</span><div class="mini"><i style="width:${Math.max(3, a.frac * 100).toFixed(0)}%"></i></div></button>`).join("")
    : `<p class="cap">Alle Erfolge freigeschaltet. Respekt.</p>`;
  inline.sync(true);
  const bn = $("banner");
  bn.hidden = !(store && store.mode === "local");
  bn.innerHTML = A.icon("device") + "<span>Deine Einträge liegen gerade nur auf diesem Gerät. Sobald der Sync eingerichtet ist, gleichen sich PC und iPad ab.</span>";
}
function progText(a) {
  if (a.at) return "Freigeschaltet am " + C.shortDate(a.at);
  if (!a.unit) return a.desc;
  return C.nf1.format(Math.floor(a.cur * 10) / 10) + " von " + a.goal + " " + a.unit;
}

/* Medaille neigt sich zum Zeiger */
const rankCard = document.querySelector(".rank");
rankCard.addEventListener("pointermove", e => {
  if (e.pointerType !== "mouse" || A.reduced()) return;
  const b = rankCard.getBoundingClientRect(), x = (e.clientX - b.left) / b.width - .5, y = (e.clientY - b.top) / b.height - .5;
  const svg = $("emblem").firstElementChild; if (svg) svg.style.transform = `rotateY(${(x * 22).toFixed(1)}deg) rotateX(${(-y * 22).toFixed(1)}deg)`;
});
rankCard.addEventListener("pointerleave", () => { const svg = $("emblem").firstElementChild; if (svg) svg.style.transform = ""; });

/* ---------- Eintragen ---------- */
function makeEntry(host, opts = {}) {
  host.innerHTML = `<form class="ef" novalidate>
    <div class="daterow"><input type="date" class="edate" aria-label="Datum"><button type="button" class="quick" data-q="0">Heute</button><button type="button" class="quick" data-q="1">Gestern</button></div>
    <div class="stepper"><button type="button" data-s="-1" aria-label="Weniger">${MINUS}</button><div class="val"><input class="eamt" type="text" inputmode="decimal" autocomplete="off" placeholder="0" aria-label="Menge"><div class="unitcap">Blöcke</div></div><button type="button" data-s="1" aria-label="Mehr">${PLUS}</button></div>
    <div class="seg" role="group" aria-label="Einheit"><button type="button" data-u="blocks" aria-pressed="true">Blöcke à 50 min</button><button type="button" data-u="min" aria-pressed="false">Minuten</button></div>
    <button class="save" type="submit">Speichern</button>
    <div class="hint"><span class="htxt" aria-live="polite"></span><button type="button" class="hdel" hidden>Eintrag löschen</button></div>
  </form>`;
  const f = host.firstElementChild, dateEl = f.querySelector(".edate"), amt = f.querySelector(".eamt"), htxt = f.querySelector(".htxt"), del = f.querySelector(".hdel");
  let unit = "blocks", dirty = false, lastDate = null;
  dateEl.value = C.todayKey(); dateEl.max = C.todayKey();
  const parse = () => { const t = String(amt.value).trim().replace(",", "."); return t ? Number(t) : NaN; };
  const show = min => unit === "blocks" ? C.nf.format(Math.round(min / C.BLOCK * 100) / 100) : String(Math.round(min * 10) / 10).replace(".", ",");
  function sync(fromRender) {
    const k = dateEl.value, v = entries.get(k), tk = C.todayKey();
    dateEl.max = tk;
    if (!fromRender || lastDate !== k || (!dirty && document.activeElement !== amt)) { amt.value = v ? show(v) : ""; lastDate = k; dirty = false; }
    if (!htxt.dataset.keep) htxt.textContent = v ? "Eingetragen: " + C.fmtB(v) + " " + C.blocksWord(v) + " (" + C.fmtH(v) + ")" : "Für diesen Tag ist noch nichts eingetragen.";
    del.hidden = !v;
    f.querySelectorAll(".quick").forEach(b => b.setAttribute("aria-pressed", String(k === C.addDays(tk, -Number(b.dataset.q)))));
  }
  const say = t => { htxt.textContent = t; htxt.dataset.keep = "1"; clearTimeout(say.t); say.t = setTimeout(() => { delete htxt.dataset.keep; sync(true); }, 4500); };
  amt.addEventListener("input", () => { dirty = true; });
  dateEl.addEventListener("change", () => { delete htxt.dataset.keep; sync(); });
  f.addEventListener("click", e => {
    const q = e.target.closest("[data-q]"), s = e.target.closest("[data-s]"), u = e.target.closest("[data-u]");
    if (q) { dateEl.value = C.addDays(C.todayKey(), -Number(q.dataset.q)); delete htxt.dataset.keep; sync(); }
    if (s) { const st = unit === "blocks" ? .5 : 10, cur = parse(); const v = Math.max(0, Math.round(((isNaN(cur) ? 0 : cur) + Number(s.dataset.s) * st) / st) * st); amt.value = unit === "blocks" ? C.nf.format(v) : String(v); dirty = true; }
    if (u && u.dataset.u !== unit) {
      const cur = parse(), prev = unit; unit = u.dataset.u;
      f.querySelectorAll("[data-u]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.u === unit)));
      f.querySelector(".unitcap").textContent = unit === "blocks" ? "Blöcke" : "Minuten";
      if (!isNaN(cur)) amt.value = show(prev === "blocks" ? cur * C.BLOCK : cur);
      lastDate = dateEl.value;
    }
  });
  del.addEventListener("click", () => { const k = dateEl.value; doSave(k, 0); say("Eintrag gelöscht."); lastDate = null; dirty = false; if (opts.onSaved) opts.onSaved(); });
  f.addEventListener("submit", e => {
    e.preventDefault();
    const k = dateEl.value, raw = parse(), tk = C.todayKey();
    if (!k || !C.KEY_RE.test(k) || k > tk) return say("Bitte ein Datum bis heute wählen.");
    if (isNaN(raw) || raw < 0) return say("Bitte eine Zahl ab 0 eintragen.");
    const min = Math.round((unit === "blocks" ? raw * C.BLOCK : raw) * 10) / 10;
    if (min > 1440) return say("Mehr als 24 Stunden an einem Tag geht nicht.");
    if (!store) return say("Speicher lädt noch, versuch es gleich nochmal.");
    dirty = false; lastDate = null;
    const res = doSave(k, min);
    say(min === 0 ? "Eintrag gelöscht." : "Gespeichert, " + C.STAGES[C.stageOf(min)] + " gepflanzt. " + (res.d > 0 ? "+" + res.d + " LP" : res.d < 0 ? res.d + " LP" : "Rang unverändert"));
    if (opts.onSaved) opts.onSaved();
  });
  return { sync, setDate(k) { dateEl.value = k; lastDate = null; dirty = false; delete htxt.dataset.keep; sync(); amt.focus({ preventScroll: true }); } };
}

function doSave(k, min) {
  const before = an;
  const m = new Map(entries);
  if (min === 0) m.delete(k); else m.set(k, min);
  entries = m;
  growKey = min > 0 ? k : null;
  (min === 0 ? store.del(k) : store.save(k, min)).catch(err => toast({ icon: "cloudOff", title: "Speichern fehlgeschlagen", text: String(err && err.code || "Bitte nochmal versuchen").replace(/[<>&]/g, "") }));
  render();
  return { d: Math.round(an.rank.total - before.rank.total) };
}
const inline = makeEntry($("entryInline"));

/* ---------- Erfolge: neu freigeschaltet? ---------- */
function checkAchievements() {
  if (!dataReady) return;
  const unlocked = an.ach.filter(a => a.at), seen = ls.get("lr-seen", null);
  if (!seen) { ls.set("lr-seen", unlocked.map(a => a.id)); return; }
  const fresh = unlocked.filter(a => !seen.includes(a.id));
  if (!fresh.length) return;
  ls.set("lr-seen", seen.concat(fresh.map(a => a.id)));
  const yest = C.addDays(an.tk, -1);
  fresh.filter(a => a.at >= yest).forEach(a => toast({ svg: A.badge(a, "t" + a.id + Date.now(), true), title: "Erfolg: " + a.name, text: a.desc, ach: a.id }));
}

/* ---------- Toasts ---------- */
function toast(t) { toastQueue.push(t); if (!ceremonyOpen) flushToasts(); }
function flushToasts() {
  while (toastQueue.length) {
    const t = toastQueue.shift(), el = document.createElement("div");
    el.className = "toast";
    el.innerHTML = (t.svg || `<div class="ico" style="background:var(--card3)">${A.icon(t.icon || "info")}</div>`) + `<div><b></b><span></span></div>`;
    el.querySelector("b").textContent = t.title; el.querySelector("span").textContent = t.text || "";
    if (t.ach) { el.style.cursor = "pointer"; el.addEventListener("click", () => openAch(t.ach)); }
    $("toasts").appendChild(el);
    setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), 400); }, 4200);
  }
}

/* ---------- Rangwechsel ---------- */
function checkRank() {
  if (!dataReady) return;
  const r = an.rank, last = ls.get("lr-rank", null);
  ls.set("lr-rank", { i: r.i, div: r.div, name: r.name, total: r.total });
  if (!last || last.name === r.name) return;
  if (r.total > last.total) ceremony(r, last, r.i !== last.i);
  else toast({ svg: emblem(r, "dn" + Date.now(), { glyph: false, halo: false }), title: "Abgestiegen auf " + r.name, text: "Ein Lerntag hilft beim Zurückholen." });
}

/* Klang: Rauschen, das aufsteigt, dann ein Akkord */
let actx = null;
function rankSound(big) {
  if (!ls.get("lr-sound", true)) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    actx = actx || new AC(); if (actx.state === "suspended") actx.resume();
    const t = actx.currentTime, out = actx.createGain(); out.gain.value = .9; out.connect(actx.destination);
    const len = big ? 1.1 : .5, buf = actx.createBuffer(1, Math.floor(actx.sampleRate * len), actx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(i / d.length, 1.5);
    const src = actx.createBufferSource(), bp = actx.createBiquadFilter(), g = actx.createGain();
    src.buffer = buf; bp.type = "bandpass"; bp.Q.value = 1.2;
    bp.frequency.setValueAtTime(250, t); bp.frequency.exponentialRampToValueAtTime(4000, t + len);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.22, t + len * .9); g.gain.exponentialRampToValueAtTime(.0001, t + len + .15);
    src.connect(bp).connect(g).connect(out); src.start(t);
    const start = t + (big ? .88 : .4), notes = big ? [392, 523.25, 659.25, 783.99, 1046.5, 1318.5] : [659.25, 880, 1318.5];
    notes.forEach((f, k) => {
      [1, 2.01].forEach((mul, h) => {
        const o = actx.createOscillator(), og = actx.createGain(), st = start + k * .06;
        o.type = h ? "sine" : "triangle"; o.frequency.value = f * mul;
        og.gain.setValueAtTime(.0001, st); og.gain.exponentialRampToValueAtTime(h ? .03 : .1, st + .02); og.gain.exponentialRampToValueAtTime(.0001, st + (big ? 2.4 : 1.2));
        o.connect(og).connect(out); o.start(st); o.stop(st + 2.5);
      });
    });
  } catch (e) {}
}

function ceremony(r, prev, big) {
  ceremonyOpen = true;
  const el = $("ceremony");
  el.style.setProperty("--c", r.tier.c);
  el.className = "ceremony" + (big ? " big" : " small");
  let pts = "";
  for (let j = 0; j < (big ? 48 : 24); j++) { const a = Math.random() * 6.283, d = 140 + Math.random() * 300; pts += `<i class="pt" style="--x:${(Math.cos(a) * d).toFixed(0)}px;--y:${(Math.sin(a) * d).toFixed(0)}px;--pc:${j % 3 ? r.tier.c : "#fff"};--dl:${((big ? .95 : .35) + Math.random() * .4).toFixed(2)}s"></i>`; }
  const prevR = C.rankOf(0); prevR.i = prev.i; prevR.tier = C.TIERS[prev.i]; prevR.div = prev.div; prevR.name = prev.name;
  el.innerHTML = `<div class="rays"></div>${big ? '<div class="flash"></div><div class="shock"></div>' : ""}${pts}<div class="inner"><div class="stage">${big ? `<div class="old">${emblem(prevR, "cold", { halo: false })}</div>` : ""}<div class="cm">${emblem(r, "cer", { anim: true })}</div></div><div class="k">${big ? "Neuer Rang" : "Aufgestiegen"}</div><h2></h2><p></p><button class="btn primary" type="button">Weiter</button></div>`;
  el.querySelector("h2").textContent = r.name;
  el.querySelector("p").textContent = "von " + prev.name + " · " + C.fmtB(an.nowMin) + " Blöcke in 7 Tagen";
  el.hidden = false;
  rankSound(big);
  const btn = el.querySelector("button");
  const close = () => { el.classList.add("out"); setTimeout(() => { el.hidden = true; el.innerHTML = ""; ceremonyOpen = false; flushToasts(); }, 330); };
  btn.addEventListener("click", close);
  setTimeout(() => btn.focus({ preventScroll: true }), big ? 2200 : 1200);
}

/* ---------- Blatt (Sheet) ---------- */
let sheetClose = null;
function openSheet(title, html, mount) {
  const sh = $("sheet");
  $("sheetBody").innerHTML = `<div class="shead"><h2 id="sheetTitle"></h2><button class="close" type="button" data-close aria-label="Schließen">${A.icon("x")}</button></div>${html}`;
  $("sheetTitle").textContent = title;
  sh.hidden = false; sh.classList.remove("out");
  const prevFocus = document.activeElement;
  sheetClose = () => { sh.classList.add("out"); setTimeout(() => { sh.hidden = true; $("sheetBody").innerHTML = ""; }, 260); sheetClose = null; if (prevFocus && prevFocus.focus) prevFocus.focus({ preventScroll: true }); };
  if (mount) mount($("sheetBody"));
  setTimeout(() => { const f = $("sheetBody").querySelector("input,button:not(.close)"); if (f && matchMedia("(pointer:fine)").matches) f.focus({ preventScroll: true }); }, 60);
}
$("sheet").addEventListener("click", e => { if (e.target.closest("[data-close]") && sheetClose) sheetClose(); });
addEventListener("keydown", e => { if (e.key === "Escape" && sheetClose) sheetClose(); });

function openEdit(k) {
  if (!k || !C.KEY_RE.test(k) || k > C.todayKey()) return;
  let ent = null;
  openSheet("Tag bearbeiten", `<p class="label" id="editDate"></p><div id="editHost"></div>`, body => {
    body.querySelector("#editDate").textContent = C.longDate(k);
    ent = makeEntry(body.querySelector("#editHost"), { onSaved: () => setTimeout(() => sheetClose && sheetClose(), 700) });
    ent.setDate(k);
  });
}
function openAch(id) {
  const a = an.ach.find(x => x.id === id); if (!a) return;
  const col = A.badgeColor(a);
  openSheet(C.CATS[a.cat].n, `<div class="achdetail" style="--c:${col}">${A.badge(a, "det", !!a.at, { sheen: true })}<h3></h3><p class="d"></p>${a.at ? "" : `<div class="meter"><i style="width:${(a.frac * 100).toFixed(0)}%"></i></div>`}<p class="s"></p></div>`, body => {
    body.querySelector("h3").textContent = a.name;
    body.querySelector(".d").textContent = a.desc;
    body.querySelector(".s").textContent = progText(a);
  });
}
document.addEventListener("click", e => { const b = e.target.closest("[data-a]"); if (b) openAch(b.dataset.a); });

/* ---------- Lernwald ---------- */
let lastW = {};
function drawForest(id, mode, force) {
  const host = $(id), W = Math.round(host.clientWidth), H = Math.round(host.clientHeight);
  if (!W || !H) return;
  const sig = [W, H, mode, seasonKey(), an.rank.i, an.tk, JSON.stringify([...entries]), growKey].join("|");
  if (!force && lastW[id] === sig) return;
  lastW[id] = sig;
  host.innerHTML = A.forestSVG({ W, H, mode, tk: an.tk, entries, ri: an.rank.i, tc: an.rank.tier.c, season: seasonKey(), grow: growKey });
  growKey = null;
}
const forestRO = new ResizeObserver(() => { if (view === "heute") drawForest("stripForest", "strip"); if (view === "wald") drawForest("bigForest", forestMode); if (view === "statistik") drawChart(); });
["stripForest", "bigForest", "chart"].forEach(id => forestRO.observe($(id)));
const tip = $("tip");
["stripForest", "bigForest"].forEach(id => {
  const host = $(id);
  host.addEventListener("pointermove", e => {
    const t = e.target.closest("[data-k]");
    if (!t || e.pointerType !== "mouse") { tip.classList.remove("on"); return; }
    const info = A.treeTip(t.dataset.k, Number(t.dataset.v));
    tip.innerHTML = `<b>${esc(info.title)}</b><span>${esc(info.line)}</span>`;
    tip.style.left = e.clientX + "px"; tip.style.top = e.clientY + "px";
    tip.classList.add("on");
  });
  host.addEventListener("pointerleave", () => tip.classList.remove("on"));
  host.addEventListener("click", e => { const t = e.target.closest("[data-k]"); if (t) { tip.classList.remove("on"); openEdit(t.dataset.k); } });
});

const UNLOCKS = [["Blumen", 1, "flower"], ["Sterne", 2, "star"], ["Mond", 3, "moon"], ["Glühwürmchen", 4, "firefly"], ["Polarlicht", 6, "aurora"], ["Sternschnuppe", 7, "comet"]];
function renderWald() {
  ensureSprite();
  document.querySelectorAll("#forestModes button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.m === forestMode)));
  document.querySelectorAll("#seasonModes button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.s === seasonPref)));
  drawForest("bigForest", forestMode);
  const tv = entries.get(an.tk) || 0;
  $("forestTitle").textContent = "Dein Lernwald im " + A.SEASONS[seasonKey()].n;
  $("forestCap").innerHTML = `<b>${C.plural(an.planted, "Baum", "Bäume")}</b> gepflanzt · ` + (tv ? "heute ein " + C.STAGES[C.stageOf(tv)] : "heute wartet der markierte Platz");
  $("unlocks").innerHTML = UNLOCKS.map(u => an.rank.i >= u[1] ? pill("on", u[2], u[0]) : pill("off", "lock", u[0] + " ab " + C.TIERS[u[1]].n)).join("");
}
$("forestModes").addEventListener("click", e => { const b = e.target.closest("button[data-m]"); if (b) { forestMode = b.dataset.m; renderWald(); } });
$("seasonModes").innerHTML = `<button type="button" data-s="auto">Auto</button>` + Object.entries(A.SEASONS).map(([k, s]) => `<button type="button" data-s="${k}" aria-label="${s.n}" title="${s.n}">${A.icon(s.icon)}</button>`).join("");
$("seasonModes").addEventListener("click", e => { const b = e.target.closest("button[data-s]"); if (b) { seasonPref = b.dataset.s; ls.set("lr-season", seasonPref); lastW = {}; renderWald(); } });
$("stages").innerHTML = [[1, "unter 1"], [2, "ab 1"], [3, "ab 2"], [4, "ab 4"], [5, "ab 6"]].map(q => `<span class="stg" title="${C.STAGES[q[0]]}"><svg viewBox="-46 -104 92 108" aria-hidden="true">${q[0] === 1 ? '<g transform="scale(2.6)"><use href="#tS"/></g>' : `<g transform="scale(${[0, 0, .42, .62, .82, 1][q[0]] * .6 + .4})">${q[0] === 5 ? '<ellipse cx="0" cy="-58" rx="62" ry="56" fill="url(#gGlow)"/><use href="#tRb"/>' : '<use href="#tR0"/>'}</g>`}</svg>${q[1]}</span>`).join("");

/* ---------- Erfolge ---------- */
function renderErfolge() {
  const tk = an.tk, got = an.ach.filter(a => a.at).length, tot = an.ach.length;
  let dots = ""; for (let k = 6; k >= 0; k--) { const key = C.addDays(tk, -k); dots += `<i class="${(entries.get(key) || 0) > 0 ? "on" : ""}${k === 0 ? " now" : ""}" title="${C.labelOf(key)}"></i>`; }
  const circ = 2 * Math.PI * 26, fr = got / tot;
  const pk = an.peak;
  $("trio").innerHTML =
    `<article class="card"><div class="big-num"><div class="flame${an.streak ? "" : " cold"}">${A.icon("flame")}</div><div><b>${an.streak}</b><span>${an.streak === 1 ? "Tag" : "Tage"} Serie${an.streakOpen ? " · heute noch offen" : ""}</span></div></div><div class="weekdots">${dots}</div><p class="note" style="margin-top:12px">Rekord: ${C.plural(an.best, "Tag", "Tage")} am Stück</p></article>` +
    `<article class="card"><div class="ringwrap"><svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="26" fill="none" stroke="rgba(255,255,255,.1)" stroke-width="7"/><circle cx="32" cy="32" r="26" fill="none" stroke="var(--tier)" stroke-width="7" stroke-linecap="round" stroke-dasharray="${(circ * fr).toFixed(1)} ${circ.toFixed(1)}" transform="rotate(-90 32 32)"/></svg><div class="big-num"><div><b>${got}<small style="font-size:20px;color:var(--ink2)"> / ${tot}</small></b><span>Erfolge freigeschaltet</span></div></div></div><p class="note">${an.ach.filter(a => !a.at).length ? "Nächster: " + esc(an.ach.filter(a => !a.at).sort((a, b) => b.frac - a.frac)[0].name) : "Alles geschafft."}</p></article>` +
    `<article class="card"><div class="ringwrap"><div style="width:64px;height:64px">${pk ? emblem(pk, "pk", { halo: false }) : ""}</div><div class="big-num"><div><b style="font-size:26px;color:${pk ? pk.tier.c : "var(--ink2)"}">${pk ? pk.name : "–"}</b><span>Höchster Rang bisher</span></div></div></div><p class="note">${an.peakKey ? "Erreicht am " + C.shortDate(an.peakKey) : "Kommt mit deinem ersten Eintrag."}</p></article>`;
  $("achList").innerHTML = Object.entries(C.CATS).map(([cat, info]) => {
    const list = an.ach.filter(a => a.cat === cat), n = list.filter(a => a.at).length;
    return `<div class="achgroup"><h3><span>${info.n}</span><span>${n} / ${list.length}</span></h3><div class="achgrid">${list.map(a => `<button type="button" class="ach${a.at ? "" : " locked"}" data-a="${a.id}">${A.badge(a, "g" + a.id, !!a.at)}<span class="n">${a.name}</span><span class="s">${a.at ? C.shortDate(a.at) : a.desc}</span>${a.at || !a.unit ? "" : `<span class="mini"><i style="width:${Math.max(3, a.frac * 100).toFixed(0)}%"></i></span>`}</button>`).join("")}</div></div>`;
  }).join("");
  renderSeasons(tk);
}
function renderSeasons(tk) {
  const p = C.parts(tk), cur = C.seasonStats(entries, p.y, p.m, tk), r = cur ? cur.rank : C.rankOf(0);
  const dim = new Date(p.y, p.m, 0).getDate(), left = dim - p.d;
  $("seasonCur").innerHTML = `<div>${emblem(r, "sc")}</div><div>
    <div class="label">${C.MONTHS[p.m - 1]} ${p.y} · läuft</div>
    <div class="srank" style="color:${r.tier.c}">${r.name}</div>
    <div class="smeta">${cur ? "Ø " + C.fmtB(cur.avg) + " Blöcke pro Woche" : "Deine erste Saison startet mit dem ersten Eintrag."}</div>
    <div class="meter thin"><i style="width:${(p.d / dim * 100).toFixed(1)}%;background:${r.tier.c}"></i></div>
    <div class="smeta">${left ? "Noch " + C.plural(left, "Tag", "Tage") + " in dieser Saison" : "Letzter Tag der Saison"}</div></div>`;
  const past = [];
  for (let i = 1; i <= 12; i++) { const d = new Date(p.y, p.m - 1 - i, 1), st = C.seasonStats(entries, d.getFullYear(), d.getMonth() + 1, tk); if (st) past.push(st); }
  $("seasonPast").innerHTML = past.map((st, j) => `<div class="scard">${emblem(st.rank, "sp" + j)}<div class="m">${C.MON_S[st.m - 1]} ${st.y}</div><div class="n" style="color:${st.rank.tier.c}">${st.rank.name}</div><div class="a">Ø ${C.fmtB(st.avg)} / Woche</div></div>`).join("");
  $("seasonPast").style.display = past.length ? "" : "none";
  $("seasonNote").textContent = "Die erste Saison zählt ab deinem ersten Eintrag." + (past.length ? "" : " Abgeschlossene Saisons sammeln sich hier ab dem Monatsende.");
}

/* ---------- Statistik ---------- */
const CAL = ["#2c2c2e", "#0f4426", "#146a3a", "#1f9a4f", "#30d158", "#a6f0b9"];
function drawChart() {
  if (view !== "statistik") return;
  const host = $("chart"), W = host.clientWidth, H = host.clientHeight;
  if (!W || !H) return;
  const tk = an.tk, series = [];
  for (let k = chartRange - 1; k >= 0; k--) { const key = C.addDays(tk, -k); series.push({ k: key, v: C.rolling(entries, key) / C.BLOCK }); }
  const narrow = W < 520, L = 30, Rm = narrow ? 8 : 104, T = 30, B = 26, n = series.length;
  const ymax = Math.max(14, Math.ceil((Math.max(...series.map(s => s.v)) + 3) / 2) * 2);
  const X = i => L + i * (W - L - Rm) / (n - 1), Y = v => T + (1 - v / ymax) * (H - T - B), F = A.F;
  const col = an.rank.tier.c;
  let g = `<defs><linearGradient id="ca" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col}" stop-opacity=".45"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></linearGradient></defs>`;
  g += `<line x1="${L}" x2="${W - Rm}" y1="${F(Y(0))}" y2="${F(Y(0))}" stroke="rgba(255,255,255,.14)"/><text x="${L - 8}" y="${F(Y(0) + 4)}" text-anchor="end">0</text>`;
  let lastLab = Y(0);
  C.TIERS.forEach(t => {
    if (t.t <= 0 || t.t > ymax) return;
    const yy = Y(t.t);
    g += `<line x1="${L}" x2="${W - Rm}" y1="${F(yy)}" y2="${F(yy)}" stroke="${t.c}" stroke-opacity=".3" stroke-dasharray="2 5" stroke-linecap="round"/>`;
    if (lastLab - yy < 15) return;
    lastLab = yy;
    g += `<text x="${L - 8}" y="${F(yy + 4)}" text-anchor="end">${t.t}</text>`;
    if (!narrow) g += `<text x="${W - Rm + 10}" y="${F(yy + 4)}" style="fill:${t.c}">${t.n}</text>`;
  });
  const pts = series.map((s, i) => F(X(i)) + "," + F(Y(s.v)));
  g += `<path d="M${F(X(0))},${F(Y(0))} L${pts.join(" L")} L${F(X(n - 1))},${F(Y(0))} Z" fill="url(#ca)"/>`;
  g += `<polyline points="${pts.join(" ")}" fill="none" stroke="${col}" stroke-width="${n > 120 ? 1.8 : 2.6}" stroke-linejoin="round" stroke-linecap="round"/>`;
  (narrow ? [0, .5, 1] : [0, .25, .5, .75, 1]).forEach(f => { const i = Math.round(f * (n - 1)); g += `<text x="${F(X(i))}" y="${H - 6}" text-anchor="${f === 0 ? "start" : f === 1 ? "end" : "middle"}">${C.labelOf(series[i].k).slice(3)}</text>`; });
  const last = series[n - 1];
  g += `<circle cx="${F(X(n - 1))}" cy="${F(Y(last.v))}" r="5.5" fill="${col}" stroke="#1c1c1e" stroke-width="2.5"/>`;
  host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Blöcke in den jeweils letzten 7 Tagen, aktuell ${C.nf1.format(last.v)}.">${g}<g id="chCur"></g><rect id="chHit" x="${L}" width="${W - Rm - L}" height="${H}" fill="transparent"/></svg>`;
  const cur = host.querySelector("#chCur"), hit = host.querySelector("#chHit");
  const show = e => {
    const b = host.getBoundingClientRect();
    const i = Math.max(0, Math.min(n - 1, Math.round((e.clientX - b.left - L) / (W - L - Rm) * (n - 1))));
    const sv = series[i], x = X(i), y = Y(sv.v), txt = C.labelOf(sv.k) + " · " + C.nf1.format(sv.v) + " Blöcke";
    const tw = txt.length * 6.8 + 20, bx = Math.max(0, Math.min(W - tw, x - tw / 2));
    cur.innerHTML = `<line x1="${F(x)}" x2="${F(x)}" y1="${T - 4}" y2="${F(Y(0))}" stroke="rgba(255,255,255,.35)"/><circle cx="${F(x)}" cy="${F(y)}" r="5" fill="${col}" stroke="#1c1c1e" stroke-width="2"/><rect x="${F(bx)}" y="0" width="${F(tw)}" height="22" rx="7" fill="#3a3a3c"/><text x="${F(bx + tw / 2)}" y="15" text-anchor="middle" style="fill:#fff">${txt}</text>`;
  };
  hit.addEventListener("pointermove", show); hit.addEventListener("pointerdown", show);
  hit.addEventListener("pointerleave", () => { cur.innerHTML = ""; });
}
function calendarSvg(tk) {
  const cell = 12, pitch = 15, L = 26, T = 18, weeks = 53;
  const start = C.addDays(C.addDays(tk, -C.dowMon(tk)), -7 * (weeks - 1));
  const W = L + weeks * pitch, H = T + 7 * pitch;
  let g = "", last = -9, prevM = -1;
  for (let w = 0; w < weeks; w++) {
    const ws = C.addDays(start, w * 7), pm = C.parts(ws).m;
    if (pm !== prevM) { if (w - last >= 3) { g += `<text x="${L + w * pitch}" y="11">${C.MON_S[pm - 1]}</text>`; last = w; } prevM = pm; }
    for (let d = 0; d < 7; d++) {
      const k = C.addDays(ws, d); if (k > tk) continue;
      const v = entries.get(k) || 0;
      g += `<rect data-k="${k}" x="${L + w * pitch}" y="${T + d * pitch}" width="${cell}" height="${cell}" rx="3.5" fill="${CAL[C.stageOf(v)]}"${k === tk ? ' stroke="#fff" stroke-width="1.5"' : ""}><title>${C.labelOf(k)}: ${v ? C.fmtB(v) + " " + C.blocksWord(v) : "nichts eingetragen"}</title></rect>`;
    }
  }
  [["Mo", 0], ["Mi", 2], ["Fr", 4], ["So", 6]].forEach(q => { g += `<text x="0" y="${T + q[1] * pitch + 10}">${q[0]}</text>`; });
  return `<svg class="cal" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Kalender der letzten 12 Monate">${g}</svg>`;
}
let calScrolled = false;
function renderStat() {
  const tk = an.tk, r = an.rank;
  document.querySelectorAll("#ranges button").forEach(b => b.setAttribute("aria-pressed", String(Number(b.dataset.r) === chartRange)));
  drawChart();
  const cw = $("calWrap");
  cw.innerHTML = calendarSvg(tk);
  if (!calScrolled) { cw.scrollLeft = cw.scrollWidth; calScrolled = true; }
  let maxDay = C.BLOCK * 4;
  for (let k = 0; k < 14; k++) maxDay = Math.max(maxDay, entries.get(C.addDays(tk, -k)) || 0);
  let dl = "";
  for (let k = 0; k < 14; k++) {
    const key = C.addDays(tk, -k), v = entries.get(key) || 0;
    dl += `<button type="button" class="day${k === 0 ? " now" : ""}" data-k="${key}" aria-label="${C.labelOf(key)}: ${v ? C.fmtB(v) + " " + C.blocksWord(v) : "nichts eingetragen"}. Bearbeiten"><span class="d">${C.relDay(key, tk)}</span><span class="track"><i style="width:${(v / maxDay * 100).toFixed(1)}%"></i></span><span class="v">${v ? C.fmtB(v) + "<small>" + C.fmtH(v) + "</small>" : "–"}</span></button>`;
  }
  $("days").innerHTML = dl;
  $("ladder").innerHTML = C.TIERS.map((t, i) => {
    const nxt = C.TIERS[i + 1], h = x => C.nf.format(Math.round(x * C.BLOCK / 6) / 10);
    const hrs = nxt ? h(t.t) + "–" + h(nxt.t) + " h" : "ab " + h(t.t) + " h";
    return `<tr${i === r.i ? ' class="cur"' : ""}><td><span class="tn">${emblem(C.tierRank(i), "l" + i, { glyph: false, halo: false })}${t.n}${i === r.i ? '<span class="you">Du</span>' : ""}</span></td><td class="num">ab ${t.t}</td><td class="num">${hrs}</td></tr>`;
  }).join("");
}
$("ranges").addEventListener("click", e => { const b = e.target.closest("button[data-r]"); if (b) { chartRange = Number(b.dataset.r); renderStat(); } });
["calWrap", "days"].forEach(id => $(id).addEventListener("click", e => { const t = e.target.closest("[data-k]"); if (t) openEdit(t.dataset.k); }));
$("calLegend").innerHTML = ["kein Eintrag", "unter 1 Block", "ab 1", "ab 2", "ab 4", "ab 6"].map((t, j) => `<span><i style="background:${CAL[j]}"></i>${t}</span>`).join("");

/* ---------- Sync-Status & Einstellungen ---------- */
function setSync(s) {
  syncState = s;
  const b = $("syncBtn");
  b.className = "iconbtn " + s.state;
  b.innerHTML = A.icon({ ok: "cloudOk", up: "cloudUp", off: "cloudOff", local: "device" }[s.state] || "cloudUp");
  b.title = s.text; b.setAttribute("aria-label", s.text);
  if (s.state === "ok" || s.state === "local") { if (!dataReady) { dataReady = true; render(); } }
}
$("syncBtn").addEventListener("click", () => toast({ icon: { ok: "cloudOk", up: "cloudUp", off: "cloudOff", local: "device" }[syncState.state], title: syncState.text || "Status unbekannt", text: store && store.user ? "Angemeldet als " + store.user.email : "" }));

function openSettings() {
  const u = store && store.user;
  openSheet("Einstellungen", `
    <div class="gtitle">Konto & Sync</div>
    <div class="group">
      <div class="row">${A.icon(u ? "cloudOk" : "device")}<span>${u ? "Angemeldet" : "Nur dieses Gerät"}</span><span class="sub" id="sUser"></span></div>
      <div class="row">${A.icon("info")}<span>Status</span><span class="sub" id="sState"></span></div>
      ${u ? `<button class="row danger" type="button" id="sOut">${A.icon("logout")}<span>Abmelden</span></button>` : ""}
    </div>
    <div class="gtitle">Erlebnis</div>
    <div class="group"><label class="row">${A.icon("bolt")}<span>Töne beim Aufstieg</span><input type="checkbox" id="sSound" class="tog"></label></div>
    <div class="gtitle">Daten</div>
    <div class="group">
      <button class="row" type="button" id="sExp">${A.icon("copy")}<span>Daten exportieren</span><span class="sub">als Text</span></button>
      <button class="row" type="button" id="sImp">${A.icon("download")}<span>Daten importieren</span></button>
    </div>
    <div id="sData"></div>
    <div class="gtitle">Als App installieren</div>
    <div class="group"><div class="row">${A.icon("share")}<span style="font-size:15px">iPad: in Safari auf Teilen, dann „Zum Home-Bildschirm“. PC: in Chrome oder Edge auf das Installieren-Symbol in der Adressleiste.</span></div></div>
    <p class="note" style="text-align:center">Lern-Ranked · ${C.plural(an.planted, "Eintrag", "Einträge")}</p>`, body => {
    body.querySelector("#sUser").textContent = u ? u.email : "lokal";
    body.querySelector("#sState").textContent = syncState.text;
    const snd = body.querySelector("#sSound"); snd.checked = ls.get("lr-sound", true);
    snd.addEventListener("change", () => { ls.set("lr-sound", snd.checked); if (snd.checked) rankSound(false); });
    const out = body.querySelector("#sOut");
    if (out) out.addEventListener("click", async () => { await store.signOut(); sheetClose(); });
    const area = body.querySelector("#sData");
    body.querySelector("#sExp").addEventListener("click", () => {
      const json = JSON.stringify(Object.fromEntries([...entries].sort()));
      area.innerHTML = `<textarea readonly aria-label="Exportierte Daten"></textarea><div class="btnrow"><button class="btn primary" type="button">${A.icon("copy")}Kopieren</button></div>`;
      const ta = area.querySelector("textarea"); ta.value = json;
      area.querySelector("button").addEventListener("click", async e => { try { await navigator.clipboard.writeText(json); e.currentTarget.lastChild.textContent = "Kopiert"; } catch (err) { ta.select(); } });
    });
    body.querySelector("#sImp").addEventListener("click", () => {
      area.innerHTML = `<textarea aria-label="Daten zum Importieren" placeholder='{"2026-11-23": 92}'></textarea><div class="btnrow"><button class="btn primary" type="button">${A.icon("download")}Importieren</button><span class="label" id="impMsg"></span></div>`;
      area.querySelector("button").addEventListener("click", async () => {
        const msg = area.querySelector("#impMsg");
        let m;
        try { m = cleanImport(JSON.parse(area.querySelector("textarea").value)); } catch (e) { msg.textContent = "Das ist kein gültiger Export."; return; }
        if (!m.size) { msg.textContent = "Keine Einträge gefunden."; return; }
        try { await store.importMap(m); msg.textContent = C.plural(m.size, "Eintrag", "Einträge") + " importiert."; } catch (e) { msg.textContent = "Import fehlgeschlagen."; }
      });
    });
  });
}
$("settingsBtn").addEventListener("click", openSettings);

/* ---------- Anmeldung ---------- */
let signUpMode = false;
const AUTH_ERR = {
  "auth/invalid-credential": "E-Mail oder Passwort stimmt nicht.", "auth/wrong-password": "E-Mail oder Passwort stimmt nicht.", "auth/user-not-found": "Zu dieser E-Mail gibt es kein Konto.",
  "auth/email-already-in-use": "Für diese E-Mail gibt es schon ein Konto. Melde dich an.", "auth/weak-password": "Das Passwort braucht mindestens 6 Zeichen.",
  "auth/invalid-email": "Bitte eine gültige E-Mail eingeben.", "auth/network-request-failed": "Keine Verbindung. Bist du online?", "auth/too-many-requests": "Zu viele Versuche. Warte kurz und versuch es nochmal.",
  "auth/operation-not-allowed": "E-Mail-Anmeldung ist in Firebase noch nicht aktiviert."
};
function showLogin(on) {
  $("login").hidden = !on;
  if (on) $("loginMedal").innerHTML = emblem(C.rankOf(45 * C.BLOCK), "login", { anim: true });
}
$("lToggle").addEventListener("click", () => {
  signUpMode = !signUpMode;
  $("lSubmit").textContent = signUpMode ? "Konto erstellen" : "Anmelden";
  $("lToggle").textContent = signUpMode ? "Ich habe schon ein Konto" : "Neues Konto erstellen";
  $("lPass").autocomplete = signUpMode ? "new-password" : "current-password";
  $("lErr").textContent = "";
});
$("lReset").addEventListener("click", async () => {
  const e = $("lEmail").value.trim();
  if (!e) { $("lErr").textContent = "Gib zuerst deine E-Mail ein."; return; }
  try { await store.reset(e); $("lErr").textContent = "Wir haben dir eine E-Mail zum Zurücksetzen geschickt."; } catch (err) { $("lErr").textContent = AUTH_ERR[err.code] || "Das hat nicht geklappt."; }
});
$("loginForm").addEventListener("submit", async ev => {
  ev.preventDefault();
  const e = $("lEmail").value.trim(), p = $("lPass").value;
  $("lErr").textContent = ""; $("lSubmit").disabled = true;
  try { await (signUpMode ? store.signUp(e, p) : store.signIn(e, p)); }
  catch (err) { $("lErr").textContent = AUTH_ERR[err && err.code] || "Das hat nicht geklappt (" + String(err && err.code || "Fehler").replace(/[<>&]/g, "") + ")."; }
  finally { $("lSubmit").disabled = false; }
});

/* ---------- Start ---------- */
document.querySelectorAll("[data-i]").forEach(el => { el.outerHTML = A.icon(el.dataset.i); });
$("settingsBtn").innerHTML = A.icon("gear");
setSync({ state: "up", text: "Lade …" });
ensureSprite();
go(VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : "heute", false);
render();

createStore({
  data(m) { entries = m; render(); },
  status: setSync,
  auth(user) { if (store && store.mode === "cloud") showLogin(!user); else if (!store) setTimeout(() => store && store.mode === "cloud" && showLogin(!user), 0); }
}).then(s => { store = s; if (s.mode === "cloud" && !s.user) showLogin(true); });

setInterval(() => { const tk = C.todayKey(); if (tk !== lastTk) { lastTk = tk; lastW = {}; render(); } }, 60000);
document.addEventListener("visibilitychange", () => { if (!document.hidden && C.todayKey() !== lastTk) { lastTk = C.todayKey(); lastW = {}; render(); } });
if ("serviceWorker" in navigator && location.protocol === "https:") {
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).catch(() => {});
  let reloaded = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (hadController && !reloaded) { reloaded = true; location.reload(); } });
}
