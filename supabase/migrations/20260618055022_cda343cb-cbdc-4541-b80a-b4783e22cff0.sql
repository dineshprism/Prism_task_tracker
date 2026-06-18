
-- Ensure handle_new_user trigger is attached (was created but never bound)
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

DO $$
DECLARE
  uid uuid;
  team_design uuid;
  team_eng uuid;
  team_growth uuid;
  rec jsonb;
  users_data jsonb := '[
    {"email":"admin@Prism.app","name":"Aarav Kapoor","role":"admin","title":"Founder & CEO","skills":["Leadership","Strategy","Product"]},
    {"email":"priya@Prism.app","name":"Priya Iyer","role":"prism","title":"Design Lead","skills":["Figma","Branding","UX Research"]},
    {"email":"rahul@Prism.app","name":"Rahul Mehta","role":"prism","title":"Senior Engineer","skills":["React","TypeScript","Postgres"]},
    {"email":"ananya@Prism.app","name":"Ananya Rao","role":"prism","title":"Product Manager","skills":["Roadmapping","Analytics","User Interviews"]},
    {"email":"vikram@Prism.app","name":"Vikram Singh","role":"prism","title":"DevOps Engineer","skills":["AWS","CI/CD","Kubernetes"]},
    {"email":"intern.neha@Prism.app","name":"Neha Joshi","role":"intern","title":"Frontend Intern","skills":["React","Tailwind","HTML"]},
    {"email":"intern.arjun@Prism.app","name":"Arjun Verma","role":"intern","title":"Backend Intern","skills":["Node.js","SQL","REST APIs"]},
    {"email":"intern.sara@Prism.app","name":"Sara Khan","role":"intern","title":"Design Intern","skills":["Figma","Illustration","Prototyping"]},
    {"email":"intern.kabir@Prism.app","name":"Kabir Nair","role":"intern","title":"Marketing Intern","skills":["Copywriting","SEO","Social Media"]}
  ]'::jsonb;
BEGIN
  FOR rec IN SELECT * FROM jsonb_array_elements(users_data)
  LOOP
    -- skip if user already exists
    SELECT id INTO uid FROM auth.users WHERE email = rec->>'email';
    IF uid IS NOT NULL THEN CONTINUE; END IF;

    uid := gen_random_uuid();
    INSERT INTO auth.users (
      id, instance_id, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      aud, role
    ) VALUES (
      uid, '00000000-0000-0000-0000-000000000000', rec->>'email',
      crypt('Password123!', gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object('full_name', rec->>'name'),
      now(), now(), 'authenticated', 'authenticated'
    );

    -- identity row required for email/password login on newer Supabase
    INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
    VALUES (
      gen_random_uuid(), uid,
      jsonb_build_object('sub', uid::text, 'email', rec->>'email', 'email_verified', true),
      'email', rec->>'email', now(), now(), now()
    );

    -- trigger inserted profile + intern role; refine
    UPDATE public.profiles
      SET full_name = rec->>'name',
          title = rec->>'title',
          bio = 'Member of the Prism team — ' || (rec->>'title'),
          skills = ARRAY(SELECT jsonb_array_elements_text(rec->'skills'))
      WHERE id = uid;
    DELETE FROM public.user_roles WHERE user_id = uid;
    INSERT INTO public.user_roles(user_id, role) VALUES (uid, (rec->>'role')::app_role);
  END LOOP;

  -- Teams
  IF NOT EXISTS (SELECT 1 FROM public.teams WHERE name = 'Design Guild') THEN
    SELECT id INTO uid FROM auth.users WHERE email = 'admin@Prism.app';
    INSERT INTO public.teams (name, description, color, created_by)
      VALUES ('Design Guild', 'Brand, product design and visual identity.', '#6366f1', uid)
      RETURNING id INTO team_design;
    INSERT INTO public.teams (name, description, color, created_by)
      VALUES ('Engineering', 'Platform, infra and product engineering.', '#0ea5e9', uid)
      RETURNING id INTO team_eng;
    INSERT INTO public.teams (name, description, color, created_by)
      VALUES ('Growth Lab', 'Marketing, content and growth experiments.', '#10b981', uid)
      RETURNING id INTO team_growth;

    -- members
    INSERT INTO public.team_members(team_id, user_id)
    SELECT team_design, id FROM auth.users WHERE email IN ('priya@Prism.app','intern.sara@Prism.app','admin@Prism.app');
    INSERT INTO public.team_members(team_id, user_id)
    SELECT team_eng, id FROM auth.users WHERE email IN ('rahul@Prism.app','vikram@Prism.app','intern.neha@Prism.app','intern.arjun@Prism.app','admin@Prism.app');
    INSERT INTO public.team_members(team_id, user_id)
    SELECT team_growth, id FROM auth.users WHERE email IN ('ananya@Prism.app','intern.kabir@Prism.app','admin@Prism.app');

    -- Tasks
    INSERT INTO public.tasks (title, description, status, priority, team_id, assignee_id, created_by, due_date, position)
    SELECT t.title, t.description, t.status::task_status, t.priority::task_priority, t.team_id, t.assignee_id, t.created_by, t.due_date, t.position
    FROM (VALUES
      ('Redesign onboarding flow','Three-step welcome with progress indicator.','unassigned','high', team_design, (SELECT id FROM auth.users WHERE email='priya@Prism.app'), (SELECT id FROM auth.users WHERE email='admin@Prism.app'), now()+interval '5 days', 0),
      ('Dark mode polish pass','Audit all surfaces for contrast.','in_progress','medium', team_design, (SELECT id FROM auth.users WHERE email='intern.sara@Prism.app'), (SELECT id FROM auth.users WHERE email='priya@Prism.app'), now()+interval '3 days', 0),
      ('Marketing site hero illustration','SVG hero with subtle animation.','in_review','medium', team_design, (SELECT id FROM auth.users WHERE email='priya@Prism.app'), (SELECT id FROM auth.users WHERE email='admin@Prism.app'), now()+interval '1 day', 0),
      ('Icon library v2','Replace stroke icons with duotone set.','completed','low', team_design, (SELECT id FROM auth.users WHERE email='intern.sara@Prism.app'), (SELECT id FROM auth.users WHERE email='priya@Prism.app'), now()-interval '2 days', 0),

      ('Realtime sync for board','Wire pg_realtime channel for tasks.','in_progress','urgent', team_eng, (SELECT id FROM auth.users WHERE email='rahul@Prism.app'), (SELECT id FROM auth.users WHERE email='admin@Prism.app'), now()+interval '2 days', 1),
      ('CI pipeline hardening','Cache deps and parallelize jobs.','unassigned','medium', team_eng, NULL, (SELECT id FROM auth.users WHERE email='vikram@Prism.app'), now()+interval '7 days', 1),
      ('Profile API endpoints','/api/profile read+write with RLS.','in_review','high', team_eng, (SELECT id FROM auth.users WHERE email='intern.arjun@Prism.app'), (SELECT id FROM auth.users WHERE email='rahul@Prism.app'), now()+interval '4 days', 1),
      ('Component library docs','Storybook + MDX setup.','in_progress','low', team_eng, (SELECT id FROM auth.users WHERE email='intern.neha@Prism.app'), (SELECT id FROM auth.users WHERE email='rahul@Prism.app'), now()+interval '6 days', 2),
      ('Migrate to edge runtime','Move SSR handlers to workerd.','completed','high', team_eng, (SELECT id FROM auth.users WHERE email='vikram@Prism.app'), (SELECT id FROM auth.users WHERE email='admin@Prism.app'), now()-interval '5 days', 1),

      ('Launch announcement blog','1200-word post + social cards.','unassigned','high', team_growth, (SELECT id FROM auth.users WHERE email='intern.kabir@Prism.app'), (SELECT id FROM auth.users WHERE email='ananya@Prism.app'), now()+interval '3 days', 2),
      ('SEO audit Q3','Lighthouse + keyword coverage.','in_progress','medium', team_growth, (SELECT id FROM auth.users WHERE email='intern.kabir@Prism.app'), (SELECT id FROM auth.users WHERE email='ananya@Prism.app'), now()+interval '8 days', 3),
      ('Customer interviews','Schedule 5 design partners.','in_review','medium', team_growth, (SELECT id FROM auth.users WHERE email='ananya@Prism.app'), (SELECT id FROM auth.users WHERE email='admin@Prism.app'), now()+interval '4 days', 2),
      ('Pricing page experiment','A/B test 2 layouts.','completed','low', team_growth, (SELECT id FROM auth.users WHERE email='ananya@Prism.app'), (SELECT id FROM auth.users WHERE email='admin@Prism.app'), now()-interval '1 day', 2)
    ) AS t(title, description, status, priority, team_id, assignee_id, created_by, due_date, position);
  END IF;
END $$;
