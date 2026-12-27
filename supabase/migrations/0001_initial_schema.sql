begin;

create type public.genre as enum ('RAP','POP','RNB','RCK','LAT','CTY','EDM','ALT','KPOP','WLD');
create type public.roster_slot as enum ('RAP','POP','RNB','RCK','ALT_EDM','FLEX','BN');

create table public.artists (
  id uuid primary key default gen_random_uuid(),
  name text not null check (btrim(name) <> ''),
  primary_genre public.genre not null,
  eligible_genres public.genre[] not null,
  mbid uuid unique,
  deezer_id bigint unique check (deezer_id > 0),
  wiki_slug text unique,
  check (eligible_genres @> array[primary_genre] and array_position(eligible_genres,null) is null)
);
create index artists_genre_idx on public.artists(primary_genre, name);
create index artists_eligible_idx on public.artists using gin(eligible_genres);

create table public.weekly_scores (
  artist_id uuid references public.artists(id),
  week_start date not null,
  apple_pts smallint check (apple_pts in (0,3,6,10,15)),
  deezer_pts numeric(10,6) check (deezer_pts between 0 and 40),
  release_pts integer check (release_pts >= 0 and release_pts % 5 = 0),
  wiki_pts numeric(10,6) check (wiki_pts between 0 and 20),
  total_pts numeric generated always as (apple_pts + deezer_pts + release_pts + wiki_pts) stored,
  status text not null default 'provisional' check (status in ('provisional','final')),
  scoring_version text not null default 'v2.1',
  primary key (artist_id, week_start, scoring_version),
  check (status <> 'final' or num_nulls(apple_pts,deezer_pts,release_pts,wiki_pts) = 0)
);
create index weekly_leaders_idx on public.weekly_scores(week_start, scoring_version, total_pts desc nulls last);

create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  label_name text not null
);
create table public.leagues (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  commissioner_id uuid not null references public.profiles(user_id),
  invite_code text not null unique default replace(gen_random_uuid()::text,'-',''),
  season_weeks smallint not null default 10 check (season_weeks > 0),
  faab_budget integer not null default 100 check (faab_budget >= 0),
  status text not null default 'pre_draft' check (status in ('pre_draft','drafting','active','completed'))
);
create index leagues_commissioner_idx on public.leagues(commissioner_id);

create table public.league_members (
  league_id uuid references public.leagues(id) on delete cascade,
  user_id uuid references public.profiles(user_id),
  label_name text not null,
  faab_remaining integer not null check (faab_remaining >= 0),
  wins integer not null default 0 check (wins >= 0),
  losses integer not null default 0 check (losses >= 0),
  points_for numeric(16,6) not null default 0 check (points_for >= 0),
  primary key (league_id,user_id)
);
create index memberships_user_idx on public.league_members(user_id,league_id);

create table public.rosters (
  league_id uuid not null,
  user_id uuid not null,
  artist_id uuid references public.artists(id),
  slot public.roster_slot not null,
  slot_number smallint not null default 1,
  acquired_at timestamptz not null default now(),
  primary key (league_id,artist_id),
  foreign key (league_id,user_id) references public.league_members on delete cascade,
  check (slot_number = 1 or (slot = 'BN' and slot_number in (2,3))),
  unique (league_id,user_id,slot,slot_number) deferrable initially immediate
);
create index roster_artist_idx on public.rosters(artist_id);

create function public.check_slot() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.slot not in ('FLEX','BN') and not exists (
    select from public.artists a where a.id = new.artist_id
      and (case when new.slot = 'ALT_EDM'
        then a.eligible_genres && array['ALT','EDM']::public.genre[]
        else new.slot::text::public.genre = any(a.eligible_genres) end)
  ) then
    raise exception 'Artist ineligible for %', new.slot;
  end if;
  return new;
end;
$$;
create trigger enforce_slot before insert or update on public.rosters
for each row execute function public.check_slot();

create table public.draft_picks (
  league_id uuid not null,
  pick_number integer check (pick_number > 0),
  round integer not null check (round > 0),
  user_id uuid not null,
  artist_id uuid not null references public.artists(id),
  picked_at timestamptz not null default now(),
  primary key (league_id,pick_number),
  unique (league_id,artist_id),
  foreign key (league_id,user_id) references public.league_members on delete cascade
);
create index draft_member_idx on public.draft_picks(league_id,user_id);
create index draft_artist_idx on public.draft_picks(artist_id);

create table public.matchups (
  league_id uuid not null,
  week_start date not null,
  home_user_id uuid not null,
  away_user_id uuid not null,
  home_score numeric(16,6) check (home_score >= 0),
  away_score numeric(16,6) check (away_score >= 0),
  status text not null default 'scheduled' check (status in ('scheduled','provisional','final')),
  primary key (league_id,week_start,home_user_id),
  unique (league_id,week_start,away_user_id),
  foreign key (league_id,home_user_id) references public.league_members on delete cascade,
  foreign key (league_id,away_user_id) references public.league_members on delete cascade,
  check (home_user_id <> away_user_id),
  check (status <> 'final' or (home_score is not null and away_score is not null))
);
create index matchups_home_idx on public.matchups(league_id,home_user_id);
create index matchups_away_idx on public.matchups(league_id,away_user_id);

-- Avoid recursive membership policies. Caller identity always comes from auth.
create schema if not exists private;
create function private.is_member(target uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select from public.league_members
                where league_id = target and user_id = (select auth.uid()))
$$;
revoke all on function private.is_member(uuid) from public;
grant usage on schema private to authenticated;
grant execute on function private.is_member(uuid) to authenticated;

alter table public.artists enable row level security;
alter table public.weekly_scores enable row level security;
alter table public.profiles enable row level security;
alter table public.leagues enable row level security;
alter table public.league_members enable row level security;
alter table public.rosters enable row level security;
alter table public.draft_picks enable row level security;
alter table public.matchups enable row level security;

revoke all on public.artists, public.weekly_scores, public.profiles, public.leagues,
 public.league_members, public.rosters, public.draft_picks, public.matchups from anon, authenticated;
grant select on public.artists, public.weekly_scores, public.profiles, public.leagues,
 public.league_members, public.rosters, public.draft_picks, public.matchups to authenticated;
grant insert, update on public.profiles to authenticated;
grant insert on public.leagues to authenticated;
grant insert (league_id,user_id,artist_id,slot,slot_number), update (slot,slot_number), delete on public.rosters to authenticated;

create policy artist_read on public.artists for select to authenticated using (true);
create policy score_read on public.weekly_scores for select to authenticated using (true);
create policy own_profile on public.profiles to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy league_read on public.leagues for select to authenticated
  using (commissioner_id = (select auth.uid()) or private.is_member(id));
create policy league_create on public.leagues for insert to authenticated
  with check (commissioner_id = (select auth.uid()) and status = 'pre_draft');
-- Trusted backend manages membership, standings, draft and matchup results.
create policy member_read on public.league_members for select to authenticated using (private.is_member(league_id));
create policy pick_read on public.draft_picks for select to authenticated using (private.is_member(league_id));
create policy matchup_read on public.matchups for select to authenticated using (private.is_member(league_id));
create policy roster_read on public.rosters for select to authenticated using (private.is_member(league_id));
create policy own_roster on public.rosters to authenticated
  using (user_id = (select auth.uid()) and private.is_member(league_id))
  with check (user_id = (select auth.uid()) and private.is_member(league_id));

commit;
