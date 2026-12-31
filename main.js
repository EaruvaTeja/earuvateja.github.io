/* ==========================================================================
   Earuva Teja portfolio · main script
   Modules
     A. Setup and helpers         H. Eyes (figure tracking)
     B. Split text                I. Loader and intro
     C. Theme (circular reveal)   J. Scroll choreography
     D. Sound and toast           K. Pinned work gallery
     E. Pointer (cursor)          L. Case dialog
     F. Ambient background        M. Skills tabs
     G. Card spotlights           N. Contact form and copy
     O. Navigation, rail, menu    P. Quick jump (palette)
     Q. Magnetic buttons          R. Boot
   GSAP is optional. Every feature has a fallback so the page works without it.
   ========================================================================== */
(function () {
  "use strict";

  /* A. Setup and helpers ------------------------------------------------- */
  var root = document.documentElement;
  root.classList.remove("no-js");
  root.classList.add("js");

  var reduceMQ = window.matchMedia("(prefers-reduced-motion: reduce)");
  var fineMQ = window.matchMedia("(pointer: fine)");
  var reduce = reduceMQ.matches;
  var fine = fineMQ.matches;
  var hasGSAP = typeof window.gsap !== "undefined";
  var hasST = hasGSAP && typeof window.ScrollTrigger !== "undefined";
  if (hasST) gsap.registerPlugin(ScrollTrigger);
  if (hasGSAP && window.ScrollToPlugin) gsap.registerPlugin(ScrollToPlugin);

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };

  $("#year").textContent = new Date().getFullYear();

  /* B. Split text ----------------------------------------------------------- */
  function splitWords(host, text) {
    var words = text.split(/\s+/);
    host.textContent = "";
    words.forEach(function (w, i) {
      var outer = document.createElement("span");
      outer.className = "w";
      outer.setAttribute("aria-hidden", "true");
      var inner = document.createElement("span");
      inner.className = "i";
      inner.textContent = w;
      outer.appendChild(inner);
      host.appendChild(outer);
      if (i < words.length - 1) host.appendChild(document.createTextNode(" "));
    });
  }
  $$(".split").forEach(function (h) {
    var text = h.textContent.trim();
    h.setAttribute("aria-label", text);
    splitWords(h, text);
  });

  /* C. Theme with a circular reveal from the click point ---------------------- */
  var THEME_KEY = "et-theme";
  try {
    var saved = localStorage.getItem(THEME_KEY);
    if (saved === "light" || saved === "dark") root.setAttribute("data-theme", saved);
    else root.setAttribute("data-theme", "dark");
  } catch (e) { root.setAttribute("data-theme", "dark"); }

  function currentTheme() { return root.getAttribute("data-theme") === "light" ? "light" : "dark"; }
  function applyTheme(next) {
    try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
    root.setAttribute("data-theme", next);
    root.style.colorScheme = next;
  }
  function toggleTheme(originX, originY) {
    var next = currentTheme() === "light" ? "dark" : "light";
    var x = originX != null ? originX : window.innerWidth - 60;
    var y = originY != null ? originY : 40;
    if (document.startViewTransition && !reduce) {
      var endR = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
      var t = document.startViewTransition(function () { applyTheme(next); });
      t.ready.then(function () {
        root.animate(
          { clipPath: ["circle(0px at " + x + "px " + y + "px)", "circle(" + endR + "px at " + x + "px " + y + "px)"] },
          { duration: 760, easing: "cubic-bezier(.19,1,.22,1)", pseudoElement: "::view-transition-new(root)" }
        );
      });
    } else {
      applyTheme(next);
    }
  }
  $("#themeBtn").addEventListener("click", function (e) {
    var r = this.getBoundingClientRect();
    toggleTheme(r.left + r.width / 2, r.top + r.height / 2);
  });

  /* D. Sound and toast --------------------------------------------------------- */
  var audio = $("#bgAudio"), soundBtn = $("#soundBtn"), soundOn = false;
  function setSound(on) {
    soundOn = on;
    soundBtn.setAttribute("aria-pressed", String(on));
    soundBtn.setAttribute("aria-label", on ? "Mute background music" : "Play background music");
    if (on) {
      audio.preload = "auto";
      var p = audio.play();
      if (p && p.catch) p.catch(function () { setSound(false); toast("Sound was blocked by the browser"); });
    } else {
      audio.pause();
    }
  }
  soundBtn.addEventListener("click", function () { setSound(!soundOn); });

  var toastEl = $("#toast"), toastTimer = null;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("is-on"); }, 2200);
  }

  /* E. Pointer: one arrow that follows the pointer. Text fields keep the native caret; dialogs keep the native pointer. */
  var cursor = $("#cursor"), cLabel = $("#cursorLabel");
  var pointer = { x: window.innerWidth / 2, y: window.innerHeight / 2, seen: false };
  var cursorOn = fine && !reduce;
  if (cursorOn) {
    document.body.classList.add("has-cursor");
    window.addEventListener("pointermove", function (ev) {
      if (ev.pointerType === "touch") return;
      cursor.style.transform = "translate3d(" + ev.clientX + "px," + ev.clientY + "px,0)";
      cursor.style.opacity = "1";
      var t = ev.target;
      var field = t && t.closest ? t.closest("input, textarea, select") : null;
      var labelEl = t && t.closest ? t.closest("[data-cursor]") : null;
      var linkEl = t && t.closest ? t.closest("a, button, [data-magnetic], summary, .tab, .panel-list span, .soc") : null;
      var label = labelEl ? labelEl.getAttribute("data-cursor") : "";
      cursor.classList.toggle("is-field", !!field);
      cursor.classList.toggle("is-label", !!label && !field);
      cLabel.textContent = label;
      cursor.classList.toggle("is-link", !label && !field && !!linkEl);
    }, { passive: true });
    window.addEventListener("pointerdown", function () { cursor.classList.add("is-down"); });
    window.addEventListener("pointerup", function () { cursor.classList.remove("is-down"); });
    document.addEventListener("pointerleave", function () { cursor.style.opacity = "0"; });
    document.addEventListener("pointerenter", function () { if (pointer.seen) cursor.style.opacity = "1"; });
    /* Dialogs live in the browser's top layer, above the page. Move the arrow into an open dialog so it stays on top. */
    $$("dialog").forEach(function (dlg) {
      new MutationObserver(function () {
        if (dlg.open) dlg.appendChild(cursor);
        else if (cursor.parentNode !== document.body) document.body.appendChild(cursor);
      }).observe(dlg, { attributes: true, attributeFilter: ["open"] });
    });
  }
  /* Project images: the whole card outline highlights while its image is hovered */
  $$(".pcard").forEach(function (card) {
    var media = $(".pcard__media", card);
    if (!media) return;
    media.addEventListener("pointerenter", function () { card.classList.add("is-media-hover"); });
    media.addEventListener("pointerleave", function () { card.classList.remove("is-media-hover"); });
  });

  /* F. Ambient background: orbs drift against the pointer, spotlight follows it */
  var bgEl = $(".bg");
  var spot = { x: pointer.x, y: pointer.y, tx: pointer.x, ty: pointer.y, running: false };
  function spotTick() {
    spot.x = lerp(spot.x, spot.tx, 0.08);
    spot.y = lerp(spot.y, spot.ty, 0.08);
    var px = spot.x / window.innerWidth - 0.5, py = spot.y / window.innerHeight - 0.5;
    bgEl.style.setProperty("--sx", spot.x.toFixed(1) + "px");
    bgEl.style.setProperty("--sy", spot.y.toFixed(1) + "px");
    bgEl.style.setProperty("--ox1", (px * -70).toFixed(1) + "px");
    bgEl.style.setProperty("--oy1", (py * -50).toFixed(1) + "px");
    bgEl.style.setProperty("--ox2", (px * 50).toFixed(1) + "px");
    bgEl.style.setProperty("--oy2", (py * 36).toFixed(1) + "px");
    if (Math.abs(spot.x - spot.tx) > 0.3 || Math.abs(spot.y - spot.ty) > 0.3) requestAnimationFrame(spotTick);
    else spot.running = false;
  }
  function kickSpot() { if (!spot.running && !reduce) { spot.running = true; requestAnimationFrame(spotTick); } }
  if (fine && !reduce) {
    window.addEventListener("pointermove", function (e) { spot.tx = e.clientX; spot.ty = e.clientY; kickSpot(); }, { passive: true });
  }

  /* G. Card spotlights: border glow follows the pointer */
  function bindSpot(el) {
    el.addEventListener("pointermove", function (e) {
      var r = el.getBoundingClientRect();
      el.style.setProperty("--mx", (e.clientX - r.left) + "px");
      el.style.setProperty("--my", (e.clientY - r.top) + "px");
    });
  }
  $$("[data-spot], .cred").forEach(bindSpot);

  /* H. Eyes: pupils sit in the measured sockets; the figure leans toward the pointer */
  var figures = $$("[data-figure]").map(function (el) { return { el: el, nx: 0, ny: 0, tx: 0, ty: 0 }; });
  var eyeRunning = false;
  function eyeTargets(f) {
    if (reduce || !pointer.seen) { f.tx = 0; f.ty = 0; return; }
    var r = f.el.getBoundingClientRect();
    var cx = r.left + r.width * 0.5, cy = r.top + r.height * 0.36;
    var k = Math.max(140, r.width * 2.4);
    f.tx = clamp((pointer.x - cx) / k, -1, 1);
    f.ty = clamp((pointer.y - cy) / k, -1, 1);
  }
  function eyeTick() {
    var moving = false;
    figures.forEach(function (f) {
      eyeTargets(f);
      f.nx = lerp(f.nx, f.tx, 0.14);
      f.ny = lerp(f.ny, f.ty, 0.14);
      if (Math.abs(f.nx - f.tx) > 0.002 || Math.abs(f.ny - f.ty) > 0.002) moving = true;
      f.el.style.setProperty("--nx", f.nx.toFixed(4));
      f.el.style.setProperty("--ny", f.ny.toFixed(4));
      f.el.style.setProperty("--tx", (f.nx * 6).toFixed(2) + "px");
      f.el.style.setProperty("--ty", (f.ny * 4).toFixed(2) + "px");
      f.el.style.setProperty("--tr", (f.nx * 1.2).toFixed(3) + "deg");
    });
    if (moving) requestAnimationFrame(eyeTick); else eyeRunning = false;
  }
  function kickEyes() { if (!eyeRunning && figures.length) { eyeRunning = true; requestAnimationFrame(eyeTick); } }
  if (figures.length) {
    window.addEventListener("pointermove", function (e) {
      if (e.pointerType === "touch") return;
      pointer.x = e.clientX; pointer.y = e.clientY; pointer.seen = true; kickEyes();
    }, { passive: true });
    window.addEventListener("touchmove", function (e) {
      var t = e.touches[0]; if (!t) return;
      pointer.x = t.clientX; pointer.y = t.clientY; pointer.seen = true; kickEyes();
    }, { passive: true });
    window.addEventListener("scroll", kickEyes, { passive: true });
    var resizeTimer = null;
    window.addEventListener("resize", function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(kickEyes, 150);
    }, { passive: true });
    kickEyes();
  }

  /* I. Loader and hero intro ----------------------------------------------------- */
  var loader = $("#loader"), loaderCount = $("#loaderCount"), loaderSkip = $("#loaderSkip");
  var seenBefore = false;
  try { seenBefore = sessionStorage.getItem("et-seen") === "1"; } catch (e) {}
  var loaderDone = false;
  function finishLoader() {
    if (loaderDone) return;
    loaderDone = true;
    try { sessionStorage.setItem("et-seen", "1"); } catch (e) {}
    loader.classList.add("is-gone");
    heroIntro();
  }
  function runLoader() {
    if (!hasGSAP || reduce || seenBefore) { loader.classList.add("is-gone"); heroIntro(); return; }
    var counter = { v: 0 };
    var halves = $$(".loader__half");
    var words = $$(".loader__word > span", loader);
    var bar = $("#loaderBar"), body = $(".loader__body", loader), frame = $(".mark-frame", loader);
    var paths = $$(".loader__mark path", loader);
    paths.forEach(function (p) {
      var len = p.getTotalLength();
      gsap.set(p, { strokeDasharray: len, strokeDashoffset: len });
    });
    gsap.set(words, { yPercent: 110 });
    var tl = gsap.timeline({ onComplete: finishLoader });
    tl.fromTo(frame, { opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1, duration: 0.6, ease: "expo.out" }, 0)
      .to(paths, { strokeDashoffset: 0, duration: 0.9, ease: "power2.inOut", stagger: 0.12 }, 0.1)
      .to(words, { yPercent: 0, duration: 1, ease: "expo.out", stagger: 0.1 }, 0.55)
      .to(bar, { scaleX: 1, duration: 1.2, ease: "power2.inOut" }, 0.45)
      .to(counter, { v: 100, duration: 1.2, ease: "power2.inOut",
        onUpdate: function () { loaderCount.textContent = String(Math.round(counter.v)).padStart(3, "0"); } }, 0.45)
      .to(body, { opacity: 0, y: -18, duration: 0.45, ease: "power2.in" }, 1.8)
      .to(halves[0], { yPercent: -101, duration: 0.9, ease: "expo.inOut" }, 1.95)
      .to(halves[1], { yPercent: 101, duration: 0.9, ease: "expo.inOut" }, "<");
    loaderSkip.addEventListener("click", function () { tl.progress(1); });
    window.addEventListener("keydown", function once(e) {
      if (e.key === "Tab") return;
      window.removeEventListener("keydown", once);
      tl.progress(1);
    });
  }

  function heroIntro() {
    if (!hasGSAP || reduce) return;
    gsap.from(".hero__art .figure", { scale: 0.9, opacity: 0, duration: 1.6, ease: "expo.out", delay: 0.2 });
    gsap.from(".hero .reveal", { y: 28, opacity: 0, duration: 1, ease: "expo.out", stagger: 0.09, delay: 0.4 });
  }

  /* J. Scroll choreography ---------------------------------------------------------- */
  function scrollChoreography() {
    if (!hasST || reduce) return;

    $$(".split").forEach(function (h) {
      gsap.from($$(".w > .i", h), {
        yPercent: 110, duration: 1.1, ease: "expo.out", stagger: 0.05,
        scrollTrigger: { trigger: h, start: "top 88%", once: true }
      });
    });

    $$(".reveal").forEach(function (el) {
      if (el.closest(".hero")) return;
      gsap.from(el, {
        y: 46, opacity: 0, duration: 1.2, ease: "expo.out",
        scrollTrigger: { trigger: el, start: "top 92%", once: true }
      });
    });

    gsap.to(".hero__art", { yPercent: -8, ease: "none",
      scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });

    $$(".ghost").forEach(function (g) {
      gsap.fromTo(g, { xPercent: 6 }, { xPercent: -10, ease: "none",
        scrollTrigger: { trigger: g.parentElement, start: "top bottom", end: "bottom top", scrub: true } });
    });

    var lead = $("#lead");
    if (lead) {
      var words = lead.textContent.trim().split(/\s+/);
      lead.textContent = "";
      words.forEach(function (w, i) {
        var s = document.createElement("span");
        s.className = "lw"; s.textContent = w; lead.appendChild(s);
        if (i < words.length - 1) lead.appendChild(document.createTextNode(" "));
      });
      gsap.to($$(".lw", lead), { opacity: 1, stagger: 0.12, ease: "none",
        scrollTrigger: { trigger: lead, start: "top 82%", end: "bottom 58%", scrub: true } });
    }

    gsap.fromTo("#timelineFill", { scaleY: 0 }, { scaleY: 1, ease: "none",
      scrollTrigger: { trigger: "#timeline", start: "top 72%", end: "bottom 62%", scrub: 0.6 } });

    $$("[data-count]").forEach(function (el) {
      var target = parseFloat(el.getAttribute("data-count")) || 0;
      var o = { v: 0 };
      gsap.to(o, { v: target, duration: 1.8, ease: "power2.out",
        scrollTrigger: { trigger: el, start: "top 88%", once: true },
        onUpdate: function () { el.textContent = Math.round(o.v); } });
    });


    window.addEventListener("load", function () { ScrollTrigger.refresh(); });
  }

  /* K. Pinned work gallery (desktop with motion) ------------------------------------ */
  function pinnedGallery() {
    if (!hasST || reduce) return;
    var stage = $("#workStage"), track = $("#workTrack"), bar = $("#workBar");
    var mm = gsap.matchMedia();
    mm.add("(min-width: 1025px)", function () {
      var dist = function () { return Math.max(0, track.scrollWidth - window.innerWidth); };
      var tween = gsap.to(track, {
        x: function () { return -dist(); }, ease: "none",
        scrollTrigger: { trigger: stage, start: "top top", end: function () { return "+=" + dist(); },
          pin: true, scrub: 0.8, invalidateOnRefresh: true, anticipatePin: 1 }
      });
      gsap.fromTo(bar, { scaleX: 0 }, { scaleX: 1, ease: "none",
        scrollTrigger: { trigger: stage, start: "top top", end: function () { return "+=" + dist(); }, scrub: 0.8 } });
      return function () { tween.kill(); };
    });
  }

  /* L. Case dialog ------------------------------------------------------------------- */
  var caseDlg = $("#caseDlg");
  function openCase(card) {
    $("#caseMeta").textContent = card.getAttribute("data-date") || "";
    $("#caseTitle").textContent = card.getAttribute("data-title") || "";
    $("#caseDesc").textContent = $(".pcard__desc", card).textContent.trim();
    var tags = $("#caseTags");
    tags.textContent = "";
    (card.getAttribute("data-stack") || "").split(",").forEach(function (s) {
      var t = document.createElement("span"); t.textContent = s.trim(); tags.appendChild(t);
    });
    tags.className = "tags";
    var link = $("#caseLink");
    link.href = card.getAttribute("data-link") || "#";
    var live = $("#caseLive");
    var liveUrl = card.getAttribute("data-live");
    if (liveUrl) { live.href = liveUrl; live.hidden = false; }
    else { live.hidden = true; live.removeAttribute("href"); }
    if (!caseDlg.open) caseDlg.showModal();
    document.body.classList.add("case-open");
    setTimeout(function () { $("#caseClose").focus(); }, 40);
  }
  $$("[data-case]").forEach(function (btn) {
    btn.addEventListener("click", function () { openCase(btn.closest(".pcard")); });
  });
  $("#caseClose").addEventListener("click", function () { caseDlg.close(); });
  caseDlg.addEventListener("click", function (e) { if (e.target === caseDlg) caseDlg.close(); });
  caseDlg.addEventListener("close", function () {
    document.body.classList.remove("case-open");
  });

  /* M. Skills tabs: roving focus, arrow keys, Home and End ----------------------------- */
  var tabs = $$(".tab");
  var panels = $$(".panel-list");
  var PANEL_META = [
    { t: "Backend", n: "Server-side Python, APIs and authentication." },
    { t: "Frontend", n: "Interfaces built with React, Next.js and Tailwind." },
    { t: "Data and ML", n: "Analysis, models and data pipelines." },
    { t: "Databases", n: "Relational and document storage." },
    { t: "Cloud and tools", n: "Delivery, cloud platforms and developer tooling." }
  ];
  panels.forEach(function (list) {
    $$("span", list).forEach(function (s, k) {
      s.style.setProperty("--i", String(k));
      s.setAttribute("data-n", String(k + 1).padStart(2, "0"));
    });
  });
  function selectTab(i, focus) {
    tabs.forEach(function (t, j) {
      var on = j === i;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
      if (on && focus) t.focus();
    });
    panels.forEach(function (p, j) { p.hidden = j !== i; });
    $("#panelTitle").textContent = PANEL_META[i].t;
    $("#panelNote").textContent = PANEL_META[i].n;
    $("#panelCount").textContent = String(i + 1).padStart(2, "0") + " / " + String(tabs.length).padStart(2, "0") + " · " + panels[i].children.length + " skills";
    $("#panel-skills").setAttribute("aria-labelledby", tabs[i].id);
  }
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { selectTab(i, false); });
    t.addEventListener("keydown", function (e) {
      var n = tabs.length, next = null;
      if (e.key === "ArrowRight") next = (i + 1) % n;
      else if (e.key === "ArrowLeft") next = (i - 1 + n) % n;
      else if (e.key === "Home") next = 0;
      else if (e.key === "End") next = n - 1;
      if (next !== null) { e.preventDefault(); selectTab(next, true); }
    });
  });

  /* N. Contact form and copy email ---------------------------------------------------- */
  var form = $("#contactForm");
  function validateField(field, input) {
    var ok = input.checkValidity() && input.value.trim().length > 0;
    if (input.type === "email" && input.value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value)) ok = false;
    field.toggleAttribute("data-bad", !ok);
    field.querySelector(".field__err").textContent = ok ? "" : (input.type === "email" ? "Enter a valid email" : "This field is required");
    return ok;
  }
  $$(".field", form).forEach(function (field) {
    var input = field.querySelector("input, textarea");
    input.addEventListener("blur", function () { validateField(field, input); });
    input.addEventListener("input", function () { if (field.hasAttribute("data-bad")) validateField(field, input); });
  });
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var valid = $$(".field", form).map(function (field) {
      return validateField(field, field.querySelector("input, textarea"));
    }).every(Boolean);
    if (!valid) {
      var firstBad = $(".field[data-bad] input, .field[data-bad] textarea", form);
      if (firstBad) firstBad.focus();
      return;
    }
    var name = $("#fName").value.trim(), email = $("#fEmail").value.trim(), msg = $("#fMsg").value.trim();
    var body = "From: " + name + " <" + email + ">\n\n" + msg;
    window.location.href = "mailto:earuvateja@gmail.com?subject=" + encodeURIComponent("Portfolio message from " + name) + "&body=" + encodeURIComponent(body);
    toast("Opening your mail app");
  });

  var copyTimer = null;
  function copyEmail() {
    var email = $("#emailText").textContent.trim();
    var btn = $("#copyEmail");
    var done = function () {
      btn.classList.add("is-copied");
      toast("Email copied to clipboard");
      clearTimeout(copyTimer);
      copyTimer = setTimeout(function () { btn.classList.remove("is-copied"); }, 2200);
    };
    var fallback = function () { window.location.href = "mailto:" + email; };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(email).then(done, fallback);
    else fallback();
  }
  $("#copyEmail").addEventListener("click", copyEmail);

  /* O. Navigation, rail, progress, mobile menu ------------------------------------------- */
  var nav = $("#nav"), progress = $("#progress"), fab = $("#fab");
  var lastY = 0, ticking = false;
  function onScroll() {
    var y = window.scrollY || root.scrollTop;
    var max = root.scrollHeight - window.innerHeight;
    progress.style.transform = "scaleX(" + (max > 0 ? y / max : 0).toFixed(4) + ")";
    nav.classList.toggle("is-scrolled", y > 24);
    if (y > lastY + 4 && y > 380) nav.classList.add("is-hidden");
    else if (y < lastY - 4) nav.classList.remove("is-hidden");
    lastY = y;
    fab.classList.toggle("is-show", y > 900);
    ticking = false;
  }
  window.addEventListener("scroll", function () {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  var spyLinks = $$(".nav__links a");
  if ("IntersectionObserver" in window) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        spyLinks.forEach(function (a) { a.classList.toggle("is-active", a.getAttribute("href") === "#" + en.target.id); });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    ["about", "experience", "work", "skills", "education", "certificates", "contact"].forEach(function (id) {
      var s = document.getElementById(id); if (s) spy.observe(s);
    });
  }

  function go(hash) {
    var el = document.querySelector(hash);
    if (!el) return;
    if (window.ScrollToPlugin && !reduce) gsap.to(window, { duration: 1.2, scrollTo: { y: el, offsetY: 72 }, ease: "expo.inOut" });
    else el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }
  function toTop() {
    if (window.ScrollToPlugin && !reduce) gsap.to(window, { duration: 1.2, scrollTo: 0, ease: "expo.inOut" });
    else window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  }
  fab.addEventListener("click", toTop);
  $("#toTop").addEventListener("click", toTop);

  var menuBtn = $("#menuBtn"), mobile = $("#mobileMenu");
  function setMenu(open) {
    mobile.classList.toggle("is-open", open);
    mobile.setAttribute("aria-hidden", String(!open));
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    menuBtn.classList.toggle("is-open", open);
    document.body.classList.toggle("is-locked", open);
  }
  menuBtn.addEventListener("click", function () { setMenu(!mobile.classList.contains("is-open")); });
  $$("a", mobile).forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });

  /* P. Quick jump ----------------------------------------------------------------------- */
  var palette = $("#palette"), pInput = $("#pInput"), pList = $("#pList");
  var ITEMS = [
    { group: "Sections", label: "About", hint: "Who I am", icon: "01", run: function () { go("#about"); } },
    { group: "Sections", label: "Experience", hint: "Roles and work", icon: "02", run: function () { go("#experience"); } },
    { group: "Sections", label: "Work", hint: "Projects and case details", icon: "03", run: function () { go("#work"); } },
    { group: "Sections", label: "Skills", hint: "Toolkit by group", icon: "04", run: function () { go("#skills"); } },
    { group: "Sections", label: "Education", hint: "Degrees and certificates", icon: "05", run: function () { go("#education"); } },
    { group: "Sections", label: "Certificates", hint: "Courses, internships and assessments", icon: "06", run: function () { go("#certificates"); } },
    { group: "Sections", label: "Contact", hint: "Message or copy email", icon: "07", run: function () { go("#contact"); } },
    { group: "Actions", label: "Toggle theme", hint: "Light or dark", icon: "◐", run: function () { toggleTheme(); } },
    { group: "Actions", label: "Toggle sound", hint: "Background audio", icon: "♪", run: function () { setSound(!soundOn); } },
    { group: "Actions", label: "Copy email", hint: "earuvateja@gmail.com", icon: "@", run: copyEmail },
    { group: "Actions", label: "Download resume", hint: "PDF", icon: "↓", run: function () { window.open("https://drive.google.com/file/d/1Ihvww_fvg0vL37p-OpjVs4vQx4gs4FKc/view?usp=sharing", "_blank", "noopener"); } },
    { group: "Actions", label: "Back to top", hint: "Scroll to the start", icon: "↑", run: toTop },
    { group: "Links", label: "GitHub", hint: "EaruvaTeja", icon: "↗", run: function () { window.open("https://github.com/EaruvaTeja", "_blank", "noopener"); } },
    { group: "Links", label: "LinkedIn", hint: "earuva-teja", icon: "↗", run: function () { window.open("https://www.linkedin.com/in/earuva-teja/", "_blank", "noopener"); } },
    { group: "Links", label: "Instagram", hint: "earuva_teja", icon: "↗", run: function () { window.open("https://www.instagram.com/earuva_teja/", "_blank", "noopener"); } }
  ];
  var pIndex = 0, pVisible = [];
  function highlight(host, text, q) {
    host.textContent = "";
    var i = q ? text.toLowerCase().indexOf(q) : -1;
    if (i < 0) { host.textContent = text; return; }
    host.appendChild(document.createTextNode(text.slice(0, i)));
    var m = document.createElement("mark");
    m.className = "hit";
    m.textContent = text.slice(i, i + q.length);
    host.appendChild(m);
    host.appendChild(document.createTextNode(text.slice(i + q.length)));
  }
  function renderPalette() {
    var q = pInput.value.trim().toLowerCase();
    pVisible = ITEMS.filter(function (it) {
      return !q || (it.label + " " + it.hint + " " + it.group).toLowerCase().indexOf(q) > -1;
    });
    pIndex = clamp(pIndex, 0, Math.max(0, pVisible.length - 1));
    pList.textContent = "";
    if (!pVisible.length) {
      var empty = document.createElement("li");
      empty.className = "palette__empty";
      empty.setAttribute("role", "presentation");
      var strong = document.createElement("strong");
      strong.textContent = "No match for \u201C" + pInput.value.trim() + "\u201D";
      var hint = document.createElement("span");
      hint.textContent = "Try \u201Cwork\u201D, \u201Cskills\u201D or \u201Ctheme\u201D.";
      empty.appendChild(strong); empty.appendChild(hint);
      pList.appendChild(empty);
      pInput.setAttribute("aria-activedescendant", "");
      return;
    }
    var counts = {};
    pVisible.forEach(function (it) { counts[it.group] = (counts[it.group] || 0) + 1; });
    var last = "";
    pVisible.forEach(function (it, i) {
      if (it.group !== last) {
        last = it.group;
        var g = document.createElement("li");
        g.className = "palette__group";
        g.setAttribute("role", "presentation");
        var gl = document.createElement("span"); gl.textContent = it.group;
        var gc = document.createElement("b"); gc.textContent = counts[it.group];
        g.appendChild(gl); g.appendChild(gc);
        pList.appendChild(g);
      }
      var li = document.createElement("li");
      li.className = "palette__item";
      li.id = "pal-" + i;
      li.setAttribute("role", "option");
      li.setAttribute("aria-selected", String(i === pIndex));
      var icon = document.createElement("span");
      icon.className = "palette__icon";
      icon.textContent = it.icon;
      icon.setAttribute("aria-hidden", "true");
      var text = document.createElement("span");
      text.className = "palette__text";
      var title = document.createElement("span");
      highlight(title, it.label, q);
      var sub = document.createElement("small");
      highlight(sub, it.hint, q);
      text.appendChild(title); text.appendChild(sub);
      var key = document.createElement("span");
      key.className = "palette__key";
      key.textContent = "Enter";
      li.appendChild(icon); li.appendChild(text); li.appendChild(key);
      li.addEventListener("pointermove", function () { if (pIndex !== i) { pIndex = i; markPalette(); } });
      li.addEventListener("click", function () { runPalette(i); });
      pList.appendChild(li);
    });
    pInput.setAttribute("aria-activedescendant", "pal-" + pIndex);
  }
  function markPalette() {
    $$(".palette__item", pList).forEach(function (li, i) { li.setAttribute("aria-selected", String(i === pIndex)); });
    pInput.setAttribute("aria-activedescendant", "pal-" + pIndex);
    var sel = pList.querySelector('[aria-selected="true"]');
    if (sel) sel.scrollIntoView({ block: "nearest" });
  }
  function runPalette(i) {
    var item = pVisible[i];
    if (!item) return;
    palette.close();
    setTimeout(function () { item.run(); }, 90);
  }
  function positionPalette() {
    var r = $("#paletteBtn").getBoundingClientRect();
    var width = Math.min(360, window.innerWidth - 24);
    palette.style.top = (r.bottom + 10) + "px";
    palette.style.left = Math.max(12, r.right - width) + "px";
  }
  function openPalette() {
    pInput.value = ""; pIndex = 0; renderPalette();
    if (!palette.open) { positionPalette(); palette.show(); }
    setTimeout(function () { pInput.focus(); }, 30);
  }
  function closePalette() { if (palette.open) palette.close(); }
  window.addEventListener("resize", function () { if (palette.open) positionPalette(); }, { passive: true });
  document.addEventListener("pointerdown", function (e) {
    if (palette.open && !palette.contains(e.target) && !$("#paletteBtn").contains(e.target)) closePalette();
  });
  $("#paletteBtn").addEventListener("click", openPalette);
  $("#pClose").addEventListener("click", closePalette);
  pInput.addEventListener("input", function () { pIndex = 0; renderPalette(); });
  pInput.addEventListener("keydown", function (e) {
    var n = Math.max(1, pVisible.length);
    if (e.key === "ArrowDown") { e.preventDefault(); pIndex = (pIndex + 1) % n; markPalette(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); pIndex = (pIndex - 1 + n) % n; markPalette(); }
    else if (e.key === "Enter") { e.preventDefault(); runPalette(pIndex); }
  });

  window.addEventListener("keydown", function (e) {
    var isK = (e.key === "k" || e.key === "K") && (e.ctrlKey || e.metaKey);
    if (isK) { e.preventDefault(); palette.open ? closePalette() : openPalette(); return; }
    var typing = /input|textarea|select/i.test(document.activeElement.tagName);
    if (e.key === "/" && !palette.open && !caseDlg.open && !viewer.open && !typing) { e.preventDefault(); openPalette(); return; }
    if (e.key === "Escape") { setMenu(false); closePalette(); }
  });

  /* Q. Magnetic buttons (fine pointers) ---------------------------------------------------- */
  if (hasGSAP && fine && !reduce) {
    $$("[data-magnetic]").forEach(function (el) {
      var xTo = gsap.quickTo(el, "x", { duration: 0.6, ease: "elastic.out(1,.45)" });
      var yTo = gsap.quickTo(el, "y", { duration: 0.6, ease: "elastic.out(1,.45)" });
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        xTo((e.clientX - (r.left + r.width / 2)) * 0.22);
        yTo((e.clientY - (r.top + r.height / 2)) * 0.32);
      });
      el.addEventListener("pointerleave", function () { xTo(0); yTo(0); });
    });
  }

  /* S. Project counter, card tilt, keyboard sheet and motion pausing ------------------ */
  var workIndex = $("#workIndex");
  function trackWorkIndex() {
    if (!hasST || reduce) return;
    var stage = $("#workStage"), track = $("#workTrack"), cards = $$(".pcard");
    ScrollTrigger.create({
      trigger: stage, start: "top top",
      end: function () { return "+=" + Math.max(1, track.scrollWidth - window.innerWidth); },
      onUpdate: function (self) {
        var idx = clamp(Math.floor(self.progress * cards.length + 0.0001), 0, cards.length - 1);
        if (workIndex.textContent !== String(idx + 1).padStart(2, "0")) {
          workIndex.textContent = String(idx + 1).padStart(2, "0");
        }
      }
    });
  }


  var tracks = $$("[data-marquee]");
  tracks.forEach(function (t) {
    if (!reduce && t.firstElementChild) {
      var c = t.firstElementChild.cloneNode(true);
      c.setAttribute("aria-hidden", "true");
      t.appendChild(c);
    }
  });
  if ("IntersectionObserver" in window) {
    var marqueeIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { en.target.style.animationPlayState = en.isIntersecting ? "running" : "paused"; });
    });
    tracks.forEach(function (t) { marqueeIO.observe(t); });
  }
  /* Keyboard: ? opens the sheet, T toggles theme, S toggles sound */
  var shortcuts = $("#shortcuts");
  $("#shortcutsClose").addEventListener("click", function () { shortcuts.close(); });
  shortcuts.addEventListener("click", function (e) { if (e.target === shortcuts) shortcuts.close(); });
  window.addEventListener("keydown", function (e) {
    var typing = /input|textarea|select/i.test(document.activeElement.tagName);
    var anyOpen = palette.open || caseDlg.open || shortcuts.open || viewer.open;
    if (typing || anyOpen || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "?") { e.preventDefault(); shortcuts.showModal(); }
    else if (e.key === "t" || e.key === "T") toggleTheme();
    else if (e.key === "s" || e.key === "S") setSound(!soundOn);
  });

  /* Service worker: cache the shell for fast repeat visits (secure origins only) */
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js").catch(function () {});
    });
  }

  /* T. Certificate viewer: a large view on click (never a download) */
  var viewer = $("#viewer"), creds = $$("button.cred"), credIndex = 0;
  function showCred(i) {
    credIndex = (i + creds.length) % creds.length;
    var c = creds[credIndex];
    var img = $("#viewerImg");
    img.src = c.getAttribute("data-full");
    img.alt = c.getAttribute("data-title") + " certificate";
    $("#viewerTitle").textContent = c.getAttribute("data-title");
    $("#viewerMeta").textContent = c.getAttribute("data-meta");
    $("#viewerCount").textContent = (credIndex + 1) + " / " + creds.length;
    var link = $("#viewerLink");
    link.href = c.getAttribute("data-link");
    link.textContent = c.getAttribute("data-link-label") + " ↗";
  }
  function openViewer(i) { showCred(i); if (!viewer.open) viewer.showModal(); }
  creds.forEach(function (c, i) { c.addEventListener("click", function () { openViewer(i); }); });
  $("#viewerClose").addEventListener("click", function () { viewer.close(); });
  $("#viewerPrev").addEventListener("click", function () { showCred(credIndex - 1); });
  $("#viewerNext").addEventListener("click", function () { showCred(credIndex + 1); });
  viewer.addEventListener("click", function (e) { if (e.target === viewer) viewer.close(); });
  window.addEventListener("keydown", function (e) {
    if (!viewer.open) return;
    if (e.key === "ArrowLeft") showCred(credIndex - 1);
    else if (e.key === "ArrowRight") showCred(credIndex + 1);
  });

  /* R. Boot ------------------------------------------------------------------------------- */
    /* Names: letters are separate boxes, so the browser cannot kern them. Measure each pair in the loaded
     font and apply the difference as a margin, so "Te", "ja", "va" are spaced like normal type. */
  function kernName(nameEl) {
    var ctx = document.createElement("canvas").getContext("2d");
    var cs = getComputedStyle(nameEl);
    ctx.font = cs.fontWeight + " 100px " + cs.fontFamily;
    $$(".name__line", nameEl).forEach(function (line) {
      var letters = $$(".name__l", line);
      letters.forEach(function (el, i) {
        var next = letters[i + 1];
        if (!next || el.nextElementSibling !== next) return;   // no kerning across the word space
        var a = el.textContent, b = next.textContent;
        var kern = (ctx.measureText(a + b).width - ctx.measureText(a).width - ctx.measureText(b).width) / 100;
        el.style.marginRight = kern.toFixed(4) + "em";
      });
    });
  }
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { $$(".name").forEach(kernName); });
  } else {
    $$(".name").forEach(kernName);
  }

  /* Coffee bubble: appears only after the page has fully loaded, then fades on its own */
  var bubble = $("#coffeeBubble"), coffeeDone = false;
  try { coffeeDone = sessionStorage.getItem("et-coffee") === "1"; } catch (e) {}
  if (!coffeeDone) {
    var showBubble = function () {
      bubble.hidden = false;
      var hideT = setTimeout(hideBubble, 8000);
      bubble.addEventListener("pointerenter", function () { clearTimeout(hideT); }, { once: true });
    };
    var hideBubble = function () { bubble.hidden = true; };
    window.addEventListener("load", function () { setTimeout(showBubble, 3500); });
    $("#coffeeX").addEventListener("click", function () {
      hideBubble();
      try { sessionStorage.setItem("et-coffee", "1"); } catch (e) {}
    });
  }

  /* The coffee button steps aside while the footer (and its own back-to-top button) is on screen */
  var footerEl = $(".footer");
  if (footerEl && "IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      document.body.classList.toggle("at-footer", entries[0].isIntersecting);
    }, { rootMargin: "0px 0px -20% 0px" }).observe(footerEl);
  }

  /* Footer clock: local time in Hyderabad */
  var clockEl = $("#localTime");
  function tickClock() {
    try {
      clockEl.textContent = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date());
    } catch (e) {}
  }
  tickClock();
  setInterval(tickClock, 30000);

  /* Skill counts on the group tabs */
  tabs.forEach(function (t, i) {
    var c = $(".tab__c", t);
    if (c && panels[i]) c.textContent = String(panels[i].children.length).padStart(2, "0");
  });

  runLoader();
  scrollChoreography();
  pinnedGallery();
  trackWorkIndex();
  if (!hasGSAP) loader.classList.add("is-gone");
  root.setAttribute("data-ready", "true");
})();
