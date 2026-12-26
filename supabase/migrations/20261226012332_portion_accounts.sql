-- Only the Auth registration function creates memberships.
create table public.portion_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9][a-z0-9_-]{2,23}$'),
  joined_at timestamptz not null default now()
);
create table public.portion_admins (
  user_id uuid primary key references public.portion_members(user_id) on delete cascade
);
create table public.portion_settings (
  id integer primary key check (id=1),
  signups_open boolean not null default true
);
insert into public.portion_settings(id) values (1);
create table public.portion_diaries (
  user_id uuid primary key references public.portion_members(user_id) on delete cascade,
  diary jsonb not null check (jsonb_typeof(diary)='object' AND diary ?& array['entries','goals'] AND jsonb_typeof(diary->'entries')='array' AND jsonb_typeof(diary->'goals')='object'),
  revision uuid not null default gen_random_uuid()
);
create table public.portion_signup_limits (
  bucket text primary key,
  hits integer not null,
  created_at timestamptz not null default now()
);
create index portion_member_date on public.portion_members(joined_at desc);
create index portion_limit_age on public.portion_signup_limits(created_at);
alter table public.portion_members enable row level security;
alter table public.portion_admins enable row level security;
alter table public.portion_settings enable row level security;
alter table public.portion_diaries enable row level security;
alter table public.portion_signup_limits enable row level security;
revoke all on public.portion_members, public.portion_admins, public.portion_diaries,
 public.portion_settings, public.portion_signup_limits from public, anon, authenticated;
grant select on public.portion_members, public.portion_admins, public.portion_settings to authenticated;
grant update(signups_open) on public.portion_settings to authenticated;
grant insert, select, update(diary,revision) on public.portion_diaries to authenticated;
grant select,insert,update,delete on public.portion_members,public.portion_signup_limits to service_role;
grant select on public.portion_settings to service_role;
create policy admins_self on public.portion_admins for select to authenticated
 using (user_id=(select auth.uid()));
create policy member_read on public.portion_members for select to authenticated
 using (user_id=(select auth.uid()) or (select exists(select 1 from public.portion_admins where user_id=(select auth.uid()))));
create policy settings_admin_read on public.portion_settings for select to authenticated
 using ((select exists(select 1 from public.portion_admins where user_id=(select auth.uid()))));
create policy settings_admin_write on public.portion_settings for update to authenticated
 using ((select exists(select 1 from public.portion_admins where user_id=(select auth.uid()))))
 with check ((select exists(select 1 from public.portion_admins where user_id=(select auth.uid()))));
create policy diary_read on public.portion_diaries for select to authenticated
 using (user_id=(select auth.uid()));
create policy diary_create on public.portion_diaries for insert to authenticated
 with check (user_id=(select auth.uid()));
create policy diary_update on public.portion_diaries for update to authenticated
 using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()));
create policy limits_service on public.portion_signup_limits for all to service_role
 using (true) with check (true);
create function public.portion_allow_signup(ip_bucket text) returns boolean language plpgsql
security invoker set search_path = '' as $$
declare attempts int;
begin
 delete from public.portion_signup_limits where created_at < now() - interval '2 hours';
 insert into public.portion_signup_limits(bucket,hits) values(ip_bucket,1)
  on conflict (bucket) do update set hits=public.portion_signup_limits.hits+1
  returning hits into attempts;
 return attempts<=10;
end;
$$;
revoke all on function public.portion_allow_signup(text) from public,anon,authenticated;
grant execute on function public.portion_allow_signup(text) to service_role;
