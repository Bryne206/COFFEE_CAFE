/* Set the theme before anything is drawn: light, unless the visitor chose dark. */
(function () {
  var saved;
  try { saved = JSON.parse(localStorage.getItem("vicann-theme")); } catch (e) {}
  var dark = saved === "dark";
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  if (dark) document.querySelector('meta[name="theme-color"]').content = "#1d120a";
})();

/* iPhones ignore the no-zoom setting in the page's viewport tag, so stop the pinch here too. */
if (matchMedia("(pointer: coarse)").matches) {
  document.addEventListener("gesturestart", function (event) { event.preventDefault(); }, { passive: false });
}
