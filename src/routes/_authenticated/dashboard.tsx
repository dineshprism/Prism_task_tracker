import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { DndContext, PointerSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { KanbanBoard } from "@/components/KanbanBoard";
import { CreateTaskDialog } from "@/components/CreateTaskDialog";
import { TaskDetailDialog } from "@/components/TaskDetailDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search, Users, UserCircle2, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import type { Profile, Task, TaskStatus, Team, AppRole } from "@/lib/types";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Board — Prism" }] }),
  component: Dashboard,
});

type RoleFilter = "all" | "prism" | "intern";

function Dashboard() {
  useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [rolesByUser, setRolesByUser] = useState<Record<string, AppRole[]>>({});
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");
  const [teamFilter, setTeamFilter] = useState<string>("all");
  const [memberFilter, setMemberFilter] = useState<string>("all");
  const [q, setQ] = useState("");
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);

  const refetch = async () => {
    const [t, p, tm, ur] = await Promise.all([
      supabase.from("tasks").select("*").order("position"),
      supabase.from("profiles").select("*"),
      supabase.from("teams").select("*").order("created_at"),
      supabase.from("user_roles").select("user_id, role"),
    ]);
    if (t.data) setTasks(t.data as Task[]);
    if (p.data) setProfiles(p.data as Profile[]);
    if (tm.data) setTeams(tm.data as Team[]);
    if (ur.data) {
      const map: Record<string, AppRole[]> = {};
      for (const r of ur.data) (map[r.user_id] ??= []).push(r.role as AppRole);
      setRolesByUser(map);
    }
  };

  useEffect(() => { refetch(); }, []);
  useEffect(() => {
    const ch = supabase.channel("tasks-board")
      .on("postgres_changes", { event: "*", schema: "public", table: "tasks" }, () => refetch())
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, []);

  const profilesMap = useMemo(() => Object.fromEntries(profiles.map((p) => [p.id, p])), [profiles]);
  const teamsMap = useMemo(() => Object.fromEntries(teams.map((t) => [t.id, t])), [teams]);

  const sortedProfiles = useMemo(
    () => [...profiles].sort((a, b) => a.full_name.localeCompare(b.full_name)),
    [profiles],
  );

  const filteredTasks = useMemo(() => tasks.filter((t) => {
    if (q && !t.title.toLowerCase().includes(q.toLowerCase())) return false;
    if (teamFilter !== "all" && t.team_id !== teamFilter) return false;
    if (memberFilter !== "all" && t.assignee_id !== memberFilter) return false;
    if (roleFilter !== "all") {
      if (!t.assignee_id) return false;
      const r = rolesByUser[t.assignee_id] ?? [];
      if (!r.includes(roleFilter as AppRole)) return false;
    }
    return true;
  }), [tasks, q, teamFilter, memberFilter, roleFilter, rolesByUser]);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

  const onDragEnd = async (e: DragEndEvent) => {
    const taskId = String(e.active.id);
    const overId = e.over?.id as TaskStatus | undefined;
    if (!overId) return;
    const task = tasks.find((t) => t.id === taskId);
    if (!task || task.status === overId) return;
    setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, status: overId } : t)));
    const { error } = await supabase.from("tasks").update({ status: overId }).eq("id", taskId);
    if (error) { toast.error("Failed to move task"); refetch(); }
  };

  const stats = useMemo(() => {
    const byRole = { admin: 0, prism: 0, intern: 0 } as Record<AppRole, number>;
    for (const p of profiles) {
      const r = (rolesByUser[p.id] ?? [])[0];
      if (r) byRole[r] = (byRole[r] ?? 0) + 1;
    }
    return {
      total: filteredTasks.length,
      inProgress: filteredTasks.filter((t) => t.status === "in_progress").length,
      completed: filteredTasks.filter((t) => t.status === "completed").length,
      byRole,
    };
  }, [filteredTasks, profiles, rolesByUser]);

  return (
    <div className="flex flex-col h-[calc(100dvh-4rem)] max-w-[1600px] mx-auto px-4 py-3 gap-3 overflow-hidden">
      <div className="shrink-0 space-y-2.5">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <div className="min-w-0">
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2 leading-none">
              <Sparkles className="h-6 w-6 text-primary shrink-0" />
              Mission <span className="text-aurora">Board</span>
            </h1>
            <p className="text-xs text-muted-foreground mt-1">
              {stats.total} tasks · {stats.inProgress} active · {stats.completed} shipped
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <RolePill label="Admin" count={stats.byRole.admin} color="#db2777" />
            <RolePill label="Prism team" count={stats.byRole.prism} color="#6366f1" />
            <RolePill label="Interns" count={stats.byRole.intern} color="#0891b2" />
            <CreateTaskDialog teams={teams} profiles={profiles} onCreated={refetch} />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-48 min-w-[160px]">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search tasks…"
              className="h-8 pl-8 text-xs bg-muted/40 border-border/50"
            />
          </div>

          <Select value={memberFilter} onValueChange={setMemberFilter}>
            <SelectTrigger className="h-8 w-[160px] text-xs bg-muted/40 border-border/50">
              <SelectValue placeholder="All members" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All members</SelectItem>
              {sortedProfiles.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.full_name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="flex items-center gap-1 p-0.5 rounded-lg bg-muted/40 border border-border/50">
            <FilterChip active={roleFilter === "all"} onClick={() => setRoleFilter("all")} icon={<Users className="h-3 w-3" />} label="All" />
            <FilterChip active={roleFilter === "prism"} onClick={() => setRoleFilter("prism")} icon={<Sparkles className="h-3 w-3" />} label="Prism" color="violet" />
            <FilterChip active={roleFilter === "intern"} onClick={() => setRoleFilter("intern")} icon={<UserCircle2 className="h-3 w-3" />} label="Interns" color="cyan" />
          </div>

          <div className="flex items-center gap-1 p-0.5 rounded-lg bg-muted/40 border border-border/50 overflow-x-auto max-w-full">
            <FilterChip active={teamFilter === "all"} onClick={() => setTeamFilter("all")} label="All projects" />
            {teams.map((t) => (
              <FilterChip
                key={t.id}
                active={teamFilter === t.id}
                onClick={() => setTeamFilter(t.id)}
                label={t.name}
                dot={t.color}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="flex-1 min-h-0">
        <DndContext sensors={sensors} onDragEnd={onDragEnd}>
          <KanbanBoard
            tasks={filteredTasks}
            profiles={profilesMap}
            teams={teamsMap}
            onTaskClick={setSelectedTask}
            className="h-full"
          />
        </DndContext>
      </div>

      <TaskDetailDialog
        task={selectedTask}
        teams={teams}
        profiles={profiles}
        open={!!selectedTask}
        onOpenChange={(open) => !open && setSelectedTask(null)}
        onUpdated={refetch}
      />
    </div>
  );
}

function FilterChip({ active, onClick, label, icon, color, dot }: { active: boolean; onClick: () => void; label: string; icon?: React.ReactNode; color?: "violet" | "cyan"; dot?: string }) {
  return (
    <Button
      type="button"
      size="sm"
      variant="ghost"
      onClick={onClick}
      className={cn(
        "h-7 rounded-md text-[11px] font-medium gap-1 px-2 transition-all",
        active && "bg-background shadow-card text-foreground",
        active && color === "violet" && "shadow-glow-violet text-primary",
        active && color === "cyan" && "shadow-glow-cyan text-accent",
      )}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full" style={{ background: dot }} />}
      {icon} {label}
    </Button>
  );
}

function RolePill({ label, count, color }: { label: string; count: number; color: string }) {
  return (
    <div className="flex items-center gap-1.5 px-2.5 h-8 rounded-lg bg-card border border-border shadow-card">
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} />
      <span className="text-[11px] font-medium text-foreground">{label}</span>
      <span className="text-[11px] font-mono text-muted-foreground">{count}</span>
    </div>
  );
}
