/* Sign-in and staff accounts for the admin page.
   Runs as a Neon Function next to the database; vercel.json sends /api/ here.
   Every rule about who may do what is checked in this file, not in the page. */
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const DAYS = 7, TRIES = 10, COOKIE = "vicann_admin";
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
function checkPassword(value) {
  const password = text(value);
  if (password.length < 10 || password.length > 200) throw new Refused(400, "Use a password of at least 10 characters.");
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
  const [account] = token ? await sql(`select a.* from sessions s join accounts a on a.id = s.account_id
    where s.token_hash = $1 and s.expires_at > now()`, sha(token)) : [];
  if (!account) throw new Refused(401, "Sign in first.");
  return account;
}
async function owner(request) {
  const account = await signedIn(request);
  if (account.role !== "owner") throw new Refused(403, "Only the owner can do that.");
  return account;
}

/* Counts the try before checking it, so many tries at once cannot slip past the limit. */
async function verify(username, password, wrong) {
  const [account] = await sql(`update accounts set
      failed = case when locked_until <= now() then 1 else failed + 1 end,
      locked_until = case when (case when locked_until <= now() then 1 else failed + 1 end) >= $2::int
        then now() + interval '15 minutes' end
    where username = $1 and (locked_until is null or locked_until <= now()) returning *`, username, TRIES);
  const right = await matches(password, account ? account.password_hash : NOBODY);
  if (!account) {
    const [locked] = await sql("select 1 from accounts where username = $1", username);
    if (locked) throw new Refused(429, "Too many tries. Wait 15 minutes, then try again.");
  }
  if (!account || !right) throw new Refused(400, wrong);
  await sql("update accounts set failed = 0, locked_until = null where id = $1", account.id);
  return account;
}

/* ---------- What the page can ask for ---------- */
const routes = {
  "GET /api/me": async (request) => [{ account: shown(await signedIn(request)) }],

  "POST /api/login": async (request, body) =>
    start(await verify(text(body.username).trim().toLowerCase(), text(body.password).slice(0, 200), "Wrong username or password.")),

  "POST /api/logout": async (request) => {
    await sql("delete from sessions where token_hash = $1", sha(tokenOf(request)));
    return [{}, cookie("", 0)];
  },

  /* Creates the owner, or replaces their details when they lost the password. Uses up the code. */
  "POST /api/setup": async (request, body) => {
    const { username, name } = checkPerson(body);
    const password = await hash(checkPassword(body.password));
    const [account] = await sql(`with used as (delete from setup_codes where code = $1 returning 1),
      saved as (insert into accounts (username, name, role, password_hash) select $2, $3, 'owner', $4 from used
        on conflict (role) where role = 'owner' do update set username = excluded.username, name = excluded.name,
          password_hash = excluded.password_hash, failed = 0, locked_until = null returning *),
      ended as (delete from sessions using saved where account_id = saved.id)
      select * from saved`, text(body.code).trim().toLowerCase(), username, name, password);
    if (!account) throw new Refused(400, "That setup code is wrong or already used.");
    return start(account);
  },

  /* Changes your own password and signs out your other devices. */
  "POST /api/password": async (request, body) => {
    const account = await signedIn(request);
    const next = checkPassword(body.next);
    await verify(account.username, text(body.current).slice(0, 200), "Your current password is not right.");
    await sql(`with saved as (update accounts set password_hash = $2 where id = $1)
      delete from sessions where account_id = $1 and token_hash <> $3`, account.id, await hash(next), sha(tokenOf(request)));
    return [{}];
  },

  "GET /api/staff": async (request) => {
    await owner(request);
    return [{ staff: await sql("select id, username, name from accounts where role = 'staff' order by name, username") }];
  },
  "POST /api/staff": async (request, body) => {
    await owner(request);
    const { username, name } = checkPerson(body);
    await sql("insert into accounts (username, name, role, password_hash) values ($1, $2, 'staff', $3)",
      username, name, await hash(checkPassword(body.password)));
    return [{}];
  },
  /* Also signs that person out everywhere. */
  "POST /api/staff/password": async (request, body) => {
    await owner(request);
    const [saved] = await sql(`with saved as (update accounts set password_hash = $2, failed = 0, locked_until = null
        where id = $1 and role = 'staff' returning id),
      ended as (delete from sessions using saved where account_id = saved.id)
      select id from saved`, checkId(body.id), await hash(checkPassword(body.password)));
    if (!saved) throw new Refused(404, "That staff account no longer exists.");
    return [{}];
  },
  "POST /api/staff/remove": async (request, body) => {
    await owner(request);
    await sql("delete from accounts where id = $1 and role = 'staff'", checkId(body.id));
    return [{}];
  }
};

export default {
  async fetch(request) {
    const reply = (status, body, setCookie) => new Response(JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...(setCookie && { "Set-Cookie": setCookie }) }
    });
    try {
      const route = routes[request.method + " " + new URL(request.url).pathname];
      if (!route) throw new Refused(404, "Not found.");
      let body = {};
      if (request.method === "POST") {
        /* Other sites cannot send JSON here without permission, which they never get. */
        if (!(request.headers.get("content-type") || "").startsWith("application/json")) throw new Refused(415, "Send JSON.");
        body = await request.json().catch(() => null);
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
