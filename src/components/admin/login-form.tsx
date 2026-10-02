"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/evacor-ui/button";
import { Input } from "@/components/evacor-ui/input";
import { SERVER_UNREACHABLE } from "@/lib/attempt";
import { authClient } from "@/lib/auth-client";

export default function LoginForm() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError(null);

    startTransition(async () => {
      const { error } = await authClient.signIn
        .email({
          email: String(form.get("email") ?? ""),
          password: String(form.get("password") ?? ""),
        })
        .catch(() => ({ error: { status: 0, message: SERVER_UNREACHABLE } }));
      if (error) {
        setError(error.status === 401 ? "Wrong email or password." : (error.message ?? "Couldn't sign in."));
        return;
      }
      router.replace("/admin");
      router.refresh();
    });
  }

  return (
    <form onSubmit={onSubmit} className="ev-signin-body">
      <Input name="email" type="email" autoComplete="email" placeholder="Email" aria-label="Email" required autoFocus />
      <Input
        name="password"
        type="password"
        autoComplete="current-password"
        placeholder="Password"
        aria-label="Password"
        required
      />
      {error && (
        <p role="alert" className="m-0 text-[13px] text-ind-crimson-b">
          {error}
        </p>
      )}
      <Button type="submit" variant="accent" className="ev-signin-block" disabled={pending} aria-busy={pending || undefined}>
        {pending ? "Signing in..." : "Sign in"}
      </Button>
    </form>
  );
}
