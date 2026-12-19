(() => {
  const C = window.CONFIG, $ = (s) => document.querySelector(s);
  try { const s = localStorage.getItem("giftConfig"); if (s) Object.assign(C, JSON.parse(s)); } catch (e) {}
  /* مخزن الوسائط: الصور والأغاني بتتحفظ في IndexedDB وبتتحمّل تلقائي */
  const store = (() => {
    const open = () => new Promise((res, rej) => { const r = indexedDB.open("giftMedia", 1); r.onupgradeneeded = () => r.result.createObjectStore("m"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const tx = async (mode, fn) => { const db = await open(); return new Promise((res, rej) => { const t = db.transaction("m", mode), q = fn(t.objectStore("m")); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); }); };
    return { put: (id, b) => tx("readwrite", (o) => o.put(b, id)), get: (id) => tx("readonly", (o) => o.get(id)) };
  })();
  const urls = {};
  window.__media = {
    url: (src) => (typeof src === "string" && src.startsWith("idb:") ? urls[src] || "" : src || ""),
    blob: (id) => store.get(id),
    async add(file) { const id = "idb:" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); await store.put(id, file); urls[id] = URL.createObjectURL(file); return id; }
  };
  const U = (s) => window.__media.url(s);
  const refs = (o, out = []) => { for (const v of Object.values(o || {})) { if (typeof v === "string" && v.startsWith("idb:")) out.push(v); else if (v && typeof v === "object") refs(v, out); } return out; };
  const preload = () => Promise.race([
    Promise.all([...new Set(refs(C))].map((id) => store.get(id).then((b) => { if (b) urls[id] = URL.createObjectURL(b); }).catch(() => {}))),
    new Promise((r) => setTimeout(r, 3000))
  ]);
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
  $("#openGift").onclick = () => {
    $("#openGift").disabled = true;
    if (music && !userPaused && music.paused) playMusic();
    $("#intro").classList.add("opening");
    $("#status").textContent = C.intro.receiving;
    setTimeout(() => { go(1); $("#intro").classList.remove("opening"); $("#status").textContent = ""; $("#openGift").disabled = false; }, reduce ? 300 : 1800);
  };

  /* ذكرياتنا */
  const ph = (m) => { const d = document.createElement("div"); d.className = "ph"; d.textContent = C.ui.photoSpot; d.setAttribute("role", "img"); d.setAttribute("aria-label", m.alt || "مكان صورة مؤقت"); return d; };
  const media = (m) => {
    const u = U(m.src);
    if (!u) return ph(m);
    const img = new Image(); img.src = u; img.alt = m.alt || m.title || "";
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
        const b = document.createElement("button"); b.type = "button"; const su = U(sl.src); b.className = "slot" + (su ? " has" : "");
        b.style.cssText = `left:${sl.x}%;top:${sl.y}%;width:${sl.w || 9.6}%;height:${sl.h || 6.8}%;--r:${sl.r || 0}deg`;
        b.setAttribute("aria-label", editing ? "غيّر صورة الإطار " + ar(k + 1) : sl.title ? "افتح: " + sl.title : "صورة " + ar(k + 1));
        b.disabled = !su && !editing;
        if (su) { const im = new Image(); im.src = su; im.alt = sl.alt || sl.title || ""; im.onerror = () => im.remove(); b.append(im); }
        b.onclick = () => { if (document.body.classList.contains("editing")) { if (window.__pickSlot) window.__pickSlot(k); } else if (su) openMem({ ...sl, src: su }); };
        tb.append(b);
      });
    }

    dl.replaceChildren(); di = 0;
    if (!C.details || !C.details.length) { mb.hidden = true; const li = document.createElement("li"); li.textContent = C.ui.emptyDetails; dl.append(li); $("#detcount").textContent = ""; }
    else { mb.hidden = false; if (document.body.classList.contains("editing")) while (di < C.details.length) addDet(); updDet(); }

    const as = U(C.audio.src);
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
        audio.onended = () => { audio.currentTime = 0; };
      }
    }

    const ms = U(C.music.src);
    if (ms !== musicSrc) {
      if (music) { music.onplay = music.onpause = music.onerror = null; music.pause(); }
      music = null; musicSrc = ms; musicErr = false;
      if (ms) { music = new Audio(ms); music.loop = true; music.volume = 0.7; music.preload = "auto"; music.onplay = music.onpause = musicUI; music.onerror = () => { musicErr = true; musicUI(); }; }
    }
    mBtn.hidden = !music;
    const cv = U(C.music.cover); dLabel.style.backgroundImage = cv ? `url("${cv}")` : ""; dLabel.textContent = cv ? "" : "♪";
    musicUI();

    $("#letter").replaceChildren(...C.future.paragraphs.map((t) => { const p = document.createElement("p"); p.textContent = t; return p; }));
    nav();
  }
  window.__render = render;
  preload().then(() => { render(); go(0); });
})();
