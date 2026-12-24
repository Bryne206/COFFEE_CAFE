/* Sign-in for the admin page, the owner's staff list and passwords.
   This file only draws the forms. server/index.mjs decides who may do what. */
(function () {
  const V = window.VICANN;
  const { esc } = V;
  const $ = (selector, root = document) => root.querySelector(selector);
  const gate = $("#gate"), dialog = $("#account-dialog");

  /* Asks the server. Throws an error with a message that can be shown as it is. */
  V.api = async (path, body) => {
    const photo = body instanceof Blob;
    let response, answer;
    try {
      response = await fetch("/api/" + path, body
        ? { method: "POST", headers: { "Content-Type": photo ? body.type : "application/json" }, body: photo ? body : JSON.stringify(body) } : {});
      answer = await response.json();
    } catch {
      throw new Error("Can't reach the server. Check your connection and try again.");
    }
    if (response.ok) return answer;
    const error = new Error(answer.error || "Something went wrong. Try again in a minute.");
    error.status = response.status;
    throw error;
  };

  const FIELDS = {
    code: ["Setup code", 'autocomplete="one-time-code" spellcheck="false" autocapitalize="none"'],
    name: ["Name", 'autocomplete="off" maxlength="60"'],
    username: ["Username", 'autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="30"'],
    person: ["Username", 'autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="30"', "3 to 30 letters, numbers, dots or dashes"],
    password: ["Password", 'type="password" autocomplete="current-password"'],
    current: ["Current password", 'type="password" autocomplete="current-password"'],
    next: ["New password", 'type="password" autocomplete="new-password" minlength="10"', "At least 10 characters"]
  };
  const fields = (...names) => names.map((name) => {
    const [label, attributes, hint] = FIELDS[name];
    return `<label class="field">${label}${hint ? ` <span>${hint}</span>` : ""}<input name="${name}" required ${attributes}></label>`;
  }).join("") + '<p class="problem" role="alert"></p>';

  /* Sends a form, shows what went wrong beside it, and stops double sends. */
  function onSubmit(form, send) {
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const button = $('[type="submit"]', form), problem = $(".problem", form);
      const values = Object.fromEntries(new FormData(form));
      button.disabled = true;
      problem.textContent = "";
      try {
        await send(values);
      } catch (error) {
        /* The sign-in has ended, so start again from the sign-in screen. */
        if (error.status === 401) return location.reload();
        problem.textContent = error.message;
      }
      button.disabled = false;
    });
  }

  /* ---------- Sign-in screen ---------- */
  function showSignIn(setup, message = "") {
    gate.innerHTML = `
      <img src="images/logo.webp" alt="VicAnn Cafe" width="284" height="400">
      <form>
        <h1>${setup ? "Set up the owner account" : "Sign in"}</h1>
        ${setup ? "<p>The setup code works once. It creates the owner account, or gives the owner a new password.</p>" : ""}
        ${setup ? fields("code", "name", "username", "next") : fields("username", "password")}
        <button class="btn wide" type="submit">${setup ? "Save and sign in" : "Sign in"}</button>
        <button class="link" type="button">${setup ? "Back to sign in" : "I have a setup code"}</button>
      </form>
      <a class="link" href="index.html">View website</a>`;
    const form = $("form", gate);
    $(".problem", form).textContent = message;
    $(".link", form).addEventListener("click", () => showSignIn(!setup));
    onSubmit(form, async (values) => {
      const { account } = setup
        ? await V.api("setup", { code: values.code, name: values.name, username: values.username, password: values.next })
        : await V.api("login", values);
      enter(account);
    });
    gate.hidden = false;
    $("input", form).focus();
  }

  /* ---------- Signed in: show the page, then load the charts ---------- */
  function enter(account) {
    gate.remove();
    watch();
    document.querySelectorAll("[data-signed-in]").forEach((part) => { part.hidden = false; });
    drawAccount(account);
    const owner = account.role === "owner";
    if (owner) { drawStaff(); drawActivity(); }
    addEventListener("hashchange", () => { if (owner && location.hash === "#accounts") drawActivity(); });
    /* Links that are not for this person go, before admin.js reads the side bar. */
    document.querySelectorAll("[data-owner]").forEach((link) => { if (owner) link.hidden = false; else link.remove(); });
    ["js/admin-data.js", "js/admin.js", ...(owner ? ["js/admin-content.js"] : [])].forEach((src) => {
      const script = document.createElement("script");
      script.src = src;
      script.async = false;
      document.body.append(script);
    });
  }

  function drawAccount(account) {
    $("#you").innerHTML = `
      <h2>Your account</h2>
      <p>${esc(account.name)} <small>${esc(account.username)}, ${account.role}</small></p>
      <form>${fields("current", "next")}<p class="saved" role="status"></p>
        <div class="row"><button class="btn" type="submit">Change password</button><button class="btn quiet" type="button">Sign out other devices</button></div>
      </form>`;
    const form = $("#you form"), saved = $(".saved", form);
    onSubmit(form, async (values) => {
      saved.textContent = "";
      await V.api("password", values);
      form.reset();
      saved.textContent = "Password changed. Your other devices are signed out.";
    });
    $(".quiet", form).addEventListener("click", async () => {
      const problem = $(".problem", form);
      saved.textContent = problem.textContent = "";
      try {
        await V.api("logout/others", {});
        saved.textContent = "Your other devices are signed out.";
      } catch (error) {
        if (error.status === 401) return location.reload();
        problem.textContent = error.message;
      }
    });
  }

  /* ---------- Signing out, by hand or after an hour without use ---------- */
  const IDLE = 60 * 60 * 1000, NOTE = "vicann-signed-out";

  async function leave(message) {
    try { await V.api("logout", {}); } catch (error) {
      if (!message) return ask("You are still signed in", `<p>${esc(error.message)}</p><p class="problem" role="alert"></p>`, "Try again", () => leave());
    }
    try { sessionStorage.setItem(NOTE, message || "You are signed out."); } catch { /* no message, then */ }
    location.reload();
  }
  $("#sign-out").addEventListener("click", () => leave());

  /* The last use is shared between tabs, so a tab left open does not sign out the one in use. */
  function watch() {
    let last = Date.now(), told = last;
    V.store.set("active", last);
    const used = () => Math.max(last, Number(V.store.get("active", 0)) || 0);
    /* The server counts the hour as well, and ends the sign-in even if this page is closed. */
    const tell = () => {
      told = Date.now();
      V.api("me").catch((error) => { if (error.status === 401) location.reload(); });
    };
    const check = () => {
      if (Date.now() - used() < IDLE) return true;
      clearInterval(timer);
      leave("You were signed out after an hour without use.");
      return false;
    };
    const timer = setInterval(check, 30000);
    const active = () => {
      if (Date.now() - last < 5000 || !check()) return;
      last = Date.now();
      V.store.set("active", last);
      if (last - told > 5 * 60000) tell();
    };
    ["pointerdown", "keydown", "wheel", "touchmove"].forEach((type) => addEventListener(type, active, { passive: true }));
    /* Coming back to this tab: it may have been signed out from another one. */
    document.addEventListener("visibilitychange", () => { if (!document.hidden && check()) tell(); });
    addEventListener("pageshow", (event) => { if (event.persisted && check()) tell(); });
  }

  /* ---------- What happened lately, for the owner ---------- */
  async function drawActivity() {
    const time = new Intl.DateTimeFormat(V.config.currency.locale, { dateStyle: "medium", timeStyle: "short", timeZone: V.config.timeZone });
    let rows;
    try {
      const { events } = await V.api("activity");
      rows = events.map(({ at, who, what }) => `<li><span>${esc(what)}</span><small>${esc(who)}, ${esc(time.format(new Date(at * 1000)))}</small></li>`).join("");
    } catch (error) { rows = `<li>${esc(error.message)}</li>`; }
    $("#activity").innerHTML = rows || "<li>Nothing yet.</li>";
  }

  /* ---------- Staff accounts, for the owner ---------- */
  let staff = [];
  const redraw = () => Promise.all([drawStaff(), drawActivity()]);

  async function drawStaff() {
    const box = $("#staff");
    box.hidden = false;
    try {
      ({ staff } = await V.api("staff"));
    } catch (error) {
      $("#staff-list").innerHTML = `<li class="none">${esc(error.message)}</li>`;
      return;
    }
    $("#staff-list").innerHTML = staff.map((person) => `
      <li><span>${esc(person.name)} <small>${esc(person.username)}</small></span>
        <button class="link" type="button" data-reset="${person.id}" aria-label="Reset password for ${esc(person.name)}">Reset password</button>
        <button class="link" type="button" data-remove="${person.id}" aria-label="Remove ${esc(person.name)}">Remove</button></li>`).join("")
      || '<li class="none">No staff accounts yet.</li>';
  }

  /* One dialog for adding, changing and removing. */
  V.ask = ask;
  function ask(title, body, action, send) {
    dialog.innerHTML = `<form><h2>${title}</h2>${body}
      <div class="row"><button class="btn" type="submit">${action}</button><button class="btn quiet" type="button">Cancel</button></div></form>`;
    const form = $("form", dialog);
    $(".quiet", form).addEventListener("click", () => dialog.close());
    onSubmit(form, async (values) => { await send(values, form); dialog.close(); });
    dialog.showModal();
    return form;
  }
  $("#add-staff").addEventListener("click", () => ask("Add a staff account", fields("name", "person", "next"), "Add account",
    (values) => V.api("staff", { name: values.name, username: values.person, password: values.next }).then(redraw)));
  $("#staff-list").addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    const { reset, remove } = button.dataset;
    const person = staff.find((other) => other.id === (reset || remove));
    if (reset) {
      ask("Reset password", `<p>${esc(person.name)} is signed out everywhere and needs the new password to come back.</p>${fields("next")}`,
        "Save password", (values) => V.api("staff/password", { id: person.id, password: values.next }).then(redraw));
    } else {
      ask(`Remove ${esc(person.name)}?`, `<p>The account is deleted and signed out straight away.</p><p class="problem" role="alert"></p>`,
        "Remove account", () => V.api("staff/remove", { id: person.id }).then(redraw));
    }
  });

  /* ---------- Start ---------- */
  let farewell = "";
  try { farewell = sessionStorage.getItem(NOTE) || ""; sessionStorage.removeItem(NOTE); } catch { /* storage is blocked */ }
  V.api("me").then(({ account }) => enter(account), (error) => showSignIn(false, error.status === 401 ? farewell : error.message));
})();
