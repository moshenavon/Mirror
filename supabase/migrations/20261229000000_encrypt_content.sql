-- =====================================================================
-- Content encryption (one key per team)
--  * Reports and action items are encrypted / decrypted by the app server
--    (AES-256-GCM, see src/lib/content-cipher.ts). The database only
--    stores the result, in the new *_enc columns.
--  * Every team has its own random key in private.team_keys. The keys are
--    kept in this database on purpose, so they are part of its backups and
--    cannot get lost separately. This hides the text from anyone looking
--    at the tables; it does not stop someone who also reads the keys.
--  * Only the server (service_role) can fetch a key.
--  * This migration only adds things: the plaintext columns stay, and the
--    previous version of the app keeps working against this schema.
--    Existing rows are converted by scripts/encrypt-content.mjs.
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------- keys ----------
create table if not exists private.team_keys (
  team_id     uuid primary key references public.teams (id) on delete cascade,
  key         text not null check (length(decode(key, 'base64')) = 32),
  created_at  timestamptz not null default now()
);
alter table private.team_keys enable row level security;
revoke all on private.team_keys from public, anon, authenticated, service_role;

-- A changed or deleted key makes the team's content unreadable for good, so the
-- database refuses both. Deleting the team itself still removes its key.
create or replace function private.protect_team_key()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' and not exists (select 1 from public.teams t where t.id = old.team_id) then
    return old;
  end if;
  raise exception 'Team keys cannot be changed or deleted' using errcode = 'P0001', hint = 'team_key_protected';
end;
$$;

create or replace trigger team_keys_protect
  before update or delete on private.team_keys
  for each row execute function private.protect_team_key();

create or replace function private.create_team_key()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into private.team_keys (team_id, key)
  values (new.id, encode(extensions.gen_random_bytes(32), 'base64'));
  return new;
end;
$$;

create or replace trigger teams_create_key
  after insert on public.teams
  for each row execute function private.create_team_key();

insert into private.team_keys (team_id, key)
select t.id, encode(extensions.gen_random_bytes(32), 'base64') from public.teams t
on conflict (team_id) do nothing;

-- ---------- encrypted columns ----------
alter table public.entries add column content_enc text;
alter table public.entries alter column content drop not null;
alter table public.entries add constraint entries_content_present check (content is not null or content_enc is not null);
alter table public.entries add constraint entries_content_enc_format check (content_enc is null or (content_enc like 'v1.%' and length(content_enc) <= 12000));
grant insert (content_enc), update (content_enc) on public.entries to authenticated;

alter table public.action_items
  add column title_enc text,
  add column source_content_enc text;
alter table public.action_items alter column title drop not null;
alter table public.action_items add constraint action_items_title_present check (title is not null or title_enc is not null);
alter table public.action_items add constraint action_items_enc_format check ((title_enc is null or (title_enc like 'v1.%' and length(title_enc) <= 12000))
     and (source_content_enc is null or (source_content_enc like 'v1.%' and length(source_content_enc) <= 12000)));

-- Converting a row is not an edit: writes by the server's service role (only the
-- conversion script) keep updated_at, so reports are not marked as edited.
create or replace trigger entries_touch_updated_at
  before update on public.entries
  for each row when (current_user <> 'service_role')
  execute function private.touch_updated_at();
create or replace trigger action_items_touch_updated_at
  before update on public.action_items
  for each row when (current_user <> 'service_role')
  execute function private.touch_updated_at();

-- A version of the app from before the encryption writes only `content`. Drop the
-- encrypted copy then, otherwise the old text would be shown instead of the edit.
create or replace function private.drop_stale_content_enc()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.content is not null
     and new.content is distinct from old.content
     and new.content_enc is not distinct from old.content_enc then
    new.content_enc := null;
  end if;
  return new;
end;
$$;

create or replace trigger entries_drop_stale_content_enc
  before update of content on public.entries
  for each row execute function private.drop_stale_content_enc();

-- ---------- key access (server only) ----------
create or replace function public.get_team_key(p_team_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select k.key from private.team_keys k where k.team_id = p_team_id
$$;

-- The team behind an enabled public link, with its key. No row when the link is off.
create or replace function public.get_public_link_key(p_token text)
returns table (team_id uuid, key text)
language sql
stable
security definer
set search_path = ''
as $$
  select k.team_id, k.key
  from public.teams t
  join private.team_keys k on k.team_id = t.id
  where t.public_token = p_token
    and t.public_submissions_enabled
    and length(p_token) >= 32
$$;

-- ---------- writes: accept encrypted text ----------
-- p_content / p_title remain for the previous version of the app.
drop function if exists private.insert_anonymous_entry(uuid, uuid, text);
create or replace function private.insert_anonymous_entry(
  p_team_id uuid, p_field_id uuid, p_content text, p_content_enc text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_day timestamptz := private.today_start();
begin
  insert into public.entries (team_id, field_id, author_id, content, content_enc, created_at, updated_at)
  values (p_team_id, p_field_id, null,
          case when p_content_enc is null then btrim(coalesce(p_content, '')) end, p_content_enc, v_day, v_day);
end;
$$;

drop function if exists public.submit_anonymous_entry(uuid, uuid, text);
create or replace function public.submit_anonymous_entry(
  p_team_id uuid, p_field_id uuid, p_content text default null, p_content_enc text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_team_member(p_team_id) then
    raise exception 'Forbidden' using errcode = '42501';
  end if;
  perform private.insert_anonymous_entry(p_team_id, p_field_id, p_content, p_content_enc);
end;
$$;

drop function if exists public.submit_public_entry(text, uuid, text);
create or replace function public.submit_public_entry(
  p_token text, p_field_id uuid, p_content text default null, p_content_enc text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_team     uuid;
  v_identity boolean;
  v_uid      uuid := auth.uid();
begin
  select t.id, t.public_requires_identity into v_team, v_identity
  from public.teams t
  where t.public_token = p_token and t.public_submissions_enabled and length(p_token) >= 32;

  if v_team is null then
    raise exception 'Public link is disabled' using errcode = 'P0001', hint = 'link_disabled';
  end if;

  if not v_identity then
    perform private.insert_anonymous_entry(v_team, p_field_id, p_content, p_content_enc);
    return;
  end if;

  if v_uid is null or private.current_email() is null then
    raise exception 'Sign-in required' using errcode = '28000', hint = 'identity_required';
  end if;

  insert into public.entries (team_id, field_id, author_id, content, content_enc)
  values (v_team, p_field_id, v_uid,
          case when p_content_enc is null then btrim(coalesce(p_content, '')) end, p_content_enc);
end;
$$;

drop function if exists public.create_action_item(uuid, uuid, text, text[]);
create or replace function public.create_action_item(
  p_team_id   uuid,
  p_entry_id  uuid,
  p_title     text default null,
  p_assignees text[] default '{}',
  p_title_enc text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_entry     public.entries%rowtype;
  v_id        uuid;
  v_assignees text[];
begin
  if not private.can_view_insights(p_team_id) then
    raise exception 'Forbidden' using errcode = '42501';
  end if;

  select * into v_entry from public.entries e where e.id = p_entry_id and e.team_id = p_team_id;
  if not found then
    raise exception 'Entry not found' using errcode = 'P0001', hint = 'entry_not_found';
  end if;

  -- keep only real members of this team (case-insensitive, de-duplicated, at most 20)
  v_assignees := array(
    select m.email
    from public.team_members m
    where m.team_id = p_team_id
      and m.email in (select lower(btrim(a)) from unnest(coalesce(p_assignees, '{}')) as a)
    order by m.email
    limit 20
  );

  -- the snapshot is copied as stored: same team, so the same key opens it
  insert into public.action_items
    (team_id, entry_id, field_id, source_content, source_content_enc, title, title_enc, created_by, assignees)
  values (p_team_id, v_entry.id, v_entry.field_id, v_entry.content, v_entry.content_enc,
          case when p_title_enc is null then btrim(coalesce(p_title, '')) end, p_title_enc, auth.uid(), v_assignees)
  returning id into v_id;

  return v_id;
end;
$$;

-- ---------- reads: return the encrypted text as well ----------
drop function if exists public.get_insights(uuid, timestamptz, timestamptz);
create function public.get_insights(p_team_id uuid, p_from timestamptz, p_to timestamptz)
returns table (
  entry_id          uuid,
  field_id          uuid,
  content           text,
  content_enc       text,
  created_at        timestamptz,
  updated_at        timestamptz,
  is_anonymous      boolean,
  author_id         uuid,
  author_name       text,
  author_email      text,
  author_avatar_url text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.can_view_insights(p_team_id) then
    raise exception 'Forbidden' using errcode = '42501';
  end if;

  return query
    select e.id, e.field_id, e.content, e.content_enc, e.created_at, e.updated_at,
           e.author_id is null,
           p.id, p.full_name, p.email, p.avatar_url
    from public.entries e
    join public.team_fields f on f.id = e.field_id
    left join public.profiles p on p.id = e.author_id
    where e.team_id = p_team_id
      and e.created_at >= p_from
      and e.created_at < p_to
    order by f.position, e.created_at, e.id;
end;
$$;

drop function if exists public.get_action_items(uuid);
create function public.get_action_items(p_team_id uuid)
returns table (
  id                  uuid,
  title               text,
  title_enc           text,
  entry_id            uuid,
  field_id            uuid,
  field_label         text,
  field_emoji         text,
  source_content      text,
  source_content_enc  text,
  created_at          timestamptz,
  created_by_name     text,
  done_at             timestamptz,
  done_by_name        text,
  can_delete          boolean,
  assignees           text[]
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_insights boolean := private.can_view_insights(p_team_id);
  v_admin    boolean := private.is_team_admin(p_team_id);
begin
  if not private.is_team_member(p_team_id) then
    raise exception 'Forbidden' using errcode = '42501';
  end if;

  return query
    select a.id, a.title, a.title_enc,
           case when v_insights then a.entry_id end,
           case when v_insights then a.field_id end,
           case when v_insights then f.label end,
           case when v_insights then f.emoji end,
           case when v_insights then a.source_content end,
           case when v_insights then a.source_content_enc end,
           a.created_at,
           coalesce(c.full_name, c.email),
           a.done_at,
           coalesce(d.full_name, d.email),
           (v_admin or a.created_by = auth.uid()),
           a.assignees
    from public.action_items a
    left join public.team_fields f on f.id = a.field_id
    left join public.profiles c on c.id = a.created_by
    left join public.profiles d on d.id = a.done_by
    where a.team_id = p_team_id
    order by (a.done_at is not null), a.done_at asc nulls first, a.created_at desc, a.id;
end;
$$;

-- ---------- grants ----------
revoke all on function public.get_team_key(uuid) from public, anon, authenticated;
revoke all on function public.get_public_link_key(text) from public, anon, authenticated;
grant execute on function public.get_team_key(uuid) to service_role;
grant execute on function public.get_public_link_key(text) to service_role;

revoke all on function public.submit_anonymous_entry(uuid, uuid, text, text) from public, anon;
revoke all on function public.submit_public_entry(text, uuid, text, text) from public;
revoke all on function public.create_action_item(uuid, uuid, text, text[], text) from public, anon;
revoke all on function public.get_insights(uuid, timestamptz, timestamptz) from public, anon;
revoke all on function public.get_action_items(uuid) from public, anon;

grant execute on function public.submit_anonymous_entry(uuid, uuid, text, text) to authenticated;
grant execute on function public.submit_public_entry(text, uuid, text, text) to anon, authenticated;
grant execute on function public.create_action_item(uuid, uuid, text, text[], text) to authenticated;
grant execute on function public.get_insights(uuid, timestamptz, timestamptz) to authenticated;
grant execute on function public.get_action_items(uuid) to authenticated;

-- helpers above are triggers or called by security definer functions only
revoke all on function private.protect_team_key() from public, anon, authenticated;
revoke all on function private.create_team_key() from public, anon, authenticated;
revoke all on function private.insert_anonymous_entry(uuid, uuid, text, text) from public, anon, authenticated;
