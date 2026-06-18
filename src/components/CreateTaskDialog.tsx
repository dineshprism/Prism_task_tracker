import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MultiAssignPicker } from "@/components/MultiAssignPicker";
import { Plus, Loader2 } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { createTaskFn } from "@/server/fns";
import { toast } from "sonner";
import type { Profile, Team, TaskPriority, TaskStatus } from "@/lib/types";

interface Props {
  teams: Team[];
  profiles: Profile[];
  defaultTeamIds?: string[];
  onCreated?: () => void;
  trigger?: React.ReactNode;
}

export function CreateTaskDialog({ teams, profiles, defaultTeamIds, onCreated, trigger }: Props) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [teamIds, setTeamIds] = useState<string[]>(defaultTeamIds ?? []);
  const [assigneeIds, setAssigneeIds] = useState<string[]>([]);
  const [status, setStatus] = useState<TaskStatus>("unassigned");
  const [priority, setPriority] = useState<TaskPriority>("medium");

  useEffect(() => {
    if (open) {
      setTeamIds(defaultTeamIds ?? []);
      setAssigneeIds([]);
      setStatus("unassigned");
      setPriority("medium");
    }
  }, [open, defaultTeamIds]);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user) return;
    const f = new FormData(e.currentTarget);
    const title = String(f.get("title") ?? "").trim();
    if (!title) return;
    setLoading(true);
    const dueRaw = (f.get("due_date") as string) || "";
    try {
      await createTaskFn({
        data: {
          title,
          description: String(f.get("description") ?? "") || null,
          status,
          priority,
          teamIds,
          assigneeIds,
          dueDate: dueRaw || null,
        },
      });
      toast.success("Task created");
      setOpen(false);
      onCreated?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create task");
    } finally {
      setLoading(false);
    }
  };

  const sortedProfiles = [...profiles].sort((a, b) => a.full_name.localeCompare(b.full_name));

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
              <Select value={status} onValueChange={(v) => setStatus(v as TaskStatus)}>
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
              <Select value={priority} onValueChange={(v) => setPriority(v as TaskPriority)}>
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
            <MultiAssignPicker
              label="Teams"
              options={teams.map((t) => ({ id: t.id, label: t.name, color: t.color }))}
              selected={teamIds}
              onChange={setTeamIds}
              emptyMessage="No teams yet"
            />
            <MultiAssignPicker
              label="Members"
              options={sortedProfiles.map((p) => ({ id: p.id, label: p.full_name }))}
              selected={assigneeIds}
              onChange={setAssigneeIds}
              emptyMessage="No members"
            />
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
