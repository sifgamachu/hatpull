-- Local candidate only. Owner approval is required before production application.
-- Private moderation evidence never travels in group state or direct table grants.
create schema if not exists hp_safety;
revoke all on schema hp_safety from public, anon, authenticated;
-- Install in compatibility mode so existing installed clients keep working.
-- Updated clients always request explicit consent. Staff enable strict enforcement
-- separately after old/new-client rollout checks and owner approval.
create table hp_safety.rollout (
 singleton boolean primary key default true check(singleton),
 enforce_terms boolean not null default false,
 updated_at timestamptz not null default now(), reviewer text
);
insert into hp_safety.rollout(singleton) values(true);
alter table hp_safety.rollout enable row level security;
create table hp_safety.terms (
  subject text primary key, version text not null, accepted_at timestamptz not null default now()
);
create table hp_safety.blocks (
  group_id text not null references public.hp_groups(id) on delete cascade,
  actor text not null, target text not null, created_at timestamptz not null default now(),
  primary key(group_id,actor,target), check(actor<>target),
  foreign key(group_id,actor) references public.hp_members(group_id,id) on delete cascade,
  foreign key(group_id,target) references public.hp_members(group_id,id) on delete cascade
);
-- Anonymous blocks use a question handle; the sender is never disclosed to the blocker.
create table hp_safety.anonymous_blocks (
 group_id text not null references public.hp_groups(id) on delete cascade,
 actor text not null, question_id uuid not null, sender text not null,
 primary key(group_id,actor,question_id),
 foreign key(group_id,actor) references public.hp_members(group_id,id) on delete cascade,
 foreign key(group_id,sender) references public.hp_members(group_id,id) on delete cascade
);
create table hp_safety.reports (
  id uuid primary key, group_id text not null references public.hp_groups(id) on delete cascade,
  reporter text not null, kind text not null, target text not null, subject_member text,
  reason text not null check(reason in ('harassment','inappropriate','spam','privacy','other')),
  detail text not null check(char_length(detail)<=1000), evidence jsonb not null,
  status text not null default 'open' check(status in ('open','dismissed','removed')),
  created_at timestamptz not null default now(), reviewed_at timestamptz, reviewer text, resolution text
);
create index hp_safety_reports_queue on hp_safety.reports(status,created_at);
create index hp_safety_reports_rate on hp_safety.reports(group_id,reporter,created_at);
create table hp_safety.suspended (
  group_id text not null references public.hp_groups(id) on delete cascade,
  member_id text not null, primary key(group_id,member_id),
  foreign key(group_id,member_id) references public.hp_members(group_id,id) on delete cascade
);
alter table hp_safety.terms enable row level security;
alter table hp_safety.anonymous_blocks enable row level security;
alter table hp_safety.blocks enable row level security;
alter table hp_safety.reports enable row level security;
alter table hp_safety.suspended enable row level security;
revoke all on all tables in schema hp_safety from public,anon,authenticated,service_role;

create function hp_safety.subject(p_gid text,p_mtok text) returns text language plpgsql stable security definer set search_path=public as $$
declare m hp_members; uid uuid:=auth.uid();
begin
  if p_gid is not null then
    m:=hp_me(p_gid,p_mtok);
    if m.id is null or m.kid then raise exception 'forbidden'; end if;
    return 'member:'||p_gid||':'||m.id;
  end if;
  if uid is null or not exists(select 1 from auth.users where id=uid and not coalesce(is_anonymous,false)) then raise exception 'not_signed_in'; end if;
  return 'account:'||uid::text;
end $$;
create function public.hp_ugc_terms_status(p_gid text default null,p_mtok text default null) returns jsonb
language plpgsql stable security definer set search_path=public as $$
declare s text:=hp_safety.subject(p_gid,p_mtok);
begin
 return jsonb_build_object('version','2026-12-01','accepted',exists(select 1 from hp_safety.terms where subject=s and version='2026-12-01'));
end $$;
create function public.hp_accept_ugc_terms(p_version text,p_gid text default null,p_mtok text default null) returns void
language plpgsql security definer set search_path=public as $$
declare s text:=hp_safety.subject(p_gid,p_mtok);
begin
 if p_version is distinct from '2026-12-01' then raise exception 'terms_version_changed'; end if;
 insert into hp_safety.terms(subject,version) values(s,p_version)
 on conflict(subject) do update set version=excluded.version,accepted_at=now();
end $$;
create function hp_safety.require_terms(p_gid text,p_mtok text) returns void
language plpgsql stable security definer set search_path=public as $$
declare s text:=hp_safety.subject(p_gid,p_mtok); m hp_members;
begin
 if (select enforce_terms from hp_safety.rollout where singleton) and not exists(select 1 from hp_safety.terms where subject=s and version='2026-12-01') then raise exception 'terms_required'; end if;
 if p_gid is not null then
   m:=hp_me(p_gid,p_mtok);
   if exists(select 1 from hp_safety.suspended where group_id=p_gid and member_id=m.id) then raise exception 'content_restricted'; end if;
 end if;
end $$;
create function hp_safety.blocked(p_gid text,p_a text,p_b text) returns boolean
language sql stable security definer set search_path=public as $$
 select exists(select 1 from hp_safety.blocks b
 where b.group_id=p_gid and ((actor=coalesce((select parent_id from hp_members where group_id=p_gid and id=p_a),p_a) and target=coalesce((select parent_id from hp_members where group_id=p_gid and id=p_b),p_b))
 or (actor=coalesce((select parent_id from hp_members where group_id=p_gid and id=p_b),p_b) and target=coalesce((select parent_id from hp_members where group_id=p_gid and id=p_a),p_a))))
$$;

create function hp_safety.interaction_blocked(p_gid text,p_a text,p_b text) returns boolean
language sql stable security definer set search_path=public as $$
 select hp_safety.blocked(p_gid,p_a,p_b) or exists(select 1 from hp_safety.anonymous_blocks where group_id=p_gid and ((actor=p_a and sender=p_b) or (actor=p_b and sender=p_a)))
$$;
create function hp_safety.lock_group(p_gid text) returns void language sql security definer set search_path=public as $$
 select id from hp_groups where id=p_gid for update
$$;

-- Preserve existing ownership/CAS/size/rate-limit contracts in inaccessible originals.
do $$
declare n text; f record;
begin
 foreach n in array array['hp_state','hp_state_delta','hp_questions_page','hp_message','hp_ask','hp_answer','hp_save_profile','hp_save_profile_checked','hp_add_wish','hp_change_wish','hp_set_wish_demographics','hp_add_kid','hp_admin_update','hp_create_owned_group','hp_redraw_owned_group'] loop
  for f in select p.oid,pg_get_functiondef(p.oid) def from pg_proc p join pg_namespace ns on ns.oid=p.pronamespace where ns.nspname='public' and p.proname=n loop
   execute replace(f.def,'FUNCTION public.'||n||'(','FUNCTION hp_safety.'||n||'(');
  end loop;
 end loop;
end $$;

-- No additional author identity is exposed for anonymous questions.
create or replace function public.hp_questions_page(p_gid text,p_mtok text,p_atok text,p_target text,p_before timestamptz default null,p_before_id uuid default null) returns jsonb
language plpgsql stable security definer set search_path=public as $$
declare m hp_members; rows jsonb;
begin
 perform hp_safety.hp_questions_page(p_gid,p_mtok,p_atok,p_target,p_before,p_before_id);
 m:=hp_me(p_gid,p_mtok);
 if m.id is null and hp_is_admin(p_gid,p_atok) then
  select * into m from hp_members where group_id=p_gid and not kid and user_id=auth.uid() order by is_org desc limit 1;
  if m.id is null then select * into m from hp_members where group_id=p_gid and is_org; end if;
 end if;
 select coalesce(jsonb_agg(jsonb_build_object('id',q.id,'to',q.to_member,'body',q.body,'answer',q.answer,'at',q.created_at) order by q.created_at desc,q.id desc),'[]') into rows
 from (select * from hp_questions where group_id=p_gid and to_member=p_target
  and not hp_safety.interaction_blocked(p_gid,m.id,asked_by) and not hp_safety.blocked(p_gid,m.id,to_member)
  and (p_before is null or (created_at,id)<(p_before,p_before_id)) order by created_at desc,id desc limit 51) q;
 return jsonb_build_object('questions',case when jsonb_array_length(rows)>50 then rows-50 else rows end,'more',jsonb_array_length(rows)>50);
end $$;
create function hp_safety.filter_state(p_state jsonb,p_gid text,p_mtok text) returns jsonb
language plpgsql stable security definer set search_path=public as $$
declare me text:=p_state->'me'->>'id'; members jsonb; messages jsonb; questions jsonb;
begin
 if me is null and (p_state->>'is_admin')::boolean then
  select id into me from hp_members where group_id=p_gid and not kid and user_id=auth.uid() order by is_org desc limit 1;
  if me is null then select id into me from hp_members where group_id=p_gid and is_org; end if;
 end if;
 select coalesce(jsonb_agg(case when hp_safety.blocked(p_gid,me,x->>'id') then x||jsonb_build_object('profile',null,'wishes',0,'content_hidden',true,'blocked_by_me',exists(select 1 from hp_safety.blocks where group_id=p_gid and actor=me and target=x->>'id')) else x end),'[]') into members from jsonb_array_elements(p_state->'members') x;
 select coalesce(jsonb_agg(jsonb_build_object('id',q.id,'member_id',q.member_id,'name',q.name,'body',q.body,'at',q.created_at) order by q.created_at desc,q.id desc),'[]') into messages
 from (select * from hp_messages where group_id=p_gid and not hp_safety.blocked(p_gid,me,member_id) order by created_at desc,id desc limit 100) q;
 select coalesce(jsonb_agg(x),'[]') into questions from jsonb_array_elements(p_state->'questions') x where exists(select 1 from hp_questions q where q.group_id=p_gid and q.id::text=x->>'id' and not hp_safety.interaction_blocked(p_gid,me,q.asked_by) and not hp_safety.blocked(p_gid,me,q.to_member));
 return p_state||jsonb_build_object('members',members,'messages',messages,'questions',questions,
  'unanswered_count',(select count(*) from hp_questions where group_id=p_gid and to_member=me and answer is null and not hp_safety.interaction_blocked(p_gid,me,asked_by)),
  'safety',jsonb_build_object('available',true,'terms_version','2026-12-01','blocked_count',(select count(*) from hp_safety.blocks where group_id=p_gid and actor=me),'anonymous_blocks',(select coalesce(jsonb_agg(question_id),'[]') from hp_safety.anonymous_blocks where group_id=p_gid and actor=me)));
end $$;
create or replace function public.hp_state(p_gid text,p_mtok text,p_atok text) returns jsonb
language sql stable security definer set search_path=public as $$
 select hp_safety.filter_state(hp_safety.hp_state(p_gid,p_mtok,p_atok),p_gid,p_mtok)
$$;
create or replace function public.hp_state_delta(p_gid text,p_mtok text,p_atok text,p_profile text default null,p_version text default null) returns jsonb
language plpgsql stable security definer set search_path=public as $$
declare r jsonb:=hp_safety.hp_state_delta(p_gid,p_mtok,p_atok,p_profile,p_version);
begin
 if r ? 'state' then r:=jsonb_set(r,'{state}',hp_safety.filter_state(r->'state',p_gid,p_mtok)); end if;
 return r;
end $$;

create function public.hp_block_member(p_gid text,p_mtok text,p_target text,p_on boolean,p_question uuid default null) returns void
language plpgsql security definer set search_path=public as $$
declare m hp_members:=hp_me(p_gid,p_mtok); target_id text:=p_target;
begin
 if m.id is null or m.kid or p_on is null then raise exception 'forbidden'; end if;
 perform hp_safety.lock_group(p_gid);
 if p_question is not null then
   if not p_on then
     delete from hp_safety.anonymous_blocks where group_id=p_gid and actor=m.id and question_id=p_question;
   else
     select asked_by into target_id from hp_questions where group_id=p_gid and id=p_question and to_member=m.id;
     if target_id is null or target_id=m.id then raise exception 'forbidden'; end if;
     insert into hp_safety.anonymous_blocks(group_id,actor,question_id,sender) values(p_gid,m.id,p_question,target_id) on conflict do nothing;
   end if;
 else
   if target_id is null or target_id=m.id or not exists(select 1 from hp_members where group_id=p_gid and id=target_id and not kid) then raise exception 'forbidden'; end if;
   if p_on then insert into hp_safety.blocks(group_id,actor,target) values(p_gid,m.id,target_id) on conflict do nothing;
   else delete from hp_safety.blocks b where b.group_id=p_gid and b.actor=m.id and b.target=target_id; end if;
 end if;
 update hp_groups set state_version=state_version+1 where id=p_gid;
end $$;

-- When activated, terms cover every existing content-writing RPC, including older clients.
do $$
declare f record; names text; gate text;
begin
 for f in select p.oid,p.proname,pg_get_function_arguments(p.oid) args,pg_get_function_result(p.oid) result,p.proargnames from pg_proc p join pg_namespace n on n.oid=p.pronamespace
 where n.nspname='public' and p.proname=any(array['hp_message','hp_ask','hp_answer','hp_save_profile','hp_save_profile_checked','hp_add_wish','hp_change_wish','hp_set_wish_demographics','hp_add_kid','hp_admin_update','hp_create_owned_group','hp_redraw_owned_group']) loop
  names:=array_to_string(f.proargnames,',');
  if f.proname in ('hp_create_owned_group','hp_redraw_owned_group') then
   gate:='if p_owner is null or not exists(select 1 from auth.users where id=p_owner and not coalesce(is_anonymous,false) and (email_confirmed_at is not null or phone_confirmed_at is not null)) then raise exception ''not_signed_in''; end if; if (select enforce_terms from hp_safety.rollout where singleton) and not exists(select 1 from hp_safety.terms where subject=''account:''||p_owner::text and version=''2026-12-01'') then raise exception ''terms_required''; end if;';
  elsif f.proname='hp_admin_update' then
   gate:='if not hp_is_admin(p_gid,p_atok) then raise exception ''forbidden''; end if; perform hp_safety.require_terms(null,null);';
  else gate:='perform hp_safety.require_terms(p_gid,p_mtok);'; end if;
  if f.proname in ('hp_admin_update','hp_redraw_owned_group') then gate:=gate||' if exists(select 1 from hp_safety.suspended s join hp_members m on m.group_id=s.group_id and m.id=s.member_id where s.group_id=p_gid and m.is_org) then raise exception ''content_restricted''; end if;'; end if;
  if f.proname='hp_ask' then gate:=gate||' perform hp_safety.lock_group(p_gid); if hp_safety.interaction_blocked(p_gid,(hp_me(p_gid,p_mtok)).id,p_to) then raise exception ''interaction_unavailable''; end if;'; end if;
  if f.proname='hp_answer' then gate:=gate||' perform hp_safety.lock_group(p_gid); if exists(select 1 from hp_questions where group_id=p_gid and id=p_qid and hp_safety.interaction_blocked(p_gid,(hp_me(p_gid,p_mtok)).id,asked_by)) then raise exception ''interaction_unavailable''; end if;'; end if;
  if 'p_target'=any(f.proargnames) then gate:=gate||' if exists(select 1 from hp_safety.suspended where group_id=p_gid and member_id=p_target) then raise exception ''content_restricted''; end if;'; end if;
  execute format('create or replace function public.%I(%s) returns %s language plpgsql security definer set search_path=public as $wrapper$ begin %s %s hp_safety.%I(%s); %s end $wrapper$',f.proname,f.args,f.result,gate,case when f.result='void' then 'perform' else 'return' end,f.proname,names,case when f.result='void' then 'return;' else '' end);
 end loop;
end $$;

create function public.hp_report_content(p_gid text,p_mtok text,p_atok text,p_kind text,p_target text,p_member text,p_reason text,p_detail text,p_id uuid) returns uuid
language plpgsql security definer set search_path=public as $$
declare s jsonb; viewer text; owner text; evidence jsonb; q hp_questions; msg hp_messages;
begin
 s:=public.hp_state(p_gid,p_mtok,p_atok); viewer:=coalesce(s->'me'->>'id','organizer:'||auth.uid()::text);
 if viewer is null then raise exception 'forbidden'; end if;
 if p_target is null or p_kind is null or char_length(p_target)>200 or p_reason is null or p_reason not in ('harassment','inappropriate','spam','privacy','other') or p_detail is null or char_length(p_detail)>1000 or p_id is null then raise exception 'invalid_report'; end if;
 if exists(select 1 from hp_safety.reports where id=p_id and group_id=p_gid and reporter=viewer) then return p_id; end if;
 -- Serialize rate-limit checks for a reporting identity, without storing invitation tokens.
 perform 1 from hp_groups where id=p_gid for update;
 if (select count(*) from hp_safety.reports where group_id=p_gid and reporter=viewer and created_at>now()-interval '1 day')>=10 then raise exception 'slow_down'; end if;
 if p_kind in ('member','profile','address','wish') then
   select x into evidence from jsonb_array_elements(s->'members') x where x->>'id'=p_member;
   if evidence is null then raise exception 'forbidden'; end if;
   owner:=p_member;
   if p_kind='wish' then
     if not coalesce((evidence->>'visible')::boolean,false) then raise exception 'forbidden'; end if;
     select x into evidence from jsonb_array_elements(coalesce(evidence->'profile'->'items','[]')) x where x->>'id'=p_target;
   elsif p_kind in ('profile','address') then
     if not coalesce((evidence->>'visible')::boolean,false) then raise exception 'forbidden'; end if;
     if p_kind='address' then
       if not (evidence->'profile' ? 'address') then raise exception 'forbidden'; end if;
       evidence:=jsonb_build_object('address',evidence->'profile'->'address');
     else evidence:=jsonb_build_object('hobbies',evidence->'profile'->>'hobbies'); end if;
   else evidence:=jsonb_build_object('name',evidence->>'name'); end if;
 elsif p_kind='message' then
   select * into msg from hp_messages where group_id=p_gid and id::text=p_target;
   if msg.id is not null and exists(select 1 from jsonb_array_elements(s->'messages') x where x->>'id'=p_target) then owner:=msg.member_id; evidence:=jsonb_build_object('body',msg.body,'name',msg.name); end if;
 elsif p_kind in ('question','answer') then
   select * into q from hp_questions where group_id=p_gid and id::text=p_target;
   if q.id is not null then
     if not exists(select 1 from jsonb_array_elements(s->'members') x where x->>'id'=q.to_member and (x->>'visible')::boolean and not coalesce((x->>'content_hidden')::boolean,false)) or hp_safety.interaction_blocked(p_gid,s->'me'->>'id',q.asked_by) then raise exception 'forbidden'; end if;
     owner:=case when p_kind='question' then q.asked_by else q.to_member end;
     evidence:=jsonb_build_object('body',case when p_kind='question' then q.body else q.answer end);
     if evidence->>'body' is null then evidence:=null; end if;
   end if;
 elsif p_kind='group' then
   evidence:=jsonb_build_object('name',s->'group'->>'name','note',s->'group'->>'note','org_name',s->'group'->>'org_name','venue',s->'group'->'settings'->'venue');
 end if;
 if evidence is null then raise exception 'forbidden'; end if;
 insert into hp_safety.reports(id,group_id,reporter,kind,target,subject_member,reason,detail,evidence)
 values(p_id,p_gid,viewer,p_kind,p_target,owner,p_reason,p_detail,evidence);
 return p_id;
end $$;

create function public.hp_set_ugc_enforcement(p_enabled boolean,p_reviewer text) returns void
language plpgsql security definer set search_path=public as $$
begin
 if p_enabled is null or nullif(trim(p_reviewer),'') is null or char_length(p_reviewer)>100 then raise exception 'invalid_rollout'; end if;
 update hp_safety.rollout set enforce_terms=p_enabled,reviewer=p_reviewer,updated_at=now() where singleton;
end $$;

-- Staff operate this queue with server credentials, never organizer/member credentials.
create function public.hp_moderation_queue() returns jsonb language sql stable security definer set search_path=public as $$
 select coalesce(jsonb_agg(to_jsonb(r)),'[]') from (select * from hp_safety.reports where status='open' order by created_at,id limit 100) r
$$;
create function public.hp_moderation_review(p_id uuid,p_action text,p_reviewer text,p_note text) returns void
language plpgsql security definer set search_path=public as $$
declare r hp_safety.reports; affected integer:=0;
begin
 if p_action is null or p_note is null or p_action not in ('dismiss','remove') or nullif(trim(p_reviewer),'') is null or char_length(p_reviewer)>100 or char_length(p_note)>1000 then raise exception 'invalid_review'; end if;
 select * into r from hp_safety.reports where id=p_id and status='open' for update;
 if r.id is null then raise exception 'report_not_open'; end if;
 if p_action='remove' then
  if r.kind='message' then delete from hp_messages where group_id=r.group_id and id::text=r.target and body=r.evidence->>'body';
  elsif r.kind='question' then delete from hp_questions where group_id=r.group_id and id::text=r.target and body=r.evidence->>'body';
  elsif r.kind='answer' then update hp_questions set answer=null where group_id=r.group_id and id::text=r.target and answer=r.evidence->>'body';
  elsif r.kind='wish' then
    update hp_members set profile=jsonb_set(profile,'{items}',coalesce((select jsonb_agg(w) from jsonb_array_elements(profile->'items') w where w is distinct from r.evidence),'[]')) where group_id=r.group_id and id=r.subject_member and profile->'items' @> jsonb_build_array(r.evidence);
  elsif r.kind='profile' then update hp_members set profile=profile-'hobbies' where group_id=r.group_id and id=r.subject_member and profile->>'hobbies' is not distinct from r.evidence->>'hobbies';
  elsif r.kind='address' then update hp_members set profile=profile-'address' where group_id=r.group_id and id=r.subject_member and profile->'address' is not distinct from r.evidence->'address';
  elsif r.kind='member' then
    if not exists(select 1 from hp_members where group_id=r.group_id and id=r.subject_member and name=r.evidence->>'name') then raise exception 'content_changed'; end if;
    update hp_messages set name='Participant' where group_id=r.group_id and member_id=r.subject_member;
    update hp_groups set org_name='Organizer' where id=r.group_id and exists(select 1 from hp_members where group_id=r.group_id and id=r.subject_member and is_org);
    insert into hp_safety.suspended(group_id,member_id) values(r.group_id,r.subject_member) on conflict do nothing;
    update hp_members set name='Participant',profile='{}' where group_id=r.group_id and id=r.subject_member;
  elsif r.kind='group' then update hp_groups set name='Celebration',note=null,org_name='Organizer',settings=settings-'venue' where id=r.group_id and name=r.evidence->>'name' and note is not distinct from r.evidence->>'note' and org_name is not distinct from r.evidence->>'org_name' and settings->'venue' is not distinct from nullif(r.evidence->'venue','null'::jsonb);
  end if;
  get diagnostics affected = row_count;
  if affected=0 then raise exception 'content_changed'; end if;
 end if;
 update hp_safety.reports set status=case when p_action='remove' then 'removed' else 'dismissed' end,reviewed_at=now(),reviewer=p_reviewer,resolution=p_note where id=p_id;
end $$;

-- Remove consent records with their owning account/member. Reports remain only while
-- their celebration exists, or until staff remove them under the retention procedure.
create function hp_safety.remove_terms() returns trigger language plpgsql security definer set search_path=public as $$
begin
 if tg_table_schema='auth' then delete from hp_safety.terms where subject='account:'||old.id::text;
 else delete from hp_safety.terms where subject='member:'||old.group_id||':'||old.id; end if;
 return old;
end $$;
create trigger hp_safety_account_terms after delete on auth.users for each row execute function hp_safety.remove_terms();
create trigger hp_safety_member_terms after delete on public.hp_members for each row execute function hp_safety.remove_terms();

-- Default function execution is PUBLIC; explicitly deny every private entry point.
revoke all on all functions in schema hp_safety from public,anon,authenticated,service_role;
revoke all on function public.hp_ugc_terms_status(text,text),public.hp_accept_ugc_terms(text,text,text),public.hp_block_member(text,text,text,boolean,uuid),public.hp_report_content(text,text,text,text,text,text,text,text,uuid),public.hp_moderation_queue(),public.hp_moderation_review(uuid,text,text,text),public.hp_set_ugc_enforcement(boolean,text) from public,anon,authenticated,service_role;
grant execute on function public.hp_ugc_terms_status(text,text),public.hp_accept_ugc_terms(text,text,text),public.hp_block_member(text,text,text,boolean,uuid),public.hp_report_content(text,text,text,text,text,text,text,text,uuid) to anon,authenticated;
grant execute on function public.hp_moderation_queue(),public.hp_moderation_review(uuid,text,text,text),public.hp_set_ugc_enforcement(boolean,text) to service_role;
