import { createFileRoute, useParams } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { UserAvatar } from "@/components/UserAvatar";
import {
  Loader2,
  Pencil,
  Save,
  X,
  Briefcase,
  CheckCircle2,
  Clock,
  Sparkles,
  Mail,
  Phone,
  Github,
  Linkedin,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import type { Profile, Task, Team, AppRole } from "@/lib/types";
import { ROLE_LABELS } from "@/lib/types";
import { getProfilePageFn, updateProfileFn } from "@/server/fns";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/profile/$userId")({
  head: () => ({ meta: [{ title: "Profile — Prism" }] }),
  component: ProfilePage,
});

const ROLE_STYLES: Record<AppRole, string> = {
  admin: "bg-magenta/15 text-magenta border-magenta/40",
  prism: "bg-primary/15 text-primary border-primary/40",
  intern: "bg-cyan/15 text-cyan border-cyan/40",
};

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
    const data = await getProfilePageFn({ data: { userId } });
    setProfile(data.profile);
    setRoles(data.roles);
    setTasks(data.tasks);
    setTeams(data.teams);
  };
  useEffect(() => {
    load();
  }, [userId]);

  const save = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!profile) return;
    const f = new FormData(e.currentTarget);
    setSaving(true);
    try {
      await updateProfileFn({
        data: {
          fullName: String(f.get("full_name")),
          title: String(f.get("title") ?? "") || null,
          bio: String(f.get("bio") ?? "") || null,
          avatarUrl: String(f.get("avatar_url") ?? "") || null,
          skills: String(f.get("skills") ?? "")
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          phone: String(f.get("phone") ?? "") || null,
          githubUrl: String(f.get("github_url") ?? "") || null,
          linkedinUrl: String(f.get("linkedin_url") ?? "") || null,
        },
      });
      toast.success("Profile saved");
      setEditing(false);
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save profile");
    } finally {
      setSaving(false);
    }
  };

  if (!profile) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const role = roles[0] ?? "intern";
  const active = tasks.filter((t) => t.status === "in_progress" || t.status === "in_review");
  const done = tasks.filter((t) => t.status === "completed");

  return (
    <div className="max-w-5xl mx-auto px-6 py-8 space-y-6">
      <Card className="glass-strong p-8 shadow-card-hover relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-36 bg-aurora opacity-25 blur-2xl" />
        <div className="relative flex flex-col lg:flex-row gap-8">
          <div className="flex flex-col items-center lg:items-start gap-3 shrink-0">
            <UserAvatar
              userId={profile.id}
              name={profile.full_name}
              avatarUrl={profile.avatar_url}
              size="xl"
              ring
              className="shadow-glow-violet"
            />
            <Badge
              variant="outline"
              className={cn(
                "uppercase tracking-widest text-[10px] font-semibold px-3 py-1",
                ROLE_STYLES[role],
              )}
            >
              {ROLE_LABELS[role]}
            </Badge>
          </div>

          <div className="flex-1 min-w-0">
            {!editing ? (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
                  <div>
                    <h1 className="text-3xl font-bold tracking-tight">{profile.full_name}</h1>
                    {profile.title && (
                      <p className="text-muted-foreground mt-1">{profile.title}</p>
                    )}
                  </div>
                  {isMe && (
                    <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
                      <Pencil className="h-3.5 w-3.5 mr-1" />
                      Edit profile
                    </Button>
                  )}
                </div>
                {profile.bio && (
                  <p className="text-sm leading-relaxed text-muted-foreground mb-4 max-w-2xl">
                    {profile.bio}
                  </p>
                )}
              </>
            ) : (
              <form onSubmit={save} className="space-y-4">
                <h2 className="font-display font-semibold text-lg">Edit profile</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <Label>Full name</Label>
                    <Input name="full_name" defaultValue={profile.full_name} required />
                  </div>
                  <div>
                    <Label>Job title</Label>
                    <Input
                      name="title"
                      defaultValue={profile.title ?? ""}
                      placeholder="e.g. Frontend Engineer"
                    />
                  </div>
                  <div>
                    <Label>Photo URL</Label>
                    <Input
                      name="avatar_url"
                      defaultValue={profile.avatar_url ?? ""}
                      type="url"
                      placeholder="https://…"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Label>Bio</Label>
                    <Textarea name="bio" defaultValue={profile.bio ?? ""} rows={3} />
                  </div>
                  <div>
                    <Label>Phone</Label>
                    <Input
                      name="phone"
                      defaultValue={profile.phone ?? ""}
                      placeholder="+91 98765 43210"
                    />
                  </div>
                  <div>
                    <Label>GitHub URL</Label>
                    <Input
                      name="github_url"
                      defaultValue={profile.github_url ?? ""}
                      placeholder="https://github.com/username"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Label>LinkedIn URL</Label>
                    <Input
                      name="linkedin_url"
                      defaultValue={profile.linkedin_url ?? ""}
                      placeholder="https://linkedin.com/in/username"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Label>Skills (comma-separated)</Label>
                    <Input
                      name="skills"
                      defaultValue={profile.skills.join(", ")}
                      placeholder="React, TypeScript, Figma"
                    />
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button type="submit" disabled={saving} className="bg-aurora">
                    <Save className="h-4 w-4 mr-1" />
                    {saving ? "Saving…" : "Save"}
                  </Button>
                  <Button type="button" variant="ghost" onClick={() => setEditing(false)}>
                    <X className="h-4 w-4 mr-1" />
                    Cancel
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      </Card>

      {!editing && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <Card className="glass p-5">
            <h3 className="font-display font-semibold mb-4 flex items-center gap-2">
              <Mail className="h-4 w-4 text-primary" />
              Contact
            </h3>
            <ul className="space-y-3 text-sm">
              <ContactRow
                icon={<Mail className="h-4 w-4" />}
                label="Email"
                value={profile.email}
                href={`mailto:${profile.email}`}
              />
              <ContactRow
                icon={<Phone className="h-4 w-4" />}
                label="Phone"
                value={profile.phone}
                href={profile.phone ? `tel:${profile.phone.replace(/\s/g, "")}` : undefined}
              />
              <ContactRow
                icon={<Github className="h-4 w-4" />}
                label="GitHub"
                value={profile.github_url ? formatLinkLabel(profile.github_url) : null}
                href={profile.github_url ?? undefined}
              />
              <ContactRow
                icon={<Linkedin className="h-4 w-4" />}
                label="LinkedIn"
                value={profile.linkedin_url ? formatLinkLabel(profile.linkedin_url) : null}
                href={profile.linkedin_url ?? undefined}
              />
            </ul>
          </Card>

          <Card className="glass p-5">
            <h3 className="font-display font-semibold mb-4 flex items-center gap-2">
              <Wrench className="h-4 w-4 text-primary" />
              Skills
            </h3>
            {profile.skills.length === 0 ? (
              <p className="text-sm text-muted-foreground">No skills listed yet.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {profile.skills.map((s) => (
                  <Badge
                    key={s}
                    className="bg-primary/10 text-primary border border-primary/25 px-3 py-1"
                  >
                    {s}
                  </Badge>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard icon={<Briefcase className="h-5 w-5" />} label="Active tasks" value={active.length} accent="violet" />
        <StatCard icon={<Clock className="h-5 w-5" />} label="In flight" value={tasks.filter((t) => t.status !== "completed").length} accent="cyan" />
        <StatCard icon={<CheckCircle2 className="h-5 w-5" />} label="Completed" value={done.length} accent="success" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="glass p-5">
          <h3 className="font-display font-semibold mb-3 flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" /> Active tasks
          </h3>
          {active.length === 0 ? (
            <p className="text-sm text-muted-foreground">No active tasks.</p>
          ) : (
            <ul className="space-y-2">
              {active.map((t) => (
                <li
                  key={t.id}
                  className="text-sm flex items-center justify-between p-2 rounded-lg bg-muted/30 border border-border/30"
                >
                  <span className="truncate">{t.title}</span>
                  <Badge variant="outline" className="text-[10px] uppercase">
                    {t.status.replace("_", " ")}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card className="glass p-5">
          <h3 className="font-display font-semibold mb-3">Teams</h3>
          {teams.length === 0 ? (
            <p className="text-sm text-muted-foreground">Not on any teams yet.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {teams.map((t) => (
                <span
                  key={t.id}
                  className="text-sm px-3 py-1.5 rounded-lg border"
                  style={{
                    borderColor: `${t.color}55`,
                    background: `${t.color}1a`,
                    color: t.color,
                  }}
                >
                  {t.name}
                </span>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

function formatLinkLabel(url: string) {
  try {
    const u = new URL(url);
    return u.pathname.replace(/^\//, "") || u.hostname;
  } catch {
    return url;
  }
}

function ContactRow({
  icon,
  label,
  value,
  href,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | null | undefined;
  href?: string;
}) {
  return (
    <li className="flex items-start gap-3">
      <span className="text-muted-foreground mt-0.5 shrink-0">{icon}</span>
      <div className="min-w-0">
        <p className="text-[11px] uppercase tracking-wider text-muted-foreground">{label}</p>
        {!value ? (
          <p className="text-muted-foreground/70 italic">Not provided</p>
        ) : href ? (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-foreground hover:text-primary transition-colors truncate block"
          >
            {value}
          </a>
        ) : (
          <p className="truncate">{value}</p>
        )}
      </div>
    </li>
  );
}

function StatCard({
  icon,
  label,
  value,
  accent,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  accent: string;
}) {
  return (
    <Card className="glass p-5 card-3d shadow-card">
      <div className={`text-${accent} mb-2`}>{icon}</div>
      <div className="text-3xl font-display font-bold">{value}</div>
      <div className="text-xs text-muted-foreground uppercase tracking-wider">{label}</div>
    </Card>
  );
}
