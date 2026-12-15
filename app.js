(() => {
  const C = window.CONFIG, $ = (s) => document.querySelector(s);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ar = (n) => Number(n).toLocaleString("ar-EG");
  const fill = (s, o) => s.replace(/{(\w+)}/g, (_, k) => o[k]);
  const get = (o, p) => p.split(".").reduce((a, k) => a && a[k], o);

  /* الألوان والنصوص من config.js */
  Object.entries(C.colors || {}).forEach(([k, v]) => document.documentElement.style.setProperty("--" + k, v));
  document.title = C.title;
  document.querySelectorAll("[data-t]").forEach((el) => (el.textContent = get(C, el.dataset.t) || ""));
  $("#fromN").textContent = C.fromName; $("#toN").textContent = C.toName;
  $("#detTitle").textContent = C.detailsTitle;
  $("#finalMsg").textContent = C.finale.message;

  /* التنقل بين الأقسام */
  const order = ["intro", "hub", "memories", "details", "voice", "future", "finale"];
  let cur = 0;
  const screens = order.map((id) => document.getElementById(id));
  const stations = $("#stations");
  order.slice(1).forEach((id, i) => {
    const b = document.createElement("button");
    b.textContent = C.stations[i] || id;
    b.onclick = () => go(i + 1);
    stations.append(b);
  });
  function go(i) {
    if (i < 0 || i >= order.length) return;
    if (order[cur] === "voice" && i !== cur) pauseAudio();
    cur = i;
    screens.forEach((s, k) => s.classList.toggle("on", k === i));
    const started = i > 0;
    $("#hud").hidden = !started; $("#ctrl").hidden = !started;
    [...stations.children].forEach((b, k) => k + 1 === i ? b.setAttribute("aria-current", "step") : b.removeAttribute("aria-current"));
    $("#barfill").style.width = (i / (order.length - 1)) * 100 + "%";
    $("#prev").disabled = i <= 1;
    $("#next").textContent = C.ui.next;
    $("#next").hidden = i === order.length - 1;
    scrollTo(0, 0);
    const h = screens[i].querySelector("[tabindex]"); if (h) h.focus({ preventScroll: true });
  }
  $("#prev").onclick = () => go(cur - 1);
  $("#next").onclick = () => go(cur + 1);

  /* الافتتاح */
  $("#openGift").onclick = () => {
    $("#openGift").disabled = true;
    $("#intro").classList.add("opening");
    $("#status").textContent = C.intro.receiving;
    setTimeout(() => { go(1); $("#intro").classList.remove("opening"); $("#status").textContent = ""; $("#openGift").disabled = false; }, reduce ? 300 : 1800);
  };

  /* الرئيسية */
  const hg = $("#hubgrid");
  [["memories", C.memoriesTitle], ["details", C.detailsTitle], ["voice", C.audio.title], ["future", C.future.title], ["finale", C.finale.title]].forEach(([id, label]) => {
    const b = document.createElement("button"); b.textContent = label; b.onclick = () => go(order.indexOf(id)); hg.append(b);
  });

  /* ذكرياتنا */
  const mems = $("#mems"), dlg = $("#dlg");
  const media = (m, parent) => {
    if (m.src) {
      const img = new Image(); img.src = m.src; img.alt = m.alt || m.title || "";
      img.onerror = () => { img.replaceWith(ph(m)); };
      return img;
    }
    return ph(m);
  };
  const ph = (m) => { const d = document.createElement("div"); d.className = "ph"; d.textContent = C.ui.photoSpot; d.setAttribute("role", "img"); d.setAttribute("aria-label", m.alt || "مكان صورة مؤقت"); return d; };
  if (!C.memories || !C.memories.length) {
    const p = document.createElement("p"); p.className = "empty"; p.textContent = C.ui.emptyMemories;
    mems.replaceWith(p);
  } else C.memories.forEach((m) => {
    const b = document.createElement("button"); b.className = "mem"; b.setAttribute("aria-label", "افتح: " + m.title);
    b.append(media(m)); const t = document.createElement("span"); t.className = "t"; t.textContent = m.title; b.append(t);
    b.onclick = () => {
      $("#dlgImg").replaceChildren(media(m)); $("#dlgTitle").textContent = m.title; $("#dlgText").textContent = m.text;
      dlg.showModal();
    };
    mems.append(b);
  });
  $("#dlgClose").onclick = () => dlg.close();
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });

  /* التفاصيل الصغيرة */
  let di = 0; const dl = $("#detlist"), mb = $("#moreDet");
  const updDet = () => {
    const n = C.details.length;
    $("#detcount").textContent = n ? (di ? fill(C.ui.counter, { i: ar(di), n: ar(n) }) : fill(C.ui.waiting, { n: ar(n) })) : "";
    mb.textContent = di === 0 ? C.detailsButtons.first : di >= n ? C.detailsButtons.restart : C.detailsButtons.next;
  };
  mb.onclick = () => {
    if (!C.details.length) return;
    if (di >= C.details.length) { dl.replaceChildren(); di = 0; return updDet(); }
    const li = document.createElement("li"); li.textContent = C.details[di++]; dl.append(li); updDet();
  };
  if (!C.details || !C.details.length) { mb.hidden = true; dl.innerHTML = "<li></li>"; } else updDet();

  /* الرسالة الصوتية */
  const player = $("#player"), play = $("#playBtn"), seek = $("#seek"), icon = $("#playIcon"), empty = $("#voiceEmpty");
  const PLAY = "M8 5v14l11-7z", PAUSE = "M6 5h4v14H6zM14 5h4v14h-4z";
  const fmt = (s) => isFinite(s) ? Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0") : "0:00";
  let audio = null;
  const off = (msg) => { player.classList.add("off"); empty.hidden = false; empty.textContent = msg; };
  function pauseAudio() { if (audio && !audio.paused) audio.pause(); }
  if (!C.audio.src) off(C.ui.emptyAudio);
  else {
    audio = new Audio(C.audio.src); audio.preload = "metadata";
    audio.onerror = () => off(C.ui.audioError);
    audio.onloadedmetadata = () => ($("#dur").textContent = fmt(audio.duration));
    audio.ontimeupdate = () => { seek.value = audio.duration ? (audio.currentTime / audio.duration) * 100 : 0; $("#cur").textContent = fmt(audio.currentTime); };
    audio.onplay = () => { icon.setAttribute("d", PAUSE); play.setAttribute("aria-label", "إيقاف"); };
    audio.onpause = () => { icon.setAttribute("d", PLAY); play.setAttribute("aria-label", "تشغيل"); };
    audio.onended = () => { audio.currentTime = 0; };
    play.onclick = () => (audio.paused ? audio.play().catch(() => off(C.ui.playError)) : audio.pause());
    seek.oninput = () => { if (audio.duration) audio.currentTime = (seek.value / 100) * audio.duration; };
  }

  /* الأمنية */
  C.future.paragraphs.forEach((t) => { const p = document.createElement("p"); p.textContent = t; $("#letter").append(p); });

  /* الظرف */
  const env = $("#env");
  env.onclick = () => {
    const open = env.getAttribute("aria-expanded") !== "true";
    env.setAttribute("aria-expanded", open); $("#final").hidden = !open; $("#envHint").hidden = open;
    if (open) setTimeout(() => $("#final").scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" }), 400);
  };
  $("#restart").onclick = () => {
    env.setAttribute("aria-expanded", "false"); $("#final").hidden = true; $("#envHint").hidden = false;
    dl.replaceChildren(); di = 0; if (C.details.length) updDet();
    if (audio) { audio.pause(); audio.currentTime = 0; }
    go(0);
  };

  $("#prev").textContent = C.ui.prev;
  const dli = dl.querySelector("li"); if (dli && !dli.textContent) dli.textContent = C.ui.emptyDetails;
  go(0);
})();
