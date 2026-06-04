create extension if not exists pgcrypto;

create table if not exists players (
  id uuid primary key references auth.users(id) on delete cascade,
  bit integer not null default 1000,
  created_at timestamptz not null default now()
);

create table if not exists cores (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references players(id) on delete cascade,
  type text not null check (type in ('simple', 'high', 'ultra', 'error'))
);

create table if not exists codemons (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references players(id) on delete cascade,
  name text not null,
  attribute text not null check (attribute in ('ボルト', 'ヒート', 'フロスト', 'ブレード')),
  hp integer not null,
  attack integer not null,
  defense integer not null,
  prompt text not null,
  created_at timestamptz not null default now()
);

create table if not exists inventory_items (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references players(id) on delete cascade,
  item_type text not null,
  quantity integer not null default 0
);

alter table players enable row level security;
alter table cores enable row level security;
alter table codemons enable row level security;
alter table inventory_items enable row level security;

create policy "players own row" on players for all using (auth.uid() = id) with check (auth.uid() = id);
create policy "cores own row" on cores for all using (auth.uid() = player_id) with check (auth.uid() = player_id);
create policy "codemons own row" on codemons for all using (auth.uid() = player_id) with check (auth.uid() = player_id);
create policy "inventory own row" on inventory_items for all using (auth.uid() = player_id) with check (auth.uid() = player_id);
