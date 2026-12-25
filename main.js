(function(){
  "use strict";

  /* ------------------------------------------------------------------
     0. Environment
     ------------------------------------------------------------------ */
  var root = document.documentElement;
  root.classList.remove("no-js");
  root.classList.add("js");
  var mqReduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var mqFine   = window.matchMedia("(pointer: fine)");
  var mqDesk   = window.matchMedia("(min-width: 1025px)");
  var reduce   = mqReduce.matches;
  var fine     = mqFine.matches;
  var hasGSAP  = typeof window.gsap !== "undefined";
  var hasST    = hasGSAP && typeof window.ScrollTrigger !== "undefined";
  if (hasST) gsap.registerPlugin(ScrollTrigger);
  if (hasGSAP && window.ScrollToPlugin) gsap.registerPlugin(ScrollToPlugin);

  var $  = function(s,c){ return (c||document).querySelector(s); };
  var $$ = function(s,c){ return Array.prototype.slice.call((c||document).querySelectorAll(s)); };
  var clamp = function(v,a,b){ return Math.min(b, Math.max(a, v)); };

  $("#year").textContent = new Date().getFullYear();

  /* ------------------------------------------------------------------
     1. Word splitting for headings (keeps accessible name intact)
     ------------------------------------------------------------------ */
  function splitInto(host, text){
    var words = text.split(/\s+/);
    host.innerHTML = "";
    words.forEach(function(w, idx){
      var outer = document.createElement("span");
      outer.className = "w";
      outer.setAttribute("aria-hidden", "true");
      var inner = document.createElement("span");
      inner.className = "i";
      inner.textContent = w;
      outer.appendChild(inner);
      host.appendChild(outer);
      if (idx < words.length - 1) host.appendChild(document.createTextNode(" "));
    });
  }
  $$("[data-split]").forEach(function(h){
    if (h.classList.contains("hero__title")){
      /* Keep the two-line hero: split each line separately */
      h.setAttribute("aria-label", "Earuva Teja.");
      $$(".line", h).forEach(function(line){ splitInto(line, line.textContent.trim()); });
      return;
    }
    var text = h.textContent.trim();
    h.setAttribute("aria-label", text);
    splitInto(h, text);
  });

  /* ------------------------------------------------------------------
     2. Text scramble (role line)
     ------------------------------------------------------------------ */
  var GLYPHS = "!<>-_\\/[]{}=+*^?#abcdefghijklmnopqrstuvwxyz";
  function scramble(el, finalText, duration){
    var len = finalText.length, start = performance.now();
    var dur = duration || 900;
    function frame(now){
      var t = clamp((now - start) / dur, 0, 1);
      var reveal = Math.floor(t * len);
      var out = "";
      for (var i = 0; i < len; i++){
        if (finalText[i] === " ") { out += " "; continue; }
        out += i < reveal ? finalText[i] : GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
      }
      el.textContent = out;
      if (t < 1) requestAnimationFrame(frame); else el.textContent = finalText;
    }
    requestAnimationFrame(frame);
  }

  /* ------------------------------------------------------------------
     3. Theme (with View Transitions when available)
     ------------------------------------------------------------------ */
  var THEME_KEY = "et-theme";
  try {
    var saved = localStorage.getItem(THEME_KEY);
    if (saved === "light" || saved === "dark") root.setAttribute("data-theme", saved);
  } catch(e){}
  function currentTheme(){
    var t = root.getAttribute("data-theme");
    if (t) return t;
    return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
  }
  function applyTheme(next){
    try { localStorage.setItem(THEME_KEY, next); } catch(e){}
    root.setAttribute("data-theme", next);
    readCanvasColors();
  }
  $("#themeBtn").addEventListener("click", function(){
    var next = currentTheme() === "light" ? "dark" : "light";
    if (document.startViewTransition && !reduce){
      document.startViewTransition(function(){ applyTheme(next); });
    } else {
      applyTheme(next);
    }
  });

  /* ------------------------------------------------------------------
     4. Sound (off by default; browsers block autoplay so user must opt in)
     ------------------------------------------------------------------ */
  var audio = $("#bgAudio"), soundBtn = $("#soundBtn"), soundOn = false;
  function setSound(on){
    soundOn = on;
    soundBtn.setAttribute("aria-pressed", String(on));
    soundBtn.setAttribute("aria-label", on ? "Turn background sound off" : "Turn background sound on");
    if (on){
      audio.preload = "auto";
      var p = audio.play();
      if (p && p.catch) p.catch(function(){ setSound(false); toast("Sound blocked by browser"); });
    } else {
      audio.pause();
    }
  }
  soundBtn.addEventListener("click", function(){ setSound(!soundOn); });

  /* ------------------------------------------------------------------
     5. Toast
     ------------------------------------------------------------------ */
  var toastEl = $("#toast"), toastTimer = null;
  function toast(msg){
    toastEl.textContent = msg;
    toastEl.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function(){ toastEl.classList.remove("is-on"); }, 2000);
  }

  /* ------------------------------------------------------------------
     6. Custom cursor (fine pointer, motion allowed)
     ------------------------------------------------------------------ */
  var cursorEl = $("#cursor");
  var cursorOn = fine && !reduce && hasGSAP;
  if (cursorOn){
    document.body.classList.add("has-cursor");
    cursorEl.style.opacity = "0";
    var cx = gsap.quickTo(cursorEl, "x", {duration: .45, ease: "power3"});
    var cy = gsap.quickTo(cursorEl, "y", {duration: .45, ease: "power3"});
    window.addEventListener("pointermove", function(e){
      cx(e.clientX); cy(e.clientY);
      cursorEl.style.opacity = "1";
    }, {passive:true});
    document.addEventListener("pointerdown", function(){ cursorEl.classList.add("is-down"); });
    document.addEventListener("pointerup", function(){ cursorEl.classList.remove("is-down"); });
    var hoverSel = "a, button, .pcard, .skill-card, .stat, .edu-item, input, dialog";
    document.addEventListener("pointerover", function(e){
      if (e.target.closest && e.target.closest(hoverSel)) cursorEl.classList.add("is-hover");
    });
    document.addEventListener("pointerout", function(e){
      if (e.target.closest && e.target.closest(hoverSel)) cursorEl.classList.remove("is-hover");
    });
    document.addEventListener("pointerleave", function(){ cursorEl.style.opacity = "0"; });
  }

  /* ------------------------------------------------------------------
     7. Spotlight (cursor-relative variables on cards)
     ------------------------------------------------------------------ */
  if (fine && !reduce){
    $$("[data-spot], .pcard").forEach(function(card){
      card.addEventListener("pointermove", function(e){
        var r = card.getBoundingClientRect();
        card.style.setProperty("--mx", (e.clientX - r.left) + "px");
        card.style.setProperty("--my", (e.clientY - r.top) + "px");
      });
    });
  }

  /* ------------------------------------------------------------------
     8. Magnetic elements (quickTo, fine pointer only)
     ------------------------------------------------------------------ */
  if (hasGSAP && fine && !reduce){
    $$("[data-magnetic]").forEach(function(el){
      var xTo = gsap.quickTo(el, "x", {duration: .6, ease: "elastic.out(1,.4)"});
      var yTo = gsap.quickTo(el, "y", {duration: .6, ease: "elastic.out(1,.4)"});
      el.addEventListener("pointermove", function(e){
        var r = el.getBoundingClientRect();
        xTo((e.clientX - (r.left + r.width/2)) * .22);
        yTo((e.clientY - (r.top + r.height/2)) * .32);
      });
      el.addEventListener("pointerleave", function(){ xTo(0); yTo(0); });
    });
  }

  /* ------------------------------------------------------------------
     9. Particle field canvas (hero), cursor-reactive, paused offscreen
     ------------------------------------------------------------------ */
  var canvas = $("#field"), ctx = canvas.getContext("2d");
  var colAccent = "22,181,173", colLine = "154,163,181";
  var dots = [], W = 0, H = 0, DPR = Math.min(2, window.devicePixelRatio || 1);
  var mouse = {x: -9999, y: -9999, active: false};
  var fieldVisible = true, fieldRunning = false, fieldRAF = null;

  function readCanvasColors(){
    var cs = getComputedStyle(root);
    var acc = cs.getPropertyValue("--accent-rgb").trim();
    if (acc) colAccent = acc;
    var m = cs.getPropertyValue("--muted").trim();
    if (m.charAt(0) === "#" && m.length === 7){
      colLine = [parseInt(m.substr(1,2),16), parseInt(m.substr(3,2),16), parseInt(m.substr(5,2),16)].join(",");
    }
  }
  function sizeCanvas(){
    var r = canvas.getBoundingClientRect();
    W = Math.max(1, Math.round(r.width));
    H = Math.max(1, Math.round(r.height));
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    var gap = W < 720 ? 30 : 36;
    dots = [];
    var cols = Math.ceil(W / gap) + 1, rows = Math.ceil(H / gap) + 1;
    for (var i = 0; i < cols; i++){
      for (var j = 0; j < rows; j++){
        dots.push({ x: i*gap, y: j*gap, ox: i*gap, oy: j*gap, vx: 0, vy: 0, s: Math.random()*.6 + .4 });
      }
    }
  }
  function drawField(){
    if (!fieldRunning) return;
    ctx.clearRect(0, 0, W, H);
    var R = 150, R2 = R*R;
    for (var k = 0; k < dots.length; k++){
      var d = dots[k];
      var dx = d.x - mouse.x, dy = d.y - mouse.y;
      var dist2 = dx*dx + dy*dy;
      if (mouse.active && dist2 < R2){
        var dist = Math.sqrt(dist2) || 1;
        var f = (1 - dist / R) * 14;
        d.vx += (dx / dist) * f * .06;
        d.vy += (dy / dist) * f * .06;
      }
      d.vx += (d.ox - d.x) * .02;
      d.vy += (d.oy - d.y) * .02;
      d.vx *= .86; d.vy *= .86;
      d.x += d.vx; d.y += d.vy;
      var near = mouse.active ? clamp(1 - Math.sqrt(dist2) / (R*1.6), 0, 1) : 0;
      var alpha = .18 + near * .7;
      var rad = d.s * (1 + near * 1.6);
      ctx.beginPath();
      ctx.fillStyle = near > .05 ? "rgba(" + colAccent + "," + alpha.toFixed(3) + ")" : "rgba(" + colLine + "," + (alpha*.55).toFixed(3) + ")";
      ctx.arc(d.x, d.y, rad, 0, Math.PI*2);
      ctx.fill();
    }
    fieldRAF = requestAnimationFrame(drawField);
  }
  function startField(){
    if (fieldRunning || reduce) return;
    fieldRunning = true;
    drawField();
  }
  function stopField(){
    fieldRunning = false;
    if (fieldRAF) cancelAnimationFrame(fieldRAF);
  }
  if (!reduce){
    sizeCanvas(); readCanvasColors();
    var heroEl = $("#home");
    if ("IntersectionObserver" in window){
      var fio = new IntersectionObserver(function(en){
        fieldVisible = en[0].isIntersecting;
        if (fieldVisible && !document.hidden) startField(); else stopField();
      }, {threshold: 0});
      fio.observe(heroEl);
    } else { startField(); }
    document.addEventListener("visibilitychange", function(){
      if (document.hidden) stopField(); else if (fieldVisible) startField();
    });
    var hero = $("#home");
    hero.addEventListener("pointermove", function(e){
      var r = canvas.getBoundingClientRect();
      mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; mouse.active = true;
    });
    hero.addEventListener("pointerleave", function(){ mouse.active = false; });
    var rz; window.addEventListener("resize", function(){ clearTimeout(rz); rz = setTimeout(sizeCanvas, 180); });
  } else {
    canvas.style.display = "none";
  }

  /* ------------------------------------------------------------------
     10. Eye tracking with smoothed interpolation (lerp), blink cycle
     ------------------------------------------------------------------ */
  var charWrap = $("#charWrap"), charImg = $("#charImg");
  var eyeL = $("#eyeL"), eyeR = $("#eyeR");
  var target = {x: 0, y: 0, on: false};
  var cur = {x: 0, y: 0};
  var eyeRAF = null;
  function eyeTick(){
    var r = charWrap.getBoundingClientRect();
    var ox = r.left + r.width/2, oy = r.top + r.height*0.36;
    var dx = target.x - ox, dy = target.y - oy;
    var dist = Math.hypot(dx, dy) || 1;
    var k = clamp(dist / 480, 0, 1);
    var goalX = (dx / dist) * k, goalY = (dy / dist) * k;
    cur.x += (goalX - cur.x) * .12;
    cur.y += (goalY - cur.y) * .12;
    var px = cur.x * 2.4, py = cur.y * 2.0;
    charWrap.style.setProperty("--ex", px.toFixed(2) + "%");
    charWrap.style.setProperty("--ey", py.toFixed(2) + "%");
    charImg.style.setProperty("--tx", (cur.x * 8).toFixed(2) + "px");
    charImg.style.setProperty("--ty", (cur.y * 6).toFixed(2) + "px");
    charImg.style.setProperty("--tr", (cur.x * 1.4).toFixed(2) + "deg");
    var still = Math.abs(goalX - cur.x) < .002 && Math.abs(goalY - cur.y) < .002;
    if (!still) eyeRAF = requestAnimationFrame(eyeTick);
    else eyeRAF = null;
  }
  function kickEyes(){ if (!eyeRAF) eyeRAF = requestAnimationFrame(eyeTick); }
  if (!reduce){
    window.addEventListener("pointermove", function(e){
      if (e.pointerType === "touch") return;
      target.x = e.clientX; target.y = e.clientY; target.on = true; kickEyes();
    }, {passive:true});
    charWrap.addEventListener("touchmove", function(e){
      var t = e.touches[0]; if (!t) return;
      target.x = t.clientX; target.y = t.clientY; target.on = true; kickEyes();
    }, {passive:true});
    charWrap.addEventListener("touchend", function(){ target.on = false; kickEyes(); });
    /* Blink */
    (function blinkLoop(){
      var el1 = eyeL, el2 = eyeR;
      setTimeout(function(){
        el1.classList.add("is-blink"); el2.classList.add("is-blink");
        setTimeout(function(){ el1.classList.remove("is-blink"); el2.classList.remove("is-blink"); }, 130);
        blinkLoop();
      }, 2600 + Math.random() * 2600);
    })();
  }

  /* ------------------------------------------------------------------
     11. Nav, progress, scroll-spy, back-to-top, sticky states
     ------------------------------------------------------------------ */
  var nav = $("#nav"), progress = $("#progress"), fab = $("#fab");
  var lastY = 0, ticking = false;
  function onScroll(){
    var y = window.scrollY || root.scrollTop;
    var max = root.scrollHeight - window.innerHeight;
    progress.style.transform = "scaleX(" + (max > 0 ? y / max : 0).toFixed(4) + ")";
    nav.classList.toggle("is-scrolled", y > 24);
    if (y > lastY + 4 && y > 340) nav.classList.add("is-hidden");
    else if (y < lastY - 4) nav.classList.remove("is-hidden");
    lastY = y;
    fab.classList.toggle("is-show", y > 800);
    ticking = false;
  }
  window.addEventListener("scroll", function(){
    if (!ticking){ ticking = true; requestAnimationFrame(onScroll); }
  }, {passive:true});
  onScroll();

  var navLinks = $$(".nav__links a, .rail a");
  var spyTargets = ["about","experience","work","skills","education","contact"].map(function(id){ return document.getElementById(id); }).filter(Boolean);
  if ("IntersectionObserver" in window){
    var spy = new IntersectionObserver(function(en){
      en.forEach(function(e){
        if (!e.isIntersecting) return;
        navLinks.forEach(function(a){ a.classList.toggle("is-active", a.getAttribute("href") === "#" + e.target.id); });
      });
    }, {rootMargin: "-45% 0px -50% 0px"});
    spyTargets.forEach(function(s){ spy.observe(s); });
  }

  var toTop = function(){ window.scrollTo({top: 0, behavior: reduce ? "auto" : "smooth"}); };
  fab.addEventListener("click", toTop);
  $("#toTopInline").addEventListener("click", toTop);

  /* ------------------------------------------------------------------
     12. Mobile menu
     ------------------------------------------------------------------ */
  var menuBtn = $("#menuBtn"), mobile = $("#mobileMenu");
  function setMenu(open){
    mobile.classList.toggle("is-open", open);
    mobile.setAttribute("aria-hidden", String(!open));
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    document.body.classList.toggle("is-locked", open);
  }
  menuBtn.addEventListener("click", function(){ setMenu(!mobile.classList.contains("is-open")); });
  $$("a", mobile).forEach(function(a){ a.addEventListener("click", function(){ setMenu(false); }); });

  /* ------------------------------------------------------------------
     13. Command palette (native <dialog>: focus trap + Escape built in)
     ------------------------------------------------------------------ */
  var palette = $("#palette"), palInput = $("#paletteInput"), palList = $("#paletteList");
  var ACTIONS = [
    {label:"About", hint:"#about", run:function(){ go("#about"); }},
    {label:"Experience", hint:"#experience", run:function(){ go("#experience"); }},
    {label:"Work", hint:"#work", run:function(){ go("#work"); }},
    {label:"Skills", hint:"#skills", run:function(){ go("#skills"); }},
    {label:"Education", hint:"#education", run:function(){ go("#education"); }},
    {label:"Contact", hint:"#contact", run:function(){ go("#contact"); }},
    {label:"Toggle theme", hint:"action", run:function(){ $("#themeBtn").click(); }},
    {label:"Toggle sound", hint:"action", run:function(){ soundBtn.click(); }},
    {label:"Copy email", hint:"action", run:function(){ copyEmail(); }},
    {label:"Download resume", hint:"action", run:function(){ window.location.href = "src/pdf/EaruvaTeja_Resume.pdf"; }},
    {label:"Back to top", hint:"action", run:function(){ toTop(); }}
  ];
  var palIndex = 0, palItems = [];
  function go(hash){
    var el = document.querySelector(hash);
    if (!el) return;
    if (window.ScrollToPlugin){ gsap.to(window, {duration: reduce ? 0 : 1.1, scrollTo: {y: el, offsetY: 64}, ease: "expo.inOut"}); }
    else el.scrollIntoView({behavior: reduce ? "auto" : "smooth", block: "start"});
  }
  function renderPalette(){
    var q = palInput.value.trim().toLowerCase();
    palItems = ACTIONS.filter(function(a){ return !q || a.label.toLowerCase().indexOf(q) > -1 || a.hint.toLowerCase().indexOf(q) > -1; });
    palIndex = clamp(palIndex, 0, Math.max(0, palItems.length - 1));
    if (!palItems.length){ palList.innerHTML = '<li class="palette__empty">No match</li>'; return; }
    palList.innerHTML = "";
    palItems.forEach(function(item, i){
      var li = document.createElement("li");
      li.className = "palette__item";
      li.setAttribute("role", "option");
      li.setAttribute("aria-selected", String(i === palIndex));
      li.id = "pal-" + i;
      li.innerHTML = "<span></span><small></small>";
      li.firstChild.textContent = item.label;
      li.lastChild.textContent = item.hint;
      li.addEventListener("mousemove", function(){ palIndex = i; markPalette(); });
      li.addEventListener("click", function(){ runPalette(i); });
      palList.appendChild(li);
    });
    palInput.setAttribute("aria-activedescendant", "pal-" + palIndex);
  }
  function markPalette(){
    $$(".palette__item", palList).forEach(function(li, i){ li.setAttribute("aria-selected", String(i === palIndex)); });
    palInput.setAttribute("aria-activedescendant", "pal-" + palIndex);
    var sel = palList.querySelector('[aria-selected="true"]'); if (sel) sel.scrollIntoView({block:"nearest"});
  }
  function runPalette(i){
    var item = palItems[i]; if (!item) return;
    palette.close();
    setTimeout(function(){ item.run(); }, 60);
  }
  function openPalette(){
    palInput.value = ""; palIndex = 0; renderPalette();
    if (!palette.open){ palette.showModal(); document.body.classList.add("palette-open"); }
    setTimeout(function(){ palInput.focus(); }, 10);
  }
  $("#paletteBtn").addEventListener("click", openPalette);
  palInput.addEventListener("input", function(){ palIndex = 0; renderPalette(); });
  palInput.addEventListener("keydown", function(e){
    if (e.key === "ArrowDown"){ e.preventDefault(); palIndex = (palIndex + 1) % Math.max(1, palItems.length); markPalette(); }
    else if (e.key === "ArrowUp"){ e.preventDefault(); palIndex = (palIndex - 1 + palItems.length) % Math.max(1, palItems.length); markPalette(); }
    else if (e.key === "Enter"){ e.preventDefault(); runPalette(palIndex); }
  });
  palette.addEventListener("click", function(e){ if (e.target === palette) palette.close(); });
  palette.addEventListener("close", function(){ document.body.classList.remove("palette-open"); });
  window.addEventListener("keydown", function(e){
    var isK = (e.key === "k" || e.key === "K") && (e.ctrlKey || e.metaKey);
    if (isK){ e.preventDefault(); palette.open ? palette.close() : openPalette(); }
    if (e.key === "/" && !palette.open && !/input|textarea/i.test(document.activeElement.tagName)){ e.preventDefault(); openPalette(); }
    if (e.key === "Escape") setMenu(false);
  });

  /* ------------------------------------------------------------------
     14. Copy email
     ------------------------------------------------------------------ */
  function copyEmail(){
    var email = $("#emailText").textContent.trim();
    var done = function(){ toast("Email copied to clipboard"); };
    if (navigator.clipboard && navigator.clipboard.writeText){
      navigator.clipboard.writeText(email).then(done, function(){ window.location.href = "mailto:" + email; });
    } else {
      window.location.href = "mailto:" + email;
    }
  }
  $("#copyEmail").addEventListener("click", copyEmail);

  /* ------------------------------------------------------------------
     15. GSAP choreography (only when GSAP is available and motion is OK)
     ------------------------------------------------------------------ */
  var heroTitle = $("#heroTitle");
  function heroIntro(){
    if (!hasGSAP) return;
    if (reduce){ $$(".w > .i").forEach(function(el){ el.style.transform = "none"; }); return; }
    var tl = gsap.timeline({defaults: {ease: "expo.out"}});
    tl.from(".hero__title .w > .i", {yPercent: 115, duration: 1.3, stagger: .08}, 0)
      .from(".hero [data-reveal]", {y: 36, opacity: 0, duration: 1.1, stagger: .09}, .25)
      .from(".char__img", {scale: .92, opacity: 0, duration: 1.6, ease: "expo.out"}, .2);
    scramble($(".hero__role"), $(".hero__role").textContent.trim(), 1100);
  }

  function loaderSequence(){
    var loader = $("#loader"), count = $("#loaderCount"), hair = $("#hair");
    var halves = $$(".loader__half"), ch = $("#loaderChar");
    var obj = {v: 0};
    var finished = false;
    function finish(){
      if (finished) return; finished = true;
      try { sessionStorage.setItem("et-seen", "1"); } catch(e){}
      loader.classList.add("is-gone");
      heroIntro();
    }
    var seen = false;
    try { seen = sessionStorage.getItem("et-seen") === "1"; } catch(e){}

    if (!hasGSAP || reduce || seen){
      loader.classList.add("is-gone");
      heroIntro();
      return;
    }

    var tl = gsap.timeline({onComplete: finish});
    tl.set(loader, {visibility: "visible"})
      .to(hair, {scaleX: 1, duration: 1.1, ease: "expo.inOut"}, .1)
      .to(ch, {y: 0, opacity: 1, duration: 1, ease: "expo.out"}, .25)
      .to(obj, {
        v: 100, duration: 1.3, ease: "power2.inOut",
        onUpdate: function(){ count.textContent = String(Math.round(obj.v)).padStart(3, "0"); }
      }, .3)
      .to(halves[0], {yPercent: -101, duration: 1.1, ease: "expo.inOut"}, ">+.1")
      .to(halves[1], {yPercent: 101, duration: 1.1, ease: "expo.inOut"}, "<")
      .to([hair, ch, count], {opacity: 0, duration: .3}, "<");

    var skip = $("#loaderSkip");
    skip.addEventListener("click", function(){ tl.progress(1); });
    window.addEventListener("keydown", function once(e){
      if (e.key === "Tab") return;
      window.removeEventListener("keydown", once);
      tl.progress(1);
    });
  }

  /* Scroll-driven and reveal animations: wait for the loader to finish */
  function scrollChoreography(){
    if (!hasST || reduce) return;

    /* Section headings: word-by-word rise on enter */
    $$("[data-split]").forEach(function(h){
      if (h.id === "heroTitle") return;
      gsap.from($$(".w > .i", h), {
        yPercent: 110, duration: 1.1, ease: "expo.out", stagger: .06,
        scrollTrigger: {trigger: h, start: "top 85%", once: true}
      });
    });

    /* Hero character drifts up slower than the page (parallax) */
    gsap.to("#charWrap", {yPercent: -8, ease: "none",
      scrollTrigger: {trigger: "#home", start: "top top", end: "bottom top", scrub: true}});

    /* About lead: words light up one by one as you scroll */
    var lead = $(".about__lead");
    if (lead && !reduce){
      var lw = lead.textContent.trim().split(/\s+/);
      lead.innerHTML = "";
      lw.forEach(function(w, i){
        var sp = document.createElement("span");
        sp.className = "lw"; sp.textContent = w; lead.appendChild(sp);
        if (i < lw.length - 1) lead.appendChild(document.createTextNode(" "));
      });
      gsap.to($$(".lw", lead), {opacity: 1, stagger: .12, ease: "none",
        scrollTrigger: {trigger: lead, start: "top 82%", end: "bottom 60%", scrub: true}});
    }

    /* Generic reveals */
    $$("[data-reveal]").forEach(function(el){
      if (el.closest(".hero")) return;
      gsap.from(el, {
        y: 40, opacity: 0, duration: 1.1, ease: "expo.out",
        scrollTrigger: {trigger: el, start: "top 90%", once: true}
      });
    });

    /* Experience rail fills as you scroll */
    var tl = $("#timeline");
    gsap.fromTo("#timelineFill", {scaleY: 0}, {
      scaleY: 1, ease: "none",
      scrollTrigger: {trigger: tl, start: "top 70%", end: "bottom 60%", scrub: .6}
    });

    /* Numbers count up */
    $$("[data-count]").forEach(function(el){
      var target = parseFloat(el.getAttribute("data-count")) || 0;
      var o = {v: 0};
      gsap.to(o, {
        v: target, duration: 1.6, ease: "power2.out",
        scrollTrigger: {trigger: el, start: "top 88%", once: true},
        onUpdate: function(){ el.textContent = Math.round(o.v); }
      });
    });

    /* Marquee runs in CSS (see .marquee__track) */

    /* Pinned horizontal gallery (desktop only) */
    var workSection = $("#workStage"), workTrack = $("#workTrack"), workBar = $("#workBar");
    var mm = gsap.matchMedia();
    mm.add("(min-width: 1025px) and (prefers-reduced-motion: no-preference)", function(){
      var distance = function(){ return Math.max(0, workTrack.scrollWidth - window.innerWidth + 0); };
      var anim = gsap.to(workTrack, {
        x: function(){ return -distance(); },
        ease: "none",
        scrollTrigger: {
          trigger: workSection,
          start: "top top",
          end: function(){ return "+=" + distance(); },
          pin: true,
          scrub: .8,
          invalidateOnRefresh: true,
          anticipatePin: 1
        }
      });
      gsap.fromTo(workBar, {scaleX: 0}, {
        scaleX: 1, ease: "none",
        scrollTrigger: {trigger: workSection, start: "top top", end: function(){ return "+=" + distance(); }, scrub: .8}
      });
      return function(){ anim.kill(); };
    });
    mm.add("(max-width: 1024px)", function(){ return function(){}; });

    /* Refresh after images settle */
    window.addEventListener("load", function(){ ScrollTrigger.refresh(); });
  }

  /* Fallback loader if GSAP isn't present: hide loader after a short hold */
  if (!hasGSAP){
    var l = $("#loader"); if (l) l.classList.add("is-gone");
  }

  var mqEl = $("#marquee");
  if (mqEl && !reduce){ mqEl.innerHTML += mqEl.innerHTML; }

  /* Kick everything off */
  loaderSequence();
  if (hasGSAP && hasST){
    if (document.readyState === "complete") scrollChoreography();
    else window.addEventListener("load", scrollChoreography);
  }
  /* Eyes look forward on load */
  target.x = window.innerWidth / 2; target.y = window.innerHeight * .35; target.on = false;
  kickEyes();

  /* Respect the loader: after it ends, the pointer is allowed to drive the eyes */
  if (!reduce && hasGSAP){
    setTimeout(function(){ target.on = false; }, 2400);
  }
})();
