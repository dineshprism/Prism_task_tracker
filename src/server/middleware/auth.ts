import { createMiddleware } from "@tanstack/react-start";
import { bearerUserId } from "@/server/auth-utils";

export const requireAuth = createMiddleware({ type: "function" }).server(async ({ next, request }) => {
  const userId = bearerUserId(request.headers.get("Authorization"));
  if (!userId) throw new Error("Unauthorized");
  return next({ context: { userId } });
});

export const optionalAuth = createMiddleware({ type: "function" }).server(async ({ next, request }) => {
  const userId = bearerUserId(request.headers.get("Authorization"));
  return next({ context: { userId } });
});
