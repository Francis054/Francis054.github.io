/* Small behaviours only. Everything on the page works without this file. */
(function () {
  "use strict";

  var root = document.documentElement;

  /* ---- Theme toggle ---- */
  var toggle = document.getElementById("theme-toggle");

  function readSaved() {
    try { return window.localStorage.getItem("theme"); } catch (e) { return null; }
  }

  function labelToggle() {
    if (!toggle) return;
    var isDark = root.getAttribute("data-theme") === "dark";
    toggle.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
    toggle.setAttribute("aria-pressed", isDark ? "true" : "false");
  }

  var reduceMotion = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  function applyTheme(next) {
    root.setAttribute("data-theme", next);
    labelToggle();
  }

  /* The other theme's portrait is not loaded until it is needed. Fetch and
     decode it first, so the cross-fade never shows an empty frame. */
  function portraitReady(theme) {
    var img = document.querySelector(theme === "dark" ? ".portrait-dark" : ".portrait-light");
    if (!img || !img.decode) return Promise.resolve();
    img.loading = "eager";
    return img.decode().catch(function () { /* show it anyway */ });
  }

  var wanted = root.getAttribute("data-theme") === "dark" ? "dark" : "light";

  function commit() {
    if (root.getAttribute("data-theme") === wanted) return;
    var next = wanted;
    if (reduceMotion || !document.startViewTransition) { applyTheme(next); return; }
    try {
      var transition = document.startViewTransition(function () { applyTheme(next); });
      /* A quick second click cuts the first fade short. That is expected, so
         its rejected promises are handled here and stay out of the console. */
      var quiet = function () {};
      if (transition) {
        if (transition.ready) transition.ready.catch(quiet);
        if (transition.finished) transition.finished.catch(quiet);
        if (transition.updateCallbackDone) transition.updateCallbackDone.catch(quiet);
      }
    } catch (e) {
      applyTheme(next);
    }
  }

  if (toggle) {
    labelToggle();
    toggle.addEventListener("click", function () {
      wanted = wanted === "dark" ? "light" : "dark";
      try { window.localStorage.setItem("theme", wanted); } catch (e) { /* not saved */ }
      if (reduceMotion) { commit(); return; }
      /* Wait for the portrait, but never longer than a moment. */
      var done = false;
      var once = function () { if (!done) { done = true; commit(); } };
      portraitReady(wanted).then(once, once);
      window.setTimeout(once, 250);
    });
  }

  /* Follow the system until the visitor chooses for themselves. */
  if (window.matchMedia) {
    var query = window.matchMedia("(prefers-color-scheme: dark)");
    var onChange = function (event) {
      if (readSaved()) return;
      wanted = event.matches ? "dark" : "light";
      applyTheme(wanted);
    };
    if (query.addEventListener) query.addEventListener("change", onChange);
    else if (query.addListener) query.addListener(onChange);
  }

  /* ---- Copy email address ---- */
  var copyBtn = document.getElementById("copy-email");
  var status = document.getElementById("copy-status");
  var resetTimer;

  function fallbackCopy(text) {
    var field = document.createElement("textarea");
    field.value = text;
    field.setAttribute("readonly", "");
    field.className = "visually-hidden";
    document.body.appendChild(field);
    field.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
    document.body.removeChild(field);
    return ok;
  }

  function showCopied(ok) {
    if (!status) return;
    var label = copyBtn.querySelector(".copy-label");
    window.clearTimeout(resetTimer);
    if (ok) {
      copyBtn.classList.add("is-copied");
      if (label) label.textContent = "Copied";
      status.textContent = "Email address copied.";
    } else {
      status.textContent = "Could not copy. Please select the address and copy it.";
    }
    resetTimer = window.setTimeout(function () {
      copyBtn.classList.remove("is-copied");
      if (label) label.textContent = "Copy address";
      status.textContent = "";
    }, 4000);
  }

  if (copyBtn) {
    copyBtn.addEventListener("click", function () {
      var text = copyBtn.getAttribute("data-copy") || "";
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(
          function () { showCopied(true); },
          function () { showCopied(fallbackCopy(text)); }
        );
      } else {
        showCopied(fallbackCopy(text));
      }
    });
  }

  /* ---- Mark the section in view in the top navigation ---- */
  var links = Array.prototype.slice.call(document.querySelectorAll(".nav-list a[href^='#']"));
  if (links.length && "IntersectionObserver" in window) {
    var byId = {};
    links.forEach(function (link) { byId[link.getAttribute("href").slice(1)] = link; });

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var current = byId[entry.target.id];
        if (!entry.isIntersecting) {
          if (current) current.removeAttribute("aria-current");
          return;
        }
        links.forEach(function (link) { link.removeAttribute("aria-current"); });
        if (current) current.setAttribute("aria-current", "true");
      });
    }, { rootMargin: "-30% 0px -60% 0px" });

    Object.keys(byId).forEach(function (id) {
      var section = document.getElementById(id);
      if (section) observer.observe(section);
    });
  }

  /* The opening animation plays once. Without this it would replay when a
     resized window crosses the desktop breakpoint. */
  window.setTimeout(function () { root.classList.add("entered"); }, 2500);

  /* ---- Motion: reveals and counters ----
     Nothing here ever hides content at rest. A block only plays a short
     entrance when it is about to scroll in from below. Blocks that are already
     on screen, or that the visitor jumps or tabs straight to, are left alone. */
  if (reduceMotion || !("IntersectionObserver" in window)) return;

  /* A block still animates if a quick scroll has already brought it up to the
     middle of the screen. Anything higher is left alone. */
  function enteringFromBelow(entry) {
    return entry.boundingClientRect.top > window.innerHeight * 0.45;
  }

  var revealObserver = new IntersectionObserver(function (entries) {
    var rows = {};
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      var el = entry.target;
      revealObserver.unobserve(el);
      if (!enteringFromBelow(entry)) return;
      /* Keyboard users who tab to a block see it at once. */
      if (el.contains(document.activeElement)) return;
      /* Stagger blocks that arrive together in the same row. */
      var key = Math.round(entry.boundingClientRect.top / 8);
      var place = rows[key] || 0;
      rows[key] = place + 1;
      if (place > 0) el.classList.add("reveal-d" + Math.min(place, 3));
      el.classList.add("reveal-run");
    });
  }, { rootMargin: "0px 0px 60px 0px" });

  Array.prototype.forEach.call(
    document.querySelectorAll(".section-head, .case-media, .case-body, .grid > .card, .timeline-item, .skill-group, .contact-panel"),
    function (el) { revealObserver.observe(el); }
  );

  /* Proof numbers count up once. The real value stays in the page for screen
     readers the whole time, and the plain text is restored at the end. */
  function countUp(el) {
    var finalText = el.textContent;
    var match = /^(\d+(?:\.(\d+))?)(\D*)$/.exec(finalText.trim());
    if (!match) return;
    var target = parseFloat(match[1]);
    var decimals = match[2] ? match[2].length : 0;
    var suffix = match[3];
    var duration = 1100;
    var start = null;
    var finished = false;

    var real = document.createElement("span");
    real.className = "visually-hidden";
    real.textContent = finalText;
    var shown = document.createElement("span");
    shown.setAttribute("aria-hidden", "true");
    shown.textContent = (0).toFixed(decimals) + suffix;
    el.textContent = "";
    el.appendChild(real);
    el.appendChild(shown);

    function finish() {
      if (finished) return;
      finished = true;
      el.textContent = finalText;
    }

    function frame(now) {
      if (finished) return;
      if (start === null) start = now;
      var t = Math.min((now - start) / duration, 1);
      var eased = 1 - Math.pow(1 - t, 3);
      shown.textContent = (target * eased).toFixed(decimals) + suffix;
      if (t < 1) window.requestAnimationFrame(frame);
      else finish();
    }
    window.requestAnimationFrame(frame);
    /* If frames stop coming (hidden tab), still end on the real text. */
    window.setTimeout(finish, duration + 1500);
  }

  var strip = document.querySelector(".proof-strip");
  if (strip) {
    var runCounters = function () {
      Array.prototype.forEach.call(strip.querySelectorAll("dt"), countUp);
    };
    var paintedAt = 0;
    try {
      var paints = window.performance.getEntriesByName("first-contentful-paint");
      if (paints.length) paintedAt = paints[0].startTime;
    } catch (e) { /* no paint timing */ }
    var stripTop = strip.getBoundingClientRect().top;

    if (stripTop < window.innerHeight) {
      /* On screen at load: count while the strip is still fading in. If this
         script arrived late, the numbers are already readable; leave them. */
      if (stripTop > 0 && (!paintedAt || window.performance.now() - paintedAt < 300)) runCounters();
    } else {
      var countObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          countObserver.disconnect();
          if (enteringFromBelow(entry)) runCounters();
        });
      }, { rootMargin: "0px 0px 60px 0px" });
      countObserver.observe(strip);
    }
  }
})();
