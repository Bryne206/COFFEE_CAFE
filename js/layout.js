/* The header, footer and phone tab bar shared by every page.
   Used as <site-header page="menu"></site-header> and <site-footer></site-footer>. */
(function () {
  const V = window.VICANN;

  const ICONS = {
    home: '<path d="M4 11 12 4l8 7v9h-5.5v-5.5h-5V20H4z"/>',
    menu: '<path d="M5 9h11v5.5A4.5 4.5 0 0 1 11.5 19h-2A4.5 4.5 0 0 1 5 14.500zM16 10.500h1.500a2.25 2.25 0 0 1 0 4.500H16M8 3v2.500M12.5 3v2.5"/>',
    offers: '<path d="M4 4h8l8.5 8.5-8 8L4 12z"/><circle cx="8.5" cy="8.5" r="1"/>',
    story: '<path d="M12 6.500C10 5 7 4.5 4 5v13.500c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.500V5c-3-.5-6 0-8 1.500zM12 6.500V20"/>',
    visit: '<path d="M12 21c4.5-5 7-8.3 7-11.500a7 7 0 0 0-14 0C5 12.7 7.5 16 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
    heart: '<path d="M12 20C6 15.5 3.5 12.3 3.5 9A4.5 4.5 0 0 1 12 6.9 4.5 4.5 0 0 1 20.5 9c0 3.3-2.5 6.5-8.5 11z"/>',
    bag: '<path d="M5.5 8h13l1 12.500h-15zM9 10.500V7a3 3 0 0 1 6 0v3.5"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.400M18.4 5.6 17 7M7 17l-1.4 1.4"/>',
    moon: '<path d="M20 14.500A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.500z"/>',
    chat: '<path d="M4 5h16v11.500h-8.500L7 20.500v-4H4z"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    check: '<path d="m5 12.5 4.5 4.500L19 7.5"/>',
    left: '<path d="m14.5 5-7 7 7 7"/>',
    right: '<path d="m9.5 5 7 7-7 7"/>',
    pause: '<path d="M9 6v12M15 6v12"/>',
    /* These six are for the admin page. */
    chart: '<path d="M4 20h16M7 16.500V11M12 16.500V5M17 16.500V8"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>',
    receipt: '<path d="M6 3.500h12v17l-3-2-3 2-3-2-3 2zM9 8.500h6M9 12.500h6"/>',
    edit: '<path d="M4 20h4L19.500 8.500l-4-4L4 16zM13 7l4 4"/>',
    out: '<path d="M14 4H5v16h9M10 12h10.500M17 8.500l3.500 3.500-3.500 3.500"/>',
    people: '<circle cx="9" cy="8.5" r="3.5"/><path d="M3 19.500c0-3.500 2.500-5.500 6-5.500s6 2 6 5.500M15.500 5.300a3.500 3.500 0 0 1 0 6.400M17.500 14.400c2.200.7 3.500 2.500 3.500 5.100"/>',
    play: '<path d="M8 5.500v13l10.5-6.500z"/>'
  };
  V.icon = (name) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;

  /* The light and dark button. */
  document.addEventListener("click", (event) => {
    if (!event.target.closest("[data-theme-toggle]")) return;
    const root = document.documentElement;
    root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
    V.store.set("theme", root.dataset.theme);
    document.querySelector('meta[name="theme-color"]').content = root.dataset.theme === "dark" ? "#1d120a" : "#f7ede2";
  });

  const PAGES = [
    ["home", "index.html", "Home"],
    ["menu", "menu.html", "Menu"],
    ["offers", "offers.html", "Offers"],
    ["story", "story.html", "Our story"],
    ["visit", "visit.html", "Visit"]
  ];
  const links = (current, icons) => PAGES.map(([id, href, label]) =>
    `<a href="${href}"${id === current ? ' aria-current="page"' : ""}>${icons ? V.icon(id) : ""}<span>${label}</span></a>`).join("");

  const wordmark = '<span>VicAnn</span><img src="images/logo.webp" alt="" width="284" height="400"><span>Cafe</span>';

  function firstVisit() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
    try {
      if (sessionStorage.getItem("vicann-splash")) return false;
      sessionStorage.setItem("vicann-splash", "1");
      return true;
    } catch { return false; }
  }

  customElements.define("site-header", class extends HTMLElement {
    connectedCallback() {
      const page = this.getAttribute("page");
      const splash = page === "home" && firstVisit();
      if (splash) document.documentElement.classList.add("has-splash");
      this.innerHTML = `
        ${splash ? `<div class="splash" aria-hidden="true"><div class="wordmark">${wordmark}</div></div>` : ""}
        <a class="skip" href="#main">Skip to content</a>
        <header class="top">
          <a class="wordmark" href="index.html" aria-label="VicAnn Cafe, home">${wordmark}</a>
          <nav class="top-nav" aria-label="Main">${links(page)}</nav>
          <div class="top-tools">
            <a class="round" href="menu.html#search" aria-label="Search the menu">${V.icon("search")}</a>
            <button class="round" type="button" data-theme-toggle aria-label="Switch between light and dark">
              <span class="for-light">${V.icon("moon")}</span><span class="for-dark">${V.icon("sun")}</span>
            </button>
            <button class="cart-button" type="button" data-open-cart>
              ${V.icon("bag")}<span>Cart</span><b data-cart-count hidden></b>
            </button>
          </div>
        </header>
        <nav class="tabs" aria-label="Main, phone">${links(page, true)}</nav>`;
      const cover = this.querySelector(".splash");
      if (cover) cover.addEventListener("animationend", (event) => { if (event.target === cover) cover.remove(); });
    }
  });

  customElements.define("site-footer", class extends HTMLElement {
    connectedCallback() {
      const { address, email, social } = V.config;
      const socials = Object.entries(social).filter(([, url]) => url)
        .map(([name, url]) => `<a href="${V.esc(url)}">${V.esc(name)}</a>`).join("");
      this.innerHTML = `
        <footer class="foot">
          <div class="foot-top">
            <div>
              <img class="foot-logo" src="images/logo.webp" alt="" width="284" height="400" draggable="false">
              <p class="foot-line">Where every sip tells a story.</p>
            </div>
            <nav aria-label="Footer">${links("")}</nav>
            <div class="foot-info">
              <p>${address.map(V.esc).join("<br>")}</p>
              <p data-open-state></p>
              ${email ? `<a href="mailto:${V.esc(email)}">${V.esc(email)}</a>` : ""}
              ${socials}
              <button class="link" type="button" data-install hidden>Install the app</button>
            </div>
          </div>
          <p class="foot-name" aria-hidden="true">VicAnn Cafe</p>
          <p class="foot-small">© ${new Date().getFullYear()} VicAnn Cafe</p>
        </footer>
        <button class="help-button" type="button" data-open-help aria-label="Help">${V.icon("chat")}<span>Help</span></button>`;

      /* Five quick taps on the logo open the admin page. It asks for a
         sign-in there. */
      let taps = 0, timer;
      this.querySelector(".foot-logo").addEventListener("click", () => {
        clearTimeout(timer);
        timer = setTimeout(() => { taps = 0; }, 1500);
        if (++taps === 5) { taps = 0; location.href = "admin.html"; }
      });
    }
  });
})();
