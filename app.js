(() => {
  const C = window.CONFIG, $ = (s) => document.querySelector(s);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ar = (n) => Number(n).toLocaleString("ar-EG");
  const fill = (s, o) => s.replace(/{(\w+)}/g, (_, k) => o[k]);
  const get = (o, p) => p.split(".").reduce((a, k) => a && a[k], o);
  const order = ["intro", "hub", "memories", "details", "voice", "future", "finale"];
  const screens = order.map((id) => document.getElementById(id));
  const stations = $("#stations"), hg = $("#hubgrid"), mems = $("#mems"), dlg = $("#dlg"), ldlg = $("#ldlg");
  const dl = $("#detlist"), mb = $("#moreDet"), env = $("#env");
  const player = $("#player"), play = $("#playBtn"), seek = $("#seek"), icon = $("#playIcon"), empty = $("#voiceEmpty");
  const PLAY = "M8 5v14l11-7z", PAUSE = "M6 5h4v14H6zM14 5h4v14h-4z";
  const fmt = (s) => isFinite(s) ? Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0") : "0:00";
  let cur = 0, di = 0, audio = null, audioSrc = null;
  C.tree = C.tree || { slots: [] }; C.music = C.music || {};
  const disc = $("#disc"), mBtn = $("#musicBtn"), mNote = $("#musicNote"), dLabel = $("#discLabel");
  let music = null, musicSrc = null, musicErr = false, userPaused = false, resumeAfterVoice = false;

  /* موسيقى القرص */
  const musicUI = () => {
    const on = !!music && !music.paused;
    disc.classList.toggle("playing", on); disc.classList.toggle("off", !music || musicErr);
    disc.setAttribute("aria-pressed", on); mBtn.classList.toggle("on", on); mBtn.setAttribute("aria-pressed", on);
    mNote.textContent = musicErr ? C.ui.musicError : !music ? C.ui.emptyMusic : on ? "♪ " + (C.music.title || "") : C.ui.musicHint;
  };
  const playMusic = () => { if (music) music.play().catch(() => { mNote.textContent = C.ui.musicBlocked; }); };
  const toggleMusic = () => { if (!music) return; if (music.paused) { userPaused = false; playMusic(); } else { userPaused = true; music.pause(); } };
  disc.onclick = mBtn.onclick = toggleMusic;
  const backFromVoice = () => { if (resumeAfterVoice) { resumeAfterVoice = false; if (!userPaused && music) playMusic(); } };

  /* الموسيقى تبدأ أول ما الموقع يفتح (أو أول لمسة لو المتصفح منع التشغيل التلقائي) */
  const tryAuto = () => { if (music && music.paused && !userPaused && !(audio && !audio.paused)) music.play().catch(() => {}); };
  const firstTouch = () => { tryAuto(); if (music && !music.paused) ["pointerdown", "touchstart", "keydown", "click"].forEach((e) => removeEventListener(e, firstTouch, true)); };
  ["pointerdown", "touchstart", "keydown", "click"].forEach((e) => addEventListener(e, firstTouch, true));

  /* التنقل */
  function nav() {
    const i = cur, started = i > 0;
    $("#hud").hidden = !started; $("#ctrl").hidden = !started;
    [...stations.children].forEach((b, k) => k + 1 === i ? b.setAttribute("aria-current", "step") : b.removeAttribute("aria-current"));
    $("#barfill").style.width = (i / (order.length - 1)) * 100 + "%";
    $("#prev").disabled = i <= 1;
    $("#next").hidden = i === order.length - 1;
  }
  function go(i) {
    if (i < 0 || i >= order.length) return;
    if (order[cur] === "voice" && i !== cur && audio && !audio.paused) audio.pause();
    cur = i;
    screens.forEach((s, k) => s.classList.toggle("on", k === i));
    nav(); scrollTo(0, 0);
    const h = screens[i].querySelector("[tabindex]"); if (h) h.focus({ preventScroll: true });
  }
  $("#prev").onclick = () => go(cur - 1);
  $("#next").onclick = () => go(cur + 1);

  /* الافتتاح */
  /* فرقعة الهدية: لعب وكونفيتي بتطلع من الصندوق */
  const TOYS = ["🧸", "🚗", "🪀", "🎈", "🎮", "🧩", "🪁", "🚂", "🥁", "🎲", "🤖", "🦄", "🎠", "🪅", "🚀", "🎁", "⭐", "🏀"];
  let boxAnim = null, shakeAnim = null;
  const burst = () => {
    const hasImg = !!$("#giftImg").offsetWidth, box = hasImg ? $("#giftWrap") : document.querySelector(".gift3d"), r = box.getBoundingClientRect();
    const ox = r.left + r.width * 0.5, oy = r.top + r.height * (hasImg ? 0.42 : 0.36), W = innerWidth, H = innerHeight;
    if (shakeAnim) { shakeAnim.cancel(); shakeAnim = null; }
    const bx = $("#giftImg").offsetWidth ? $("#giftWrap") : document.querySelector(".gift3d");
    if (bx) {
      const pop = bx.animate([
        { transform: "scale(1)", filter: "brightness(1)", offset: 0 },
        { transform: "scale(1.45,.7) translateY(14px)", filter: "brightness(1.5)", offset: 0.22 },
        { transform: "scale(.78,1.3) translateY(-30px)", filter: "brightness(1.9)", offset: 0.42 },
        { transform: "scale(1.2) translateY(-8px)", filter: "brightness(1.4)", offset: 0.65 },
        { transform: "scale(1)", filter: "brightness(1)", offset: 1 }
      ], { duration: 900, easing: "ease-out", fill: "none" });
      boxAnim = pop;
    }
    if (hasImg) {
      $("#giftLid").animate([
        { transform: "translate(0,0) rotate(0deg)", opacity: 1, offset: 0 },
        { transform: "translate(8%,-95%) rotate(16deg)", opacity: 1, offset: 0.4 },
        { transform: "translate(40%,-30%) rotate(48deg)", opacity: 1, offset: 0.75 },
        { transform: "translate(62%,70%) rotate(85deg)", opacity: 0, offset: 1 }
      ], { duration: 1500, easing: "cubic-bezier(.25,.7,.35,1)", fill: "forwards" });
      $("#giftGlow").animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250, fill: "forwards" });
    }
    const flash = document.createElement("div"); flash.className = "burstflash"; document.body.append(flash);
    flash.animate([{ opacity: 0 }, { opacity: 0.95, offset: 0.12 }, { opacity: 0 }], { duration: 700, easing: "ease-out" }).onfinish = () => flash.remove();
    const layer = document.createElement("div"); layer.className = "burstlayer"; layer.setAttribute("aria-hidden", "true"); document.body.append(layer);
    const mk = (txt, cls) => { const e = document.createElement("span"); e.className = cls; e.textContent = txt; e.style.left = ox + "px"; e.style.top = oy + "px"; layer.append(e); return e; };
    const ring = mk("", "bring"); ring.animate([{ transform: "translate(-50%,-50%) scale(.3)", opacity: .95 }, { transform: "translate(-50%,-50%) scale(4.5)", opacity: 0 }], { duration: 650, easing: "ease-out", fill: "forwards" });
    const rnd = (a, b) => a + Math.random() * (b - a);
    const n = W < 640 ? 18 : 28;
    for (let i = 0; i < n; i++) {
      const e = mk(TOYS[i % TOYS.length], "toy"), ang = rnd(-Math.PI * 0.95, -Math.PI * 0.05), pw = rnd(0.35, 1) * Math.min(W, 700) * 0.55;
      const dx = Math.cos(ang) * pw, up = Math.sin(ang) * pw * 1.15, fall = H * 0.35 + rnd(0, H * 0.25), rot = rnd(-540, 540);
      e.style.fontSize = rnd(30, 52) * (W < 640 ? 0.72 : 1) + "px";
      e.animate([
        { transform: "translate(-50%,-50%) scale(.2) rotate(0deg)", opacity: 1 },
        { transform: `translate(calc(-50% + ${dx * 0.55}px), calc(-50% + ${up}px)) scale(1.15) rotate(${rot * 0.5}deg)`, opacity: 1, offset: 0.55 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${up + fall}px)) scale(1) rotate(${rot}deg)`, opacity: 0 }
      ], { duration: rnd(1500, 2200), easing: "cubic-bezier(.2,.7,.4,1)", fill: "forwards", delay: rnd(0, 150) });
    }
    const COL = ["#f3dc98", "#e8566b", "#fff", "#7fd1a0", "#8ec5ff", "#ffb86b"];
    for (let i = 0; i < 40; i++) {
      const e = mk("", "conf"), ang = rnd(-Math.PI, 0), pw = rnd(80, Math.min(W, 600) * 0.6);
      e.style.background = COL[i % COL.length];
      e.animate([
        { transform: "translate(-50%,-50%) scale(.3)", opacity: 1 },
        { transform: `translate(calc(-50% + ${Math.cos(ang) * pw}px), calc(-50% + ${Math.sin(ang) * pw}px)) rotate(${rnd(0, 360)}deg)`, opacity: 1, offset: 0.45 },
        { transform: `translate(calc(-50% + ${Math.cos(ang) * pw * 1.15}px), calc(-50% + ${Math.sin(ang) * pw + H * 0.4}px)) rotate(${rnd(360, 900)}deg)`, opacity: 0 }
      ], { duration: rnd(1300, 2000), easing: "ease-out", fill: "forwards" });
    }
    setTimeout(() => layer.remove(), 2600);
  };

  $("#openGift").onclick = () => {
    $("#openGift").disabled = true;
    if (music && !userPaused && music.paused) playMusic();
    $("#intro").classList.add("opening");
    $("#status").textContent = C.intro.receiving;
    const sbx = $("#giftImg").offsetWidth ? $("#giftWrap") : document.querySelector(".gift3d");
    if (sbx) shakeAnim = sbx.animate([
      { transform: "rotate(0) scale(1)" }, { transform: "rotate(-6deg) scale(1.03)" }, { transform: "rotate(6deg) scale(1.06)" },
      { transform: "rotate(-8deg) scale(1.09)" }, { transform: "rotate(8deg) scale(1.12)" }, { transform: "rotate(-10deg) scale(1.15)" }, { transform: "rotate(0) scale(1.18)" }
    ], { duration: 850, easing: "linear", fill: "forwards" });
    setTimeout(() => { try { burst(); } catch (e) { console.error(e); } }, 850);
    setTimeout(() => { document.getAnimations().forEach((an) => { if (an.effect && an.effect.target && an.effect.target.closest && an.effect.target.closest("#intro")) an.cancel(); }); go(1); $("#intro").classList.remove("opening"); $("#status").textContent = ""; $("#openGift").disabled = false; }, 3000);
  };

  /* ذكرياتنا */
  const ph = (m) => { const d = document.createElement("div"); d.className = "ph"; d.textContent = C.ui.photoSpot; d.setAttribute("role", "img"); d.setAttribute("aria-label", m.alt || "مكان صورة مؤقت"); return d; };
  const media = (m) => {
    if (!m.src) return ph(m);
    const img = new Image(); img.src = m.src; img.alt = m.alt || m.title || "";
    img.onerror = () => img.replaceWith(ph(m));
    return img;
  };
  const openMem = (m) => { $("#dlgImg").replaceChildren(media(m)); $("#dlgTitle").textContent = m.title || ""; $("#dlgText").textContent = m.text || ""; dlg.showModal(); };
  $("#dlgClose").onclick = () => dlg.close();
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });

  /* التفاصيل */
  const updDet = () => {
    const n = C.details.length;
    $("#detcount").textContent = n ? (di ? fill(C.ui.counter, { i: ar(di), n: ar(n) }) : fill(C.ui.waiting, { n: ar(n) })) : "";
    mb.textContent = di === 0 ? C.detailsButtons.first : di >= n ? C.detailsButtons.restart : C.detailsButtons.next;
  };
  const addDet = () => { const li = document.createElement("li"); li.textContent = C.details[di++]; dl.append(li); };
  mb.onclick = () => {
    if (!C.details.length) return;
    if (di >= C.details.length) { dl.replaceChildren(); di = 0; return updDet(); }
    addDet(); updDet();
  };

  /* الصوت */
  const off = (msg) => { player.classList.add("off"); empty.hidden = false; empty.textContent = msg; };
  play.onclick = () => { if (audio) audio.paused ? audio.play().catch(() => off(C.ui.playError)) : audio.pause(); };
  seek.oninput = () => { if (audio && audio.duration) audio.currentTime = (seek.value / 100) * audio.duration; };

  /* الظرف والرسالة */
  const openLetter = () => {
    env.classList.add("out");
    setTimeout(() => { if (!ldlg.open) ldlg.showModal(); }, reduce ? 0 : 900);
  };
  env.onclick = () => {
    if (env.getAttribute("aria-expanded") !== "true") {
      env.setAttribute("aria-expanded", "true"); $("#envHint").hidden = true;
      setTimeout(openLetter, reduce ? 0 : 1000);
    } else openLetter();
  };
  ldlg.addEventListener("close", () => { env.classList.remove("out"); $("#final").hidden = false; });
  ldlg.addEventListener("click", (e) => { if (e.target === ldlg) ldlg.close(); });
  $("#lClose").onclick = $("#lX").onclick = () => ldlg.close();
  $("#again").onclick = openLetter;
  const restart = () => {
    if (ldlg.open) ldlg.close();
    env.setAttribute("aria-expanded", "false"); env.classList.remove("out");
    $("#final").hidden = true; $("#envHint").hidden = false;
    render(); go(0);
  };
  $("#restart").onclick = $("#lRestart").onclick = restart;

  /* الرسم الكامل من config (بيتنادى تاني من لوحة التعديل) */
  function render() {
    Object.entries(C.colors || {}).forEach(([k, v]) => document.documentElement.style.setProperty("--" + k, v));
    document.title = C.title;
    document.querySelectorAll("[data-t]").forEach((el) => (el.textContent = get(C, el.dataset.t) || ""));
    $("#fromN").textContent = C.fromName; $("#toN").textContent = C.toName;
    $("#detTitle").textContent = C.detailsTitle;
    $("#letterText").textContent = C.finale.message;
    $("#letterSign").textContent = "— " + C.fromName;
    $("#again").textContent = C.finale.again || "اقرأ الرسالة تاني";
    $("#lClose").textContent = C.finale.back || "رجوع للظرف";
    $("#lRestart").textContent = C.finale.restart;
    $("#prev").textContent = C.ui.prev; $("#next").textContent = C.ui.next;
    const tg = $("#tagN"); tg.textContent = "إلى " + C.toName;
    requestAnimationFrame(() => { try { tg.removeAttribute("textLength"); if (tg.getComputedTextLength() > 46) { tg.setAttribute("textLength", 46); tg.setAttribute("lengthAdjust", "spacingAndGlyphs"); } } catch (e) {} });

    /* الصندوق: غطا + جسم (صور ثابتة) */
    const gi = $("#giftImg"), gs = $("#intro .stage");
    if (gi && gs) {
      if ($("#giftTag")) $("#giftTag").textContent = C.toName;
      const ok = () => gs.classList.add("hasimg");
      gi.onerror = () => gs.classList.remove("hasimg");
      if (gi.complete && gi.naturalWidth) ok(); else gi.onload = ok;
    }

    stations.replaceChildren(...order.slice(1).map((id, i) => { const b = document.createElement("button"); b.textContent = C.stations[i] || id; b.onclick = () => go(i + 1); return b; }));
    hg.replaceChildren(...[["memories", C.memoriesTitle], ["details", C.detailsTitle], ["voice", C.audio.title], ["future", C.future.title], ["finale", C.finale.title]].map(([id, label]) => { const b = document.createElement("button"); b.textContent = label; b.onclick = () => go(order.indexOf(id)); return b; }));

    if (!C.memories || !C.memories.length) { const p = document.createElement("p"); p.className = "empty"; p.textContent = C.ui.emptyMemories; mems.replaceChildren(p); }
    else mems.replaceChildren(...C.memories.map((m) => {
      const b = document.createElement("button"); b.className = "mem"; b.setAttribute("aria-label", "افتح: " + m.title);
      b.append(media(m)); const t = document.createElement("span"); t.className = "t"; t.textContent = m.title; b.append(t);
      b.onclick = () => openMem(m);
      return b;
    }));

    const tb = $("#treebox"), T = C.tree, editing = document.body.classList.contains("editing");
    tb.hidden = !T.src; tb.replaceChildren();
    if (T.src) {
      const ti = new Image(); ti.src = T.src; ti.alt = T.alt || "شجرة كريسماس"; ti.onerror = () => { tb.hidden = true; }; tb.append(ti);
      (T.slots || []).forEach((sl, k) => {
        const b = document.createElement("button"); b.type = "button"; b.className = "slot" + (sl.src ? " has" : "");
        b.style.cssText = `left:${sl.x}%;top:${sl.y}%;width:${sl.w || 9.6}%;height:${sl.h || 6.8}%;--r:${sl.r || 0}deg`;
        b.setAttribute("aria-label", editing ? "غيّر صورة الإطار " + ar(k + 1) : sl.title ? "افتح: " + sl.title : "صورة " + ar(k + 1));
        b.disabled = !sl.src && !editing;
        if (sl.src) { const im = new Image(); im.src = sl.src; im.alt = sl.alt || sl.title || ""; im.onerror = () => im.remove(); b.append(im); }
        b.onclick = () => { if (document.body.classList.contains("editing")) { if (window.__pickSlot) window.__pickSlot(k); } else if (sl.src) openMem(sl); };
        tb.append(b);
      });
    }

    dl.replaceChildren(); di = 0;
    if (!C.details || !C.details.length) { mb.hidden = true; const li = document.createElement("li"); li.textContent = C.ui.emptyDetails; dl.append(li); $("#detcount").textContent = ""; }
    else { mb.hidden = false; if (document.body.classList.contains("editing")) while (di < C.details.length) addDet(); updDet(); }

    const as = C.audio.src || "";
    if (as !== audioSrc) {
      if (audio) { audio.onplay = audio.onpause = audio.ontimeupdate = audio.onerror = audio.onloadedmetadata = audio.onended = null; audio.pause(); audio = null; backFromVoice(); }
      audioSrc = as;
      player.classList.remove("off"); empty.hidden = true; seek.value = 0; $("#cur").textContent = "0:00"; $("#dur").textContent = "0:00"; icon.setAttribute("d", PLAY);
      if (!as) off(C.ui.emptyAudio);
      else {
        audio = new Audio(as); audio.preload = "metadata";
        audio.onerror = () => off(C.ui.audioError);
        audio.onloadedmetadata = () => ($("#dur").textContent = fmt(audio.duration));
        audio.ontimeupdate = () => { seek.value = audio.duration ? (audio.currentTime / audio.duration) * 100 : 0; $("#cur").textContent = fmt(audio.currentTime); };
        audio.onplay = () => { icon.setAttribute("d", PAUSE); play.setAttribute("aria-label", "إيقاف"); if (music && !music.paused) { resumeAfterVoice = true; music.pause(); } };
        audio.onpause = () => { icon.setAttribute("d", PLAY); play.setAttribute("aria-label", "تشغيل"); backFromVoice(); };
        audio.onended = () => { audio.currentTime = 0; backFromVoice(); };
      }
    }

    const ms = C.music.src || "";
    if (ms !== musicSrc) {
      if (music) { music.onplay = music.onpause = music.onerror = null; music.pause(); }
      music = null; musicSrc = ms; musicErr = false;
      if (ms) { music = new Audio(ms); music.loop = true; music.volume = 0.7; music.preload = "auto"; music.onplay = music.onpause = musicUI; music.onerror = () => { musicErr = true; musicUI(); }; }
    }
    mBtn.hidden = !music;
    tryAuto();
    dLabel.style.backgroundImage = C.music.cover ? `url("${C.music.cover}")` : ""; dLabel.textContent = C.music.cover ? "" : "♪";
    musicUI();

    $("#letter").replaceChildren(...C.future.paragraphs.map((t) => { const p = document.createElement("p"); p.textContent = t; return p; }));
    nav();
  }
  window.__render = render;
  (window.CLOUD ? CLOUD.load(C) : Promise.resolve()).then(() => {
    if (window.__applyDefaults) window.__applyDefaults();
    C.tree = C.tree || { slots: [] }; C.tree.slots = C.tree.slots || []; C.music = C.music || {}; C.audio = C.audio || {};
    try { render(); } catch (e) { console.error(e); }
    go(0);
  });
})();
