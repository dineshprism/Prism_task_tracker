import { createFileRoute, redirect } from "@tanstack/react-router";
import { getToken } from "@/lib/auth-storage";
import { getSessionFn } from "@/server/fns";

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Prism — Your team's task command center" },
      {
        name: "description",
        content: "Real-time 3D kanban task tracker for teams. Built for admins, prism leads, and interns.",
      },
    ],
  }),
  beforeLoad: async () => {
    if (!getToken()) throw redirect({ to: "/auth" });
    const session = await getSessionFn();
    throw redirect({ to: session ? "/dashboard" : "/auth" });
  },
  component: () => null,
});
