/* The Website section, for the owner: products, promos, news and photos.
   Each save sends one whole list to the server, which checks it and stores it. */
(function () {
  const V = window.VICANN;
  const { esc, money, ask, api } = V;
  const $ = (selector, root = document) => root.querySelector(selector);
  const list = $("#site-list"), note = $("#site-note"), categories = $("#site-category select");
  const WEEK = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
  const PAGES = {
    "menu.html": "See the menu", "offers.html": "See the offers", "visit.html": "Plan a visit",
    "visit.html#book": "Book a table", "story.html": "Read our story"
  };
  /* What the site shows now. The server's copy replaces it below. */
  const site = { menu: V.menu, offers: V.offers, news: V.news, gallery: V.gallery };
  let stored = { versions: {} }, kind = "menu", ready = false;

  /* ---------- Form parts ---------- */
  const input = (label, name, value, attributes = "") =>
    `<label class="field">${label}<input name="${name}" required value="${esc(value ?? "")}" ${attributes}></label>`;
  const area = (label, name, value, max) =>
    `<label class="field">${label}<textarea name="${name}" required rows="3" maxlength="${max}">${esc(value ?? "")}</textarea></label>`;
  const select = (label, name, value, pairs) => `<label class="field">${label}<select name="${name}">${pairs.map(([id, title]) =>
    `<option value="${esc(id)}"${id === value ? " selected" : ""}>${esc(title)}</option>`).join("")}</select></label>`;
  const pills = (label, name, picked, pairs, type = "checkbox") => `<fieldset><legend>${label}</legend><div class="pills">${pairs.map(([id, title]) =>
    `<label class="pill"><input type="${type}" name="${name}" value="${esc(id)}"${picked.includes(id) ? " checked" : ""}><span>${esc(title)}</span></label>`).join("")}</div></fieldset>`;
  const photoField = (src) => `<div class="photo-field"><img alt=""${src ? ` src="${esc(src)}"` : ""}>
    <label class="field">Photo <span>${src ? "choose one to replace it" : ""}</span><input type="file" name="photo" accept="image/*"${src ? "" : " required"}></label></div>`;
  const checked = (form, name) => [...form.querySelectorAll(`[name="${name}"]:checked`)].map((box) => box.value);
  const problem = '<p class="problem" role="alert"></p>';

  /* ---------- Photos: made smaller here, so they upload and open quickly ---------- */
  const encode = (canvas, type) => new Promise((done) => { canvas.toBlob(done, type, .84); });

  async function shrink(file) {
    const picture = new Image();
    picture.src = URL.createObjectURL(file);
    try { await picture.decode(); } catch { throw new Error("That file can't be opened as a photo. Try a JPG or PNG."); }
    const canvas = document.createElement("canvas"), pen = canvas.getContext("2d");
    const draw = (most) => {
      const scale = Math.min(1, most / Math.max(picture.naturalWidth, picture.naturalHeight));
      canvas.width = Math.max(1, Math.round(picture.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(picture.naturalHeight * scale));
      pen.drawImage(picture, 0, 0, canvas.width, canvas.height);
    };
    draw(1100);
    URL.revokeObjectURL(picture.src);
    /* A see-through corner means the background was cut out, which the site shows differently. */
    const corners = [[0, 0], [canvas.width - 1, 0]];
    const cutout = corners.every(([x, y]) => pen.getImageData(x, y, 1, 1).data[3] < 20);
    let blob = await encode(canvas, "image/webp");
    /* Safari cannot write WebP. */
    if (blob.type !== "image/webp" && !cutout) blob = await encode(canvas, "image/jpeg");
    if (blob.size > 2 * 1024 * 1024) { draw(700); blob = await encode(canvas, blob.type); }
    return { blob, cutout };
  }
  /* The photo of a form: the new one, uploaded, or the one it had. */
  async function photoOf(form, before) {
    const [file] = $('[name="photo"]', form).files;
    if (!file) return { image: before.image, cutout: before.cutout };
    const { blob, cutout } = await shrink(file);
    return { image: (await api("images", blob)).image, cutout };
  }

  /* ---------- The four lists ---------- */
  const newId = (name, taken) => {
    const base = name.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50) || "item";
    let id = base;
    for (let n = 2; taken.includes(id); n++) id = `${base}-${n}`;
    return id;
  };
  const replaced = (all, index, entry) => (index < 0 ? [entry, ...all] : all.map((old, i) => (i === index ? entry : old)));
  const products = () => site.menu.flatMap((category) => category.items);
  const categoryPairs = () => site.menu.map((category) => [category.id, category.title]);

  /* "Monday to Friday, 2 pm to 5 pm" */
  function whenText(days, from, to) {
    const at = days.map((day) => WEEK.indexOf(day)), names = days.map(V.cap);
    const inRow = days.length > 2 && at.every((n, i) => !i || n === at[i - 1] + 1);
    const minutes = (time) => { const [h, m] = time.split(":"); return h * 60 + Number(m); };
    const text = days.length === 7 ? "Every day" : inRow ? `${names[0]} to ${names.at(-1)}`
      : names.length > 1 ? names.slice(0, -1).join(", ") + " and " + names.at(-1) : names[0];
    return `${text}, ${V.timeName(minutes(from))} to ${V.timeName(minutes(to))}`;
  }

  const KINDS = {
    menu: {
      one: "product",
      entries: () => (site.menu.find((category) => category.id === categories.value) || site.menu[0]).items,
      row: (item) => ({ image: item.image, cutout: item.cutout, name: item.name, detail: `${money(item.price)}, ${item.description}` }),
      form: (item) => photoField(item.image) + input("Name", "name", item.name, 'maxlength="60"') + area("Description", "description", item.description, 200)
        + `<div class="two">${input(`Price in ${V.config.currency.code}`, "price", item.price, 'type="number" min="0" step="0.01" inputmode="decimal"')}
          ${select("Category", "category", categories.value, [...categoryPairs(), ["", "New category"]])}</div>
          <div data-new-category hidden>${input("Name of the new category", "newCategory", "", 'maxlength="40" disabled')}</div>`
        + pills("Kind", "temp", [item.temp || "hot"], [["hot", "Hot"], ["iced", "Iced"], ["food", "Food"]], "radio")
        + pills("Customers can choose", "options", item.options || [], Object.entries(V.optionGroups).map(([id, group]) => [id, group.title])),
      wire(form) {
        const box = $("[data-new-category]", form), name = $("input", box);
        form.elements.category.addEventListener("change", (event) => { box.hidden = name.disabled = event.target.value !== ""; });
      },
      async read(form, values, before) {
        const entry = {
          id: before.id || newId(values.name, products().map((item) => item.id)),
          name: values.name, description: values.description, price: Number(values.price), temp: values.temp,
          options: checked(form, "options"), ...await photoOf(form, before)
        };
        let menu = site.menu, target = values.category;
        if (!target) {
          target = newId(values.newCategory, menu.map((category) => category.id));
          menu = [...menu, { id: target, title: values.newCategory, items: [] }];
        }
        /* In its old place when the category is the same, else at the end of the new one. */
        return menu.map((category) => {
          const at = category.items.findIndex((item) => item.id === entry.id);
          const items = category.items.filter((item) => item.id !== entry.id);
          if (category.id === target) items.splice(at < 0 ? items.length : at, 0, entry);
          return { ...category, items };
        });
      },
      remove(item) {
        const offer = site.offers.find((one) => one.freeItem === item.id);
        if (offer) throw new Error(`It is the free item in the promo “${offer.title}”. Change that promo first.`);
        return site.menu.map((category) => ({ ...category, items: category.items.filter((other) => other !== item) }));
      }
    },

    offers: {
      one: "promo",
      entries: () => site.offers,
      row: (offer) => ({ image: offer.image, cutout: offer.cutout, name: offer.title, detail: offer.when }),
      form: (offer) => photoField(offer.image) + input("Title", "title", offer.title, 'maxlength="60"') + area("Text", "text", offer.text, 200)
        + pills("Days", "days", offer.days || WEEK.slice(0, 6), WEEK.map((day) => [day, V.cap(day).slice(0, 3)]))
        + `<div class="two">${input("Starts", "from", offer.from || "07:00", 'type="time"')}${input("Ends", "to", offer.to || "20:00", 'type="time"')}</div>`
        + pills("What it gives", "type", [offer.type || "percent"], [["percent", "Money off"], ["free", "Free item"]], "radio")
        + `<div data-type="percent">${input("Percent off", "percent", offer.percent || 10, 'type="number" min="1" max="100" step="1"')}</div>
          <div data-type="percent">${pills("On these categories", "categories", offer.categories || [], categoryPairs())}</div>
          <div data-type="free">${select("Free item", "freeItem", offer.freeItem, products().map((item) => [item.id, item.name]))}</div>
          <div data-type="free">${input("Drinks to buy first", "drinksNeeded", offer.drinksNeeded || 2, 'type="number" min="1" max="20" step="1"')}</div>`,
      wire(form) {
        const show = () => form.querySelectorAll("[data-type]").forEach((part) => {
          part.hidden = part.dataset.type !== form.elements.type.value;
          part.querySelectorAll("input, select").forEach((field) => { field.disabled = part.hidden; });
        });
        form.addEventListener("change", show);
        show();
      },
      async read(form, values, before, index) {
        const days = checked(form, "days"), { title, text, from, to, type } = values;
        if (!days.length) throw new Error("Choose at least one day.");
        const percent = type === "percent", chosen = checked(form, "categories");
        if (percent && !chosen.length) throw new Error("Choose at least one category.");
        const category = percent ? chosen[0] : before.type === "free" && before.link ? before.link.split("#")[1] : "";
        return replaced(site.offers, index, {
          id: before.id || newId(title, site.offers.map((offer) => offer.id)),
          title, text, when: whenText(days, from, to), days, from, to, type,
          link: "menu.html" + (category ? "#" + category : ""),
          ...(percent ? { percent: Number(values.percent), categories: chosen } : { freeItem: values.freeItem, drinksNeeded: Number(values.drinksNeeded) }),
          ...await photoOf(form, before)
        });
      },
      remove: (offer) => site.offers.filter((other) => other !== offer)
    },

    news: {
      one: "news post",
      entries: () => site.news,
      row: (post) => ({ image: post.image, name: post.title, detail: post.text }),
      form: (post) => photoField(post.image) + input("Title", "title", post.title, 'maxlength="80"') + area("Text", "text", post.text, 400)
        + select("Link", "link", post.link, Object.entries({ ...(post.link && { [post.link]: post.linkText }), ...PAGES })),
      async read(form, { title, text, link }, before, index) {
        const linkText = link === before.link ? before.linkText : PAGES[link];
        return replaced(site.news, index, { title, text, link, linkText, image: (await photoOf(form, before)).image });
      },
      remove: (post) => site.news.filter((other) => other !== post)
    },

    gallery: {
      one: "photo",
      entries: () => site.gallery,
      row: (photo) => ({ image: photo.src, name: photo.alt, detail: "On the Our story page" }),
      form: (photo) => photoField(photo.src) + input("What it shows", "alt", photo.alt, 'maxlength="160"'),
      read: async (form, { alt }, before, index) =>
        replaced(site.gallery, index, { alt, src: (await photoOf(form, { image: before.src })).image }),
      remove: (photo) => site.gallery.filter((other) => other !== photo)
    }
  };

  /* ---------- Drawing and saving ---------- */
  function draw() {
    const { one, entries, row } = KINDS[kind];
    const chosen = categories.value;
    categories.innerHTML = categoryPairs().map(([id, title]) => `<option value="${esc(id)}"${id === chosen ? " selected" : ""}>${esc(title)}</option>`).join("");
    $("#site-category").hidden = kind !== "menu";
    $("#site-add").textContent = "Add " + one;
    $("#site-add").disabled = !ready;
    list.innerHTML = !ready ? "" : entries().map((entry, i) => {
      const { image, cutout, name, detail } = row(entry);
      return `<li><span class="thumb${cutout ? " cutout" : ""}"><img src="${esc(image)}" alt="" loading="lazy"></span>
        <div><b>${esc(name)}</b><small>${esc(detail)}</small></div>
        <div><button class="link" type="button" data-edit="${i}" aria-label="Edit ${esc(name)}">Edit</button><button class="link" type="button" data-delete="${i}" aria-label="Remove ${esc(name)}">Remove</button></div></li>`;
    }).join("") || `<li class="none">No ${one}s yet.</li>`;
  }

  async function load() {
    stored = await api("content");
    Object.keys(site).forEach((name) => { if (stored[name]) site[name] = stored[name]; });
    V.keepContent(JSON.stringify(stored));
  }

  async function save(value) {
    const name = kind;
    /* A category goes when its last product does. */
    const sent = name === "menu" ? value.filter((category) => category.items.length) : value;
    await api("content", { name, value: sent, version: stored.versions[name] || 0 });
    await load();
    note.textContent = "Saved. The website shows it now.";
    draw();
  }

  function edit(index) {
    const { one, entries, form, wire, read } = KINDS[kind];
    const before = index < 0 ? {} : entries()[index];
    const view = ask(`${index < 0 ? "Add" : "Edit"} ${one}`, form(before) + problem, "Save", async (values, filled) => {
      const next = await read(filled, values, before, index);
      await save(next);
      if (kind === "menu" && index < 0) {
        categories.value = site.menu.find((category) => category.items.some((item) => item.name === values.name.trim())).id;
        draw();
      }
    });
    if (wire) wire(view);
    $('[name="photo"]', view).addEventListener("change", (event) => {
      const [file] = event.target.files;
      if (file) $(".photo-field img", view).src = URL.createObjectURL(file);
    });
  }

  $("#site-add").addEventListener("click", () => edit(-1));
  $("#site-kind").addEventListener("change", (event) => { kind = event.target.value; note.textContent = ""; draw(); });
  categories.addEventListener("change", draw);
  list.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.dataset.edit) return edit(Number(button.dataset.edit));
    const { one, entries, row, remove } = KINDS[kind], entry = entries()[button.dataset.delete];
    ask(`Remove this ${one}?`, `<p>${esc(row(entry).name)} is taken off the website straight away.</p>${problem}`, "Remove", async () => save(remove(entry)));
  });

  /* ---------- Start ---------- */
  $('#site-kind [value="menu"]').checked = true;
  draw();
  load().then(() => { ready = true; draw(); }, (error) => { list.innerHTML = `<li class="none">${esc(error.message)}</li>`; });
})();
