import { createServerFn } from "@tanstack/react-start";
import bcrypt from "bcryptjs";
import { signToken } from "@/server/auth-utils";
import { normalizeEmail } from "@/server/normalize-email";
import { optionalAuth, requireAuth } from "@/server/middleware/auth";
import { newId, tasks, teams, users } from "@/server/db";
import { taskToApp, teamToApp, userToProfile } from "@/server/serializers";
import type { AppRole, TaskPriority, TaskStatus } from "@/lib/types";

export type AuthUser = { id: string; email: string };

export const healthFn = createServerFn({ method: "GET" }).handler(async () => {
  try {
    const count = await (await users()).countDocuments();
    return { ok: true as const, users: count };
  } catch (err) {
    const { formatDbError } = await import("@/server/db-errors");
    return { ok: false as const, error: formatDbError(err) };
  }
});

export const signUpFn = createServerFn({ method: "POST" })
  .validator((d: { email: string; password: string; fullName: string }) => d)
  .handler(async ({ data }) => {
    const email = normalizeEmail(data.email);
    const col = await users();
    const exists = await col.findOne({ email });
    if (exists) throw new Error("Email already registered");

    const now = new Date();
    const id = newId();
    await col.insertOne({
      _id: id,
      email,
      password_hash: await bcrypt.hash(data.password, 10),
      full_name: data.fullName.trim() || email.split("@")[0],
      avatar_url: null,
      title: null,
      bio: null,
      skills: [],
      phone: null,
      github_url: null,
      linkedin_url: null,
      roles: ["intern"],
      created_at: now,
      updated_at: now,
    });

    const token = signToken({ sub: id, email });
    return { token, user: { id, email } as AuthUser, roles: ["intern"] as AppRole[] };
  });

export const signInFn = createServerFn({ method: "POST" })
  .validator((d: { email: string; password: string }) => d)
  .handler(async ({ data }) => {
    try {
      const email = normalizeEmail(data.email);
      const col = await users();
      let u = await col.findOne({ email });
      if (!u) {
        const escaped = email.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        u = await col.findOne({ email: { $regex: new RegExp(`^${escaped}$`, "i") } });
      }
      if (!u || !(await bcrypt.compare(data.password, u.password_hash))) {
        throw new Error("Invalid email or password");
      }
      const token = signToken({ sub: u._id, email: u.email });
      return { token, user: { id: u._id, email: u.email } as AuthUser, roles: u.roles };
    } catch (err) {
      if (err instanceof Error && err.message === "Invalid email or password") throw err;
      const { formatDbError } = await import("@/server/db-errors");
      throw new Error(formatDbError(err));
    }
  });

export const getSessionFn = createServerFn({ method: "GET" })
  .middleware([optionalAuth])
  .handler(async ({ context }) => {
    if (!context.userId) return null;
    const u = await (await users()).findOne({ _id: context.userId });
    if (!u) return null;
    return {
      user: { id: u._id, email: u.email } as AuthUser,
      roles: u.roles,
      profile: userToProfile(u),
    };
  });

export const getBoardDataFn = createServerFn({ method: "GET" })
  .middleware([requireAuth])
  .handler(async () => {
    const [taskRows, userRows, teamRows] = await Promise.all([
      (await tasks()).find({}).sort({ position: 1 }).toArray(),
      (await users()).find({}).toArray(),
      (await teams()).find({}).sort({ created_at: -1 }).toArray(),
    ]);

    const rolesByUser: Record<string, AppRole[]> = {};
    for (const u of userRows) rolesByUser[u._id] = u.roles;

    return {
      tasks: taskRows.map(taskToApp),
      profiles: userRows.map(userToProfile),
      teams: teamRows.map(teamToApp),
      rolesByUser,
    };
  });

export const createTaskFn = createServerFn({ method: "POST" })
  .middleware([requireAuth])
  .validator(
    (d: {
      title: string;
      description?: string | null;
      status: TaskStatus;
      priority: TaskPriority;
      teamIds: string[];
      assigneeIds: string[];
      dueDate?: string | null;
    }) => d,
  )
  .handler(async ({ data, context }) => {
    const now = new Date();
    const doc = {
      _id: newId(),
      title: data.title.trim(),
      description: data.description?.trim() || null,
      status: data.status,
      priority: data.priority,
      team_ids: data.teamIds,
      assignee_ids: data.assigneeIds,
      created_by: context.userId,
      due_date: data.dueDate ? new Date(data.dueDate) : null,
      position: 0,
      created_at: now,
      updated_at: now,
    };
    await (await tasks()).insertOne(doc);
    return taskToApp(doc);
  });

export const updateTaskFn = createServerFn({ method: "POST" })
  .middleware([requireAuth])
  .validator(
    (d: {
      id: string;
      title: string;
      description?: string | null;
      status: TaskStatus;
      priority: TaskPriority;
      teamIds: string[];
      assigneeIds: string[];
      dueDate?: string | null;
    }) => d,
  )
  .handler(async ({ data }) => {
    const col = await tasks();
    const updated = await col.findOneAndUpdate(
      { _id: data.id },
      {
        $set: {
          title: data.title.trim(),
          description: data.description?.trim() || null,
          status: data.status,
          priority: data.priority,
          team_ids: data.teamIds,
          assignee_ids: data.assigneeIds,
          due_date: data.dueDate ? new Date(data.dueDate) : null,
          updated_at: new Date(),
        },
      },
      { returnDocument: "after" },
    );
    if (!updated) throw new Error("Task not found");
    return taskToApp(updated);
  });

export const updateTaskStatusFn = createServerFn({ method: "POST" })
  .middleware([requireAuth])
  .validator((d: { id: string; status: TaskStatus }) => d)
  .handler(async ({ data }) => {
    const col = await tasks();
    const updated = await col.findOneAndUpdate(
      { _id: data.id },
      { $set: { status: data.status, updated_at: new Date() } },
      { returnDocument: "after" },
    );
    if (!updated) throw new Error("Task not found");
    return taskToApp(updated);
  });

export const getTeamsPageFn = createServerFn({ method: "GET" })
  .middleware([requireAuth])
  .handler(async () => {
    const [teamRows, userRows, taskRows] = await Promise.all([
      (await teams()).find({}).sort({ created_at: -1 }).toArray(),
      (await users()).find({}).toArray(),
      (await tasks()).find({}).toArray(),
    ]);
    return {
      teams: teamRows.map(teamToApp),
      profiles: userRows.map(userToProfile),
      tasks: taskRows.map(taskToApp),
      members: teamRows.flatMap((t) => t.member_ids.map((user_id) => ({ team_id: t._id, user_id }))),
    };
  });

export const createTeamFn = createServerFn({ method: "POST" })
  .middleware([requireAuth])
  .validator((d: { name: string; description?: string | null; color: string }) => d)
  .handler(async ({ data, context }) => {
    const doc = {
      _id: newId(),
      name: data.name.trim(),
      description: data.description?.trim() || null,
      color: data.color,
      created_by: context.userId,
      member_ids: [context.userId],
      created_at: new Date(),
    };
    await (await teams()).insertOne(doc);
    return teamToApp(doc);
  });

export const addTeamMemberFn = createServerFn({ method: "POST" })
  .middleware([requireAuth])
  .validator((d: { teamId: string; userId: string }) => d)
  .handler(async ({ data }) => {
    const col = await teams();
    const updated = await col.findOneAndUpdate(
      { _id: data.teamId },
      { $addToSet: { member_ids: data.userId } },
      { returnDocument: "after" },
    );
    if (!updated) throw new Error("Team not found");
    return teamToApp(updated);
  });

export const getProfilePageFn = createServerFn({ method: "POST" })
  .middleware([requireAuth])
  .validator((d: { userId: string }) => d)
  .handler(async ({ data }) => {
    const u = await (await users()).findOne({ _id: data.userId });
    if (!u) throw new Error("User not found");

    const [taskRows, teamRows] = await Promise.all([
      (await tasks()).find({ assignee_ids: data.userId }).toArray(),
      (await teams()).find({ member_ids: data.userId }).toArray(),
    ]);

    return {
      profile: userToProfile(u),
      roles: u.roles,
      tasks: taskRows.map(taskToApp),
      teams: teamRows.map(teamToApp),
    };
  });

export const updateProfileFn = createServerFn({ method: "POST" })
  .middleware([requireAuth])
  .validator(
    (d: {
      fullName: string;
      title?: string | null;
      bio?: string | null;
      avatarUrl?: string | null;
      skills: string[];
      phone?: string | null;
      githubUrl?: string | null;
      linkedinUrl?: string | null;
    }) => d,
  )
  .handler(async ({ data, context }) => {
    const updated = await (await users()).findOneAndUpdate(
      { _id: context.userId },
      {
        $set: {
          full_name: data.fullName.trim(),
          title: data.title?.trim() || null,
          bio: data.bio?.trim() || null,
          avatar_url: data.avatarUrl?.trim() || null,
          skills: data.skills,
          phone: data.phone?.trim() || null,
          github_url: data.githubUrl?.trim() || null,
          linkedin_url: data.linkedinUrl?.trim() || null,
          updated_at: new Date(),
        },
      },
      { returnDocument: "after" },
    );
    if (!updated) throw new Error("Profile not found");
    return userToProfile(updated);
  });

export const getNavbarProfileFn = createServerFn({ method: "GET" })
  .middleware([requireAuth])
  .handler(async ({ context }) => {
    const u = await (await users()).findOne({ _id: context.userId });
    if (!u) return null;
    return { full_name: u.full_name, avatar_url: u.avatar_url };
  });
