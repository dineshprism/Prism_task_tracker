
-- enums
create type public.app_role as enum ('admin', 'prism', 'intern');
create type public.task_status as enum ('unassigned', 'in_progress', 'in_review', 'completed');
create type public.task_priority as enum ('low', 'medium', 'high', 'urgent');

-- profiles
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  avatar_url text,
  title text,
  bio text,
  skills text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "profiles readable by authenticated" on public.profiles for select to authenticated using (true);
create policy "users update own profile" on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);
create policy "users insert own profile" on public.profiles for insert to authenticated with check (auth.uid() = id);

-- user_roles
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create policy "roles readable by authenticated" on public.user_roles for select to authenticated using (true);
create policy "only admins change roles" on public.user_roles for all to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

-- teams
create table public.teams (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  color text not null default '#7c3aed',
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.teams to authenticated;
grant all on public.teams to service_role;
alter table public.teams enable row level security;
create policy "teams readable by authenticated" on public.teams for select to authenticated using (true);
create policy "any authenticated can create teams" on public.teams for insert to authenticated with check (auth.uid() = created_by);
create policy "creator or admin can update teams" on public.teams for update to authenticated
  using (auth.uid() = created_by or public.has_role(auth.uid(), 'admin'));
create policy "creator or admin can delete teams" on public.teams for delete to authenticated
  using (auth.uid() = created_by or public.has_role(auth.uid(), 'admin'));

-- team_members
create table public.team_members (
  team_id uuid not null references public.teams(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  added_at timestamptz not null default now(),
  primary key (team_id, user_id)
);
grant select, insert, update, delete on public.team_members to authenticated;
grant all on public.team_members to service_role;
alter table public.team_members enable row level security;
create policy "team members readable" on public.team_members for select to authenticated using (true);
create policy "any authenticated manage team members" on public.team_members for all to authenticated using (true) with check (true);

-- tasks
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  status task_status not null default 'unassigned',
  priority task_priority not null default 'medium',
  team_id uuid references public.teams(id) on delete set null,
  assignee_id uuid references auth.users(id) on delete set null,
  created_by uuid references auth.users(id) on delete set null,
  due_date timestamptz,
  position int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.tasks to authenticated;
grant all on public.tasks to service_role;
alter table public.tasks enable row level security;
create policy "tasks readable by authenticated" on public.tasks for select to authenticated using (true);
create policy "any authenticated create tasks" on public.tasks for insert to authenticated with check (auth.uid() = created_by);
create policy "any authenticated update tasks" on public.tasks for update to authenticated using (true) with check (true);
create policy "creator or admin delete tasks" on public.tasks for delete to authenticated
  using (auth.uid() = created_by or public.has_role(auth.uid(), 'admin'));

-- updated_at trigger
create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;
create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();
create trigger tasks_touch before update on public.tasks for each row execute function public.touch_updated_at();

-- auto-create profile + default intern role on signup
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data->>'avatar_url'
  );
  insert into public.user_roles (user_id, role) values (new.id, 'intern');
  return new;
end; $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- realtime
alter publication supabase_realtime add table public.tasks;
alter publication supabase_realtime add table public.teams;
alter publication supabase_realtime add table public.team_members;
