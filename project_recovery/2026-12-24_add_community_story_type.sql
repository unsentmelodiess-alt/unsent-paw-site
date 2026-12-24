-- Add editorial categorization for moderated community stories.
alter table public.community_stories add column if not exists story_type text not null default 'other';
alter table public.community_stories drop constraint if exists community_stories_story_type_check;
alter table public.community_stories add constraint community_stories_story_type_check
  check (story_type in ('loss', 'rescue', 'adoption', 'recovery', 'life_together', 'other'));
comment on column public.community_stories.story_type is 'Editorial category used to guide related reading and listening links.';
