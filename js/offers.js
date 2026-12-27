/* Offers and news. */
(function () {
  const V = window.VICANN;
  const { $, esc } = V;
  $("#offers").innerHTML = V.offers.map((offer) => `
    <article class="offer">
      <div class="offer-photo${offer.cutout ? " cutout" : ""}"><img src="${esc(offer.image)}" alt=""></div>
      <div class="offer-text">
        <p class="countdown" data-countdown="${offer.id}"></p>
        <h2>${esc(offer.title)}</h2>
        <p>${esc(offer.text)}</p>
        <p class="when">${esc(offer.when)}</p>
        <a class="btn" href="${esc(offer.link)}">Order for it</a>
      </div>
    </article>`).join("") || '<p class="wrap">No offers right now. Look again soon.</p>';
  $("#news").innerHTML = V.news.map((post) => `
    <article>
      <img src="${esc(post.image)}" alt="" loading="lazy">
      <h3>${esc(post.title)}</h3>
      <p>${esc(post.text)}</p>
      <a class="link" href="${esc(post.link)}">${esc(post.linkText)}</a>
    </article>`).join("");
  $("[data-sample-offers]").hidden = !V.sample.offers;
  $("[data-sample-news]").hidden = !V.sample.news;
})();
