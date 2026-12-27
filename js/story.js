/* Our story: the sliding photos and the full-size viewer. */
(function () {
  const V = window.VICANN;
  const { $, esc } = V;
  const photos = V.gallery;
  const photo = (p, i, copy) => `<button type="button" data-photo="${i}"${copy ? ' tabindex="-1" aria-hidden="true"' : ` aria-label="Open photo: ${esc(p.alt)}"`}><img src="${esc(p.src)}" alt="" loading="lazy"></button>`;
  $(".slides").innerHTML = `<div class="track">
    <div>${photos.map((p, i) => photo(p, i)).join("")}</div>
    <div>${photos.map((p, i) => photo(p, i, true)).join("")}</div></div>${V.pauseButton}`;

  const viewer = V.makeDialog("viewer", "Photos");
  let current = 0;
  viewer.innerHTML = `<img alt=""><p></p>
    <button class="round" type="button" data-turn="-1" aria-label="Previous photo">${V.icon("left")}</button>
    <button class="round" type="button" data-turn="1" aria-label="Next photo">${V.icon("right")}</button>${V.closeButton}`;
  function show(index) {
    current = (index + photos.length) % photos.length;
    $("img", viewer).src = photos[current].src;
    $("img", viewer).alt = photos[current].alt;
    $("p", viewer).textContent = photos[current].alt;
  }
  $(".slides").addEventListener("click", (event) => {
    const button = event.target.closest("[data-photo]");
    if (button) { show(Number(button.dataset.photo)); viewer.showModal(); }
  });
  viewer.addEventListener("click", (event) => {
    const turn = event.target.closest("[data-turn]");
    if (turn) show(current + Number(turn.dataset.turn));
  });
  viewer.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") show(current - 1);
    if (event.key === "ArrowRight") show(current + 1);
  });
})();
