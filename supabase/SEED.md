# Prism demo seed data
#
# Applied via migration: supabase/migrations/20260618055022_*.sql
# Multi-assign extras: supabase/migrations/20260618110000_seed_multi_assignments.sql
#
# All demo accounts use password: Password123!
#
# | Email                  | Role   | Name           |
# |------------------------|--------|----------------|
# | admin@Prism.app        | admin  | Aarav Kapoor   |
# | priya@Prism.app        | prism  | Priya Iyer     |
# | rahul@Prism.app        | prism  | Rahul Mehta    |
# | ananya@Prism.app       | prism  | Ananya Rao     |
# | vikram@Prism.app       | prism  | Vikram Singh   |
# | intern.neha@Prism.app  | intern | Neha Joshi     |
# | intern.arjun@Prism.app | intern | Arjun Verma    |
# | intern.sara@Prism.app  | intern | Sara Khan      |
# | intern.kabir@Prism.app | intern | Kabir Nair     |
#
# Teams: Design Guild, Engineering, Growth Lab
# Tasks: 14 kanban items across all statuses
#
# Apply to Supabase:
#   supabase db push
# Or run each migration SQL in the Supabase SQL editor (in filename order).

## Required for team/member assignment on tasks

If creating a task fails with "Failed to assign teams/members", run this migration in the SQL editor:

`supabase/migrations/20260618100000_task_multi_assignments.sql`

Dashboard: https://supabase.com/dashboard/project/txixzpssnpmoilgerayv/sql/new
