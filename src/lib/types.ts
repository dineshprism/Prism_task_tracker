export type TaskStatus = "unassigned" | "in_progress" | "in_review" | "completed";
export type TaskPriority = "low" | "medium" | "high" | "urgent";
export type AppRole = "admin" | "prism" | "intern";

export const ROLE_LABELS: Record<AppRole, string> = {
  admin: "Admin",
  prism: "Prism Team",
  intern: "Intern",
};

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  avatar_url: string | null;
  title: string | null;
  bio: string | null;
  skills: string[];
  phone: string | null;
  github_url: string | null;
  linkedin_url: string | null;
}

export interface Team {
  id: string;
  name: string;
  description: string | null;
  color: string;
  created_by: string | null;
  created_at: string;
}

export interface Task {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  /** @deprecated use team_ids */
  team_id: string | null;
  /** @deprecated use assignee_ids */
  assignee_id: string | null;
  team_ids: string[];
  assignee_ids: string[];
  created_by: string | null;
  due_date: string | null;
  position: number;
  created_at: string;
  updated_at: string;
}

export const STATUS_COLUMNS: {
  id: TaskStatus;
  label: string;
  accent: string;
  header: string;
  surface: string;
  card: string;
  border: string;
}[] = [
  {
    id: "unassigned",
    label: "Unassigned",
    accent: "#475569",
    header: "#334155",
    surface: "#f1f5f9",
    card: "#ffffff",
    border: "#cbd5e1",
  },
  {
    id: "in_progress",
    label: "In Progress",
    accent: "#1d4ed8",
    header: "#1e3a8a",
    surface: "#eff6ff",
    card: "#f8faff",
    border: "#bfdbfe",
  },
  {
    id: "in_review",
    label: "In Review",
    accent: "#b45309",
    header: "#92400e",
    surface: "#fffbeb",
    card: "#fffdf7",
    border: "#fcd34d",
  },
  {
    id: "completed",
    label: "Completed",
    accent: "#047857",
    header: "#065f46",
    surface: "#ecfdf5",
    card: "#f7fef9",
    border: "#6ee7b7",
  },
];

export const PRIORITY_META: Record<TaskPriority, { label: string; className: string }> = {
  low: { label: "Low", className: "bg-muted text-muted-foreground" },
  medium: { label: "Medium", className: "bg-cyan/10 text-cyan border border-cyan/30" },
  high: { label: "High", className: "bg-amber/10 text-amber border border-amber/40" },
  urgent: { label: "Urgent", className: "bg-destructive/10 text-destructive border border-destructive/40" },
};
