import { Link } from "@tanstack/react-router";
import { LayoutDashboard, Users, LogOut } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { UserAvatar } from "@/components/UserAvatar";
import { AppLogo } from "@/components/AppLogo";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export function Navbar() {
  const { user, signOut, roles } = useAuth();
  const [profile, setProfile] = useState<{ full_name: string; avatar_url: string | null } | null>(null);

  useEffect(() => {
    if (!user) return;
    supabase.from("profiles").select("full_name, avatar_url").eq("id", user.id).maybeSingle().then(({ data }) => {
      if (data) setProfile(data);
    });
  }, [user?.id]);

  const role = roles[0] ?? "intern";
  const roleStyles: Record<string, string> = {
    admin: "bg-magenta/20 text-magenta border-magenta/40",
    prism: "bg-violet/20 text-primary border-primary/40",
    intern: "bg-cyan/20 text-cyan border-cyan/40",
  };

  return (
    <header className="sticky top-0 z-40 glass-strong border-b border-border/40">
      <div className="max-w-[1600px] mx-auto flex items-center gap-6 px-6 h-16">
        <Link to="/dashboard" className="flex items-center gap-2.5 group">
          <AppLogo className="group-hover:scale-105 transition-transform shadow-sm" />
          <span className="font-display font-bold text-xl tracking-tight text-aurora">Prism</span>
        </Link>

        <nav className="hidden md:flex items-center gap-1 ml-4">
          <NavLink to="/dashboard" icon={<LayoutDashboard className="h-4 w-4" />} label="Board" />
          <NavLink to="/teams" icon={<Users className="h-4 w-4" />} label="Teams" />
        </nav>

        <div className="ml-auto flex items-center gap-3">
          <span className={`hidden sm:inline-flex text-[10px] font-semibold uppercase tracking-widest px-2.5 py-1 rounded-full border ${roleStyles[role]}`}>{role}</span>
          <UserAvatar userId={user?.id} name={profile?.full_name ?? user?.email} avatarUrl={profile?.avatar_url} size="sm" ring />
          <Button variant="ghost" size="icon" onClick={signOut} aria-label="Sign out">
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </header>
  );
}

function NavLink({ to, icon, label }: { to: string; icon: React.ReactNode; label: string }) {
  return (
    <Link
      to={to}
      activeProps={{ className: "bg-primary/15 text-primary shadow-glow-violet/30" }}
      inactiveProps={{ className: "text-muted-foreground hover:text-foreground hover:bg-white/5" }}
      className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all"
    >
      {icon} {label}
    </Link>
  );
}
