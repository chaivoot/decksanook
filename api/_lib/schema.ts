/** Idempotent schema: safe to run again whenever it changes. */
export const SCHEMA = `
create table if not exists users (
  id serial primary key,
  email text not null unique,
  password_hash text not null,
  display_name text not null,
  role text not null default 'player' check (role in ('player', 'admin')),
  created_at timestamptz not null default now()
);

create table if not exists shops (
  id text primary key,
  name text not null,
  province text,
  district text,
  address text not null default '',
  games text[] not null default '{}',
  verified int,
  hosts_events boolean not null default false,
  lat double precision,
  lng double precision,
  hours text,
  description text,
  phone text,
  line_id text,
  facebook text,
  image_url text,
  sources text[] not null default '{}',
  updated_at timestamptz not null default now()
);

create table if not exists shop_staff (
  user_id int not null references users on delete cascade,
  shop_id text not null references shops on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  note text,
  created_at timestamptz not null default now(),
  primary key (user_id, shop_id)
);

create table if not exists events (
  id serial primary key,
  shop_id text not null references shops on delete cascade,
  title text not null,
  game text not null,
  format text not null default '',
  starts_at timestamptz not null,
  fee text not null default '',
  capacity int,
  status text not null default 'open' check (status in ('open', 'live', 'done', 'cancelled')),
  total_rounds int not null default 0,
  current_round int not null default 0,
  created_by int references users on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists events_shop_idx on events (shop_id, starts_at);
create index if not exists events_starts_idx on events (starts_at);

create table if not exists news (
  id serial primary key,
  title text not null,
  category text not null default '',
  game text,
  body text not null default '',
  image_url text,
  published_at timestamptz not null default now(),
  author_id int references users on delete set null
);

create table if not exists registrations (
  event_id int not null references events on delete cascade,
  user_id int not null references users on delete cascade,
  dropped boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (event_id, user_id)
);

create table if not exists matches (
  id serial primary key,
  event_id int not null references events on delete cascade,
  round int not null,
  table_no int not null,
  p1 int not null references users on delete cascade,
  p2 int references users on delete cascade,
  result text check (result in ('p1', 'p2', 'draw')),
  reported_by int references users on delete set null,
  status text not null default 'playing' check (status in ('playing', 'pending', 'confirmed', 'disputed')),
  updated_at timestamptz not null default now()
);
create index if not exists matches_event_idx on matches (event_id, round);

create table if not exists follows (
  follower_id int not null references users on delete cascade,
  followee_id int not null references users on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, followee_id)
);
create index if not exists follows_followee_idx on follows (followee_id);

create table if not exists decks (
  id serial primary key,
  user_id int not null references users on delete cascade,
  name text not null,
  game text not null,
  list text not null default '',
  note text not null default '',
  visibility text not null default 'request' check (visibility in ('public', 'request', 'private')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists decks_user_idx on decks (user_id);

create table if not exists deck_requests (
  deck_id int not null references decks on delete cascade,
  requester_id int not null references users on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  primary key (deck_id, requester_id)
);
`;
