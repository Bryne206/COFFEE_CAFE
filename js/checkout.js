/* Checkout: order details, then a confirmation. */
(function () {
  const V = window.VICANN;
  const { $, esc, money } = V;
  const page = $("#checkout"), form = $("#order"), summary = $("#summary");
  let placed = false;

  function draw() {
    if (placed) return;
    const empty = !V.cart.count;
    $("#checkout-empty").hidden = !empty;
    page.hidden = empty;
    summary.innerHTML = `<h2>Your order</h2><ul class="lines">${V.linesHTML()}</ul>${V.totalsHTML()}`;
  }

  const { times, label } = V.nextSlots(V.config.prepMinutes);
  const soon = V.openState().open && label === "today";
  form.elements.time.innerHTML = (soon ? `<option value="">As soon as possible, about ${V.config.prepMinutes} minutes</option>` : "")
    + times.map((t) => `<option value="${t}">${V.timeName(t)} ${label}</option>`).join("");

  function drawHow() {
    const table = form.elements.how.value === "table";
    $("#table-field").hidden = !table;
    $("#time-field").hidden = table;
    form.elements.table.required = table;
  }
  form.addEventListener("change", drawHow);
  drawHow();
  document.addEventListener("cart:change", draw);
  draw();
  $(".btn[type=submit]", form).textContent = V.live ? "Order on WhatsApp" : "Place demo order";
  $("#pay-note").textContent = V.live
    ? "Your order opens in WhatsApp, ready to send. You pay at the counter."
    : "This is a demo checkout. Nothing is sent and nothing is charged.";

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!V.cart.count) return;
    const data = new FormData(form);
    const name = data.get("name").trim();
    const table = data.get("how") === "table";
    const when = table ? "Table " + data.get("table").trim()
      : "Pick up " + (data.get("time") ? V.timeName(Number(data.get("time"))) + " " + label : "as soon as possible");
    const { discounts, total } = V.cart.totals();
    const code = "VA-" + String(1000 + crypto.getRandomValues(new Uint16Array(1))[0] % 9000);
    const rows = V.cart.lines.map((line) => ({
      qty: line.qty, name: V.item(line.id).name,
      details: [V.describe(line), line.note].filter(Boolean).join(". "),
      amount: money(V.unitPrice(line) * line.qty)
    }));
    const text = [`Order ${code} for VicAnn Cafe`, "Name: " + name, when, "",
      ...rows.map((r) => `${r.qty} x ${r.name}${r.details ? " (" + r.details + ")" : ""}: ${r.amount}`),
      ...discounts.map((d) => `${d.title}: -${money(d.amount)}`), "", "Total: " + money(total)].join("\n");

    placed = true;
    V.store.set("last-order", V.cart.lines);
    V.cart.clear();
    page.hidden = true;
    const done = $("#confirmed");
    done.innerHTML = `
      <div class="confirmed-text">
        <h1>${V.live ? "One step left" : `Thank you, ${esc(name)}`}</h1>
        ${V.live
          ? `<p>Press send in WhatsApp to place your order. We will confirm it there.</p>
             <a class="btn" target="_blank" rel="noopener" href="${V.whatsappLink(text)}">Open WhatsApp</a>`
          : `<p class="demo-note">This is a sample confirmation. Nothing was sent to the cafe and nothing was charged.</p>
             <a class="btn" href="menu.html">Back to the menu</a>`}
      </div>
      <div class="receipt">
        <p class="receipt-code">${code}</p>
        <p>${esc(when)}</p>
        <ul>${rows.map((r) => `<li><span>${r.qty} × ${esc(r.name)}${r.details ? `<small>${esc(r.details)}</small>` : ""}</span><span>${r.amount}</span></li>`).join("")}
        ${discounts.map((d) => `<li class="saving"><span>${esc(d.title)}</span><span>-${money(d.amount)}</span></li>`).join("")}</ul>
        <p class="receipt-total"><span>Pay at the counter</span><span>${money(total)}</span></p>
      </div>`;
    done.hidden = false;
    done.focus();
    scrollTo(0, 0);
    if (V.live) window.open(V.whatsappLink(text), "_blank", "noopener");
  });
})();
