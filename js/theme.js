/* Runs in <head> before the stylesheet, so the page never flashes the wrong
 * theme. Uses the visitor's saved choice if there is one, otherwise the system
 * setting. Also marks the page as having JavaScript (class "js").
 */
(function () {
  var root = document.documentElement;
  var saved = null;
  try { saved = window.localStorage.getItem("theme"); } catch (e) { /* storage blocked */ }
  var theme = saved === "dark" || saved === "light"
    ? saved
    : (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  root.setAttribute("data-theme", theme);
  root.classList.add("js");
})();
