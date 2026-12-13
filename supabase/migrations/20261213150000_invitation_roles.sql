-- Preserve the consent wrapper and existing child lists. Only new lists are gated.
create or replace function public.hp_guard_child_creation() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.hp_is_admin(new.group_id, null) or not exists (
    select 1 from public.hp_members m where m.group_id = new.group_id
      and m.id = new.parent_id and m.is_org and not m.kid
  ) then raise exception 'forbidden'; end if;
  return new;
end $$;
revoke all on function public.hp_guard_child_creation() from public, anon, authenticated;
create trigger hp_guard_child_creation before insert on public.hp_members
for each row when (new.kid) execute function public.hp_guard_child_creation();

-- A confirmed, already-linked account can reopen its own place after restoration.
-- Never rotate an existing token or return it to another account or guest.
create or replace function public.hp_claim(p_code text, p_mid text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare gid text; t text; owner uuid; uid uuid := auth.uid();
begin
  select id into gid from hp_groups where join_code = p_code;
  if gid is null then raise exception 'not_found'; end if;
  select user_id, token into owner, t from hp_members
   where group_id = gid and id = p_mid and not kid for update;
  if not found then raise exception 'taken'; end if;
  if owner is not null and uid is distinct from owner then raise exception 'protected'; end if;
  if t is null then
    t := hp_tok(18);
    update hp_members set token = t, claimed_at = now(), user_id = coalesce(user_id, uid)
     where group_id = gid and id = p_mid and not kid;
  elsif owner is null then raise exception 'taken';
  end if;
  return jsonb_build_object('id', gid, 'mid', p_mid, 'token', t);
end $$;
