create table public.progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  points integer not null default 0 check (points >= 0),
  xp integer not null default 0 check (xp >= 0),
  owned text[] not null default array['jersey'],
  equipped jsonb not null default '{}'::jsonb
);
create table public.tasks (
  user_id uuid not null references auth.users(id) on delete cascade,
  id uuid not null,
  title text not null,
  notes text,
  subject text not null,
  status text not null check (status in ('todo', 'doing', 'done')),
  rewarded boolean not null default false,
  due_date date,
  primary key (user_id, id)
);
create table public.completed_sessions (
  user_id uuid not null references auth.users(id) on delete cascade,
  id uuid not null,
  primary key (user_id, id)
);
alter table public.progress enable row level security;
alter table public.tasks enable row level security;
alter table public.completed_sessions enable row level security;
create policy read_own_progress on public.progress for select to authenticated using (user_id = (select auth.uid()));
create policy read_own_tasks on public.tasks for select to authenticated using (user_id = (select auth.uid()));
revoke all on public.progress, public.tasks, public.completed_sessions from anon, authenticated;
grant select on public.progress, public.tasks to authenticated;

create function public.ensure_progress() returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  insert into public.progress(user_id) values (auth.uid()) on conflict do nothing;
end $$;
create function public.save_task(p_user uuid, p_id uuid, p_title text, p_notes text, p_subject text, p_status text, p_due_date date, p_create boolean) returns void language plpgsql security definer set search_path = '' as $$
declare old_status text; was_rewarded boolean;
begin
  if p_user is null or auth.uid() is null or auth.uid() <> p_user then raise exception 'Account changed'; end if;
  perform public.ensure_progress();
  if p_title is null or p_status is null or p_create is null or length(trim(p_title)) = 0 or length(p_title) > 120 or p_status not in ('todo','doing','done') then raise exception 'Invalid task'; end if;
  perform 1 from public.progress where user_id = auth.uid() for update;
  select status, rewarded into old_status, was_rewarded from public.tasks where user_id = auth.uid() and id = p_id;
  if p_create and old_status is not null then raise exception 'Task already exists'; end if;
  if not p_create and old_status is null then raise exception 'Task no longer exists'; end if;
  insert into public.tasks(user_id,id,title,notes,subject,status,rewarded,due_date)
    values(auth.uid(),p_id,trim(p_title),p_notes,p_subject,p_status,p_status='done',p_due_date)
    on conflict (user_id,id) do update set title=excluded.title,notes=excluded.notes,subject=excluded.subject,due_date=excluded.due_date;
  if old_status is null and p_status = 'done' then update public.progress set xp=xp+1 where user_id=auth.uid(); end if;
end $$;
create function public.move_task(p_user uuid, p_id uuid, p_status text) returns void language plpgsql security definer set search_path = '' as $$
declare was_rewarded boolean;
begin
  if p_user is null or auth.uid() is null or auth.uid() <> p_user then raise exception 'Account changed'; end if;
  perform public.ensure_progress();
  if p_status is null or p_status not in ('todo','doing','done') then raise exception 'Invalid status'; end if;
  perform 1 from public.progress where user_id=auth.uid() for update;
  select rewarded into was_rewarded from public.tasks where user_id=auth.uid() and id=p_id for update;
  if not found then raise exception 'Task not found'; end if;
  update public.tasks set status=p_status,rewarded=rewarded or p_status='done' where user_id=auth.uid() and id=p_id;
  if p_status='done' and not was_rewarded then update public.progress set xp=xp+1 where user_id=auth.uid(); end if;
end $$;
create function public.delete_task(p_user uuid, p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_user is null or auth.uid() is null or auth.uid() <> p_user then raise exception 'Account changed'; end if;
  perform public.ensure_progress();
  perform 1 from public.progress where user_id=auth.uid() for update;
  delete from public.tasks where user_id=auth.uid() and id=p_id;
end $$;
create function public.complete_session(p_user uuid, p_id uuid, p_minutes integer) returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_user is null or auth.uid() is null or auth.uid() <> p_user then raise exception 'Account changed'; end if;
  perform public.ensure_progress();
  if p_minutes is null or p_minutes < 1 then raise exception 'Invalid duration'; end if;
  insert into public.completed_sessions(user_id,id) values(auth.uid(),p_id) on conflict do nothing;
  if found then update public.progress set points=points+p_minutes where user_id=auth.uid(); end if;
end $$;
create function public.purchase_item(p_user uuid, p_item text) returns void language plpgsql security definer set search_path = '' as $$
declare balance integer; total_xp integer; items text[]; price integer; required_xp integer;
begin
  if p_user is null or auth.uid() is null or auth.uid() <> p_user then raise exception 'Account changed'; end if;
  perform public.ensure_progress();
  select points,xp,owned into balance,total_xp,items from public.progress where user_id=auth.uid() for update;
  case p_item when 'bow-tie' then price:=30; required_xp:=0; when 'bucket-hat' then price:=60; required_xp:=5; else raise exception 'Unknown item'; end case;
  if p_item=any(items) or balance<price or total_xp<required_xp then raise exception 'Item cannot be purchased'; end if;
  update public.progress set points=points-price, owned=array_append(owned,p_item) where user_id=auth.uid();
end $$;
create function public.equip_item(p_user uuid, p_slot text, p_item text) returns void language plpgsql security definer set search_path = '' as $$
declare items text[];
begin
  if p_user is null or auth.uid() is null or auth.uid() <> p_user then raise exception 'Account changed'; end if;
  perform public.ensure_progress();
  select owned into items from public.progress where user_id=auth.uid() for update;
  if p_slot is null or p_slot not in ('outfit','neck','head') then raise exception 'Invalid slot'; end if;
  if p_item is not null and (not (p_item=any(items)) or not ((p_slot='outfit' and p_item='jersey') or (p_slot='neck' and p_item='bow-tie') or (p_slot='head' and p_item='bucket-hat'))) then raise exception 'Invalid equipment'; end if;
  update public.progress set equipped=case when p_item is null then equipped - p_slot else jsonb_set(equipped, array[p_slot], to_jsonb(p_item), true) end where user_id=auth.uid();
end $$;
revoke execute on function public.ensure_progress(), public.save_task(uuid,uuid,text,text,text,text,date,boolean), public.move_task(uuid,uuid,text), public.delete_task(uuid,uuid), public.complete_session(uuid,uuid,integer), public.purchase_item(uuid,text), public.equip_item(uuid,text,text) from public, anon;
grant execute on function public.ensure_progress(), public.save_task(uuid,uuid,text,text,text,text,date,boolean), public.move_task(uuid,uuid,text), public.delete_task(uuid,uuid), public.complete_session(uuid,uuid,integer), public.purchase_item(uuid,text), public.equip_item(uuid,text,text) to authenticated;
