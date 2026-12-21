/* Runs on every page: theme, menu cards, customizer, cart, help and requests. */
(function () {
  const V = window.VICANN;
  const { esc, money, icon } = V;
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  V.$ = $; V.$$ = $$;

  /* ---------- Dialogs ---------- */
  function makeDialog(className, label) {
    const dialog = document.createElement("dialog");
    dialog.className = className;
    dialog.setAttribute("aria-label", label);
    document.body.append(dialog);
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog || event.target.closest("[data-close]")) dialog.close();
    });
    return dialog;
  }
  V.makeDialog = makeDialog;
  const closeButton = `<button class="round close" type="button" data-close aria-label="Close">${icon("close")}</button>`;
  V.closeButton = closeButton;

  const status = document.createElement("p");
  status.className = "sr";
  status.setAttribute("role", "status");
  document.body.append(status);
  const announce = (text) => { status.textContent = ""; setTimeout(() => { status.textContent = text; }, 50); };

  /* ---------- Theme ---------- */
  document.addEventListener("click", (event) => {
    if (!event.target.closest("[data-theme-toggle]")) return;
    const root = document.documentElement;
    root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
    V.store.set("theme", root.dataset.theme);
    $('meta[name="theme-color"]').content = root.dataset.theme === "dark" ? "#1d120a" : "#f7ede2";
  });

  /* ---------- Menu cards ---------- */
  V.card = (item) => `
    <article class="item" data-item="${item.id}">
      <button class="item-photo${item.cutout ? " cutout" : ""}" type="button" data-customize="${item.id}" aria-label="Customize ${esc(item.name)}">
        <img src="${item.image}" alt="" loading="lazy" width="400" height="400">
      </button>
      <div class="item-text">
        <h3>${esc(item.name)}</h3>
        <p>${esc(item.description)}</p>
        <span class="price">${money(item.price)}</span>
      </div>
      <button class="round heart" type="button" data-favorite="${item.id}" aria-pressed="${V.favorites.has(item.id)}" aria-label="Favorite ${esc(item.name)}">${icon("heart")}</button>
      <button class="round add" type="button" data-add="${item.id}" aria-label="Add ${esc(item.name)} to cart">${icon("plus")}</button>
    </article>`;

  document.addEventListener("click", (event) => {
    const add = event.target.closest("[data-add]");
    if (add) return quickAdd(add);
    const customize = event.target.closest("[data-customize]");
    if (customize) return V.customize(customize.dataset.customize);
    const favorite = event.target.closest("[data-favorite]");
    if (favorite) V.favorites.toggle(favorite.dataset.favorite);
  });

  function quickAdd(button) {
    const item = V.item(button.dataset.add);
    V.cart.add({ id: item.id, options: V.defaults(item), note: "", qty: 1 });
    announce(item.name + " added to cart");
    const label = $("span", button);
    button.classList.add("added");
    if (label) label.textContent = "Added";
    else button.innerHTML = icon("check");
    clearTimeout(button.timer);
    button.timer = setTimeout(() => {
      button.classList.remove("added");
      if (label) label.textContent = "Add to cart";
      else button.innerHTML = icon("plus");
    }, 1400);
  }

  document.addEventListener("favorites:change", () => {
    $$("[data-favorite]").forEach((button) => button.setAttribute("aria-pressed", V.favorites.has(button.dataset.favorite)));
  });

  /* ---------- Customizer ---------- */
  const customizer = makeDialog("customizer", "Customize");

  /* Pass an index to edit that cart line instead of adding a new one. */
  V.customize = (id, index = -1) => {
    const item = V.item(id);
    if (!item) return;
    const current = V.cart.lines[index] || { options: V.defaults(item), note: "", qty: 1 };
    const editing = index >= 0;
    const groups = item.options.map((key) => {
      const group = V.optionGroups[key];
      const type = group.type === "many" ? "checkbox" : "radio";
      return `<fieldset><legend>${group.title}</legend><div class="pills">${group.choices.map((choice) => `
        <label class="pill"><input type="${type}" name="${key}" value="${choice.id}"${[].concat(current.options[key]).includes(choice.id) ? " checked" : ""}>
        <span>${choice.name}${choice.add ? ` <small>+${money(choice.add)}</small>` : ""}</span></label>`).join("")}</div></fieldset>`;
    }).join("");

    customizer.innerHTML = `
      <form>
        <div class="customizer-photo${item.cutout ? " cutout" : ""}"><img src="${item.image}" alt=""></div>
        <div class="customizer-body">
          <h2>${esc(item.name)}</h2>
          <p>${esc(item.description)}</p>
          ${groups}
          <label class="field">Note for the barista <span>optional</span>
            <input name="note" maxlength="120" value="${esc(current.note)}" autocomplete="off"></label>
        </div>
        <div class="customizer-foot">
          <div class="stepper" role="group" aria-label="Quantity">
            <button type="button" data-step="-1" aria-label="One less">${icon("minus")}</button>
            <output>${current.qty}</output>
            <button type="button" data-step="1" aria-label="One more">${icon("plus")}</button>
          </div>
          <button class="btn" type="submit"></button>
        </div>
        ${closeButton}
      </form>`;

    const form = $("form", customizer);
    let qty = current.qty;
    const read = () => {
      const data = new FormData(form);
      const options = {};
      item.options.forEach((key) => {
        options[key] = V.optionGroups[key].type === "many" ? data.getAll(key) : data.get(key);
      });
      return { id, options, note: data.get("note").trim(), qty };
    };
    const refresh = () => {
      $("output", form).textContent = qty;
      $("[data-step='-1']", form).disabled = qty <= 1;
      $("[data-step='1']", form).disabled = qty >= V.cart.MAX_QTY;
      $(".btn", form).innerHTML = `${editing ? "Save changes" : "Add to cart"} <b>${money(V.unitPrice(read()) * qty)}</b>`;
    };
    form.addEventListener("change", refresh);
    form.addEventListener("click", (event) => {
      const step = event.target.closest("[data-step]");
      if (step) { qty += Number(step.dataset.step); refresh(); }
    });
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (editing) V.cart.replace(index, read());
      else V.cart.add(read());
      customizer.close();
      announce(item.name + (editing ? " updated" : " added to cart"));
      if (!editing) openCart();
    });
    refresh();
    customizer.showModal();
    customizer.scrollTop = 0;
  };

  /* ---------- Cart ---------- */
  const drawer = makeDialog("drawer", "Your cart");

  V.totalsHTML = () => {
    const { subtotal, discounts, total } = V.cart.totals();
    return `<dl class="totals">
      ${discounts.length ? `<div><dt>Subtotal</dt><dd>${money(subtotal)}</dd></div>` : ""}
      ${discounts.map((d) => `<div class="saving"><dt>${esc(d.title)}</dt><dd>-${money(d.amount)}</dd></div>`).join("")}
      <div class="total"><dt>Total</dt><dd>${money(total)}</dd></div></dl>`;
  };

  V.linesHTML = () => V.cart.lines.map((line, index) => {
    const item = V.item(line.id);
    const details = [V.describe(line), line.note && "“" + line.note + "”"].filter(Boolean).join(". ");
    return `<li class="line">
      <span class="thumb${item.cutout ? " cutout" : ""}"><img src="${item.image}" alt=""></span>
      <div class="line-text"><h3>${esc(item.name)}</h3>${details ? `<p>${esc(details)}</p>` : ""}
        <button class="link" type="button" data-edit="${index}" aria-label="Edit ${esc(item.name)}">Edit</button></div>
      <span class="price">${money(V.unitPrice(line) * line.qty)}</span>
      <div class="stepper" role="group" aria-label="Quantity of ${esc(item.name)}">
        <button type="button" data-qty="${index}" data-by="-1" aria-label="${line.qty === 1 ? "Remove" : "One less"}">${icon(line.qty === 1 ? "close" : "minus")}</button>
        <output>${line.qty}</output>
        <button type="button" data-qty="${index}" data-by="1" aria-label="One more"${line.qty >= V.cart.MAX_QTY ? " disabled" : ""}>${icon("plus")}</button>
      </div></li>`;
  }).join("");

  function drawCart() {
    const count = V.cart.count;
    $$("[data-cart-count]").forEach((badge) => { badge.textContent = count; badge.hidden = !count; });
    $$("[data-open-cart]").forEach((b) => b.setAttribute("aria-label", count ? `Cart, ${count} ${count === 1 ? "item" : "items"}` : "Cart, empty"));

    /* Redrawing drops keyboard focus, so remember which control had it. */
    const active = document.activeElement;
    const inDrawer = drawer.contains(active);
    const focus = inDrawer && active.dataset.qty ? `[data-qty="${active.dataset.qty}"][data-by="${active.dataset.by}"]` : null;

    const free = V.cart.unclaimed;
    const last = V.store.get("last-order", null);
    drawer.innerHTML = count ? `
      <h2>Your cart</h2>
      <ul class="lines">${V.linesHTML()}</ul>
      <div class="drawer-foot">
        ${free ? `<button class="claim" type="button" data-add="${free.id}"><img src="${free.image}" alt=""><span>Add your free ${esc(free.name.toLowerCase())}</span></button>` : ""}
        ${V.totalsHTML()}
        <a class="btn wide" href="checkout.html">Check out</a>
      </div>${closeButton}` : `
      <h2>Your cart</h2>
      <div class="empty">
        <img src="images/gallery/latte-top.webp" alt="" width="395" height="521">
        <p>Nothing here yet. Pick a drink and it will show up here.</p>
        <a class="btn" href="menu.html">See the menu</a>
        ${last ? '<button class="btn quiet" type="button" data-repeat>Repeat your last order</button>' : ""}
      </div>${closeButton}`;
    if (inDrawer && drawer.open) ((focus && $(focus + ":not(:disabled)", drawer)) || $("[data-close]", drawer)).focus();
  }
  const openCart = () => { drawCart(); if (!drawer.open) drawer.showModal(); };

  document.addEventListener("cart:change", drawCart);
  document.addEventListener("click", (event) => {
    const target = event.target;
    if (target.closest("[data-open-cart]")) openCart();
    if (target.closest("[data-repeat]")) V.cart.load(V.store.get("last-order", []));
    const qty = target.closest("[data-qty]");
    if (qty) {
      const index = Number(qty.dataset.qty);
      V.cart.setQty(index, V.cart.lines[index].qty + Number(qty.dataset.by));
    }
    const edit = target.closest("[data-edit]");
    if (edit) {
      drawer.close();
      V.customize(V.cart.lines[edit.dataset.edit].id, Number(edit.dataset.edit));
    }
  });
  drawCart();

  /* ---------- Help ---------- */
  const help = makeDialog("help", "Help");
  help.innerHTML = `
    <h2>How can we help?</h2>
    ${V.questions.map((entry) => `<details name="help"><summary>${entry.q}</summary><p>${entry.a}</p></details>`).join("")}
    ${V.live
      ? `<a class="btn wide" target="_blank" rel="noopener" href="${V.whatsappLink("Hello VicAnn Cafe, I have a question.")}">Chat on WhatsApp</a>`
      : `<a class="btn wide" href="visit.html#contact">Write to us</a><p class="demo-note">WhatsApp chat opens here once the cafe’s number is added.</p>`}
    ${closeButton}`;
  document.addEventListener("click", (event) => { if (event.target.closest("[data-open-help]")) help.showModal(); });
  help.addEventListener("click", (event) => { if (event.target.closest("a[href^='visit']")) help.close(); });

  /* ---------- Bookings and messages ----------
     Live: opens WhatsApp with the text written. Demo: shows a sample confirmation. */
  V.sendRequest = (form, { title, text }) => {
    const done = document.createElement("div");
    done.className = "done";
    done.tabIndex = -1;
    done.innerHTML = V.live
      ? `<h3>One step left</h3><p>Press send in WhatsApp and we will reply there.</p>
         <a class="btn" target="_blank" rel="noopener" href="${V.whatsappLink(text)}">Open WhatsApp</a>`
      : `<h3>${esc(title)}</h3><p class="demo-note">This is a demo, so nothing was sent to the cafe. This is what it would have received:</p>
         <pre>${esc(text)}</pre>`;
    const again = document.createElement("button");
    again.className = "link";
    again.type = "button";
    again.textContent = "Start again";
    again.addEventListener("click", () => { done.remove(); form.hidden = false; form.reset(); form.dispatchEvent(new Event("change")); });
    done.append(again);
    form.hidden = true;
    form.after(done);
    done.focus();
    if (V.live) window.open(V.whatsappLink(text), "_blank", "noopener");
  };

  /* ---------- Things that follow the clock ---------- */
  function tick() {
    const open = V.openState();
    $$("[data-open-state]").forEach((el) => {
      if (el.textContent !== open.text) el.textContent = open.text;
      el.classList.toggle("is-open", open.open);
    });
    $$("[data-countdown]").forEach((el) => {
      const state = V.offerState(V.offers.find((offer) => offer.id === el.dataset.countdown));
      el.textContent = V.countdown(state);
      el.classList.toggle("is-active", state.active);
    });
    /* An offer starting or ending changes what the cart costs. */
    const running = V.offers.filter((offer) => V.offerState(offer).active).map((offer) => offer.id).join();
    if (tick.running !== undefined && tick.running !== running) document.dispatchEvent(new CustomEvent("cart:change"));
    tick.running = running;
  }
  V.tick = tick;
  document.addEventListener("DOMContentLoaded", tick);
  setInterval(tick, 1000);

  /* ---------- Moving strips: a pause button for each ---------- */
  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-pause]");
    if (!button) return;
    const paused = button.closest(".moving").classList.toggle("paused");
    button.innerHTML = icon(paused ? "play" : "pause");
    button.setAttribute("aria-label", paused ? "Play the moving strip" : "Pause the moving strip");
  });
  V.pauseButton = `<button class="round pause" type="button" data-pause aria-label="Pause the moving strip">${icon("pause")}</button>`;

  /* ---------- Install as an app ---------- */
  let installPrompt;
  addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    installPrompt = event;
    $$("[data-install]").forEach((button) => { button.hidden = false; });
  });
  document.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-install]");
    if (!button || !installPrompt) return;
    await installPrompt.prompt();
    installPrompt = null;
    button.hidden = true;
  });
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("sw.js").catch(() => { /* the site works without it */ });
  }
})();
