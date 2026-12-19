/* cloud.js: ربط الموقع بـ Supabase. كل هدية ليها اسم (slug) وصاحب ليه باسورد.
   اللينك: https://codevia-web.github.io/gift/?u=اسم-الهدية */
(() => {
  /* ===== املا السطرين دول من Supabase: Project Settings → API ===== */
  const SB_URL = "https://yrwmutsqragrziefbgqo.supabase.co";
  const SB_KEY = "sb_publishable_MocFldnJickp0QdNT_UNlg_1t8VSsrJ"; // مفتاح عام (مسموح يبقى ظاهر)
  const BUCKET = "gift-media";
  const DOMAIN = "gift.codevia.app";      // دومين وهمي لإيميل كل يوزر: اسم@DOMAIN (لازم يطابق الـ SQL)

  const ready = !/^YOUR-/.test(SB_URL) && !/^YOUR-/.test(SB_KEY);
  const slug = (new URLSearchParams(location.search).get("u") || "").toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 40);
  const SKEY = "giftSession:" + slug;
  let ses = null;
  try { ses = JSON.parse(localStorage.getItem(SKEY) || "null"); } catch (e) {}
  const keep = () => { try { ses ? localStorage.setItem(SKEY, JSON.stringify(ses)) : localStorage.removeItem(SKEY); } catch (e) {} };
  const fail = (m, status) => Object.assign(new Error(m), { status });

  const msgBox = (text, retry, logo) => {
    const d = document.createElement("div");
    d.style.cssText = "position:fixed;inset:0;z-index:200;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:24px;text-align:center;background:#07140f;color:#f6efe0;font:18px/1.9 'Noto Sans Arabic',Tahoma,sans-serif";
    if (logo) { const i = document.createElement("img"); i.src = "codevia-logo.svg"; i.alt = "codevia"; i.width = i.height = 96; i.style.cssText = "border-radius:50%;box-shadow:0 0 0 2px rgba(165,124,245,.55)"; d.append(i); }
    const p = document.createElement("p"); p.textContent = text; p.style.maxWidth = "26rem"; d.append(p);
    if (retry) { const b = document.createElement("button"); b.textContent = "حاول تاني"; b.className = "btn main"; b.onclick = () => location.reload(); p.after(b); }
    document.body.append(d);
    return new Promise(() => {}); /* الموقع يقف هنا */
  };

  const setSession = (j) => {
    ses = { access: j.access_token, refresh: j.refresh_token, exp: Date.now() + (j.expires_in || 3600) * 1000, email: (j.user && j.user.email) || "" };
    keep();
  };
  const authReq = async (grant, body) => {
    const r = await fetch(`${SB_URL}/auth/v1/token?grant_type=${grant}`, { method: "POST", headers: { apikey: SB_KEY, "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw fail(j.error_description || j.msg || "auth", r.status);
    setSession(j);
  };
  const token = async () => {
    if (!ses) throw fail("login");
    if (ses.exp - Date.now() < 60000) {
      try { await authReq("refresh_token", { refresh_token: ses.refresh }); } catch (e) { ses = null; keep(); throw fail("login"); }
    }
    return ses.access;
  };
  const rest = async (path, opt = {}) => {
    const h = { apikey: SB_KEY, ...(opt.headers || {}) };
    if (opt.auth) h.Authorization = "Bearer " + (await token());
    const r = await fetch(SB_URL + path, { ...opt, headers: h });
    if (r.status === 401 && opt.auth) { ses = null; keep(); throw fail("login", 401); }
    return r;
  };

  window.CLOUD = {
    slug, ready,
    canEdit: ready && !!slug,
    link: () => location.origin + location.pathname + "?u=" + slug,
    loggedIn: () => !!ses && !!slug,

    /* تحميل بيانات الهدية. من غير اسم في اللينك الموقع بيفتح بالإعدادات الافتراضية (config.js) */
    async load(C) {
      if (!ready) return;
      /* اللينك الأساسي مقفول: لازم اسم يوزر في اللينك (?u=اسم) */
      if (!slug) return msgBox("الصفحة دي محتاجة لينك هدية خاص. افتح اللينك اللي اتبعتلك.", false, true);
      let rows;
      try {
        const r = await rest(`/rest/v1/gifts?slug=eq.${slug}&select=config`);
        if (!r.ok) throw new Error(r.status);
        rows = await r.json();
      } catch (e) { return msgBox("مش قادرين نوصل للهدية دلوقتي. اتأكد من النت وجرب تاني.", true); }
      if (!rows.length) return msgBox("الهدية دي مش موجودة. اتأكد من اللينك.");
      Object.keys(C).forEach((k) => delete C[k]);
      Object.assign(C, rows[0].config || {});
    },

    /* الدخول: اسم الهدية من اللينك + الباسورد (أو إيميل كامل لو مفيش اسم) */
    async login(id, pw) {
      if (!ready) throw fail("not-ready");
      const email = slug ? `${slug}@${DOMAIN}` : id.includes("@") ? id : `${id.toLowerCase()}@${DOMAIN}`;
      await authReq("password", { email, password: pw });
    },
    logout() { ses = null; keep(); },

    async save(C) {
      if (!ses) throw fail("login");
      const r = await rest(`/rest/v1/gifts?slug=eq.${slug}`, { method: "PATCH", auth: true, headers: { "Content-Type": "application/json", Prefer: "return=representation" }, body: JSON.stringify({ config: C }) });
      if (!r.ok) throw fail("save", r.status);
      const rows = await r.json();
      if (!rows.length) throw fail("forbidden", 403);
    },

    /* رفع صورة أو صوت. بيرجّع اللينك العام */
    async upload(file, ext, type, folder) {
      if (!ses) throw fail("login");
      const name = Date.now().toString(36) + Math.random().toString(36).slice(2, 7) + "." + String(ext).toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5);
      const path = `${slug}/${folder || "misc"}/${name}`;
      const r = await rest(`/storage/v1/object/${BUCKET}/${path}`, { method: "POST", auth: true, headers: { "Content-Type": type || "application/octet-stream", "cache-control": "max-age=31536000" }, body: file });
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw fail(j.message || "upload " + r.status, r.status); }
      return `${SB_URL}/storage/v1/object/public/${BUCKET}/${path}`;
    }
  };
})();
