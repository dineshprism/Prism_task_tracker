-- Many-to-many: tasks ↔ teams, tasks ↔ members

create table public.task_teams (
  task_id uuid not null references public.tasks(id) on delete cascade,
  team_id uuid not null references public.teams(id) on delete cascade,
  assigned_at timestamptz not null default now(),
  primary key (task_id, team_id)
);

create table public.task_assignees (
  task_id uuid not null references public.tasks(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  assigned_at timestamptz not null default now(),
  primary key (task_id, user_id)
);

grant select, insert, update, delete on public.task_teams to authenticated;
grant all on public.task_teams to service_role;
alter table public.task_teams enable row level security;
create policy "task teams readable" on public.task_teams for select to authenticated using (true);
create policy "task teams manageable" on public.task_teams for all to authenticated using (true) with check (true);

grant select, insert, update, delete on public.task_assignees to authenticated;
grant all on public.task_assignees to service_role;
alter table public.task_assignees enable row level security;
create policy "task assignees readable" on public.task_assignees for select to authenticated using (true);
create policy "task assignees manageable" on public.task_assignees for all to authenticated using (true) with check (true);

-- Backfill from legacy single columns
insert into public.task_teams (task_id, team_id)
select id, team_id from public.tasks where team_id is not null
on conflict do nothing;

insert into public.task_assignees (task_id, user_id)
select id, assignee_id from public.tasks where assignee_id is not null
on conflict do nothing;

alter publication supabase_realtime add table public.task_teams;
alter publication supabase_realtime add table public.task_assignees;
