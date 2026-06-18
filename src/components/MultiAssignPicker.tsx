import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export type AssignOption = {
  id: string;
  label: string;
  color?: string;
};

interface MultiAssignPickerProps {
  label: string;
  options: AssignOption[];
  selected: string[];
  onChange: (ids: string[]) => void;
  emptyMessage?: string;
  className?: string;
}

export function MultiAssignPicker({
  label,
  options,
  selected,
  onChange,
  emptyMessage = "Nothing to assign",
  className,
}: MultiAssignPickerProps) {
  const toggle = (id: string) => {
    onChange(
      selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id],
    );
  };

  return (
    <div className={cn("space-y-2", className)}>
      <Label>{label}</Label>
      <div className="rounded-lg border border-border/60 bg-muted/20 max-h-36 overflow-y-auto p-2 space-y-1">
        {options.length === 0 ? (
          <p className="text-xs text-muted-foreground px-2 py-1">{emptyMessage}</p>
        ) : (
          options.map((opt) => (
            <label
              key={opt.id}
              className="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-muted/50 cursor-pointer"
            >
              <Checkbox
                checked={selected.includes(opt.id)}
                onCheckedChange={() => toggle(opt.id)}
              />
              {opt.color && (
                <span
                  className="h-2 w-2 rounded-full shrink-0"
                  style={{ background: opt.color }}
                />
              )}
              <span className="text-sm truncate">{opt.label}</span>
            </label>
          ))
        )}
      </div>
      {selected.length > 0 && (
        <p className="text-[11px] text-muted-foreground">{selected.length} selected</p>
      )}
    </div>
  );
}
