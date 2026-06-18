import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Plus, Loader2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { UserAvatar } from "@/components/UserAvatar";
import { CreateTaskDialog } from "@/components/CreateTaskDialog";
import type { Profile, Team, Task } from "@/lib/types";

export const Route = createFileRoute("/_authenticated/teams")({
  head: () => ({ meta: [{ title: "Teams — Prism" }] }),
  component: TeamsPage,
});

const COLOR_PRESETS = ["#8b5cf6", "#06b6d4", "#ec4899", "#f59e0b", "#10b981", "#f43f5e"];

function TeamsPage() {
  useAuth();
  const [teams, setTeams] = useState<Team[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [members, setMembers] = useState<{ team_id: string; user_id: string }[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  const refetch = async () => {
    const [t, p, m, tk] = await Promise.all([
      supabase.from("teams").select("*").order("created_at", { ascending: false }),
      supabase.from("profiles").select("*"),
      supabase.from("team_members").select("team_id, user_id"),
      supabase.from("tasks").select("*"),
    ]);
    if (t.data) setTeams(t.data as Team[]);
    if (p.data) setProfiles(p.data as Profile[]);
    if (m.data) setMembers(m.data);
    if (tk.data) setTasks(tk.data as Task[]);
    setLoading(false);
  };
  useEffect(() => { refetch(); }, []);

  return (
    <div className="max-w-[1600px] mx-auto px-6 py-6">
      <div className="flex items-end justify-between mb-6">
        <div>
          <h1 className="text-4xl font-bold tracking-tight">Teams &amp; <span className="text-aurora">Projects</span></h1>
          <p className="text-sm text-muted-foreground mt-1">Spin up a team, add members, and ship work together.</p>
        </div>
        <CreateTeamDialog onCreated={refetch} />
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
      ) : teams.length === 0 ? (
        <Card className="glass p-12 text-center">
          <p className="text-muted-foreground mb-4">No teams yet. Create your first squad.</p>
          <CreateTeamDialog onCreated={refetch} />
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-5">
          {teams.map((team) => {
            const teamMembers = members.filter((m) => m.team_id === team.id).map((m) => profiles.find((p) => p.id === m.user_id)).filter(Boolean) as Profile[];
            const teamTasks = tasks.filter((t) => t.team_id === team.id);
            const completed = teamTasks.filter((t) => t.status === "completed").length;
            const pct = teamTasks.length ? Math.round((completed / teamTasks.length) * 100) : 0;

            return (
              <Card key={team.id} className="glass card-3d p-5 shadow-card relative overflow-hidden">
                <div className="absolute -top-12 -right-12 h-32 w-32 rounded-full blur-3xl opacity-40" style={{ background: team.color }} />
                <div className="relative">
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3">
                      <div className="h-12 w-12 rounded-xl flex items-center justify-center font-display font-bold text-lg text-white shadow-lg" style={{ background: `linear-gradient(135deg, ${team.color}, ${team.color}aa)` }}>
                        {team.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <h3 className="font-display font-semibold text-lg leading-tight">{team.name}</h3>
                        <p className="text-xs text-muted-foreground">{teamMembers.length} member{teamMembers.length === 1 ? "" : "s"} · {teamTasks.length} task{teamTasks.length === 1 ? "" : "s"}</p>
                      </div>
                    </div>
                  </div>

                  {team.description && <p className="text-sm text-muted-foreground mb-4 line-clamp-2">{team.description}</p>}

                  <div className="mb-4">
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="text-muted-foreground">Progress</span>
                      <span className="font-mono font-semibold">{pct}%</span>
                    </div>
                    <div className="h-1.5 bg-muted/60 rounded-full overflow-hidden">
                      <div className="h-full bg-aurora transition-all duration-500" style={{ width: `${pct}%` }} />
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex -space-x-2">
                      {teamMembers.slice(0, 5).map((m) => <UserAvatar key={m.id} userId={m.id} name={m.full_name} avatarUrl={m.avatar_url} size="sm" ring />)}
                      {teamMembers.length > 5 && (
                        <div className="h-8 w-8 rounded-full bg-muted text-xs flex items-center justify-center font-semibold ring-2 ring-background">+{teamMembers.length - 5}</div>
                      )}
                    </div>
                    <div className="flex gap-1.5">
                      <AddMemberPopover team={team} profiles={profiles} currentMemberIds={teamMembers.map((m) => m.id)} onAdded={refetch} />
                      <CreateTaskDialog
                        teams={teams}
                        profiles={profiles}
                        defaultTeamId={team.id}
                        onCreated={refetch}
                        trigger={<Button size="sm" variant="ghost" className="h-8"><Plus className="h-3.5 w-3.5 mr-1" />Task</Button>}
                      />
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

function CreateTeamDialog({ onCreated }: { onCreated: () => void }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [color, setColor] = useState(COLOR_PRESETS[0]);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user) return;
    const f = new FormData(e.currentTarget);
    setLoading(true);
    const { data, error } = await supabase.from("teams").insert({
      name: String(f.get("name")),
      description: String(f.get("description") ?? "") || null,
      color,
      created_by: user.id,
    }).select().single();
    if (error) { toast.error(error.message); setLoading(false); return; }
    // auto-add creator as member
    if (data) await supabase.from("team_members").insert({ team_id: data.id, user_id: user.id });
    setLoading(false);
    setOpen(false);
    toast.success("Team created");
    onCreated();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button className="bg-aurora shadow-glow-violet"><Plus className="h-4 w-4 mr-1" /> New team</Button></DialogTrigger>
      <DialogContent className="glass-strong">
        <DialogHeader><DialogTitle>Create a team</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="space-y-3">
          <div><Label>Name</Label><Input name="name" required autoFocus /></div>
          <div><Label>Description</Label><Textarea name="description" rows={3} /></div>
          <div>
            <Label>Color</Label>
            <div className="flex gap-2 mt-2">
              {COLOR_PRESETS.map((c) => (
                <button key={c} type="button" onClick={() => setColor(c)}
                  className={`h-8 w-8 rounded-lg transition-all ${color === c ? "ring-2 ring-offset-2 ring-offset-background ring-foreground scale-110" : ""}`}
                  style={{ background: c }} />
              ))}
            </div>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={loading} className="bg-aurora">{loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Create team"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function AddMemberPopover({ team, profiles, currentMemberIds, onAdded }: { team: Team; profiles: Profile[]; currentMemberIds: string[]; onAdded: () => void }) {
  const [open, setOpen] = useState(false);
  const available = profiles.filter((p) => !currentMemberIds.includes(p.id));

  const add = async (userId: string) => {
    const { error } = await supabase.from("team_members").insert({ team_id: team.id, user_id: userId });
    if (error) { toast.error(error.message); return; }
    toast.success("Member added");
    onAdded();
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button size="sm" variant="ghost" className="h-8"><UserPlus className="h-3.5 w-3.5 mr-1" />Member</Button>
      </PopoverTrigger>
      <PopoverContent className="glass-strong w-64 p-2 max-h-72 overflow-y-auto">
        {available.length === 0 ? (
          <p className="text-xs text-muted-foreground p-2">Everyone's already on this team.</p>
        ) : available.map((p) => (
          <button key={p.id} onClick={() => add(p.id)} className="w-full flex items-center gap-2 p-2 rounded-lg hover:bg-white/5 transition-colors">
            <UserAvatar name={p.full_name} avatarUrl={p.avatar_url} size="sm" />
            <span className="text-sm">{p.full_name}</span>
          </button>
        ))}
      </PopoverContent>
    </Popover>
  );
}
