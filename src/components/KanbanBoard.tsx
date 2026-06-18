import { useDraggable, useDroppable } from "@dnd-kit/core";
import { motion } from "framer-motion";
import { Calendar, ChevronDown, ChevronUp, Flag, Sparkles } from "lucide-react";
import { useEffect, useRef } from "react";
import type { Profile, Task, TaskStatus, Team } from "@/lib/types";
import { PRIORITY_META, STATUS_COLUMNS } from "@/lib/types";
import { UserAvatar } from "@/components/UserAvatar";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { format } from "date-fns";

type ColumnTheme = (typeof STATUS_COLUMNS)[number];

interface BoardProps {
  tasks: Task[];
  profiles: Record<string, Profile>;
  teams: Record<string, Team>;
  onTaskClick?: (task: Task) => void;
  className?: string;
}

export function KanbanBoard({ tasks, profiles, teams, onTaskClick, className }: BoardProps) {
  return (
    <div className={cn("grid grid-cols-4 gap-3 h-full min-h-0", className)}>
      {STATUS_COLUMNS.map((col) => {
        const colTasks = tasks
          .filter((t) => t.status === col.id)
          .sort((a, b) => a.position - b.position);
        return (
          <Column
            key={col.id}
            theme={col}
            id={col.id}
            tasks={colTasks}
            profiles={profiles}
            teams={teams}
            onTaskClick={onTaskClick}
          />
        );
      })}
    </div>
  );
}

function Column({
  id,
  theme,
  tasks,
  profiles,
  teams,
  onTaskClick,
}: {
  id: TaskStatus;
  theme: ColumnTheme;
  tasks: Task[];
  profiles: Record<string, Profile>;
  teams: Record<string, Team>;
  onTaskClick?: (t: Task) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id });
  const scrollRef = useRef<HTMLDivElement>(null);
  const { accent, header, surface, border, label } = theme;

  const scrollBy = (delta: number) => {
    scrollRef.current?.scrollBy({ top: delta, behavior: "smooth" });
  };

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "relative flex flex-col min-h-0 h-full rounded-xl overflow-hidden transition-all duration-300",
        "border shadow-card",
        isOver && "ring-2 ring-offset-1 scale-[1.005]",
      )}
      style={{
        backgroundColor: surface,
        borderColor: border,
        ...(isOver ? { boxShadow: `0 0 0 2px ${accent}55` } : {}),
      }}
    >
      <div
        className="flex items-center justify-between px-3 py-2.5 shrink-0 border-b"
        style={{
          background: `linear-gradient(135deg, ${header} 0%, ${accent} 100%)`,
          borderColor: `${accent}44`,
        }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="h-2 w-2 rounded-full flex-shrink-0 ring-2 ring-white/30"
            style={{ backgroundColor: "#ffffff" }}
          />
          <h3 className="font-display font-semibold text-[11px] uppercase tracking-widest text-white truncate">
            {label}
          </h3>
          <span
            className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full tabular-nums text-white/95"
            style={{ backgroundColor: "rgba(255,255,255,0.18)" }}
          >
            {tasks.length}
          </span>
        </div>
        {tasks.length > 2 && (
          <div className="flex gap-0.5">
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6 text-white/90 hover:text-white hover:bg-white/15"
              onClick={() => scrollBy(-160)}
              aria-label="Scroll up"
            >
              <ChevronUp className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6 text-white/90 hover:text-white hover:bg-white/15"
              onClick={() => scrollBy(160)}
              aria-label="Scroll down"
            >
              <ChevronDown className="h-3.5 w-3.5" />
            </Button>
          </div>
        )}
      </div>

      {tasks.length === 0 ? (
        <div
          className="flex-1 flex flex-col items-center justify-center gap-2 text-xs m-2 border border-dashed rounded-lg min-h-[100px] font-medium"
          style={{ color: accent, borderColor: `${border}99`, backgroundColor: `${theme.card}88` }}
        >
          <Sparkles className="h-4 w-4 opacity-60" style={{ color: accent }} />
          Drop tasks here
        </div>
      ) : (
        <div
          ref={scrollRef}
          className="flex-1 flex flex-col gap-2.5 overflow-y-auto overflow-x-hidden no-scrollbar snap-y-mandatory px-2.5 py-2.5 min-h-0"
        >
          {tasks.map((t, i) => (
            <TaskCard
              key={t.id}
              task={t}
              index={i}
              theme={theme}
              assignees={(t.assignee_ids ?? []).map((id) => profiles[id]).filter(Boolean)}
              taskTeams={(t.team_ids ?? []).map((id) => teams[id]).filter(Boolean)}
              onClick={() => onTaskClick?.(t)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function TaskCard({
  task,
  index,
  theme,
  assignees,
  taskTeams,
  onClick,
}: {
  task: Task;
  index: number;
  theme: ColumnTheme;
  assignees: Profile[];
  taskTeams: Team[];
  onClick?: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({ id: task.id });
  const didDrag = useRef(false);

  useEffect(() => {
    if (isDragging) didDrag.current = true;
  }, [isDragging]);

  const handleClick = () => {
    if (didDrag.current) {
      didDrag.current = false;
      return;
    }
    onClick?.();
  };

  const style = transform
    ? {
        transform: `translate3d(${transform.x}px, ${transform.y}px, 48px) rotateZ(${
          transform.x * 0.02 + transform.y * 0.01
        }deg) scale(1.04)`,
      }
    : undefined;

  const prio = PRIORITY_META[task.priority];
  const primaryTeam = taskTeams[0];
  const teamColor = primaryTeam?.color ?? theme.accent;
  const { accent, header, card, border, surface } = theme;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 16, scale: 0.97 }}
      animate={{ opacity: isDragging ? 0.55 : 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 380, damping: 32, delay: index * 0.04 }}
      className="snap-start w-full shrink-0"
    >
      <div
        ref={setNodeRef}
        style={{
          ...style,
          backgroundColor: card,
          borderColor: border,
          boxShadow: `0 1px 3px ${accent}18, 0 4px 12px ${accent}10`,
        }}
        {...attributes}
        {...listeners}
        onClick={handleClick}
        className={cn(
          "group relative w-full rounded-lg cursor-grab active:cursor-grabbing touch-none overflow-hidden border",
          "transition-all duration-300 ease-out",
          "hover:-translate-y-0.5",
          isDragging && "z-50 ring-2 scale-[1.02]",
        )}
      >
        <div
          className="absolute inset-y-0 left-0 w-1"
          style={{ background: `linear-gradient(180deg, ${header}, ${accent})` }}
        />
        <div
          className="absolute inset-x-0 top-0 h-0.5 opacity-80"
          style={{ background: `linear-gradient(90deg, ${accent}, ${teamColor})` }}
        />
        <div
          className="absolute -right-6 -bottom-6 h-20 w-20 rounded-full blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
          style={{ background: `${accent}22` }}
        />

        <div className="relative pl-3.5 pr-3 py-3">
          <div className="flex items-start justify-between gap-2 mb-2">
            <div className="flex items-center gap-1 min-w-0 flex-1 flex-wrap">
              {taskTeams.slice(0, 2).map((team) => (
                <span
                  key={team.id}
                  className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-widest px-1.5 py-0.5 rounded truncate max-w-[100px]"
                  style={{
                    backgroundColor: `${team.color}14`,
                    color: team.color,
                    border: `1px solid ${team.color}33`,
                  }}
                >
                  <span className="h-1 w-1 rounded-full shrink-0" style={{ background: team.color }} />
                  {team.name}
                </span>
              ))}
              {taskTeams.length > 2 && (
                <span className="text-[9px] font-bold text-muted-foreground">+{taskTeams.length - 2}</span>
              )}
            </div>
            {assignees.length > 0 && (
              <div className="flex -space-x-1.5 shrink-0">
                {assignees.slice(0, 3).map((a) => (
                  <UserAvatar
                    key={a.id}
                    userId={a.id}
                    name={a.full_name}
                    avatarUrl={a.avatar_url}
                    size="xs"
                    ring
                  />
                ))}
                {assignees.length > 3 && (
                  <div className="h-6 w-6 rounded-full bg-muted text-[9px] flex items-center justify-center font-semibold ring-2 ring-background">
                    +{assignees.length - 3}
                  </div>
                )}
              </div>
            )}
          </div>

          <h4
            className="text-[13px] font-display font-bold leading-snug mb-1.5 line-clamp-2 transition-colors duration-200"
            style={{ color: header }}
          >
            {task.title}
          </h4>

          {task.description && (
            <p className="text-[11px] line-clamp-2 leading-relaxed mb-2.5" style={{ color: `${accent}cc` }}>
              {task.description}
            </p>
          )}

          <div
            className="flex items-center justify-between gap-2 pt-2 border-t"
            style={{ borderColor: `${border}66` }}
          >
            <span
              className={cn(
                "inline-flex items-center gap-1 text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider",
                prio.className,
              )}
            >
              <Flag className="h-2.5 w-2.5" />
              {prio.label}
            </span>
            {task.due_date && (
              <span
                className="text-[10px] flex items-center gap-1 font-semibold px-2 py-0.5 rounded-full"
                style={{ color: accent, backgroundColor: `${surface}cc` }}
              >
                <Calendar className="h-3 w-3 opacity-80" />
                {format(new Date(task.due_date), "MMM d")}
              </span>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
