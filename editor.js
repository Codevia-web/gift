(() => {
  const qs = new URLSearchParams(location.search);
  /* القلم ظاهر دايمًا. ?edit=off بيخبّيه على الجهاز ده، و?edit بيرجّعه */
  try {
    if (qs.get("edit") === "off") localStorage.setItem("giftHideEdit", "1");
    else if (qs.has("edit")) localStorage.removeItem("giftHideEdit");
    if (localStorage.getItem("giftHideEdit") === "1") return;
  } catch (e) {}
  document.body.classList.add("owner");
  const C = window.CONFIG, R = () => window.__render(), CL = window.CLOUD;
  const el = (t, p = {}, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k); return e; };
  const get = (o, p) => p.split(".").reduce((a, k) => a && a[k], o);
  const set = (o, p, v) => { const ks = p.split("."), l = ks.pop(); ks.reduce((a, k) => a[k], o)[l] = v; };
  const $ = (id) => document.getElementById(id);
  const msg = el("p", { id: "edMsg", role: "status" });
  const say = (t) => { msg.textContent = t; };
  let dirty = false;
  const mark = () => { if (!dirty) { dirty = true; say("فيه تعديلات لسه ما اتحفظتش. دوس حفظ ونشر."); } };
  const chg = () => { mark(); build(); R(); };
  window.addEventListener("beforeunload", (e) => { if (dirty) { e.preventDefault(); e.returnValue = ""; } });

  const fld = (label, path, area) => {
    const i = el(area ? "textarea" : "input", { value: get(C, path) || "" }); if (area) i.rows = 3;
    i.oninput = () => { set(C, path, i.value); mark(); R(); };
    return el("label", {}, label, i);
  };
  const btn = (txt, fn, cls = "btn sm") => el("button", { textContent: txt, onclick: fn, className: cls, type: "button" });
  const sec = (title, ...k) => el("details", {}, el("summary", { textContent: title }), ...k);
  const list = (arr, path, label, area) => arr.map((_, k) => el("div", { className: "item" }, fld(label, `${path}.${k}`, area), btn("حذف", () => { arr.splice(k, 1); chg(); })));

  /* رفع الملفات على Supabase Storage */
  const needLogin = () => { say("سجّل دخول الأول."); build(); };
  const shrink = (file, max, type = "image/jpeg") => new Promise((res, rej) => {
    const r = new FileReader(); r.onerror = rej;
    r.onload = () => {
      const im = new Image(); im.onerror = rej;
      im.onload = () => {
        const s = Math.min(1, max / Math.max(im.width, im.height)), c = el("canvas", { width: Math.round(im.width * s), height: Math.round(im.height * s) });
        c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
        c.toBlob((b) => (b ? res(b) : rej(new Error("canvas"))), type, 0.85);
      };
      im.src = r.result;
    };
    r.readAsDataURL(file);
  });
  const guard = async (fn) => {
    if (!CL.loggedIn()) { needLogin(); return null; }
    try { say("بيترفع…"); const u = await fn(); say("اترفع ✓ دوس حفظ ونشر."); return u; }
    catch (e) { if (e.message === "login") needLogin(); else say("الرفع فشل: " + e.message); return null; }
  };
  const upImg = (file, max, folder) => guard(async () => CL.upload(await shrink(file, max), "jpg", "image/jpeg", folder));
  const upPng = (file, max, folder) => guard(async () => CL.upload(await shrink(file, max, "image/png"), "png", "image/png", folder));
  const pngPicker = (label, max, folder, assign) => picker(label, "image/*", async (f) => { const u = await upPng(f, max, folder); if (u) { assign(u); chg(); } });
  /* مواضع الـ١٢ إطار على صورة الشجرة (نسب مئوية) */
  const SLOTS = [[37.9,20.7,-2],[52.2,21.1,2],[31.6,34.4,-4],[45.1,34.8,0],[58.9,34.5,4],[30.7,49.8,-4],[45.1,51.5,0],[59.7,50],[23.7,64,-4],[37.6,66.6,-1],[52.7,66.4,2],[66.6,64,4]].map(([x, y, r]) => ({ x, y, r, src: "", title: "", text: "" }));
  SLOTS[7].r = 4;
  const upFile = (file, folder) => guard(() => CL.upload(file, (file.name.split(".").pop() || "bin"), file.type, folder));
  const picker = (label, accept, onFile) => el("label", {}, label, el("input", { type: "file", accept, onchange: async (e) => { const f = e.target.files[0]; e.target.value = ""; if (f) await onFile(f); } }));
  const imgPicker = (label, max, folder, assign) => picker(label, "image/*", async (f) => { const u = await upImg(f, max, folder); if (u) { assign(u); chg(); } });
  const filePicker = (label, folder, assign) => picker(label, "audio/*", async (f) => { const u = await upFile(f, folder); if (u) { assign(u); chg(); } });

  const loginBox = () => {
    const em = el("input", { type: "email", autocomplete: "username" }), pw = el("input", { type: "password", autocomplete: "current-password" });
    const go = async () => { say("ثواني…"); try { await CL.login(em.value.trim(), pw.value); say("تم الدخول ✓"); build(); } catch (e) { say("الإيميل أو الباسورد غلط."); } };
    pw.onkeydown = (e) => { if (e.key === "Enter") go(); };
    return [el("p", { className: "note", textContent: "سجّل دخول بحساب صاحب الهدية عشان تقدر تحفظ وترفع صور وصوت." }), el("label", {}, "الإيميل", em), el("label", {}, "الباسورد", pw), btn("دخول", go, "btn main sm")];
  };

  function build() {
    const body = $("edBody"), opened = body ? [...body.querySelectorAll(":scope > details")].map((d) => d.open) : [];
    if (!CL.loggedIn()) { body.replaceChildren(...loginBox()); return; }
    const names = [["fromName", "اسم اللي بيهدي"], ["toName", "اسم المستلم"], ["title", "عنوان الصفحة"], ["intro.line", "جملة الافتتاح"], ["intro.sub", "سطر تحتها", 1], ["intro.button", "زرار الافتتاح"], ["hub.title", "عنوان الرئيسية"], ["hub.text", "نص الرئيسية", 1], ["memoriesTitle", "عنوان الذكريات"], ["tree.hint", "نص تحت الشجرة"], ["detailsTitle", "عنوان الحاجات الصغيرة"], ["audio.title", "عنوان الصوت"], ["audio.note", "ملاحظة الصوت"], ["future.title", "عنوان الأمنية"], ["finale.title", "عنوان الظرف"]];
    const mem = C.memories.map((m, k) => el("div", { className: "item" },
      fld("العنوان", `memories.${k}.title`), fld("الحكاية", `memories.${k}.text`, 1), fld("وصف الصورة", `memories.${k}.alt`),
      imgPicker("ارفع صورة", 1600, "memories", (u) => { C.memories[k].src = u; }),
      btn("شيل الصورة", () => { C.memories[k].src = ""; chg(); }),
      btn("حذف الذكرى", () => { C.memories.splice(k, 1); chg(); })));
    const slots = C.tree.slots.map((sl, k) => el("div", { className: "item" },
      el("b", { textContent: "إطار " + (k + 1) + (sl.src ? " ✓" : "") }),
      fld("العنوان (اختياري)", `tree.slots.${k}.title`), fld("الحكاية (اختياري)", `tree.slots.${k}.text`, 1),
      imgPicker("ارفع صورة", 900, "tree", (u) => { sl.src = u; }),
      btn("شيل الصورة", () => { sl.src = ""; chg(); })));
    body.replaceChildren(
      sec("الأسماء والعناوين", ...names.map(([p, l, a]) => fld(l, p, a))),
      sec("صورة الصندوق والشجرة",
        el("p", { className: "note", textContent: "ارفع صورة الصندوق (PNG شفاف) وصورة الشجرة. الاتنين بيتخزنوا على Supabase." }),
        pngPicker("ارفع صورة الصندوق", 900, "gift", (u) => { C.intro.giftImg = u; }),
        btn("رجّع الصندوق الأصلي", () => { C.intro.giftImg = ""; chg(); }),
        imgPicker("ارفع صورة الشجرة", 1400, "tree-bg", (u) => { C.tree.src = u; if (!C.tree.slots.length) C.tree.slots = JSON.parse(JSON.stringify(SLOTS)); }),
        btn("شيل الشجرة", () => { C.tree.src = ""; chg(); }),
        btn("رجّع مواضع الإطارات", () => { const old = C.tree.slots; C.tree.slots = JSON.parse(JSON.stringify(SLOTS)).map((s, i) => Object.assign(s, old[i] ? { src: old[i].src, title: old[i].title, text: old[i].text } : {})); chg(); }),
        el("p", { className: "note", textContent: (C.intro.giftImg ? "الصندوق ✓ " : "") + (C.tree.src ? "الشجرة ✓" : "") })),
      sec("شجرة الصور (١٢ إطار)", el("p", { className: "note", textContent: "تقدر كمان تدوس مباشرة على أي إطار في الشجرة وانت في وضع التعديل وترفع صورته." }), ...slots),
      sec("الموسيقى (القرص)", fld("اسم الأغنية", "music.title"),
        filePicker("ارفع الأغنية (mp3 / m4a)", "music", (u) => { C.music.src = u; }),
        imgPicker("ارفع صورتكم للقرص", 500, "disc", (u) => { C.music.cover = u; }),
        btn("شيل الأغنية", () => { C.music.src = ""; chg(); }),
        el("p", { className: "note", textContent: C.music.src ? "فيه أغنية مرفوعة ✓" : "لسه مفيش أغنية." })),
      sec("الذكريات", ...mem, btn("+ ذكرى جديدة", () => { C.memories.push({ src: "", alt: "", title: "ذكرى جديدة", text: "" }); chg(); })),
      sec("حاجات بحبها فيك", ...list(C.details, "details", "الجملة", 1), btn("+ جملة", () => { C.details.push(""); chg(); })),
      sec("الصوت", filePicker("ارفع الرسالة الصوتية", "voice", (u) => { C.audio.src = u; }), btn("شيل الصوت", () => { C.audio.src = ""; chg(); }),
        el("p", { className: "note", textContent: C.audio.src ? "فيه رسالة صوتية مرفوعة ✓" : "لسه مفيش رسالة صوتية." })),
      sec("أمنيتي ليك", ...list(C.future.paragraphs, "future.paragraphs", "الفقرة", 1), btn("+ فقرة", () => { C.future.paragraphs.push(""); chg(); })),
      sec("رسالة الظرف", fld("نص الرسالة", "finale.message", 1)));
    [...body.querySelectorAll(":scope > details")].forEach((d, i) => { d.open = !!opened[i]; });
  }

  const toggle = (open) => { $("ed").classList.toggle("open", open); document.body.classList.toggle("editing", open); const t = $("edTop"); if (t) t.setAttribute("aria-expanded", open); R(); };
  const save = async () => {
    if (!CL.loggedIn()) return needLogin();
    say("بيتحفظ…");
    try { await CL.save(C); dirty = false; say("اتحفظ ونزل على الموقع ✓"); }
    catch (e) { if (e.message === "login") needLogin(); else say(e.status === 401 || e.status === 403 ? "الحساب ده مش مصرّح له يحفظ." : "الحفظ فشل: " + e.message); }
  };
  const download = () => {
    const txt = "/* config.js: نسخة احتياطية من لوحة التعديل */\nwindow.CONFIG = " + JSON.stringify(C, null, 2) + ";\n";
    const a = el("a", { href: URL.createObjectURL(new Blob([txt], { type: "text/javascript" })), download: "config-backup.js" });
    document.body.append(a); a.click(); a.remove(); say("نزلت نسخة احتياطية.");
  };
  const discard = () => { if (!dirty || confirm("تلغي التعديلات اللي ما اتحفظتش؟")) { dirty = false; location.reload(); } };
  const logout = () => { if (!dirty || confirm("فيه تعديلات ما اتحفظتش. تخرج برضه؟")) { CL.logout(); build(); say("خرجت."); } };
  const drawer = el("aside", { id: "ed", "aria-label": "لوحة التعديل" },
    el("header", {}, el("b", { textContent: "تعديل الهدية" }), btn("إغلاق", () => toggle(false))),
    el("div", { id: "edBody" }),
    el("div", { id: "edFoot" }, btn("حفظ ونشر", save, "btn main sm"), btn("نسخة احتياطية", download), btn("إلغاء التعديلات", discard), btn("خروج", logout), msg));
  const top = el("button", { id: "edTop", className: "tbtn", textContent: "✎", type: "button", onclick: () => toggle(!drawer.classList.contains("open")) });
  top.setAttribute("aria-label", "تعديل الهدية"); top.title = "تعديل"; top.setAttribute("aria-expanded", "false"); top.setAttribute("aria-controls", "ed");
  $("topbar").append(top); document.body.append(drawer);
  window.__pickSlot = (k) => {
    if (!CL.loggedIn()) { needLogin(); return; }
    const p = el("input", { type: "file", accept: "image/*", hidden: true });
    p.onchange = async () => { const f = p.files[0]; p.remove(); if (!f) return; const u = await upImg(f, 900, "tree"); if (u) { C.tree.slots[k].src = u; chg(); } };
    document.body.append(p); p.click();
  };
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && drawer.classList.contains("open") && !document.querySelector("dialog[open]")) toggle(false); });
  build();
})();
