import { cn } from "@/lib/utils";

const containerSizes = {
  sm: "h-11 w-11 p-1",
  md: "h-14 w-14 p-1.5",
  lg: "h-16 w-16 p-2",
};

interface AppLogoProps {
  size?: keyof typeof containerSizes;
  className?: string;
}

export function AppLogo({ size = "sm", className }: AppLogoProps) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-xl",
        "bg-white ring-1 ring-border/70 shadow-sm",
        containerSizes[size],
        className,
      )}
    >
      <img
        src="/logo.png"
        alt="Andhra Pradesh Police logo"
        className="h-full w-full object-contain"
        draggable={false}
      />
    </span>
  );
}
