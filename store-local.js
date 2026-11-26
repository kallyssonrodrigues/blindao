// Modo demonstração (abrir com ?demo=1): guarda tudo só neste navegador, sem Firebase.
const K = "blindao-demo";
const load = () => { try { return JSON.parse(localStorage.getItem(K)) || {}; } catch { return {}; } };
let data = load();
const subs = [];
function save() {
  try { localStorage.setItem(K, JSON.stringify(data)); } catch {}
  subs.forEach(f => f());
}
const user = { uid: "demo", email: "demo@blindao" };

export const store = {
  kind: "demo",
  onAuth(cb) { setTimeout(() => cb(data.logged ? user : null), 0); this._auth = cb; return () => {}; },
  async signUp() { data.logged = true; save(); this._auth(user); },
  async signIn() { data.logged = true; save(); this._auth(user); },
  async signOut() { data.logged = false; save(); this._auth(null); },
  async resetPw() {},
  watchProfile(uid, cb) {
    const f = () => cb(data.profile || null, false);
    subs.push(f); setTimeout(f, 0); return () => {};
  },
  async saveProfile(uid, p) { data.profile = { ...(data.profile || {}), ...p }; save(); },
  watchCol(uid, col, cb) {
    const f = () => cb(Object.entries((data.cols || {})[col] || {}).map(([id, v]) => ({ id, ...v })), false);
    subs.push(f); setTimeout(f, 0); return () => {};
  },
  put(uid, col, id, v) { data.cols = data.cols || {}; (data.cols[col] = data.cols[col] || {})[id] = v; save(); },
  del(uid, col, id) { if (data.cols && data.cols[col]) { delete data.cols[col][id]; save(); } }
};
