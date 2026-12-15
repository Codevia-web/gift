/* defaults.js: بيكمّل أي مفتاح ناقص في config.js بقيمة افتراضية (ما بيمسحش اللي موجود) */
(() => {
  const D = {
    title: "هدية كريسماس ليك", fromName: "أنا", toName: "إنتِ",
    intro: { line: "عندي ليكي هدية", sub: "جهزتها مخصوص عشانك", button: "افتحي الهدية", receiving: "بنفتح الهدية…" },
    hub: { title: "رحلتنا", text: "اختاري المحطة اللي تحبي تبدأي منها" },
    stations: ["الرئيسية", "ذكرياتنا", "حاجات صغيرة", "رسالة صوتية", "أمنيتي", "الظرف"],
    memoriesTitle: "ذكرياتنا", memoriesHint: "دوسي على أي صورة",
    memories: [],
    tree: { hint: "كل إطار على الشجرة فيه ذكرى", src: "", alt: "شجرة كريسماس", slots: [] },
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
  window.CONFIG = fill(window.CONFIG || {}, JSON.parse(JSON.stringify(D)));

  /* صندوق أخطاء صغير للتشخيص */
  addEventListener("error", (e) => {
    let b = document.getElementById("errBox");
    if (!b) { b = document.createElement("pre"); b.id = "errBox"; b.style.cssText = "position:fixed;z-index:99999;left:8px;right:8px;bottom:8px;margin:0;padding:8px;background:#600;color:#fff;font:12px/1.4 monospace;direction:ltr;white-space:pre-wrap;border-radius:8px"; document.body.append(b); }
    b.textContent += (e.filename || "").split("/").pop() + ":" + e.lineno + " " + e.message + "\n";
  });
})();
