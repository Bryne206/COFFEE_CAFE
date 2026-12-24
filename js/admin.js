/* The admin page, after signing in (admin-account.js): adds up the orders of a period and draws the charts.
   Each section in the side bar has its own address, such as admin.html#orders.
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
  const asTable = (heads, rows, label = "Show the numbers") => `<summary>${label}</summary><div class="scroll">${table(heads, rows)}</div>`;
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

  const NONE = '<p class="none">No orders yet.</p>';

  /* ---------- One period ---------- */
  let shown = [], sold = new Map(), sales = 0;

  function draw(days) {
    /* Whole days only, so the period ends yesterday. */
    const to = V.addDays(V.now().date, -1), from = V.addDays(to, 1 - days);
    const before = V.orders(V.addDays(from, -days), V.addDays(from, -1));
    shown = V.orders(from, to);
    sales = sum(shown, (o) => o.total);
    sold = new Map(V.menu.flatMap((c) => c.items).map((item) => [item.id, { name: item.name, item, qty: 0, sales: 0 }]));
    shown.forEach((o) => o.lines.forEach((l) => {
      const entry = sold.get(l.id);
      if (!entry) return;
      entry.qty += l.qty;
      entry.sales += V.unitPrice(l) * l.qty;
    }));

    $("#dates").textContent = `${shortDate(from)} to ${shortDate(to)}`;
    drawStats(shown, before, NAMES[days]);
    drawSales(shown, from, to, days);
    $("#best").innerHTML = shown.length ? bars(ranked([...sold.values()]).slice(0, 3)) : NONE;
    $("#newest").innerHTML = shown.slice(-3).reverse().map((o) => `<li><span>${esc(itemsText(o))}</span><b>${money(o.total)}</b>
      <small>${o.code}, ${shortDate(o.date)}, ${V.timeName(o.minutes)}</small></li>`).join("") || `<li>${NONE}</li>`;
    drawProducts();
    drawHours(shown, from, to);
    page = 0;
    drawOrders();
  }

  /* ---------- Sales columns: one per day, or per week for the long period ---------- */
  function drawSales(orders, from, to, days) {
    $("#sales-table").hidden = !orders.length;
    if (!orders.length) {
      $("#sales-title").textContent = "Sales";
      $("#sales-chart").innerHTML = NONE;
      return;
    }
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

    $("#sales-title").textContent = `Sales per ${span === 1 ? "day" : "week"}`;
    $("#sales-chart").innerHTML = `
      <div class="columns" data-days="${days}">
        <div class="grid" aria-hidden="true">${ticks.map((t) => `<span style="bottom:${t / top * 100}%">${t ? whole.format(t) : ""}</span>`).join("")}</div>
        <div class="plot" data-chart tabindex="0" role="group" aria-label="Sales per ${span === 1 ? "day" : "week"}. Use the arrow keys to read each column.">
          ${columns.map((c) => `<div class="slot" data-mark ${c.closed ? tipAttrs("Closed", c.name) : tipAttrs(money(c.sales), c.name, plural(c.orders, "order"))}>
            <i style="height:${c.sales / top * 100}%">${c === best && c.sales ? `<b>${whole.format(c.sales)}</b>` : ""}</i></div>`).join("")}
        </div>
      </div>
      <div class="counter" aria-hidden="true"><div class="dates" data-days="${days}">
        ${columns.map((c, i) => `<span>${labelled(i) ? esc(c.label) : ""}</span>`).join("")}</div></div>`;
    $("#sales-table").innerHTML = asTable([span === 1 ? "Day" : "Week", "Orders", "Sales"],
      columns.map((c) => [c.name, c.closed ? "Closed" : count.format(c.orders), c.closed ? "" : money(c.sales)]), "Show the numbers");
  }

  function drawStats(orders, before, name) {
    const figures = (list) => {
      const n = list.length, total = sum(list, (o) => o.total);
      return [total, n, n ? total / n : 0, n ? list.filter((o) => o.how === "pickup").length / n * 100 : 0];
    };
    const now = figures(orders), then = figures(before);
    const change = (i) => {
      const by = then[i] ? Math.round((now[i] / then[i] - 1) * 100) : 0;
      return by ? `${Math.abs(by)}% ${by > 0 ? "more" : "less"} than the ${name} before` : `Same as the ${name} before`;
    };
    $("#stats").innerHTML = [
      ["Sales", whole.format(now[0]), change(0)],
      ["Orders", count.format(now[1]), change(1)],
      ["Average order", money(now[2]), change(2)],
      ["Orders for pickup", Math.round(now[3]) + "%", now[1] ? "The rest went to a table" : ""]
    ].map(([label, value, note]) => `<div><dt>${label}</dt><dd>${value}</dd><dd class="note">${note}</dd></div>`).join("");
  }

  /* ---------- Products: choose a category, see its items ---------- */
  const ranked = (entries) => entries.sort((a, b) => b.sales - a.sales);
  const bars = (entries) => `<ul class="bars">${entries.map((e) => `
    <li data-mark ${tipAttrs(money(e.sales), e.name, count.format(e.qty) + " sold", percent(e.sales, sales) + " of all sales")}>
      <span class="thumb${e.item.cutout ? " cutout" : ""}"><img src="${e.item.image}" alt="" loading="lazy"></span>
      <span class="bar-name">${esc(e.name)} <small>${count.format(e.qty)} sold</small></span><span class="bar-value">${whole.format(e.sales)}</span>
      <span class="bar"><i style="width:${e.sales / (entries[0].sales || 1) * 100}%"></i></span>
    </li>`).join("")}</ul>`;
  let category = "";

  function drawProducts() {
    $("#categories").hidden = $("#products-title").hidden = !shown.length;
    if (!shown.length) { $("#products").innerHTML = NONE; return; }
    const groups = ranked(V.menu.map((c) => ({ id: c.id, name: c.title, sales: sum(c.items, (item) => sold.get(item.id).sales) })));
    $("#categories").innerHTML = [{ id: "", name: "Top 10", sales }, ...groups].map((c) => `
      <button type="button" data-category="${c.id}" aria-pressed="${c.id === category}">
        <span>${esc(c.name)}</span><span>${c.id ? whole.format(c.sales) : ""}</span>
        ${c.id ? `<span class="bar"><i style="width:${c.sales / (groups[0].sales || 1) * 100}%"></i></span>` : ""}
      </button>`).join("");
    const group = V.menu.find((c) => c.id === category);
    $("#products-title").textContent = group ? group.title : "Top 10 products";
    $("#products").innerHTML = bars(ranked(group ? group.items.map((item) => sold.get(item.id)) : [...sold.values()]).slice(0, 10));
  }
  $("#categories").addEventListener("click", (event) => {
    const button = event.target.closest("[data-category]");
    if (!button) return;
    category = button.dataset.category;
    drawProducts();
    $(`[data-category="${category}"]`).focus();
  });

  /* ---------- Busiest hours: average orders in each hour of each weekday ---------- */
  function drawHours(orders, from, to) {
    if (!orders.length) { $("#peak").textContent = ""; $("#heat").innerHTML = NONE; return; }
    const open = WEEK.map((day) => V.hoursOn(day)).filter(Boolean);
    if (!open.length) { $("#heat").textContent = "The cafe has no opening hours set."; return; }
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
    $("#heat").innerHTML = `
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

  /* Shorter pages on phones, where each order takes three lines. */
  const PAGE = matchMedia("(max-width: 620px)").matches ? 5 : 10;
  let page = 0;

  function found() {
    const words = $("#find").value.trim().toLowerCase();
    return shown.filter((o) => !words || (o.code + " " + itemsText(o)).toLowerCase().includes(words)).reverse();
  }
  function drawOrders() {
    const list = found(), start = page * PAGE;
    const rows = list.slice(start, start + PAGE);
    $("#orders").innerHTML = rows.length ? table(["Order", "When", "Items", "How", "Total"], rows
      .map((o) => [o.code, `${shortDate(o.date)}, ${V.timeName(o.minutes)}`, itemsText(o), howText(o), money(o.total)])) : "";
    $("#page-note").textContent = rows.length
      ? `${count.format(start + 1)} to ${count.format(start + rows.length)} of ${plural(list.length, "order")}`
      : shown.length ? "No orders match. Try another number or item." : "No orders yet.";
    $("#find").disabled = $("#download").disabled = !shown.length;
    $('[data-page="-1"]').disabled = !page;
    $('[data-page="1"]').disabled = start + PAGE >= list.length;
  }
  $("#find").addEventListener("input", () => { page = 0; drawOrders(); });
  $(".pages").addEventListener("click", (event) => {
    const button = event.target.closest("[data-page]");
    if (!button) return;
    page += Number(button.dataset.page);
    drawOrders();
  });

  $("#download").addEventListener("click", () => {
    const cell = (value) => `"${String(value).replace(/"/g, '""')}"`;
    const rows = [["Order", "Date", "Time", "Items", "How", "Total " + code],
      ...found().map((o) => [o.code, o.date, V.timeName(o.minutes), itemsText(o), howText(o), o.total.toFixed(2)])];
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

  /* ---------- Sections ---------- */
  const links = [...document.querySelectorAll(".side nav a")];
  function open() {
    const link = links.find((a) => a.hash === location.hash) || links[0];
    links.forEach((a) => (a === link ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
    document.querySelectorAll("[data-section]").forEach((part) => { part.hidden = "#" + part.dataset.section !== link.hash; });
    $("#title").textContent = link.textContent.trim();
    $("#range").hidden = $("#dates").hidden = "noPeriod" in link.dataset;
    point(null);
    scrollTo({ top: 0, behavior: "instant" });
  }
  addEventListener("hashchange", open);

  /* ---------- Start ---------- */
  document.querySelectorAll("[data-icon]").forEach((spot) => { spot.outerHTML = V.icon(spot.dataset.icon); });
  /* A reload can keep the last period, so read it from the form. */
  const redraw = () => { point(null); draw(Number($("#range input:checked").value)); };
  $("#range").addEventListener("change", redraw);

  const clear = $("#clear");
  const nameClear = () => { clear.textContent = V.store.get("samples-cleared", false) ? "Restore data" : "Clear data"; };
  clear.hidden = !V.sampleOrders;
  clear.addEventListener("click", () => {
    V.store.set("samples-cleared", !V.store.get("samples-cleared", false));
    $("#find").value = "";
    nameClear();
    redraw();
  });
  nameClear();
  redraw();
  open();
})();
