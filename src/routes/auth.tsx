import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AppLogo } from "@/components/AppLogo";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { getToken, setToken } from "@/lib/auth-storage";
import { getSessionFn, signInFn, signUpFn } from "@/server/fns";

export const Route = createFileRoute("/auth")({
  ssr: false,
  head: () => ({ meta: [{ title: "Sign in — Prism" }] }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (getToken()) {
      getSessionFn().then((s) => {
        if (s) navigate({ to: "/dashboard", replace: true });
      });
    }
  }, [navigate]);

  const handleEmail = async (mode: "signin" | "signup", e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email"));
    const password = String(form.get("password"));
    const fullName = String(form.get("name") ?? "");
    setLoading(true);
    try {
      const result =
        mode === "signup"
          ? await signUpFn({ data: { email, password, fullName } })
          : await signInFn({ data: { email, password } });
      setToken(result.token);
      toast.success(mode === "signup" ? "Account created — welcome!" : "Signed in");
      navigate({ to: "/dashboard", replace: true });
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : typeof err === "object" && err && "message" in err
            ? String((err as { message: unknown }).message)
            : "Authentication failed";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center px-4 py-8">
      <div className="absolute inset-0 grid-pattern -z-10 opacity-50" />
      <Card className="relative glass-strong w-full max-w-md p-8 shadow-card-hover">
        <Link to="/" className="flex items-center justify-center gap-3 mb-2 group">
          <AppLogo size="md" className="shadow-glow-violet group-hover:scale-105 transition-transform" />
          <h1 className="text-3xl font-bold tracking-tight text-aurora">Prism</h1>
        </Link>
        <p className="text-center text-sm text-muted-foreground mb-8">
          Your team's task command center
        </p>

        <Tabs defaultValue="signin">
          <TabsList className="grid grid-cols-2 w-full mb-4 bg-muted/50">
            <TabsTrigger value="signin">Sign in</TabsTrigger>
            <TabsTrigger value="signup">Sign up</TabsTrigger>
          </TabsList>
          <TabsContent value="signin">
            <form onSubmit={(e) => handleEmail("signin", e)} className="space-y-3">
              <div>
                <Label htmlFor="si-email">Email</Label>
                <Input id="si-email" name="email" type="email" required autoComplete="email" />
              </div>
              <div>
                <Label htmlFor="si-pw">Password</Label>
                <Input
                  id="si-pw"
                  name="password"
                  type="password"
                  required
                  autoComplete="current-password"
                />
              </div>
              <Button type="submit" className="w-full h-11 bg-aurora shadow-glow-violet" disabled={loading}>
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Sign in"}
              </Button>
            </form>
          </TabsContent>
          <TabsContent value="signup">
            <form onSubmit={(e) => handleEmail("signup", e)} className="space-y-3">
              <div>
                <Label htmlFor="su-name">Full name</Label>
                <Input id="su-name" name="name" required />
              </div>
              <div>
                <Label htmlFor="su-email">Email</Label>
                <Input id="su-email" name="email" type="email" required autoComplete="email" />
              </div>
              <div>
                <Label htmlFor="su-pw">Password (min 6)</Label>
                <Input
                  id="su-pw"
                  name="password"
                  type="password"
                  minLength={6}
                  required
                  autoComplete="new-password"
                />
              </div>
              <Button type="submit" className="w-full h-11 bg-aurora shadow-glow-violet" disabled={loading}>
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Create account"}
              </Button>
            </form>
          </TabsContent>
        </Tabs>

        <div className="mt-6 rounded-lg border border-border bg-muted/40 p-3 text-xs">
          <p className="font-semibold text-foreground mb-1.5">
            Demo accounts{" "}
            <span className="text-muted-foreground font-normal">
              (password: <code className="font-mono">Password123!</code>)
            </span>
          </p>
          <ul className="space-y-0.5 text-muted-foreground font-mono text-[11px]">
            <li>
              <span className="text-magenta">admin</span> · admin@prism.app
            </li>
            <li>
              <span className="text-primary">prism</span> · priya@prism.app · rahul@prism.app
            </li>
            <li>
              <span className="text-cyan">intern</span> · intern.neha@prism.app · intern.sara@prism.app
            </li>
          </ul>
        </div>
      </Card>
    </div>
  );
}
