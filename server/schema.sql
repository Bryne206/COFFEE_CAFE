-- Accounts for the admin page. Run once on a new database (Neon Postgres).

create table accounts (
  id            uuid primary key default gen_random_uuid(),
  username      text not null unique check (username ~ '^[a-z0-9._-]{3,30}$'),
  name          text not null check (length(name) between 1 and 60),
  role          text not null check (role in ('owner', 'staff')),
  password_hash text not null,
  failed        int not null default 0,
  locked_until  timestamptz,
  created_at    timestamptz not null default now()
);
-- The database itself allows one owner, and no more.
create unique index one_owner on accounts (role) where role = 'owner';

-- Only a hash of each sign-in token is kept.
create table sessions (
  token_hash text primary key,
  account_id uuid not null references accounts on delete cascade,
  expires_at timestamptz not null,
  seen_at    timestamptz not null default now()  -- an hour without use ends the sign-in
);
create index on sessions (account_id);

-- One-time codes that create the owner account, or give the owner a new password.
-- They can only be read or made by someone signed in to the database console.
create table setup_codes (
  code       text primary key default gen_random_uuid()::text,
  created_at timestamptz not null default now()
);
insert into setup_codes default values;

-- What people did in the admin page, for the owner to read.
create table events (
  id   bigint generated always as identity primary key,
  at   timestamptz not null default now(),
  who  text not null,
  what text not null
);

-- What the owner changed on the website: menu, offers, news and gallery, one row each.
-- Until a row exists, the site shows what is in js/menu-data.js and js/content.js.
create table content (
  name    text primary key check (name in ('menu', 'offers', 'news', 'gallery')),
  value   jsonb not null,
  version int not null default 1
);
create table images (
  id         uuid primary key default gen_random_uuid(),
  type       text not null,
  data       bytea not null check (length(data) <= 2097152),
  created_at timestamptz not null default now()
);

-- Sign-in and setup tries per source address, in a rolling 15-minute window,
-- so one place cannot spray passwords across many usernames or guess setup codes.
create table ip_tries (
  ip       text primary key,
  tries    int not null default 1,
  first_at timestamptz not null default now()
);
