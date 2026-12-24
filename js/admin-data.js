/* Orders for the admin page.
   The site has no database, so these are SAMPLES, made up from the menu and the
   opening hours. The same date always gets the same orders.

   The "Clear data" button on the Orders section hides them in that browser only.

   To show real orders one day, make VICANN.orders return them in the same shape
   and set VICANN.sampleOrders to false, which removes that button:

     { code: "VA-1234", date: "2027-01-15", minutes: 545, how: "pickup" or "table",
       lines: [{ id: "flat-white", options: {...}, qty: 1 }], total: 4.00 } */
(function () {
  const V = window.VICANN;
  V.sampleOrders = true;

  /* How often each item is picked. Items not listed count as 5. */
  const POPULARITY = {
    "caffe-latte": 13, "cappuccino": 12, "didi-good-caramel": 11, "butter-croissant": 11, "flat-white": 9,
    "iced-latte": 9, "didi-good-mocha": 8, "vanilla-cold-brew": 8, "hazelnut-latte": 7, "egg-bagel": 6,
    "affogato": 2, "vanilla-cheesecake": 3, "iced-tea-lime": 3, "walnut-pancakes": 4
  };
  const DAY = { monday: 46, tuesday: 48, wednesday: 52, thursday: 55, friday: 68, saturday: 82, sunday: 60 };
  /* Morning, lunch and afternoon rushes: the hour, how strong, how wide. */
  const RUSHES = [[8.3, 1, 1.1], [12.8, .7, 1.2], [16.5, .5, 1.5]];

  /* Random numbers that repeat for the same text. */
  function random(text) {
    let state = 2166136261;
    for (const c of text) state = Math.imul(state ^ c.charCodeAt(0), 16777619);
    return () => {
      state = (state + 0x6D2B79F5) | 0;
      let t = Math.imul(state ^ (state >>> 15), 1 | state);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  /* Picks from [value, weight] pairs. */
  function pick(pairs, next) {
    let left = next() * pairs.reduce((sum, [, weight]) => sum + weight, 0);
    return (pairs.find(([, weight]) => (left -= weight) < 0) || pairs[pairs.length - 1])[0];
  }

  const items = V.menu.flatMap((category) => category.items).map((item) => [item, POPULARITY[item.id] || 5]);

  function line(next) {
    const item = pick(items, next);
    const options = V.defaults(item);
    item.options.forEach((key) => {
      const { type, choices } = V.optionGroups[key];
      if (type === "many") options[key] = next() < .2 ? [choices[Math.floor(next() * choices.length)].id] : [];
      else if (next() < .4) options[key] = choices[Math.floor(next() * choices.length)].id;
    });
    return { id: item.id, options, qty: next() < .12 ? 2 : 1 };
  }

  function ordersOn(date) {
    const day = V.dayOf(date), hours = V.hoursOn(day);
    if (!hours) return [];
    const next = random(date);
    const season = 1 + .1 * Math.sin(Date.parse(date) / 86400000 / 19);
    const count = Math.round(DAY[day] * season * (.85 + next() * .3));
    const times = [];
    for (let t = hours[0]; t < hours[1]; t += 15) {
      times.push([t, .2 + RUSHES.reduce((sum, [at, size, wide]) => sum + size * Math.exp(-(((t / 60 - at) / wide) ** 2)), 0)]);
    }
    return Array.from({ length: count }, () => {
      const lines = Array.from({ length: pick([[1, 55], [2, 32], [3, 13]], next) }, () => line(next));
      return {
        code: "VA-" + (1000 + Math.floor(next() * 9000)), date,
        minutes: pick(times, next) + Math.floor(next() * 15),
        how: next() < .62 ? "pickup" : "table",
        lines, total: lines.reduce((sum, l) => sum + V.unitPrice(l) * l.qty, 0)
      };
    }).sort((a, b) => a.minutes - b.minutes);
  }

  /* Every order from one date to another, both included, oldest first. */
  V.orders = (from, to) => {
    const list = [];
    if (V.store.get("samples-cleared", false)) return list;
    for (let date = from; date <= to; date = V.addDays(date, 1)) list.push(...ordersOn(date));
    return list;
  };
})();
