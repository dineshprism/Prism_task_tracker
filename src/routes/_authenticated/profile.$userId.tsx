import { createFileRoute, useParams } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { UserAvatar } from "@/components/UserAvatar";
import { Loader2, Pencil, Save, X, Briefcase, CheckCircle2, Clock, Sparkles } from "lucide-react";
import { toast } from "sonner";
import type { Profile, Task, Team, AppRole } from "@/lib/types";

export const Route = createFileRoute("/_authenticated/profile/$userId")({
  head: () => ({ meta: [{ title: "Profile — Prism" }] }),
  component: ProfilePage,
});

function ProfilePage() {
  const { userId } = useParams({ from: "/_authenticated/profile/$userId" });
  const { user } = useAuth();
  const isMe = user?.id === userId;

  const [profile, setProfile] = useState<Profile | null>(null);
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const [p, r, t, tm] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
      supabase.from("user_roles").select("role").eq("user_id", userId),
      supabase.from("tasks").select("*").eq("assignee_id", userId),
      supabase.from("team_members").select("teams(*)").eq("user_id", userId),
    ]);
    if (p.data) setProfile(p.data as Profile);
    if (r.data) setRoles(r.data.map((x) => x.role as AppRole));
    if (t.data) setTasks(t.data as Task[]);
    if (tm.data) setTeams(tm.data.flatMap((x) => (x.teams ? [x.teams as Team] : [])));
  };
  useEffect(() => { load(); }, [userId]);

  const save = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!profile) return;
    const f = new FormData(e.currentTarget);
    setSaving(true);
    const { error } = await supabase.from("profiles").update({
      full_name: String(f.get("full_name")),
      title: String(f.get("title") ?? "") || null,
      bio: String(f.get("bio") ?? "") || null,
      avatar_url: String(f.get("avatar_url") ?? "") || null,
      skills: String(f.get("skills") ?? "").split(",").map((s) => s.trim()).filter(Boolean),
    }).eq("id", profile.id);
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Profile saved");
    setEditing(false);
    load();
  };

  if (!profile) return <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;

  const role = roles[0] ?? "intern";
  const roleColors: Record<string, string> = { admin: "magenta", prism: "primary", intern: "cyan" };
  const active = tasks.filter((t) => t.status === "in_progress" || t.status === "in_review");
  const done = tasks.filter((t) => t.status === "completed");

  return (
    <div className="max-w-5xl mx-auto px-6 py-8">
      <Card className="glass-strong p-8 shadow-card-hover relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-32 bg-aurora opacity-30 blur-2xl" />
        <div className="relative flex flex-col md:flex-row gap-6 items-start">
          <UserAvatar name={profile.full_name} avatarUrl={profile.avatar_url} size="lg" ring />
          {!editing ? (
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-3 mb-1">
                <h1 className="text-3xl font-bold tracking-tight">{profile.full_name}</h1>
                <Badge variant="outline" className={`text-${roleColors[role]} border-${roleColors[role]}/40 uppercase tracking-widest text-[10px]`}>{role}</Badge>
              </div>
              {profile.title && <p className="text-muted-foreground mb-3">{profile.title}</p>}
              {profile.bio && <p className="text-sm leading-relaxed mb-4 max-w-2xl">{profile.bio}</p>}
              {profile.skills.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {profile.skills.map((s) => <Badge key={s} className="bg-primary/15 text-primary border border-primary/30">{s}</Badge>)}
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={save} className="flex-1 space-y-3">
              <div><Label>Full name</Label><Input name="full_name" defaultValue={profile.full_name} required /></div>
              <div><Label>Title</Label><Input name="title" defaultValue={profile.title ?? ""} placeholder="e.g. Frontend Engineer" /></div>
              <div><Label>Avatar URL</Label><Input name="avatar_url" defaultValue={profile.avatar_url ?? ""} type="url" /></div>
              <div><Label>Bio</Label><Textarea name="bio" defaultValue={profile.bio ?? ""} rows={3} /></div>
              <div><Label>Skills (comma-separated)</Label><Input name="skills" defaultValue={profile.skills.join(", ")} placeholder="React, Design, Figma" /></div>
              <div className="flex gap-2">
                <Button type="submit" disabled={saving} className="bg-aurora"><Save className="h-4 w-4 mr-1" />{saving ? "Saving…" : "Save"}</Button>
                <Button type="button" variant="ghost" onClick={() => setEditing(false)}><X className="h-4 w-4 mr-1" />Cancel</Button>
              </div>
            </form>
          )}
          {isMe && !editing && (
            <Button variant="outline" size="sm" onClick={() => setEditing(true)}><Pencil className="h-3.5 w-3.5 mr-1" />Edit</Button>
          )}
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
        <StatCard icon={<Briefcase className="h-5 w-5" />} label="Active tasks" value={active.length} accent="violet" />
        <StatCard icon={<Clock className="h-5 w-5" />} label="In flight" value={tasks.filter((t) => t.status !== "completed").length} accent="cyan" />
        <StatCard icon={<CheckCircle2 className="h-5 w-5" />} label="Completed" value={done.length} accent="success" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mt-6">
        <Card className="glass p-5">
          <h3 className="font-display font-semibold mb-3 flex items-center gap-2"><Sparkles className="h-4 w-4 text-primary" /> Active tasks</h3>
          {active.length === 0 ? <p className="text-sm text-muted-foreground">No active tasks.</p> : (
            <ul className="space-y-2">
              {active.map((t) => (
                <li key={t.id} className="text-sm flex items-center justify-between p-2 rounded-lg bg-muted/30 border border-border/30">
                  <span className="truncate">{t.title}</span>
                  <Badge variant="outline" className="text-[10px] uppercase">{t.status.replace("_", " ")}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card className="glass p-5">
          <h3 className="font-display font-semibold mb-3">Teams</h3>
          {teams.length === 0 ? <p className="text-sm text-muted-foreground">Not on any teams yet.</p> : (
            <div className="flex flex-wrap gap-2">
              {teams.map((t) => (
                <span key={t.id} className="text-sm px-3 py-1.5 rounded-lg border" style={{ borderColor: `${t.color}55`, background: `${t.color}1a`, color: t.color }}>{t.name}</span>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, accent }: { icon: React.ReactNode; label: string; value: number; accent: string }) {
  return (
    <Card className="glass p-5 card-3d shadow-card">
      <div className={`text-${accent} mb-2`}>{icon}</div>
      <div className="text-3xl font-display font-bold">{value}</div>
      <div className="text-xs text-muted-foreground uppercase tracking-wider">{label}</div>
    </Card>
  );
}
