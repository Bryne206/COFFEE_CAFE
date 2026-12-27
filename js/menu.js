/* Menu page: sections, search and filters. */
(function () {
  const V = window.VICANN;
  const { $, $$, esc } = V;
  const search = $("#search"), list = $("#menu-list"), nav = $(".menu-nav"), result = $("#menu-result");
  let filter = "all";

  nav.innerHTML = V.menu.map((category) => `<a href="#${esc(category.id)}">${esc(category.title)}</a>`).join("");
  list.innerHTML = V.menu.map((category) => `
    <section class="menu-section" id="${category.id}" aria-labelledby="${category.id}-title">
      <h2 id="${category.id}-title">${esc(category.title)}</h2>
      <div class="items${category.items.every((item) => item.cutout) ? " items-large" : ""}" data-count="${category.items.length}">${category.items.map(V.card).join("")}</div>
    </section>`).join("");

  const plain = (text) => text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

  function apply() {
    const words = plain(search.value).split(/\s+/).filter(Boolean);
    let shown = 0;
    V.menu.forEach((category) => {
      let inSection = 0;
      category.items.forEach((item) => {
        const text = plain(item.name + " " + item.description + " " + category.title);
        const matches = words.every((word) => text.includes(word))
          && (filter === "all" || item.temp === filter || (filter === "favorites" && V.favorites.has(item.id)));
        $(`[data-item="${item.id}"]`, list).hidden = !matches;
        if (matches) inSection++;
      });
      $("#" + category.id).hidden = !inSection;
      $(`[href="#${category.id}"]`, nav).hidden = !inSection;
      shown += inSection;
    });
    const narrowed = words.length || filter !== "all";
    result.textContent = narrowed && shown ? `${shown} ${shown === 1 ? "item" : "items"}` : "";
    $("#menu-empty").hidden = shown > 0;
    $("#menu-empty p").textContent = filter === "favorites" && !V.favorites.count
      ? "No favorites yet. Tap the heart on anything you like and it will be kept here."
      : "Nothing on the menu matches that. Try fewer words or clear the filters.";
  }

  search.addEventListener("input", apply);
  $(".filters").addEventListener("change", (event) => { filter = event.target.value; apply(); });
  document.addEventListener("favorites:change", () => { if (filter === "favorites") apply(); });
  $("#menu-clear").addEventListener("click", () => {
    search.value = "";
    filter = "all";
    $(".filters input").checked = true;
    apply();
    search.focus();
  });

  /* Mark the section being read. */
  const watcher = new IntersectionObserver((entries) => entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    $$("a", nav).forEach((link) => {
      const on = link.hash === "#" + entry.target.id;
      link.classList.toggle("on", on);
      if (on) nav.scrollTo({ left: link.offsetLeft - 24, behavior: "smooth" });
    });
  }), { rootMargin: "-25% 0px -65%" });
  $$(".menu-section").forEach((section) => watcher.observe(section));

  /* The sections did not exist when the browser first looked for the address. */
  function arrive() {
    if (location.hash === "#search") search.focus();
    else if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: "instant" });
  }
  arrive();
  /* Text can rewrap when the font arrives, so line up once more. */
  if (location.hash) document.fonts.ready.then(arrive);
  nav.addEventListener("click", (event) => {
    const link = event.target.closest("a");
    if (!link) return;
    event.preventDefault();
    history.replaceState(null, "", link.hash);
    document.getElementById(link.hash.slice(1)).scrollIntoView();
  });
  addEventListener("hashchange", arrive);
})();
