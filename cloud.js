/* cloud.js: ربط الموقع بـ Supabase (قراءة للكل، كتابة ورفع لصاحب الهدية بس) */
(() => {
  const BASE = "https://wqkavnazzzwoszyajvnd.supabase.co";
  const KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Indxa2F2bmF6enp3b3N6eWFqdm5kIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTczNDUxMDksImV4cCI6MjExMjkyMTEwOX0.MeHn0N_XUzI3XYsefbUrmKQzmpWKlouvN1jFZK6PhIE";
  const BUCKET = "gift", SKEY = "giftSession";
  let sess = null;
  try { sess = JSON.parse(localStorage.getItem(SKEY) || "null"); } catch (e) {}
  const store = (s) => { sess = s; try { s ? localStorage.setItem(SKEY, JSON.stringify(s)) : localStorage.removeItem(SKEY); } catch (e) {} };
  const hdr = (token) => ({ apikey: KEY, Authorization: "Bearer " + (token || KEY) });
  const keep = (d, email) => store({ access_token: d.access_token, refresh_token: d.refresh_token, expires_at: d.expires_at || Math.floor(Date.now() / 1000) + (d.expires_in || 3600), email: email || (sess && sess.email) || "" });

  const token = async () => {
    if (!sess) throw new Error("login");
    if (sess.expires_at * 1000 - Date.now() > 60000) return sess.access_token;
    const r = await fetch(BASE + "/auth/v1/token?grant_type=refresh_token", { method: "POST", headers: { ...hdr(), "Content-Type": "application/json" }, body: JSON.stringify({ refresh_token: sess.refresh_token }) });
    if (!r.ok) { store(null); throw new Error("login"); }
    keep(await r.json());
    return sess.access_token;
  };

  const fail = async (r) => { let m = r.status + ""; try { const j = await r.json(); m = j.message || j.msg || j.error || m; } catch (e) {} const e = new Error(m); e.status = r.status; throw e; };

  window.CLOUD = {
    loggedIn: () => !!sess,
    email: () => (sess && sess.email) || "",

    /* بيجيب الإعدادات المنشورة ويدمجها فوق config.js. لو فشل بيكمّل بملف config.js عادي */
    async load(C) {
      try {
        const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 5000);
        const r = await fetch(BASE + "/rest/v1/gift_config?id=eq.1&select=data", { headers: hdr(), cache: "no-store", signal: ctl.signal });
        clearTimeout(t);
        if (!r.ok) return false;
        const rows = await r.json();
        const d = rows[0] && rows[0].data;
        if (d && Object.keys(d).length) { Object.assign(C, d); return true; }
      } catch (e) {}
      return false;
    },

    async login(email, password) {
      const r = await fetch(BASE + "/auth/v1/token?grant_type=password", { method: "POST", headers: { ...hdr(), "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
      if (!r.ok) await fail(r);
      keep(await r.json(), email);
    },
    logout() { store(null); },

    async save(C) {
      const tk = await token();
      const r = await fetch(BASE + "/rest/v1/gift_config", { method: "POST", headers: { ...hdr(tk), "Content-Type": "application/json", Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify([{ id: 1, data: C, updated_at: new Date().toISOString() }]) });
      if (!r.ok) await fail(r);
    },

    /* بيرفع ملف (صورة/صوت) على Storage ويرجّع الرابط العام */
    async upload(blob, ext, type, folder) {
      const tk = await token();
      const safe = String(ext || "bin").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5) || "bin";
      const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${safe}`;
      const r = await fetch(`${BASE}/storage/v1/object/${BUCKET}/${path}`, { method: "POST", headers: { ...hdr(tk), "Content-Type": type || blob.type || "application/octet-stream", "x-upsert": "false" }, body: blob });
      if (!r.ok) await fail(r);
      return `${BASE}/storage/v1/object/public/${BUCKET}/${path}`;
    }
  };
})();
