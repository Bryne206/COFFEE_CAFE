/* Home page: the drink line-up, the moving strip, the current offer and the quotes. */
(function () {
  const V = window.VICANN;
  const { $, esc, money } = V;

  /* ---------- Line-up on the counter ---------- */
  const hero = $(".hero"), stage = $(".stage"), pick = $(".pick-text");
  const drinks = V.lineup.map((entry) => ({ ...entry, item: V.item(entry.id) })).filter((entry) => entry.item);
  /* The owner can remove any drink, so there is always something to show. */
  if (!drinks.length) drinks.push({ item: V.menu[0].items[0], light: "#f1cc95", dark: "#5b3815" });
  let current = 0;

  stage.innerHTML = drinks.map(({ item }, i) => `
    <button class="glass" type="button" data-glass="${i}" style="--i:${i}"><img src="${esc(item.image)}" alt="" draggable="false"></button>`).join("");
  const glasses = V.$$(".glass", stage);

  function show(index, first) {
    current = (index + drinks.length) % drinks.length;
    const { item, light, dark } = drinks[current];
    glasses.forEach((glass, i) => {
      let place = (i - current + drinks.length) % drinks.length;
      if (place > drinks.length / 2) place -= drinks.length;
      glass.style.setProperty("--place", place);
      glass.dataset.distance = Math.abs(place);
      glass.setAttribute("aria-label", place === 0 ? "Customize " + drinks[i].item.name : "Show " + drinks[i].item.name);
    });
    hero.style.setProperty("--tint-light", light);
    hero.style.setProperty("--tint-dark", dark);
    pick.innerHTML = `<h2>${esc(item.name)}</h2><p>${esc(item.description)}</p>`;
    $("[data-pick-price]").textContent = money(item.price);
    $(".pick [data-add]").dataset.add = item.id;
    if (first) pick.setAttribute("aria-live", "polite");
  }
  show(0, true);

  let swiped = false;
  stage.addEventListener("click", (event) => {
    const glass = event.target.closest(".glass");
    if (!glass || swiped) return;
    const index = Number(glass.dataset.glass);
    if (index === current) V.customize(drinks[index].item.id);
    else show(index);
  });
  $("[data-prev]").addEventListener("click", () => show(current - 1));
  $("[data-next]").addEventListener("click", () => show(current + 1));
  hero.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") show(current - 1);
    if (event.key === "ArrowRight") show(current + 1);
  });
  let startX = null;
  stage.addEventListener("pointerdown", (event) => { startX = event.clientX; swiped = false; });
  addEventListener("pointerup", (event) => {
    if (startX === null) return;
    const moved = event.clientX - startX;
    startX = null;
    if (Math.abs(moved) > 40) { swiped = true; show(current + (moved < 0 ? 1 : -1)); }
  });

  /* The help button would sit on top of the drink controls, so it waits until they scroll away. */
  const helpButton = $(".help-button");
  helpButton.classList.add("away");
  new IntersectionObserver(([entry]) => helpButton.classList.toggle("away", entry.isIntersecting)).observe($(".pick"));

  /* ---------- Moving strip ---------- */
  const names = V.menu.flatMap((category) => category.items).filter((_, i) => i % 2 === 0)
    .map((item) => `<span>${esc(item.name)}</span>`).join("");
  $(".strip").innerHTML = `<div class="track" aria-hidden="true"><div>${names}</div><div>${names}</div></div>${V.pauseButton}`;

  /* ---------- Offer ---------- */
  const { offer } = V.nextOffer() || {};
  $(".offer").hidden = !offer;
  if (offer) $(".offer").innerHTML = `
    <div class="offer-photo${offer.cutout ? " cutout" : ""}"><img src="${esc(offer.image)}" alt="" loading="lazy"></div>
    <div class="offer-text">
      <p class="countdown" data-countdown="${offer.id}"></p>
      <h2>${esc(offer.title)}</h2>
      <p>${esc(offer.text)}</p>
      <div class="row"><a class="btn" href="${esc(offer.link)}">Order for it</a><a class="btn quiet" href="offers.html">All offers</a></div>
    </div>`;

  /* ---------- Quotes ---------- */
  $(".quotes-list").innerHTML = V.quotes.map((quote) =>
    `<figure><blockquote>${esc(quote.text)}</blockquote><figcaption>${esc(quote.by)}</figcaption></figure>`).join("");
  $("[data-sample-quotes]").hidden = !V.sample.quotes;
})();
