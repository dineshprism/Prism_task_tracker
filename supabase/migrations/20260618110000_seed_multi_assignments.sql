-- Enrich demo data: cross-team memberships + multi-assign tasks
DO $$
DECLARE
  team_design uuid;
  team_eng uuid;
  team_growth uuid;
  task_id uuid;
BEGIN
  SELECT id INTO team_design FROM public.teams WHERE name = 'Design Guild' LIMIT 1;
  SELECT id INTO team_eng FROM public.teams WHERE name = 'Engineering' LIMIT 1;
  SELECT id INTO team_growth FROM public.teams WHERE name = 'Growth Lab' LIMIT 1;

  IF team_design IS NULL THEN
    RETURN;
  END IF;

  -- Users on multiple teams (cross-functional)
  INSERT INTO public.team_members (team_id, user_id)
  SELECT team_eng, id FROM auth.users WHERE email = 'priya@Prism.app'
  ON CONFLICT DO NOTHING;

  INSERT INTO public.team_members (team_id, user_id)
  SELECT team_design, id FROM auth.users WHERE email = 'rahul@Prism.app'
  ON CONFLICT DO NOTHING;

  INSERT INTO public.team_members (team_id, user_id)
  SELECT team_growth, id FROM auth.users WHERE email = 'intern.neha@Prism.app'
  ON CONFLICT DO NOTHING;

  -- Multi-team + multi-member: Realtime sync (Design + Engineering, Rahul + Priya + Neha)
  SELECT id INTO task_id FROM public.tasks WHERE title = 'Realtime sync for board' LIMIT 1;
  IF task_id IS NOT NULL THEN
    INSERT INTO public.task_teams (task_id, team_id) VALUES
      (task_id, team_eng),
      (task_id, team_design)
    ON CONFLICT DO NOTHING;

    INSERT INTO public.task_assignees (task_id, user_id)
    SELECT task_id, id FROM auth.users
    WHERE email IN ('rahul@Prism.app', 'priya@Prism.app', 'intern.neha@Prism.app')
    ON CONFLICT DO NOTHING;
  END IF;

  -- Multi-member: Launch announcement (Kabir + Ananya + Sara)
  SELECT id INTO task_id FROM public.tasks WHERE title = 'Launch announcement blog' LIMIT 1;
  IF task_id IS NOT NULL THEN
    INSERT INTO public.task_assignees (task_id, user_id)
    SELECT task_id, id FROM auth.users
    WHERE email IN ('intern.kabir@Prism.app', 'ananya@Prism.app', 'intern.sara@Prism.app')
    ON CONFLICT DO NOTHING;

    INSERT INTO public.task_teams (task_id, team_id) VALUES
      (task_id, team_growth),
      (task_id, team_design)
    ON CONFLICT DO NOTHING;
  END IF;

  -- Multi-team: CI pipeline (Engineering + Growth, unassigned members → Vikram + Arjun)
  SELECT id INTO task_id FROM public.tasks WHERE title = 'CI pipeline hardening' LIMIT 1;
  IF task_id IS NOT NULL THEN
    UPDATE public.tasks SET assignee_id = (SELECT id FROM auth.users WHERE email = 'vikram@Prism.app')
    WHERE id = task_id AND assignee_id IS NULL;

    INSERT INTO public.task_teams (task_id, team_id) VALUES
      (task_id, team_eng),
      (task_id, team_growth)
    ON CONFLICT DO NOTHING;

    INSERT INTO public.task_assignees (task_id, user_id)
    SELECT task_id, id FROM auth.users
    WHERE email IN ('vikram@Prism.app', 'intern.arjun@Prism.app')
    ON CONFLICT DO NOTHING;
  END IF;
END $$;
