/* The admin page: adds up the orders of a period and draws the charts.
   The charts are plain HTML, so they stretch with the page. */
(function () {
  const V = window.VICANN;
  const { esc, money } = V;
  const $ = (selector, root = document) => root.querySelector(selector);
  const { locale, code } = V.config.currency;
  const whole = new Intl.NumberFormat(locale, { style: "currency", currency: code, maximumFractionDigits: 0 });
  const count = new Intl.NumberFormat(locale);
  const NAMES = { 7: "7 days", 28: "4 weeks", 91: "13 weeks" };
  const WEEK = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];

  const sum = (list, value) => list.reduce((total, entry) => total + value(entry), 0);
  const shortDate = (date) => new Date(date + "T12:00:00Z").toLocaleDateString(locale, { month: "short", day: "numeric", timeZone: "UTC" });
  const plural = (n, word) => count.format(n) + " " + word + (n === 1 ? "" : "s");
  const percent = (part, all) => (all ? Math.round(part / all * 100) : 0) + "%";
  const table = (heads, rows) => `<table><thead><tr>${heads.map((h) => `<th scope="col">${esc(h)}</th>`).join("")}</tr></thead>
    <tbody>${rows.map((row) => `<tr>${row.map((cell, i) => i ? `<td>${esc(cell)}</td>` : `<th scope="row">${esc(cell)}</th>`).join("")}</tr>`).join("")}</tbody></table>`;
  const asTable = (heads, rows, label = "Show as a table") => `<summary>${label}</summary><div class="scroll">${table(heads, rows)}</div>`;
  /* A chart mark. Its tooltip shows the value first, then what it belongs to. */
  const tipAttrs = (value, ...lines) => `data-tip="${esc([value, ...lines].join("\n"))}"`;

  /* Round axis steps: 1, 2 or 5 times a power of ten, three or four of them. */
  function axis(max) {
    const rough = Math.max(max, 1) / 4, power = 10 ** Math.floor(Math.log10(rough));
    const step = [1, 2, 5, 10].map((n) => n * power).find((n) => n >= rough);
    const top = Math.ceil(Math.max(max, 1) / step) * step;
    const ticks = [];
    for (let i = 0; i * step <= top + step / 2; i++) ticks.push(i * step);
    return { top, ticks };
  }

  /* ---------- One period ---------- */
  let shown = [];

  function draw(days) {
    /* Whole days only, so the period ends yesterday. */
    const to = V.addDays(V.now().date, -1), from = V.addDays(to, 1 - days);
    const before = V.orders(V.addDays(from, -days), V.addDays(from, -1));
    const orders = shown = V.orders(from, to);
    const sales = sum(orders, (o) => o.total), salesBefore = sum(before, (o) => o.total);

    $("#total").textContent = whole.format(sales);
    $("#dates").textContent = `${shortDate(from)} to ${shortDate(to)}`;
    const change = salesBefore ? Math.round((sales / salesBefore - 1) * 100) : 0;
    $("#change").textContent = (change ? `${change > 0 ? "Up" : "Down"} ${Math.abs(change)}% on` : "Level with")
      + ` the ${NAMES[days]} before, ${whole.format(salesBefore)}`;

    drawSales(orders, from, to, days);
    drawStats(orders, sales);
    drawProducts(orders, sales);
    drawHours(orders, from, to);
    drawLatest(orders);
  }

  /* ---------- Sales columns: one per day, or per week for the long period ---------- */
  function drawSales(orders, from, to, days) {
    const span = days > 28 ? 7 : 1;
    const byDate = new Map();
    orders.forEach((o) => { byDate.set(o.date, byDate.get(o.date) || []); byDate.get(o.date).push(o); });
    const columns = [];
    for (let date = from; date <= to; date = V.addDays(date, span)) {
      const dates = Array.from({ length: span }, (_, i) => V.addDays(date, i));
      const list = dates.flatMap((d) => byDate.get(d) || []);
      columns.push({
        name: span === 1 ? V.dateName(date) : `${shortDate(date)} to ${shortDate(dates[span - 1])}`,
        label: days === 7 ? V.cap(V.dayOf(date)).slice(0, 3) : shortDate(date),
        closed: dates.every((d) => !V.hoursOn(V.dayOf(d))),
        orders: list.length, sales: sum(list, (o) => o.total)
      });
    }
    const { top, ticks } = axis(Math.max(...columns.map((c) => c.sales)));
    const best = columns.reduce((a, b) => (b.sales > a.sales ? b : a));
    const labelled = (i) => (days === 28 ? i % 7 === 0 : true);

    $("#sales-chart").innerHTML = `
      <div class="columns wrap" data-days="${days}">
        <div class="grid" aria-hidden="true">${ticks.map((t) => `<span style="bottom:${t / top * 100}%">${t ? whole.format(t) : ""}</span>`).join("")}</div>
        <div class="plot" data-chart tabindex="0" role="group" aria-label="Sales per ${span === 1 ? "day" : "week"}. Use the arrow keys to read each column.">
          ${columns.map((c) => `<div class="slot" data-mark ${c.closed ? tipAttrs("Closed", c.name) : tipAttrs(money(c.sales), c.name, plural(c.orders, "order"))}>
            <i style="height:${c.sales / top * 100}%">${c === best && c.sales ? `<b>${whole.format(c.sales)}</b>` : ""}</i></div>`).join("")}
        </div>
      </div>
      <div class="counter" aria-hidden="true"><div class="wrap"><div class="dates" data-days="${days}">
        ${columns.map((c, i) => `<span>${labelled(i) ? esc(c.label) : ""}</span>`).join("")}</div></div></div>`;
    $("#sales-table").innerHTML = asTable([span === 1 ? "Day" : "Week", "Orders", "Sales"],
      columns.map((c) => [c.name, c.closed ? "Closed" : count.format(c.orders), c.closed ? "" : money(c.sales)]), "Show sales as a table");
  }

  function drawStats(orders, sales) {
    const sold = sum(orders, (o) => sum(o.lines, (l) => l.qty));
    const pickup = orders.filter((o) => o.how === "pickup").length;
    const n = orders.length;
    $("#stats").innerHTML = [
      ["Orders", count.format(n)],
      ["Average order", money(n ? sales / n : 0)],
      ["Items per order", (n ? sold / n : 0).toFixed(1)],
      ["Orders for pickup", percent(pickup, n)]
    ].map(([name, value]) => `<div><dt>${name}</dt><dd>${value}</dd></div>`).join("");
  }

  /* ---------- Best sellers and categories ---------- */
  function drawProducts(orders, sales) {
    const totals = new Map(V.menu.flatMap((c) => c.items).map((item) => [item.id, { item, qty: 0, sales: 0 }]));
    orders.forEach((o) => o.lines.forEach((l) => {
      const entry = totals.get(l.id);
      if (!entry) return;
      entry.qty += l.qty;
      entry.sales += V.unitPrice(l) * l.qty;
    }));
    const ranked = [...totals.values()].sort((a, b) => b.sales - a.sales);
    const bar = (entry, name, most, photo) => `
      <li data-mark ${tipAttrs(money(entry.sales), name, count.format(entry.qty) + " sold", percent(entry.sales, sales) + " of sales")}>
        ${photo || ""}<span class="bar-name">${esc(name)}</span><span class="bar-value">${whole.format(entry.sales)}</span>
        <span class="bar"><i style="width:${entry.sales / (most || 1) * 100}%"></i></span>
      </li>`;
    const list = (rows, label) => `<ul class="bars" data-chart tabindex="0" aria-label="${label}">${rows}</ul>`;
    const rowsOf = (entries) => entries.map((e) => [e.name, count.format(e.qty), money(e.sales)]);

    $("#products").innerHTML = list(ranked.slice(0, 8).map((e) => bar(e, e.item.name, ranked[0].sales,
      `<span class="thumb${e.item.cutout ? " cutout" : ""}"><img src="${e.item.image}" alt="" loading="lazy"></span>`)).join(""), "Best sellers by sales")
      + `<details class="as-table">${asTable(["Item", "Sold", "Sales"], rowsOf(ranked.map((e) => ({ ...e, name: e.item.name }))), "Show the whole menu as a table")}</details>`;

    const categories = V.menu.map((c) => {
      const entries = c.items.map((item) => totals.get(item.id));
      return { name: c.title, qty: sum(entries, (e) => e.qty), sales: sum(entries, (e) => e.sales) };
    }).sort((a, b) => b.sales - a.sales);
    $("#categories").innerHTML = list(categories.map((c) => bar(c, c.name, categories[0].sales)).join(""), "Sales by category")
      + `<details class="as-table">${asTable(["Category", "Sold", "Sales"], rowsOf(categories))}</details>`;
  }

  /* ---------- Busiest hours: average orders in each hour of each weekday ---------- */
  function drawHours(orders, from, to) {
    const open = WEEK.map((day) => V.hoursOn(day)).filter(Boolean);
    if (!open.length) { $("#hours").textContent = "The cafe has no opening hours set."; return; }
    const first = Math.floor(Math.min(...open.map((h) => h[0])) / 60), last = Math.ceil(Math.max(...open.map((h) => h[1])) / 60);
    const hours = Array.from({ length: last - first }, (_, i) => first + i);
    const times = {}, tally = {};
    for (let date = from; date <= to; date = V.addDays(date, 1)) times[V.dayOf(date)] = (times[V.dayOf(date)] || 0) + 1;
    orders.forEach((o) => { const key = V.dayOf(o.date) + Math.floor(o.minutes / 60); tally[key] = (tally[key] || 0) + 1; });

    const isOpen = (day, h) => V.hoursOn(day) && h * 60 < V.hoursOn(day)[1] && (h + 1) * 60 > V.hoursOn(day)[0];
    const average = (day, h) => (tally[day + h] || 0) / times[day];
    const cells = WEEK.flatMap((day) => hours.filter((h) => isOpen(day, h)).map((h) => ({ day, h, value: average(day, h) })));
    const peak = cells.reduce((a, b) => (b.value > a.value ? b : a));
    const range = (h) => `${V.timeName(h * 60)} to ${V.timeName((h + 1) % 24 * 60)}`;
    const show = (value) => value.toFixed(1).replace(".0", "");

    $("#peak").textContent = `${V.cap(peak.day)}, ${range(peak.h)}, is the peak, with about ${plural(Math.round(peak.value), "order")}.`;
    $("#hours").innerHTML = `
      <div class="heat" data-chart data-across="${hours.length}" tabindex="0" role="group" style="--hours:${hours.length}"
        aria-label="Average orders per hour, by weekday. Use the arrow keys to read each hour.">
        ${WEEK.map((day) => `<span class="heat-day">${V.cap(day).slice(0, 3)}<span>${day.slice(3)}</span></span>` + (V.hoursOn(day)
          ? hours.map((h) => (isOpen(day, h)
            ? `<i data-mark style="--heat:${(average(day, h) / (peak.value || 1) * 100).toFixed(0)}%" ${tipAttrs(show(average(day, h)) + " orders", V.cap(day), range(h))}></i>`
            : `<i class="shut" data-mark ${tipAttrs("Closed", V.cap(day), range(h))}></i>`)).join("")
          : '<span class="heat-closed">Closed</span>')).join("")}
        <span></span>${hours.map((h, i) => `<span class="heat-hour">${i % 2 ? "" : V.timeName(h * 60)}</span>`).join("")}
      </div>
      <p class="heat-key" aria-hidden="true">Fewer orders <i></i> More orders</p>
      <details class="as-table">${asTable(["Average orders", ...hours.map((h) => V.timeName(h * 60))],
        WEEK.map((day) => [V.cap(day), ...hours.map((h) => (isOpen(day, h) ? show(average(day, h)) : "Closed"))]))}</details>`;
  }

  /* ---------- Orders ---------- */
  const itemsText = (o) => o.lines.map((l) => `${l.qty} × ${V.item(l.id) ? V.item(l.id).name : l.id}`).join(", ");
  const howText = (o) => (o.how === "pickup" ? "Pick up" : "Table");

  function drawLatest(orders) {
    $("#orders").innerHTML = table(["Order", "When", "Items", "How", "Total"], orders.slice(-10).reverse()
      .map((o) => [o.code, `${shortDate(o.date)}, ${V.timeName(o.minutes)}`, itemsText(o), howText(o), money(o.total)]));
  }

  $("#download").addEventListener("click", () => {
    const cell = (value) => `"${String(value).replace(/"/g, '""')}"`;
    const rows = [["Order", "Date", "Time", "Items", "How", "Total " + code],
      ...shown.map((o) => [o.code, o.date, V.timeName(o.minutes), itemsText(o), howText(o), o.total.toFixed(2)])];
    const link = document.createElement("a");
    /* The mark at the start tells Excel the text is UTF-8. */
    link.href = URL.createObjectURL(new Blob(["\ufeff" + rows.map((row) => row.map(cell).join(",")).join("\r\n")], { type: "text/csv" }));
    link.download = `vicann-${V.sampleOrders ? "sample-" : ""}orders.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  });

  /* ---------- Tooltip: pointer, touch and arrow keys ---------- */
  const tip = $("#tip");
  let active = null;

  function point(mark) {
    if (mark === active) return;
    if (active) active.classList.remove("on");
    active = mark;
    tip.hidden = !mark;
    if (!mark) return;
    mark.classList.add("on");
    const [value, ...lines] = mark.dataset.tip.split("\n");
    tip.replaceChildren(...[["strong", value], ...lines.map((text) => ["span", text])].map(([tag, text]) => {
      const part = document.createElement(tag);
      part.textContent = text;
      return part;
    }));
    const box = (mark.querySelector(":scope > i") || mark).getBoundingClientRect();
    const x = Math.min(innerWidth - tip.offsetWidth - 8, Math.max(8, box.left + box.width / 2 - tip.offsetWidth / 2));
    const above = box.top - tip.offsetHeight - (mark.querySelector("b") ? 34 : 10);
    tip.style.transform = `translate(${x}px, ${above > 70 ? above : Math.max(box.top, 70) + 14}px)`;
  }
  document.addEventListener("pointerover", (event) => point(event.target.closest("[data-mark]")));
  document.addEventListener("pointerdown", (event) => point(event.target.closest("[data-mark]")));
  document.addEventListener("focusout", () => point(null));
  addEventListener("scroll", () => point(null), { passive: true });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") return point(null);
    const chart = event.target.closest("[data-chart]");
    if (!chart) return;
    const across = Number(chart.dataset.across);
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: across || 1, ArrowUp: -(across || 1) }[event.key];
    if (!step) return;
    event.preventDefault();
    const marks = [...chart.querySelectorAll("[data-mark]")];
    const at = marks.indexOf(active);
    const next = at < 0 ? (step > 0 ? 0 : marks.length - 1) : at + step;
    if (marks[next]) point(marks[next]);
  });

  /* ---------- Start ---------- */
  $(".for-light").innerHTML = V.icon("moon");
  $(".for-dark").innerHTML = V.icon("sun");
  document.querySelectorAll("[data-sample]").forEach((note) => { note.hidden = !V.sampleOrders; });
  $("#range").addEventListener("change", (event) => { point(null); draw(Number(event.target.value)); });
  /* A reload can keep the last choice, so read it from the form. */
  draw(Number($("#range input:checked").value));
})();
