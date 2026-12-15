(() => {
  const qs = new URLSearchParams(location.search);
  const C = window.CONFIG;
  let started = false;
  const isOwner = () => { try { return localStorage.getItem("giftOwner") === "1"; } catch (e) { return false; } };
  const setOwner = (v) => { try { v ? localStorage.setItem("giftOwner", "1") : localStorage.removeItem("giftOwner"); } catch (e) {} };

  if (qs.get("edit") === "off") { setOwner(false); return; }
  if (qs.has("edit")) setOwner(true);
  if (qs.has("edit") || isOwner()) return init();

  /* فتح التعديل من جوا الموقع: دوس ٥ مرات ورا بعض على عنوان الصفحة الأولى */
  let n = 0, t = 0;
  document.addEventListener("click", (e) => {
    if (started || !e.target.closest("#introTitle")) return;
    const now = Date.now(); n = now - t < 1500 ? n + 1 : 1; t = now;
    if (n >= 5) { setOwner(true); init(); }
  });

  function init() {
    if (started) return; started = true;
    document.body.classList.add("owner");
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

    const R = () => { window.__render(); autosave(); };
    const $ = (id) => document.getElementById(id);
    const el = (tag, p = {}, ...k) => { const e = Object.assign(document.createElement(tag), p); e.append(...k); return e; };
    const get = (o, p) => p.split(".").reduce((a, k) => a && a[k], o);
    const set = (o, p, v) => { const ks = p.split("."), l = ks.pop(); ks.reduce((a, k) => a[k], o)[l] = v; };
    const msg = el("p", { id: "edMsg", role: "status" });
    const say = (t) => { msg.textContent = t; };

    /* حفظ تلقائي: النصوص في localStorage، والصور والأغاني في IndexedDB */
    let timer = 0;
    function autosave() { clearTimeout(timer); timer = setTimeout(() => save(true), 400); }
    function save(auto) {
      try { localStorage.setItem("giftConfig", JSON.stringify(C)); say(auto ? "اتحفظ تلقائيًا ✓" : "اتحفظ في المتصفح ✓"); }
      catch (e) { say("المساحة امتلت. شيل شوية صور قديمة."); }
    }

    /* رفع الملفات */
    const toBlob = (file, max) => new Promise((res, rej) => {
      const url = URL.createObjectURL(file), im = new Image();
      im.onload = () => {
        const s = Math.min(1, max / Math.max(im.width, im.height)), c = el("canvas", { width: Math.round(im.width * s), height: Math.round(im.height * s) });
        c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        c.toBlob((b) => (b ? res(b) : rej(new Error("blob"))), "image/jpeg", 0.85);
      };
      im.onerror = () => rej(new Error("img")); im.src = url;
    });
    const putImg = async (file, max = 1000) => { try { return await window.__media.add(await toBlob(file, max)); } catch (e) { say("ماقدرتش أحفظ الصورة. جرب صورة تانية."); return null; } };
    const putFile = async (file) => { try { return await window.__media.add(file); } catch (e) { say("ماقدرتش أحفظ الملف على الجهاز."); return null; } };
    const upload = (label, accept, apply) => el("label", {}, label, el("input", { type: "file", accept, onchange: async (e) => { const f = e.target.files[0]; if (!f) return; const id = await apply(f); if (id) { build(); R(); } } }));

    const fld = (label, path, area) => {
      const i = el(area ? "textarea" : "input", { value: get(C, path) || "" }); if (area) i.rows = 3;
      i.oninput = () => { set(C, path, i.value); R(); };
      return el("label", {}, label, i);
    };
    const btn = (txt, fn, cls = "btn sm") => el("button", { textContent: txt, onclick: fn, className: cls, type: "button" });
    const sec = (title, ...k) => el("details", {}, el("summary", { textContent: title }), ...k);
    const list = (arr, path, label, area) => arr.map((_, k) => el("div", { className: "item" }, fld(label, `${path}.${k}`, area), btn("حذف", () => { arr.splice(k, 1); build(); R(); })));
    const srcNote = (v) => (typeof v === "string" && v.startsWith("idb:") ? "✓ مرفوعة من جهازك" : "");

    function build() {
      const names = [["fromName", "اسم اللي بيهدي"], ["toName", "اسم المستلم"], ["title", "عنوان الصفحة"], ["intro.line", "جملة الافتتاح"], ["intro.sub", "سطر تحتها", 1], ["intro.button", "زرار الافتتاح"], ["hub.title", "عنوان الرئيسية"], ["hub.text", "نص الرئيسية", 1], ["memoriesTitle", "عنوان الذكريات"], ["tree.hint", "نص تحت الشجرة"], ["detailsTitle", "عنوان الحاجات الصغيرة"], ["audio.title", "عنوان الصوت"], ["audio.note", "ملاحظة الصوت"], ["future.title", "عنوان الأمنية"], ["finale.title", "عنوان الظرف"]];
      const slots = C.tree.slots.map((sl, k) => el("div", { className: "item" },
        el("b", { textContent: "إطار " + (k + 1) + (sl.src ? " ✓" : "") }),
        fld("العنوان (اختياري)", `tree.slots.${k}.title`), fld("الحكاية (اختياري)", `tree.slots.${k}.text`, 1),
        upload("ارفع صورة من جهازك", "image/*", async (f) => { const id = await putImg(f, 700); if (id) sl.src = id; return id; }),
        btn("شيل الصورة", () => { sl.src = ""; build(); R(); })));
      const mem = C.memories.map((m, k) => el("div", { className: "item" },
        fld("العنوان", `memories.${k}.title`), fld("الحكاية", `memories.${k}.text`, 1), fld("وصف الصورة", `memories.${k}.alt`),
        upload("ارفع صورة من جهازك " + srcNote(m.src), "image/*", async (f) => { const id = await putImg(f); if (id) m.src = id; return id; }),
        btn("حذف الذكرى", () => { C.memories.splice(k, 1); build(); R(); })));
      $("edBody").replaceChildren(
        sec("الأسماء والعناوين", ...names.map(([p, l, a]) => fld(l, p, a))),
        sec("شجرة الصور (١٢ إطار)", el("p", { className: "note", textContent: "تقدر كمان تدوس مباشرة على أي إطار في الشجرة وانت فاتح لوحة التعديل وترفع صورته." }), ...slots),
        sec("الموسيقى (القرص)",
          upload("ارفع الأغنية من جهازك " + srcNote(C.music.src), "audio/*", async (f) => { const id = await putFile(f); if (id) C.music.src = id; return id; }),
          fld("أو مسار الأغنية (assets/audio/…)", "music.src"), fld("اسم الأغنية", "music.title"),
          upload("ارفع صورتكم للقرص " + srcNote(C.music.cover), "image/*", async (f) => { const id = await putImg(f, 400); if (id) C.music.cover = id; return id; }),
          btn("شيل الأغنية", () => { C.music.src = ""; build(); R(); })),
        sec("الذكريات", ...mem, btn("+ ذكرى جديدة", () => { C.memories.push({ src: "", alt: "", title: "ذكرى جديدة", text: "" }); build(); R(); })),
        sec("حاجات بحبها فيك", ...list(C.details, "details", "الجملة", 1), btn("+ جملة", () => { C.details.push(""); build(); R(); })),
        sec("الصوت (رسالتك)",
          upload("ارفع الرسالة الصوتية من جهازك " + srcNote(C.audio.src), "audio/*", async (f) => { const id = await putFile(f); if (id) C.audio.src = id; return id; }),
          fld("أو مسار الصوت (assets/audio/…)", "audio.src")),
        sec("أمنيتي ليك", ...list(C.future.paragraphs, "future.paragraphs", "الفقرة", 1), btn("+ فقرة", () => { C.future.paragraphs.push(""); build(); R(); })),
        sec("رسالة الظرف", fld("نص الرسالة", "finale.message", 1)));
    }

    const toggle = (open) => { $("ed").classList.toggle("open", open); document.body.classList.toggle("editing", open); const b = $("edTop"); if (b) b.setAttribute("aria-expanded", open); window.__render(); };

    const toDataURL = (b) => new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(b); });
    const download = async () => {
      const copy = JSON.parse(JSON.stringify(C)); let skipped = 0;
      const walk = async (o) => { for (const k of Object.keys(o)) { const v = o[k]; if (typeof v === "string" && v.startsWith("idb:")) { const b = await window.__media.blob(v).catch(() => null); if (b && b.type.startsWith("image/")) o[k] = await toDataURL(b); else { o[k] = ""; skipped++; } } else if (v && typeof v === "object") await walk(v); } };
      await walk(copy);
      const txt = "/* config.js: اتولّد من لوحة التعديل */\nwindow.CONFIG = " + JSON.stringify(copy, null, 2) + ";\n";
      const a = el("a", { href: URL.createObjectURL(new Blob([txt], { type: "text/javascript" })), download: "config.js" });
      document.body.append(a); a.click(); a.remove();
      say(skipped ? `نزل config.js. فيه ${skipped} ملف صوتي لازم ترفعه في assets/audio وتكتب مساره.` : "نزل config.js. ارفعه مكان القديم على GitHub.");
    };
    const reset = () => { if (confirm("تمسح كل اللي اتحفظ على المتصفح ده (النصوص والصور والأغاني)؟")) { localStorage.removeItem("giftConfig"); try { indexedDB.deleteDatabase("giftMedia"); } catch (e) {} setTimeout(() => location.reload(), 300); } };

    const drawer = el("aside", { id: "ed", "aria-label": "لوحة التعديل" },
      el("header", {}, el("b", { textContent: "تعديل الهدية" }), btn("إغلاق", () => toggle(false))),
      el("div", { id: "edBody" }),
      el("div", { id: "edFoot" }, el("p", { className: "note", textContent: "كل تعديل بيتحفظ لوحده على المتصفح ده." }), btn("تحميل config.js", download), btn("مسح المحفوظ", reset), msg));
    const top = el("button", { id: "edTop", className: "tbtn", textContent: C.ui.editBtn || "✎ تعديل", type: "button", onclick: () => toggle(!drawer.classList.contains("open")) });
    top.setAttribute("aria-expanded", "false"); top.setAttribute("aria-controls", "ed");
    $("topbar").append(top); document.body.append(drawer);
    const picker = el("input", { type: "file", accept: "image/*", hidden: true }); document.body.append(picker);
    window.__pickSlot = (k) => { picker.onchange = async () => { const f = picker.files[0]; picker.value = ""; if (!f) return; const id = await putImg(f, 700); if (id) { C.tree.slots[k].src = id; build(); R(); } }; picker.click(); };
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && drawer.classList.contains("open") && !document.querySelector("dialog[open]")) toggle(false); });
    build();
  }
})();
