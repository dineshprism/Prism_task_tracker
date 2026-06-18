export function formatDbError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes("MONGODB_URI is not set")) {
    return "Server misconfigured: MONGODB_URI is missing. Add it in Vercel → Settings → Environment Variables.";
  }
  if (
    msg.includes("ETIMEOUT") ||
    msg.includes("ENOTFOUND") ||
    msg.includes("Server selection timed out") ||
    msg.includes("connect")
  ) {
    return "Cannot reach MongoDB. In Atlas → Network Access, allow access from anywhere (0.0.0.0/0).";
  }
  if (msg.includes("authentication failed") || msg.includes("bad auth")) {
    return "MongoDB credentials rejected. Check MONGODB_URI username/password in Vercel.";
  }
  return msg;
}
