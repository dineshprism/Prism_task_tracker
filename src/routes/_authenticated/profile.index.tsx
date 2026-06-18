import { createFileRoute, redirect } from "@tanstack/react-router";
import { getToken } from "@/lib/auth-storage";
import { getSessionFn } from "@/server/fns";

export const Route = createFileRoute("/_authenticated/profile/")({
  ssr: false,
  beforeLoad: async () => {
    if (!getToken()) throw redirect({ to: "/auth" });
    const session = await getSessionFn();
    if (session?.user) throw redirect({ to: "/profile/$userId", params: { userId: session.user.id } });
    throw redirect({ to: "/auth" });
  },
  component: () => null,
});
