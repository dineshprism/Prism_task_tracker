import type { Profile, Task, Team } from "@/lib/types";
import type { TaskDoc, TeamDoc, UserDoc } from "@/server/db";
import { toIso } from "@/server/db";

export function userToProfile(u: UserDoc): Profile {
  return {
    id: u._id,
    full_name: u.full_name,
    email: u.email,
    avatar_url: u.avatar_url,
    title: u.title,
    bio: u.bio,
    skills: u.skills ?? [],
    phone: u.phone ?? null,
    github_url: u.github_url ?? null,
    linkedin_url: u.linkedin_url ?? null,
  };
}

export function teamToApp(t: TeamDoc): Team {
  return {
    id: t._id,
    name: t.name,
    description: t.description,
    color: t.color,
    created_by: t.created_by,
    created_at: toIso(t.created_at) ?? new Date().toISOString(),
  };
}

export function taskToApp(t: TaskDoc): Task {
  return {
    id: t._id,
    title: t.title,
    description: t.description,
    status: t.status,
    priority: t.priority,
    team_id: t.team_ids[0] ?? null,
    assignee_id: t.assignee_ids[0] ?? null,
    team_ids: t.team_ids,
    assignee_ids: t.assignee_ids,
    created_by: t.created_by,
    due_date: toIso(t.due_date),
    position: t.position,
    created_at: toIso(t.created_at) ?? new Date().toISOString(),
    updated_at: toIso(t.updated_at) ?? new Date().toISOString(),
  };
}
