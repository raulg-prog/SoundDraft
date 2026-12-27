begin;
alter table public.artists add column youtube_channel_id text unique
  check (youtube_channel_id ~ '^UC[A-Za-z0-9_-]{22}$');

-- Preserve historical four-component scores. Rebuild the dependent index below.
alter table public.weekly_scores
  add column youtube_views bigint check (youtube_views >= 0),
  add column youtube_subscribers bigint check (youtube_subscribers >= 0),
  add column youtube_videos bigint check (youtube_videos >= 0),
  add column delta_views bigint,
  add column youtube_pts numeric(10,6) check (youtube_pts between 0 and 20),
  alter column scoring_version set default 'v2.2',
  add constraint final_youtube_required check (
    scoring_version <> 'v2.2' or status <> 'final'
    or (youtube_pts is not null and youtube_views is not null)
  ),
  drop column total_pts;

alter table public.weekly_scores add column total_pts numeric generated always as (
  apple_pts + deezer_pts + release_pts + wiki_pts +
  case when scoring_version in ('v2.0','v2.1') then 0 else youtube_pts end
) stored;
create index weekly_leaders_idx on public.weekly_scores(week_start, scoring_version, total_pts desc nulls last);
commit;
