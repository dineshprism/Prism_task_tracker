import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { MultiAssignPicker } from "@/components/MultiAssignPicker";
import { Clock, Loader2, Pencil } from "lucide-react";
import { format } from "date-fns";
import { updateTaskFn } from "@/server/fns";
import { toast } from "sonner";
import type { Profile, Task, TaskPriority, TaskStatus, Team } from "@/lib/types";
import { STATUS_COLUMNS } from "@/lib/types";

interface TaskDetailDialogProps {
  task: Task | null;
  teams: Team[];
  profiles: Profile[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdated?: () => void;
}

type TaskForm = {
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  team_ids: string[];
  assignee_ids: string[];
  due_date: string;
};

function toForm(task: Task): TaskForm {
  return {
    title: task.title,
    description: task.description ?? "",
    status: task.status,
    priority: task.priority,
    team_ids: task.team_ids ?? [],
    assignee_ids: task.assignee_ids ?? [],
    due_date: task.due_date ? task.due_date.slice(0, 10) : "",
  };
}

export function TaskDetailDialog({
  task,
  teams,
  profiles,
  open,
  onOpenChange,
  onUpdated,
}: TaskDetailDialogProps) {
  const [form, setForm] = useState<TaskForm | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (task && open) setForm(toForm(task));
  }, [task, open]);

  if (!task || !form) return null;

  const status = STATUS_COLUMNS.find((c) => c.id === form.status);
  const sortedProfiles = [...profiles].sort((a, b) => a.full_name.localeCompare(b.full_name));

  const set = <K extends keyof TaskForm>(key: K, value: TaskForm[K]) => {
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = form.title.trim();
    if (!title) {
      toast.error("Title is required");
      return;
    }

    setLoading(true);
    try {
      await updateTaskFn({
        data: {
          id: task.id,
          title,
          description: form.description.trim() || null,
          status: form.status,
          priority: form.priority,
          teamIds: form.team_ids,
          assigneeIds: form.assignee_ids,
          dueDate: form.due_date || null,
        },
      });
      toast.success("Task updated");
      onUpdated?.();
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update task");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg glass-strong border-border/60 p-0 overflow-hidden gap-0">
        <div
          className="h-1.5 w-full"
          style={{
            background: `linear-gradient(90deg, ${status?.accent ?? "#6366f1"}, ${status?.accent ?? "#6366f1"}88)`,
          }}
        />
        <form onSubmit={handleSave} className="p-6 space-y-4">
          <DialogHeader className="space-y-1 text-left">
            <div className="flex items-center gap-2 text-primary">
              <Pencil className="h-4 w-4" />
              <span className="text-xs font-semibold uppercase tracking-widest">Edit task</span>
            </div>
            <DialogTitle className="text-lg font-display leading-tight pr-6">
              Update details & save
            </DialogTitle>
            <p className="text-xs text-muted-foreground flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" />
              Last updated {format(new Date(task.updated_at), "MMM d, yyyy 'at' h:mm a")}
            </p>
          </DialogHeader>

          <div className="space-y-3">
            <div>
              <Label htmlFor="task-title">Title</Label>
              <Input
                id="task-title"
                value={form.title}
                onChange={(e) => set("title", e.target.value)}
                required
                autoFocus
              />
            </div>

            <div>
              <Label htmlFor="task-description">Description</Label>
              <Textarea
                id="task-description"
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
                rows={4}
                placeholder="Add task details…"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Status</Label>
                <Select value={form.status} onValueChange={(v) => set("status", v as TaskStatus)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUS_COLUMNS.map((col) => (
                      <SelectItem key={col.id} value={col.id}>
                        {col.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Priority</Label>
                <Select
                  value={form.priority}
                  onValueChange={(v) => set("priority", v as TaskPriority)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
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
                label="Projects"
                options={teams.map((t) => ({ id: t.id, label: t.name, color: t.color }))}
                selected={form.team_ids}
                onChange={(ids) => set("team_ids", ids)}
                emptyMessage="No projects"
              />
              <MultiAssignPicker
                label="Members"
                options={sortedProfiles.map((p) => ({ id: p.id, label: p.full_name }))}
                selected={form.assignee_ids}
                onChange={(ids) => set("assignee_ids", ids)}
                emptyMessage="No members"
              />
            </div>

            <div>
              <Label htmlFor="task-due">Due date</Label>
              <Input
                id="task-due"
                type="date"
                value={form.due_date}
                onChange={(e) => set("due_date", e.target.value)}
              />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0 pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading} className="bg-aurora shadow-glow-violet">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
