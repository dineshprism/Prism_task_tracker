import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { AuthProvider } from "@/hooks/use-auth";
import { Navbar } from "@/components/Navbar";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });
    return { user: data.user };
  },
  component: () => (
    <AuthProvider>
      <div className="relative min-h-screen">
        <div className="absolute inset-0 grid-pattern -z-10 opacity-60 pointer-events-none" />
        <Navbar />
        <main className="relative">
          <Outlet />
        </main>
      </div>
    </AuthProvider>
  ),
});
