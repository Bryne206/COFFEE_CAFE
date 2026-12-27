/* Sign-in, staff accounts and website content for the admin page.
   Runs as a Neon Function next to the database; vercel.json sends /api/ here.
   Every rule about who may do what is checked in this file, not in the page. */
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

/* IDLE: minutes without use before a sign-in ends. js/admin-account.js has the same number. */
const DAYS = 7, IDLE = 60, TRIES = 10, IP_TRIES = 30, COOKIE = "vicann_admin", MOST = 2 * 1024 * 1024, SMALL = 16 * 1024;
const COST = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const derive = promisify(scrypt);

class Refused extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

/* ---------- Database: Neon's SQL over HTTPS, one statement per call ---------- */
async function sql(query, ...params) {
  const url = process.env.DATABASE_URL;
  const endpoint = process.env.SQL_ENDPOINT || `https://${new URL(url).hostname.replace(/^[^.]+/, "api")}/sql`;
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Neon-Connection-String": url },
    body: JSON.stringify({ query, params })
  });
  const result = await response.json();
  if (response.ok) return result.rows;
  if (result.code === "23505") throw new Refused(409, "That username is taken. Choose another one.");
  throw new Error("Database: " + result.message);
}

/* ---------- Passwords and tokens ---------- */
const sha = (text) => createHash("sha256").update(text).digest("hex");

async function hash(password) {
  const salt = randomBytes(16);
  return salt.toString("hex") + ":" + (await derive(password, salt, 32, COST)).toString("hex");
}
async function matches(password, stored) {
  const [salt, key] = stored.split(":").map((part) => Buffer.from(part, "hex"));
  return timingSafeEqual(await derive(password, salt, 32, COST), key);
}
/* Compared when the username is unknown, so both cases take the same time. */
const NOBODY = await hash(randomBytes(16).toString("hex"));

/* ---------- Checking what was sent ---------- */
const text = (value) => (typeof value === "string" ? value : "");
/* Refuses the passwords people try first: the cafe's name, the username, runs and repeats. */
const EASY = /password|passw0rd|qwerty|asdfgh|zxcvbn|letmein|welcome|iloveyou|vicann|coffee|admin|abcdef|012345|123456|987654/g;
function checkPassword(value, username) {
  const password = text(value);
  if (password.length < 10 || password.length > 200) throw new Refused(400, "Use a password of at least 10 characters.");
  const rest = password.toLowerCase().replaceAll(username, "").replace(EASY, "");
  if (rest.length < 6 || new Set(password).size < 5) throw new Refused(400, "That password is easy to guess. Try three or four unrelated words.");
  return password;
}
function checkPerson(body) {
  const username = text(body.username).trim().toLowerCase(), name = text(body.name).trim();
  if (!name || name.length > 60) throw new Refused(400, "Enter a name of up to 60 characters.");
  if (!/^[a-z0-9._-]{3,30}$/.test(username)) {
    throw new Refused(400, "Use 3 to 30 letters, numbers, dots or dashes for the username.");
  }
  return { username, name };
}
const checkId = (value) => {
  if (!/^[0-9a-f-]{36}$/.test(text(value))) throw new Refused(400, "Choose a staff account.");
  return value;
};

/* ---------- Website content: only the expected fields, in the expected shape ---------- */
const need = (ok, message) => { if (!ok) throw new Refused(400, message); };
const words = (value, max, label) => {
  const clean = text(value).trim();
  need(clean && clean.length <= max, `${label}: write 1 to ${max} characters.`);
  return clean;
};
const id = (value) => { need(/^[a-z0-9-]{1,60}$/.test(text(value)), "Something in the list has no valid id."); return value; };
const image = (value) => {
  need(/^(images\/[\w/-]+\.webp|\/api\/images\/[0-9a-f-]{36})$/.test(text(value)), "Choose a photo.");
  return value;
};
const link = (value) => { need(/^[a-z]+\.html(#[a-z0-9-]+)?$/.test(text(value)), "Choose where the link goes."); return value; };
const list = (value, min, max, message) => { need(Array.isArray(value) && value.length >= min && value.length <= max, message); return value; };
const some = (value, allowed, message) => {
  list(value, 0, 20, message);
  return allowed.filter((one) => value.includes(one));
};
const unique = (entries) => need(new Set(entries.map((entry) => entry.id)).size === entries.length, "Two entries have the same id.");
const DAY_NAMES = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];

const content = {
  menu(value) {
    const menu = list(value, 1, 30, "Keep at least one product.").map((category) => ({
      id: id(category?.id), title: words(category.title, 40, "Category"),
      items: list(category.items, 1, 100, "A category has no products, or too many.").map((item) => {
        const price = Math.round(item?.price * 100) / 100;
        need(price >= 0 && price <= 100000, "Enter a price.");
        need(["hot", "iced", "food"].includes(item.temp), "Choose hot, iced or food.");
        return {
          id: id(item.id), name: words(item.name, 60, "Name"), description: words(item.description, 200, "Description"),
          price, image: image(item.image), ...(item.cutout === true && { cutout: true }), temp: item.temp,
          options: some(item.options, ["size", "shots", "milk", "extras", "ice", "warm"], "Choose the options again.")
        };
      })
    }));
    unique(menu);
    unique(menu.flatMap((category) => category.items));
    return menu;
  },
  offers(value) {
    const offers = list(value, 0, 30, "That is too many promos.").map((offer) => {
      const days = some(offer?.days, DAY_NAMES, "Choose the days."), { from, to, type } = offer;
      const time = /^([01]\d|2[0-3]):[0-5]\d$/;
      need(days.length, "Choose at least one day.");
      need(time.test(from) && time.test(to) && from < to, "The end time must be after the start time.");
      const clean = {
        id: id(offer.id), title: words(offer.title, 60, "Title"), text: words(offer.text, 200, "Text"), when: words(offer.when, 120, "When"),
        image: image(offer.image), ...(offer.cutout === true && { cutout: true }), link: link(offer.link), days, from, to, type
      };
      if (type === "percent") {
        need(Number.isInteger(offer.percent) && offer.percent >= 1 && offer.percent <= 100, "Enter a discount from 1 to 100%.");
        return { ...clean, percent: offer.percent, categories: list(offer.categories, 1, 30, "Choose at least one category.").map(id) };
      }
      need(type === "free", "Choose what the promo gives.");
      need(Number.isInteger(offer.drinksNeeded) && offer.drinksNeeded >= 1 && offer.drinksNeeded <= 20, "Enter 1 to 20 drinks.");
      return { ...clean, freeItem: id(offer.freeItem), drinksNeeded: offer.drinksNeeded };
    });
    unique(offers);
    return offers;
  },
  news: (value) => list(value, 0, 30, "That is too many news posts.").map((post) => ({
    title: words(post?.title, 80, "Title"), text: words(post.text, 400, "Text"), image: image(post.image),
    link: link(post.link), linkText: words(post.linkText, 40, "Link")
  })),
  gallery: (value) => list(value, 1, 40, "Keep at least one photo.").map((photo) => ({
    src: image(photo?.src), alt: words(photo.alt, 160, "Description")
  }))
};

/* The kinds of picture browsers send, by their first bytes. */
function pictureType(bytes) {
  const start = bytes.toString("latin1", 0, 12);
  if (start.startsWith("RIFF") && start.endsWith("WEBP")) return "image/webp";
  if (start.startsWith("\x89PNG")) return "image/png";
  if (start.startsWith("\xff\xd8\xff")) return "image/jpeg";
  throw new Refused(400, "Use a JPG, PNG or WebP photo.");
}

/* ---------- Sessions ---------- */
const cookie = (token, seconds) => `${COOKIE}=${token}; Path=/api; HttpOnly; Secure; SameSite=Strict; Max-Age=${seconds}`;
const tokenOf = (request) => ((request.headers.get("cookie") || "").match(/(?:^|;\s*)vicann_admin=([\w-]+)/) || [])[1] || "";
const shown = ({ username, name, role }) => ({ username, name, role });

async function start(account) {
  const token = randomBytes(32).toString("base64url");
  await sql(`with old as (delete from sessions where expires_at < now())
    insert into sessions values ($1, $2, now() + $3::int * interval '1 day')`, sha(token), account.id, DAYS);
  return [{ account: shown(account) }, cookie(token, DAYS * 86400)];
}
async function signedIn(request) {
  const token = tokenOf(request);
  const [account] = token ? await sql(`update sessions s set seen_at = now() from accounts a where a.id = s.account_id
    and s.token_hash = $1 and s.expires_at > now() and s.seen_at > now() - $2::int * interval '1 minute' returning a.*`, sha(token), IDLE) : [];
  if (!account) throw new Refused(401, "Sign in first.");
  return account;
}
async function owner(request) {
  const account = await signedIn(request);
  if (account.role !== "owner") throw new Refused(403, "Only the owner can do that.");
  return account;
}

/* The owner's activity list. Kept for 90 days. */
const note = (who, what) => sql(`with old as (delete from events where at < now() - interval '90 days')
  insert into events (who, what) values ($1, $2)`, who, what);

/* Counts the try before checking it, so many tries at once cannot slip past the limit. */
async function verify(username, password, wrong) {
  const [account] = await sql(`update accounts set
      failed = case when locked_until <= now() then 1 else failed + 1 end,
      locked_until = case when (case when locked_until <= now() then 1 else failed + 1 end) >= $2::int
        then now() + interval '15 minutes' end
    where username = $1 and (locked_until is null or locked_until <= now()) returning *`, username, TRIES);
  const right = await matches(password, account ? account.password_hash : NOBODY);
  if (account && !right && account.failed >= TRIES) await note(account.name, `Locked for 15 minutes after ${TRIES} wrong passwords`);
  /* The same answer for a wrong password, a locked account and an unknown name, so nobody learns which names exist. */
  if (!account || !right) throw new Refused(400, `${wrong} After ${TRIES} wrong tries, wait 15 minutes.`);
  await sql("update accounts set failed = 0, locked_until = null where id = $1", account.id);
  return account;
}

/* A rolling limit per source address, so one place cannot spray passwords across many
   usernames (the per-account lock does not stop that) or guess setup codes. Browsers cannot
   change this header; Vercel sets the real client address. A win clears the count below. */
async function gate(request) {
  const ip = ((request.headers.get("x-forwarded-for") || "").split(",")[0].trim()) || "?";
  const [row] = await sql(`with old as (delete from ip_tries where first_at < now() - interval '1 day')
    insert into ip_tries as t (ip) values ($1)
    on conflict (ip) do update set
      tries = case when t.first_at < now() - interval '15 minutes' then 1 else t.tries + 1 end,
      first_at = case when t.first_at < now() - interval '15 minutes' then now() else t.first_at end
    returning tries`, ip);
  if (row.tries > IP_TRIES) throw new Refused(429, "Too many attempts from here. Wait 15 minutes, then try again.");
  return ip;
}
const clearGate = (ip) => sql("delete from ip_tries where ip = $1", ip);

/* ---------- What the page can ask for ---------- */
const routes = {
  "GET /api/me": async (request) => [{ account: shown(await signedIn(request)) }],

  "POST /api/login": async (request, body) => {
    const ip = await gate(request);
    const account = await verify(text(body.username).trim().toLowerCase(), text(body.password).slice(0, 200), "Wrong username or password.");
    const wrong = account.failed - 1;
    await note(account.name, "Signed in" + (wrong > 0 ? ` after ${wrong} wrong password${wrong > 1 ? "s" : ""}` : ""));
    await clearGate(ip);
    return start(account);
  },

  "POST /api/logout": async (request) => {
    await sql("delete from sessions where token_hash = $1", sha(tokenOf(request)));
    return [{}, cookie("", 0)];
  },
  "POST /api/logout/others": async (request) => {
    const account = await signedIn(request);
    await sql("delete from sessions where account_id = $1 and token_hash <> $2", account.id, sha(tokenOf(request)));
    await note(account.name, "Signed out their other devices");
    return [{}];
  },

  /* Creates the owner, or replaces their details when they lost the password. Uses up the code. */
  "POST /api/setup": async (request, body) => {
    const ip = await gate(request);
    const { username, name } = checkPerson(body);
    const code = text(body.code).trim().toLowerCase(), BAD = "That setup code is wrong or already used.";
    checkPassword(body.password, username);
    const [known] = await sql("select 1 from setup_codes where code = $1", code);
    if (!known) throw new Refused(400, BAD);
    const password = await hash(body.password);
    const [account] = await sql(`with used as (delete from setup_codes where code = $1 returning 1),
      saved as (insert into accounts (username, name, role, password_hash) select $2, $3, 'owner', $4 from used
        on conflict (role) where role = 'owner' do update set username = excluded.username, name = excluded.name,
          password_hash = excluded.password_hash, failed = 0, locked_until = null returning *),
      ended as (delete from sessions using saved where account_id = saved.id)
      select * from saved`, code, username, name, password);
    if (!account) throw new Refused(400, BAD);
    await note(account.name, "Set up the owner account with a setup code");
    await clearGate(ip);
    return start(account);
  },

  /* Changes your own password and signs out your other devices. */
  "POST /api/password": async (request, body) => {
    const account = await signedIn(request);
    const next = checkPassword(body.next, account.username);
    await verify(account.username, text(body.current).slice(0, 200), "Your current password is not right.");
    await sql(`with saved as (update accounts set password_hash = $2 where id = $1)
      delete from sessions where account_id = $1 and token_hash <> $3`, account.id, await hash(next), sha(tokenOf(request)));
    await note(account.name, "Changed their password");
    return [{}];
  },

  "GET /api/staff": async (request) => {
    await owner(request);
    return [{ staff: await sql("select id, username, name from accounts where role = 'staff' order by name, username") }];
  },
  "POST /api/staff": async (request, body) => {
    const boss = await owner(request);
    const { username, name } = checkPerson(body);
    await sql("insert into accounts (username, name, role, password_hash) values ($1, $2, 'staff', $3)",
      username, name, await hash(checkPassword(body.password, username)));
    await note(boss.name, `Added ${name} to the staff`);
    return [{}];
  },
  /* Also signs that person out everywhere. */
  "POST /api/staff/password": async (request, body) => {
    const boss = await owner(request);
    const [person] = await sql("select username from accounts where id = $1 and role = 'staff'", checkId(body.id));
    if (!person) throw new Refused(404, "That staff account no longer exists.");
    const [saved] = await sql(`with saved as (update accounts set password_hash = $2, failed = 0, locked_until = null
        where id = $1 and role = 'staff' returning id, name),
      ended as (delete from sessions using saved where account_id = saved.id)
      select name from saved`, body.id, await hash(checkPassword(body.password, person.username)));
    if (!saved) throw new Refused(404, "That staff account no longer exists.");
    await note(boss.name, `Reset the password of ${saved.name}`);
    return [{}];
  },
  "POST /api/staff/remove": async (request, body) => {
    const boss = await owner(request);
    const [gone] = await sql("delete from accounts where id = $1 and role = 'staff' returning name", checkId(body.id));
    if (gone) await note(boss.name, `Removed ${gone.name} from the staff`);
    return [{}];
  },
  "GET /api/activity": async (request) => {
    await owner(request);
    return [{ events: await sql("select extract(epoch from at)::int as at, who, what from events order by id desc limit 50") }];
  },

  /* Public: the website reads this. "versions" tells the admin page what it is changing. */
  "GET /api/content": async () => {
    const rows = await sql("select name, value::text as value, version from content order by name");
    return [{
      ...Object.fromEntries(rows.map((row) => [row.name, JSON.parse(row.value)])),
      versions: Object.fromEntries(rows.map((row) => [row.name, Number(row.version)]))
    }];
  },
  /* Saves one list, unless another device changed it first. Then drops photos nothing uses. */
  "POST /api/content": async (request, body) => {
    const boss = await owner(request);
    need(Object.hasOwn(content, text(body.name)), "Nothing to save.");
    const value = content[body.name](body.value);
    const [saved] = await sql(`insert into content as c (name, value) values ($1, $2::jsonb)
      on conflict (name) do update set value = excluded.value, version = c.version + 1 where c.version = $3::int
      returning version`, body.name, JSON.stringify(value), Number(body.version) || 0);
    if (!saved) throw new Refused(409, "This was changed on another device. Reload the page, then try again.");
    await note(boss.name, `Changed the ${{ menu: "products", offers: "promos", news: "news", gallery: "photos" }[body.name]} on the website`);
    await sql(`delete from images i where created_at < now() - interval '1 day'
      and not exists (select 1 from content where value::text like '%/api/images/' || i.id || '"%')`);
    return [{}];
  },
  "POST /api/images": async (request, bytes) => {
    await owner(request);
    const [saved] = await sql("insert into images (type, data) values ($1, decode($2, 'base64')) returning id",
      pictureType(bytes), bytes.toString("base64"));
    return [{ image: "/api/images/" + saved.id }];
  }
};

/* Stops reading as soon as too much has been sent, whatever length was announced. */
async function read(request, most) {
  const parts = [];
  let size = 0;
  for await (const part of request.body || []) {
    size += part.length;
    if (size > most) throw new Refused(413, most === MOST ? "That is too large. Use a photo under 2 MB." : "That is too much text.");
    parts.push(part);
  }
  return Buffer.concat(parts);
}

/* Public. A photo never changes, so browsers may keep it. */
async function picture(id) {
  const [found] = await sql("select type, encode(data, 'base64') as data from images where id = $1", id);
  if (!found) throw new Refused(404, "Not found.");
  return new Response(Buffer.from(found.data, "base64"), {
    headers: { "Content-Type": found.type, "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'; sandbox" }
  });
}

export default {
  async fetch(request) {
    const reply = (status, body, setCookie) => new Response(JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", ...(setCookie && { "Set-Cookie": setCookie }) }
    });
    try {
      const { pathname } = new URL(request.url);
      const photo = request.method === "GET" && pathname.match(/^\/api\/images\/([0-9a-f-]{36})$/);
      if (photo) return await picture(photo[1]);
      const route = routes[request.method + " " + pathname];
      if (!route) throw new Refused(404, "Not found.");
      let body = {};
      if (request.method === "POST") {
        /* Other sites cannot send JSON or photos here without permission, which they never get. */
        const type = request.headers.get("content-type") || "", isPhoto = pathname === "/api/images";
        if (!type.startsWith(isPhoto ? "image/" : "application/json")) throw new Refused(415, "Not the expected kind of data.");
        /* Browsers say which site a request comes from. Only this one may change anything. */
        const from = request.headers.get("sec-fetch-site");
        if (from && from !== "same-origin") throw new Refused(403, "Open the admin page to do that.");
        const large = isPhoto || pathname === "/api/content";
        if (large) await owner(request);
        const bytes = await read(request, large ? MOST : SMALL);
        try { body = isPhoto ? bytes : JSON.parse(bytes); } catch { body = null; }
        if (!body || typeof body !== "object") throw new Refused(400, "Send JSON.");
      }
      const [answer, setCookie] = await route(request, body);
      return reply(200, answer, setCookie);
    } catch (error) {
      if (error instanceof Refused) return reply(error.status, { error: error.message });
      console.error(error);
      return reply(500, { error: "Something went wrong. Try again in a minute." });
    }
  }
};
