/* Lern-Ranked – Speicher: Firebase (Sync) oder lokal im Browser */
import { firebaseConfig } from "./config.js";
import { KEY_RE } from "./core.js";

const LOCAL_KEY = "lernrang-days";
const clean = obj => new Map(Object.entries(obj || {}).filter(([k, v]) => KEY_RE.test(k) && typeof v === "number" && v > 0 && v <= 1440));
function readLocal() { try { return clean(JSON.parse(localStorage.getItem(LOCAL_KEY) || "{}")); } catch (e) { return new Map(); } }
function writeLocal(m) { try { localStorage.setItem(LOCAL_KEY, JSON.stringify(Object.fromEntries(m))); } catch (e) {} }

/* Ereignisse: data(Map), status({state,text}), auth({user}|null) */
export async function createStore(on) {
  const cloud = !!(firebaseConfig && firebaseConfig.apiKey);
  if (!cloud) return localStore(on);
  let fb;
  try { fb = await import("./vendor/firebase.js"); }
  catch (e) { on.status({ state: "off", text: "Sync-Modul konnte nicht geladen werden. Du arbeitest lokal." }); return localStore(on); }
  const app = fb.initializeApp(firebaseConfig);
  const auth = fb.getAuth(app);
  let db;
  try { db = fb.initializeFirestore(app, { localCache: fb.persistentLocalCache({ tabManager: fb.persistentMultipleTabManager() }) }); }
  catch (e) { db = fb.initializeFirestore(app, {}); }
  let unsub = null, uid = null, pending = false, fromCache = true;
  const status = () => {
    if (!uid) return;
    if (!navigator.onLine) on.status({ state: "off", text: "Offline. Deine Einträge werden synchronisiert, sobald du wieder online bist." });
    else if (pending) on.status({ state: "up", text: "Synchronisiere …" });
    else if (fromCache) on.status({ state: "up", text: "Verbinde …" });
    else on.status({ state: "ok", text: "Alles synchronisiert" });
  };
  addEventListener("online", status); addEventListener("offline", status);
  const api = {
    mode: "cloud", user: null,
    save(k, min) { return fb.setDoc(fb.doc(db, "users", uid, "days", k), { date: k, minutes: min, updatedAt: new Date().toISOString() }); },
    del(k) { return fb.deleteDoc(fb.doc(db, "users", uid, "days", k)); },
    async importMap(m) { const b = fb.writeBatch(db); m.forEach((v, k) => b.set(fb.doc(db, "users", uid, "days", k), { date: k, minutes: v, updatedAt: new Date().toISOString() })); await b.commit(); },
    signIn: (e, p) => fb.signInWithEmailAndPassword(auth, e, p),
    signUp: (e, p) => fb.createUserWithEmailAndPassword(auth, e, p),
    reset: e => fb.sendPasswordResetEmail(auth, e),
    signOut: () => fb.signOut(auth)
  };
  fb.onAuthStateChanged(auth, user => {
    if (unsub) { unsub(); unsub = null; }
    uid = user ? user.uid : null; api.user = user ? { email: user.email } : null;
    on.auth(api.user);
    if (!user) return;
    let firstSnap = true;
    unsub = fb.onSnapshot(fb.collection(db, "users", uid, "days"), { includeMetadataChanges: true }, snap => {
      const m = new Map();
      snap.docs.forEach(d => { const v = d.data(); if (KEY_RE.test(d.id) && v && typeof v.minutes === "number") m.set(d.id, v.minutes); });
      pending = snap.metadata.hasPendingWrites; fromCache = snap.metadata.fromCache;
      if (firstSnap && !fromCache && m.size === 0) {
        const local = readLocal();
        if (local.size) api.importMap(local).catch(() => {});
      }
      if (!fromCache) firstSnap = false;
      on.data(m); status();
    }, err => on.status({ state: "off", text: "Sync-Fehler (" + String(err && err.code || "unbekannt").replace(/[^\w/-]/g, "") + "). Lade die App neu." }));
  });
  return api;
}

function localStore(on) {
  let m = readLocal();
  const api = {
    mode: "local", user: null,
    async save(k, min) { m = new Map(m); m.set(k, min); writeLocal(m); on.data(m); },
    async del(k) { m = new Map(m); m.delete(k); writeLocal(m); on.data(m); },
    async importMap(x) { m = new Map(m); x.forEach((v, k) => m.set(k, v)); writeLocal(m); on.data(m); }
  };
  on.auth(null);
  setTimeout(() => { on.data(m); on.status({ state: "local", text: "Nur auf diesem Gerät gespeichert" }); }, 0);
  return api;
}

export { clean as cleanImport };
