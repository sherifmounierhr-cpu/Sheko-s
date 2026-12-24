// Never shown inside another site's frame (clickjacking). On Vercel the header in vercel.json already blocks that;
// GitHub Pages can't send headers, so the page hides itself and takes over the whole tab instead.
(function () {
  if (window.top === window.self) return;
  document.documentElement.style.visibility = "hidden";
  try { window.top.location.replace(window.self.location.href); } catch (e) { /* a sandboxed frame: stay hidden */ }
})();
// Applies the saved theme (and the page direction for English) before the page paints, so there is no flash.
(function () {
  try { if (localStorage.getItem("hr-lang") === "en") { document.documentElement.lang = "en"; document.documentElement.dir = "ltr"; } } catch (e) { /* storage blocked: Arabic */ }
  try { var t = localStorage.getItem("hr-theme"); if (t === "light" || t === "dark") document.documentElement.dataset.theme = t; } catch (e) { /* storage blocked: follow the system */ }
})();
