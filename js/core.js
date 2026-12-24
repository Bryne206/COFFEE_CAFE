/* Shared helpers: saved data, prices, opening hours and offers. */
(function () {
  const V = window.VICANN;
  const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
  const config = V.config;

  V.live = /^\d{7,15}$/.test(config.whatsappNumber);

  /* ---------- Small tools ---------- */
  V.esc = (text) => String(text).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
  const money = new Intl.NumberFormat(config.currency.locale, { style: "currency", currency: config.currency.code });
  V.money = (amount) => money.format(amount);
  V.cap = (word) => word[0].toUpperCase() + word.slice(1);

  V.whatsappLink = (text) => "https://wa.me/" + config.whatsappNumber + "?text=" + encodeURIComponent(text);

  /* Storage can be blocked or full. The site keeps working without it. */
  V.store = {
    get(key, fallback) {
      try {
        const value = JSON.parse(localStorage.getItem("vicann-" + key));
        return value === null ? fallback : value;
      } catch { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem("vicann-" + key, JSON.stringify(value)); } catch { /* not saved */ }
    }
  };

  /* ---------- Menu ---------- */
  const items = new Map();
  V.menu.forEach((category) => category.items.forEach((item) => {
    item.category = category.id;
    items.set(item.id, item);
  }));
  V.item = (id) => items.get(id);

  V.defaults = (item) => {
    const picked = {};
    item.options.forEach((key) => {
      const group = V.optionGroups[key];
      picked[key] = group.type === "many" ? [] : group.choices[0].id;
    });
    return picked;
  };

  /* Every chosen option of a cart line, as choice objects. */
  function chosen(line) {
    return V.item(line.id).options.flatMap((key) => {
      const ids = [].concat(line.options[key] || []);
      return V.optionGroups[key].choices.filter((choice) => ids.includes(choice.id));
    });
  }
  V.unitPrice = (line) => chosen(line).reduce((sum, choice) => sum + choice.add, V.item(line.id).price);

  /* "Large, Oat milk, Extra shot". Leaves out free defaults that say nothing. */
  V.describe = (line) => {
    const quiet = ["regular", "as-is"];
    return chosen(line).filter((choice) => !quiet.includes(choice.id)).map((choice) => choice.name).join(", ");
  };

  /* ---------- Cart ---------- */
  const MAX_QTY = 20;
  const sameLine = (a, b) => a.id === b.id && a.note === b.note && JSON.stringify(a.options) === JSON.stringify(b.options);

  /* Saved carts can be older than the menu, so unknown items and choices are dropped. */
  function clean(lines) {
    if (!Array.isArray(lines)) return [];
    return lines.filter((line) => line && V.item(line.id)).map((line) => {
      const item = V.item(line.id);
      const options = V.defaults(item);
      item.options.forEach((key) => {
        const known = V.optionGroups[key].choices.map((choice) => choice.id);
        const saved = (line.options || {})[key];
        if (Array.isArray(options[key])) options[key] = known.filter((id) => [].concat(saved || []).includes(id));
        else if (known.includes(saved)) options[key] = saved;
      });
      const qty = Math.min(MAX_QTY, Math.max(1, Math.round(Number(line.qty)) || 1));
      return { id: line.id, options, note: String(line.note || "").slice(0, 120), qty };
    });
  }

  let lines = clean(V.store.get("cart", []));
  const changed = () => document.dispatchEvent(new CustomEvent("cart:change"));
  const save = () => { V.store.set("cart", lines); changed(); };

  V.cart = {
    MAX_QTY,
    get lines() { return lines; },
    get count() { return lines.reduce((sum, line) => sum + line.qty, 0); },
    add(line) {
      const same = lines.find((other) => sameLine(other, line));
      if (same) same.qty = Math.min(MAX_QTY, same.qty + line.qty);
      else lines.push(line);
      save();
    },
    replace(index, line) {
      lines.splice(index, 1);
      const same = lines.find((other) => sameLine(other, line));
      if (same) same.qty = Math.min(MAX_QTY, same.qty + line.qty);
      else lines.splice(index, 0, line);
      save();
    },
    setQty(index, qty) {
      if (qty < 1) lines.splice(index, 1);
      else lines[index].qty = Math.min(MAX_QTY, qty);
      save();
    },
    clear() { lines = []; save(); },
    load(saved) { lines = clean(saved); save(); },
    totals() {
      const subtotal = lines.reduce((sum, line) => sum + V.unitPrice(line) * line.qty, 0);
      const discounts = V.offers.filter((offer) => V.offerState(offer).active)
        .map((offer) => ({ title: offer.title, amount: discount(offer) }))
        .filter((entry) => entry.amount > 0);
      const total = discounts.reduce((sum, entry) => sum - entry.amount, subtotal);
      return { subtotal, discounts, total: Math.max(0, total) };
    },
    /* The free item the customer has earned but not added yet. */
    get unclaimed() {
      const offer = V.offers.find((o) => o.type === "free" && V.offerState(o).active
        && drinks() >= o.drinksNeeded && !lines.some((line) => line.id === o.freeItem));
      return offer ? V.item(offer.freeItem) : null;
    }
  };

  const drinks = () => lines.reduce((sum, line) => sum + (V.item(line.id).temp === "food" ? 0 : line.qty), 0);

  function discount(offer) {
    if (offer.type === "free") {
      const earned = V.item(offer.freeItem) && drinks() >= offer.drinksNeeded && lines.some((line) => line.id === offer.freeItem);
      return earned ? V.item(offer.freeItem).price : 0;
    }
    const eligible = lines.filter((line) => offer.categories.includes(V.item(line.id).category))
      .reduce((sum, line) => sum + V.unitPrice(line) * line.qty, 0);
    return Math.round(eligible * offer.percent) / 100;
  }

  /* ---------- Favorites ---------- */
  let favorites = [].concat(V.store.get("favorites", [])).filter((id) => V.item(id));
  V.favorites = {
    has: (id) => favorites.includes(id),
    get count() { return favorites.length; },
    toggle(id) {
      favorites = favorites.includes(id) ? favorites.filter((other) => other !== id) : favorites.concat(id);
      V.store.set("favorites", favorites);
      document.dispatchEvent(new CustomEvent("favorites:change"));
    }
  };

  /* Keep other open tabs in step. */
  addEventListener("storage", (event) => {
    if (event.key === "vicann-cart") { lines = clean(V.store.get("cart", [])); changed(); }
    if (event.key === "vicann-favorites") {
      favorites = [].concat(V.store.get("favorites", [])).filter((id) => V.item(id));
      document.dispatchEvent(new CustomEvent("favorites:change"));
    }
  });

  /* ---------- Time at the cafe ---------- */
  const clock = new Intl.DateTimeFormat("en-CA", {
    timeZone: config.timeZone, hourCycle: "h23",
    year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit"
  });
  V.now = () => {
    const part = {};
    clock.formatToParts(new Date()).forEach((p) => { part[p.type] = p.value; });
    const date = part.year + "-" + part.month + "-" + part.day;
    const seconds = part.hour * 3600 + part.minute * 60 + Number(part.second);
    return { date, day: V.dayOf(date), seconds, minutes: Math.floor(seconds / 60) };
  };
  V.dayOf = (date) => DAYS[new Date(date + "T12:00:00Z").getUTCDay()];
  V.addDays = (date, count) => {
    const d = new Date(date + "T12:00:00Z");
    d.setUTCDate(d.getUTCDate() + count);
    return d.toISOString().slice(0, 10);
  };
  V.dateName = (date) => new Date(date + "T12:00:00Z")
    .toLocaleDateString(config.currency.locale, { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });

  const toMinutes = (time) => { const [h, m] = time.split(":"); return h * 60 + Number(m); };
  V.timeName = (minutes) => {
    const h = Math.floor(minutes / 60), m = minutes % 60;
    return (h % 12 || 12) + (m ? ":" + String(m).padStart(2, "0") : "") + (h < 12 ? " am" : " pm");
  };
  V.hoursOn = (day) => config.hours[day] && config.hours[day].map(toMinutes);

  V.openState = () => {
    const now = V.now();
    const today = V.hoursOn(now.day);
    if (today && now.minutes >= today[0] && now.minutes < today[1]) {
      return { open: true, text: "Open until " + V.timeName(today[1]) };
    }
    for (let i = 0; i <= 7; i++) {
      const day = V.dayOf(V.addDays(now.date, i));
      const hours = V.hoursOn(day);
      if (hours && (i > 0 || now.minutes < hours[0])) {
        const name = i === 0 ? "" : i === 1 ? " tomorrow" : " " + V.cap(day);
        return { open: false, text: "Closed, opens " + V.timeName(hours[0]) + name };
      }
    }
    return { open: false, text: "Closed" };
  };

  /* Quarter-hour times still available on a date. "lead" is the notice needed, in minutes. */
  V.slots = (date, lead) => {
    const hours = V.hoursOn(V.dayOf(date));
    if (!hours) return [];
    const now = V.now();
    let start = hours[0];
    if (date === now.date) start = Math.max(start, Math.ceil((now.minutes + lead) / 15) * 15);
    const times = [];
    for (let t = start; t <= hours[1] - 15; t += 15) times.push(t);
    return times;
  };
  /* The first day with times left, for orders. */
  V.nextSlots = (lead) => {
    const now = V.now();
    for (let i = 0; i <= 7; i++) {
      const date = V.addDays(now.date, i);
      const times = V.slots(date, lead);
      if (times.length) return { times, label: i === 0 ? "today" : i === 1 ? "tomorrow" : "on " + V.cap(V.dayOf(date)) };
    }
    return { times: [], label: "" };
  };

  /* Is an offer running, and how many seconds until it ends or starts? */
  V.offerState = (offer) => {
    const now = V.now();
    const from = toMinutes(offer.from) * 60, to = toMinutes(offer.to) * 60;
    if (offer.days.includes(now.day) && now.seconds >= from && now.seconds < to) {
      return { active: true, seconds: to - now.seconds };
    }
    for (let i = 0; i <= 7; i++) {
      const day = V.dayOf(V.addDays(now.date, i));
      if (offer.days.includes(day) && (i > 0 || now.seconds < from)) {
        return { active: false, seconds: i * 86400 + from - now.seconds };
      }
    }
    return { active: false, seconds: Infinity };
  };
  /* Running offers first, then the one that starts soonest. */
  V.nextOffer = () => V.offers.map((offer) => ({ offer, state: V.offerState(offer) }))
    .sort((a, b) => b.state.active - a.state.active || a.state.seconds - b.state.seconds)[0];

  V.countdown = (state) => {
    const pad = (n) => String(n).padStart(2, "0");
    const d = Math.floor(state.seconds / 86400), h = Math.floor(state.seconds / 3600) % 24;
    const m = Math.floor(state.seconds / 60) % 60, s = state.seconds % 60;
    return (state.active ? "Ends in " : "Starts in ") + (d ? d + (d === 1 ? " day " : " days ") : "") + pad(h) + ":" + pad(m) + ":" + pad(s);
  };
})();
