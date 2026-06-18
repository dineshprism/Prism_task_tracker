import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { MongoClient, type Db, type Collection, ObjectId } from "mongodb";
import type { AppRole, TaskPriority, TaskStatus } from "@/lib/types";

export type UserDoc = {
  _id: string;
  email: string;
  password_hash: string;
  full_name: string;
  avatar_url: string | null;
  title: string | null;
  bio: string | null;
  skills: string[];
  phone: string | null;
  github_url: string | null;
  linkedin_url: string | null;
  roles: AppRole[];
  created_at: Date;
  updated_at: Date;
};

export type TeamDoc = {
  _id: string;
  name: string;
  description: string | null;
  color: string;
  created_by: string | null;
  member_ids: string[];
  created_at: Date;
};

export type TaskDoc = {
  _id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  team_ids: string[];
  assignee_ids: string[];
  created_by: string | null;
  due_date: Date | null;
  position: number;
  created_at: Date;
  updated_at: Date;
};

let client: MongoClient | null = null;
let db: Db | null = null;

function loadEnvFile(name: string) {
  const path = join(process.cwd(), name);
  if (!existsSync(path)) return;
  const raw = readFileSync(path, "utf8");
  for (const line of raw.split("\n")) {
    const m = line.match(/^([^#=]+)=(.*)$/);
    if (!m) continue;
    const key = m[1].trim();
    let val = m[2].trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = val;
  }
}

function mongoUri(): string {
  loadEnvFile(".env");
  loadEnvFile("atlas-credentials.env");
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set (.env or atlas-credentials.env)");
  if (uri.includes("/prism")) return uri.includes("?") ? uri : `${uri}?retryWrites=true&w=majority`;
  return uri.includes("?") ? uri : `${uri}/prism?retryWrites=true&w=majority`;
}

export async function getDb(): Promise<Db> {
  if (db) return db;
  const { formatDbError } = await import("@/server/db-errors");
  try {
    client = new MongoClient(mongoUri(), {
      serverSelectionTimeoutMS: 10_000,
      connectTimeoutMS: 10_000,
    });
    await client.connect();
    db = client.db("prism");
    await db.collection("users").createIndex({ email: 1 }, { unique: true });
    await db.collection("teams").createIndex({ created_at: -1 });
    await db.collection("tasks").createIndex({ position: 1 });
    return db;
  } catch (err) {
    client = null;
    db = null;
    throw new Error(formatDbError(err));
  }
}

export async function users(): Promise<Collection<UserDoc>> {
  return (await getDb()).collection<UserDoc>("users");
}

export async function teams(): Promise<Collection<TeamDoc>> {
  return (await getDb()).collection<TeamDoc>("teams");
}

export async function tasks(): Promise<Collection<TaskDoc>> {
  return (await getDb()).collection<TaskDoc>("tasks");
}

export function newId(): string {
  return new ObjectId().toHexString();
}

export function toIso(d: Date | null | undefined): string | null {
  return d ? d.toISOString() : null;
}
