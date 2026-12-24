/* Puts what the owner changed in the admin page over menu-data.js and content.js.
   The last copy is kept in the browser, so pages open at once and still work when
   the server cannot be reached. A newer copy is fetched each time. */
(function () {
  const V = window.VICANN, KEY = "vicann-content";
  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch { /* storage is blocked */ }

  let content = {};
  try { content = JSON.parse(saved) || {}; } catch { saved = null; }
  ["menu", "offers", "news", "gallery"].forEach((name) => { if (content[name]) V[name] = content[name]; });
  /* Lists the owner has saved are no longer samples. */
  ["offers", "news"].forEach((name) => { if (content[name]) V.sample[name] = false; });
  V.keepContent = (text) => {
    try { localStorage.setItem(KEY, text); return true; } catch { return false; }
  };

  /* The admin page reads the content itself. */
  if (location.pathname.endsWith("admin.html")) return;
  let busy = false;
  ["pointerdown", "keydown"].forEach((type) => addEventListener(type, () => { busy = true; }, { once: true, capture: true }));
  fetch("/api/content").then((response) => (response.ok ? response.json() : null)).then((fresh) => {
    if (!fresh || !fresh.versions) return;
    const text = JSON.stringify(fresh);
    const same = text === (saved || '{"versions":{}}');
    /* Show the change now, unless someone is already using the page. They get it on the next one. */
    if (!same && V.keepContent(text) && !busy) location.reload();
  }).catch(() => { /* keep what is there */ });
})();
