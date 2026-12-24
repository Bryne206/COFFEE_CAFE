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
    document.querySelectorAll("[data-signed-in]").forEach((part) => { part.hidden = false; });
    drawAccount(account);
    const owner = account.role === "owner";
    if (owner) drawStaff();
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
        <div class="row"><button class="btn" type="submit">Change password</button><button class="btn quiet" type="button">Sign out</button></div>
      </form>`;
    const form = $("#you form");
    onSubmit(form, async (values) => {
      $(".saved", form).textContent = "";
      await V.api("password", values);
      form.reset();
      $(".saved", form).textContent = "Password changed. Your other devices are signed out.";
    });
    $(".quiet", form).addEventListener("click", async () => {
      try { await V.api("logout", {}); } catch (error) { $(".problem", form).textContent = error.message; return; }
      location.reload();
    });
  }

  /* ---------- Staff accounts, for the owner ---------- */
  let staff = [];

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
    (values) => V.api("staff", { name: values.name, username: values.person, password: values.next }).then(drawStaff)));
  $("#staff-list").addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    const { reset, remove } = button.dataset;
    const person = staff.find((other) => other.id === (reset || remove));
    if (reset) {
      ask("Reset password", `<p>${esc(person.name)} is signed out everywhere and needs the new password to come back.</p>${fields("next")}`,
        "Save password", (values) => V.api("staff/password", { id: person.id, password: values.next }).then(drawStaff));
    } else {
      ask(`Remove ${esc(person.name)}?`, `<p>The account is deleted and signed out straight away.</p><p class="problem" role="alert"></p>`,
        "Remove account", () => V.api("staff/remove", { id: person.id }).then(drawStaff));
    }
  });

  /* ---------- Start ---------- */
  V.api("me").then(({ account }) => enter(account), (error) => showSignIn(false, error.status === 401 ? "" : error.message));
})();
