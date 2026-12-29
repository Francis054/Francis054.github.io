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

  if (toggle) {
    labelToggle();
    toggle.addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      try { window.localStorage.setItem("theme", next); } catch (e) { /* not saved */ }
      labelToggle();
    });
  }

  /* Follow the system until the visitor chooses for themselves. */
  if (window.matchMedia) {
    var query = window.matchMedia("(prefers-color-scheme: dark)");
    var onChange = function (event) {
      if (readSaved()) return;
      root.setAttribute("data-theme", event.matches ? "dark" : "light");
      labelToggle();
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
        if (!entry.isIntersecting) return;
        links.forEach(function (link) { link.removeAttribute("aria-current"); });
        var current = byId[entry.target.id];
        if (current) current.setAttribute("aria-current", "true");
      });
    }, { rootMargin: "-30% 0px -60% 0px" });

    Object.keys(byId).forEach(function (id) {
      var section = document.getElementById(id);
      if (section) observer.observe(section);
    });
  }
})();
