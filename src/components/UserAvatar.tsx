import { Link } from "@tanstack/react-router";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

interface Props {
  userId?: string | null;
  name?: string | null;
  avatarUrl?: string | null;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
  ring?: boolean;
}

const sizes = {
  xs: "h-6 w-6 text-[10px]",
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-16 w-16 text-lg",
  xl: "h-28 w-28 text-2xl",
};

export function UserAvatar({ userId, name, avatarUrl, size = "sm", className, ring }: Props) {
  const initials = (name ?? "?").split(" ").map((p) => p[0]).filter(Boolean).slice(0, 2).join("").toUpperCase() || "?";

  const inner = (
    <Avatar className={cn(sizes[size], ring && "ring-2 ring-primary/60 ring-offset-2 ring-offset-background", className)}>
      {avatarUrl ? <AvatarImage src={avatarUrl} alt={name ?? ""} /> : null}
      <AvatarFallback className="bg-aurora text-white font-semibold">{initials}</AvatarFallback>
    </Avatar>
  );

  if (!userId) return inner;
  return (
    <Link to="/profile/$userId" params={{ userId }} className="inline-block transition-transform hover:scale-110 hover:z-10">
      {inner}
    </Link>
  );
}
