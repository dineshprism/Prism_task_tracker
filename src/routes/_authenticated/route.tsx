import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { AuthProvider } from "@/hooks/use-auth";
import { Navbar } from "@/components/Navbar";
import { getToken } from "@/lib/auth-storage";
import { getSessionFn } from "@/server/fns";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    if (!getToken()) throw redirect({ to: "/auth" });
    const session = await getSessionFn();
    if (!session) throw redirect({ to: "/auth" });
    return { user: session.user };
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
