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
  expires_at timestamptz not null
);
create index on sessions (account_id);

-- One-time codes that create the owner account, or give the owner a new password.
-- They can only be read or made by someone signed in to the database console.
create table setup_codes (
  code       text primary key default gen_random_uuid()::text,
  created_at timestamptz not null default now()
);
insert into setup_codes default values;
