(() => {
  if (!new URLSearchParams(location.search).has("edit")) return;
  const C = window.CONFIG, R = () => window.__render();
  const el = (t, p = {}, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k); return e; };
  const get = (o, p) => p.split(".").reduce((a, k) => a && a[k], o);
  const set = (o, p, v) => { const ks = p.split("."), l = ks.pop(); ks.reduce((a, k) => a[k], o)[l] = v; };
  const fld = (label, path, area) => {
    const i = el(area ? "textarea" : "input", { value: get(C, path) || "" }); if (area) i.rows = 3;
    i.oninput = () => { set(C, path, i.value); R(); };
    return el("label", {}, label, i);
  };
  const btn = (txt, fn, cls = "btn sm") => el("button", { textContent: txt, onclick: fn, className: cls, type: "button" });
  const sec = (title, ...k) => el("details", {}, el("summary", { textContent: title }), ...k);
  const list = (arr, path, label, area, extra) => [
    ...arr.map((_, k) => el("div", { className: "item" }, fld(label, `${path}.${k}`, area), ...(extra ? extra(k) : []), btn("حذف", () => { arr.splice(k, 1); build(); R(); }))),
  ];
  const shrink = (file) => new Promise((res) => {
    const r = new FileReader();
    r.onload = () => { const im = new Image(); im.onload = () => { const s = Math.min(1, 1000 / Math.max(im.width, im.height)), c = el("canvas", { width: Math.round(im.width * s), height: Math.round(im.height * s) }); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL("image/jpeg", 0.82)); }; im.src = r.result; };
    r.readAsDataURL(file);
  });
  const msg = el("p", { id: "edMsg", role: "status" });
  const say = (t) => { msg.textContent = t; };

  function build() {
    const names = [["fromName", "اسم اللي بيهدي"], ["toName", "اسم المستلم"], ["title", "عنوان الصفحة"], ["intro.line", "جملة الافتتاح"], ["intro.sub", "سطر تحتها", 1], ["intro.button", "زرار الافتتاح"], ["hub.title", "عنوان الرئيسية"], ["hub.text", "نص الرئيسية", 1], ["memoriesTitle", "عنوان الذكريات"], ["detailsTitle", "عنوان الحاجات الصغيرة"], ["audio.title", "عنوان الصوت"], ["audio.note", "ملاحظة الصوت"], ["future.title", "عنوان الأمنية"], ["finale.title", "عنوان الظرف"]];
    const mem = C.memories.map((m, k) => el("div", { className: "item" },
      fld("العنوان", `memories.${k}.title`), fld("الحكاية", `memories.${k}.text`, 1), fld("وصف الصورة", `memories.${k}.alt`),
      fld("مسار الصورة (assets/images/…)", `memories.${k}.src`),
      el("label", {}, "أو ارفع صورة للمعاينة", el("input", { type: "file", accept: "image/*", onchange: async (e) => { const f = e.target.files[0]; if (!f) return; C.memories[k].src = await shrink(f); build(); R(); } })),
      btn("حذف الذكرى", () => { C.memories.splice(k, 1); build(); R(); })));
    $("edBody").replaceChildren(
      sec("الأسماء والعناوين", ...names.map(([p, l, a]) => fld(l, p, a))),
      sec("الذكريات", ...mem, btn("+ ذكرى جديدة", () => { C.memories.push({ src: "", alt: "", title: "ذكرى جديدة", text: "" }); build(); R(); }), el("p", { className: "note", textContent: "الصور المرفوعة بتتحول Base64 وبتكبّر config.js. للنشر الأفضل تحط الصورة في assets/images وتكتب مسارها." })),
      sec("حاجات بحبها فيك", ...list(C.details, "details", "الجملة", 1), btn("+ جملة", () => { C.details.push(""); build(); R(); })),
      sec("الصوت", fld("مسار الصوت (assets/audio/…)", "audio.src")),
      sec("أمنيتي ليك", ...list(C.future.paragraphs, "future.paragraphs", "الفقرة", 1), btn("+ فقرة", () => { C.future.paragraphs.push(""); build(); R(); })),
      sec("رسالة الظرف", fld("نص الرسالة", "finale.message", 1)));
  }
  const $ = (id) => document.getElementById(id);
  const toggle = (open) => { $("ed").classList.toggle("open", open); document.body.classList.toggle("editing", open); R(); };
  const save = () => { try { localStorage.setItem("giftConfig", JSON.stringify(C)); say("اتحفظ في المتصفح ✓"); } catch (e) { say("المساحة امتلت. استخدم مسارات الصور أو نزّل config.js."); } };
  const download = () => {
    const txt = "/* config.js: اتولّد من لوحة التعديل */\nwindow.CONFIG = " + JSON.stringify(C, null, 2) + ";\n";
    const a = el("a", { href: URL.createObjectURL(new Blob([txt], { type: "text/javascript" })), download: "config.js" });
    document.body.append(a); a.click(); a.remove(); say("نزل config.js. ارفعه مكان القديم على GitHub.");
  };
  const reset = () => { if (confirm("تمسح التعديلات المحفوظة في المتصفح وترجع لملف config.js؟")) { localStorage.removeItem("giftConfig"); location.reload(); } };
  const drawer = el("aside", { id: "ed", "aria-label": "لوحة التعديل" },
    el("header", {}, el("b", { textContent: "تعديل الهدية" }), btn("إغلاق", () => toggle(false))),
    el("div", { id: "edBody" }),
    el("div", { id: "edFoot" }, btn("حفظ في المتصفح", save, "btn main sm"), btn("تحميل config.js", download), btn("مسح المحفوظ", reset), msg));
  const fab = el("button", { id: "edFab", textContent: "✎", title: "تعديل الموقع", type: "button", onclick: () => toggle(!drawer.classList.contains("open")) });
  fab.setAttribute("aria-label", "فتح لوحة التعديل");
  document.body.append(drawer, fab);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && drawer.classList.contains("open") && !document.querySelector("dialog[open]")) toggle(false); });
  build();
})();
