import { useState } from "react";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { toast } from "sonner";
import type { Profile, Team, TaskPriority, TaskStatus } from "@/lib/types";

interface Props {
  teams: Team[];
  profiles: Profile[];
  defaultTeamId?: string | null;
  onCreated?: () => void;
  trigger?: React.ReactNode;
}

export function CreateTaskDialog({ teams, profiles, defaultTeamId, onCreated, trigger }: Props) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user) return;
    const f = new FormData(e.currentTarget);
    const title = String(f.get("title") ?? "").trim();
    if (!title) return;
    setLoading(true);
    const teamRaw = (f.get("team_id") as string) || "";
    const assigneeRaw = (f.get("assignee_id") as string) || "";
    const dueRaw = (f.get("due_date") as string) || "";
    const payload = {
      title,
      description: String(f.get("description") ?? "") || null,
      status: (f.get("status") as TaskStatus) || "unassigned",
      priority: (f.get("priority") as TaskPriority) || "medium",
      team_id: teamRaw && teamRaw !== "none" ? teamRaw : null,
      assignee_id: assigneeRaw && assigneeRaw !== "none" ? assigneeRaw : null,
      due_date: dueRaw || null,
      created_by: user.id,
    };
    const { error } = await supabase.from("tasks").insert(payload);
    setLoading(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Task created");
    setOpen(false);
    onCreated?.();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button className="bg-aurora shadow-glow-violet"><Plus className="h-4 w-4 mr-1" /> New task</Button>
        )}
      </DialogTrigger>
      <DialogContent className="glass-strong max-w-lg">
        <DialogHeader><DialogTitle>Create task</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="space-y-3">
          <div><Label>Title</Label><Input name="title" required autoFocus /></div>
          <div><Label>Description</Label><Textarea name="description" rows={3} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Status</Label>
              <Select name="status" defaultValue="unassigned">
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="unassigned">Unassigned</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="in_review">In Review</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Priority</Label>
              <Select name="priority" defaultValue="medium">
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="urgent">Urgent</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Team</Label>
              <Select name="team_id" defaultValue={defaultTeamId ?? "none"}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No team</SelectItem>
                  {teams.map((t) => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Assignee</Label>
              <Select name="assignee_id" defaultValue="none">
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Unassigned</SelectItem>
                  {profiles.map((p) => <SelectItem key={p.id} value={p.id}>{p.full_name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div><Label>Due date</Label><Input name="due_date" type="date" /></div>
          <DialogFooter>
            <Button type="submit" disabled={loading} className="bg-aurora shadow-glow-violet">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Create task"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
