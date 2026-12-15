/* defaults.js: بيكمّل أي مفتاح ناقص في config.js بقيمة افتراضية (ما بيمسحش اللي موجود) */
(() => {
  const GEO = [[42.8,23.4,4.8],[57,23.9,-3.6],[36.3,37.9,5.7],[49.9,38.7,0],[63.6,37.3,-4.7],[35.3,53.2,4.9],[49.9,54.3,0],[64.4,52.7,-5.7],[28.7,66.6,5.7],[42.4,69.1,3.2],[57.5,69.1,-3.5],[71.3,66.8,-6.3]];
  const geo = ([x, y, r]) => ({ x, y, r, w: 9, h: 6.6, v: 2 });
  const SLOTS = GEO.map((g) => Object.assign(geo(g), { src: "", title: "", text: "" }));
  const D = {
    title: "هدية كريسماس ليك", fromName: "أنا", toName: "إنتِ",
    intro: { giftImg: "gift-box.png", line: "عندي ليكي هدية", sub: "جهزتها مخصوص عشانك", button: "افتحي الهدية", receiving: "بنفتح الهدية…" },
    hub: { title: "رحلتنا", text: "اختاري المحطة اللي تحبي تبدأي منها" },
    stations: ["الرئيسية", "ذكرياتنا", "حاجات صغيرة", "رسالة صوتية", "أمنيتي", "الظرف"],
    memoriesTitle: "ذكرياتنا", memoriesHint: "دوسي على أي صورة",
    memories: [],
    tree: { hint: "كل إطار على الشجرة فيه ذكرى", src: "tree.jpg", alt: "شجرة كريسماس", slots: SLOTS },
    detailsTitle: "حاجات بحبها فيكي", details: [],
    detailsButtons: { first: "وريني حاجة", next: "حاجة كمان", restart: "نبدأ من الأول" },
    audio: { title: "رسالة صوتية", note: "سماعات وسمعي", src: "" },
    future: { title: "أمنيتي ليكي", paragraphs: [] },
    finale: { title: "آخر حاجة", hint: "دوسي على الظرف", message: "كل سنة وإنتِ طيبة", restart: "نبدأ من الأول", again: "اقرئي الرسالة تاني", back: "رجوع للظرف" },
    music: {}, colors: {},
    ui: {
      prev: "رجوع", next: "اللي بعده", photoSpot: "مكان صورة", editBtn: "✎ تعديل",
      emptyMemories: "لسه مفيش ذكريات.", emptyDetails: "لسه مفيش حاجات.", emptyAudio: "لسه مفيش رسالة صوتية.",
      audioError: "الصوت ما اشتغلش.", playError: "ما قدرتش أشغل الصوت.",
      musicError: "الأغنية ما اشتغلتش.", emptyMusic: "", musicHint: "دوسي عشان تشغلي الأغنية", musicBlocked: "دوسي تاني عشان تشغلي الأغنية",
      counter: "{i} من {n}", waiting: "{n} حاجة مستنية"
    }
  };
  const plain = (o) => o && typeof o === "object" && !Array.isArray(o);
  const fill = (t, d) => { for (const k in d) { if (t[k] === undefined || t[k] === null) t[k] = d[k]; else if (plain(t[k]) && plain(d[k])) fill(t[k], d[k]); } return t; };
  const apply = () => {
    const C = window.CONFIG = fill(window.CONFIG || {}, JSON.parse(JSON.stringify(D)));
    if (!C.intro.giftImg) C.intro.giftImg = D.intro.giftImg;
    if (!C.tree.src) C.tree.src = D.tree.src;
    if (!C.tree.slots || !C.tree.slots.length) C.tree.slots = JSON.parse(JSON.stringify(SLOTS));
    /* تحديث مواضع الإطارات القديمة مع الإبقاء على الصور والنصوص */
    C.tree.slots = C.tree.slots.map((s, k) => (s.v === 2 || !GEO[k]) ? s : Object.assign({}, s, geo(GEO[k])));
  };
  window.__applyDefaults = apply; apply();

  /* صندوق أخطاء صغير للتشخيص */
  addEventListener("error", (e) => {
    let b = document.getElementById("errBox");
    if (!b) { b = document.createElement("pre"); b.id = "errBox"; b.style.cssText = "position:fixed;z-index:99999;left:8px;right:8px;bottom:8px;margin:0;padding:8px;background:#600;color:#fff;font:12px/1.4 monospace;direction:ltr;white-space:pre-wrap;border-radius:8px"; document.body.append(b); }
    b.textContent += (e.filename || "").split("/").pop() + ":" + e.lineno + " " + e.message + "\n";
  });
})();
