"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type FieldPath } from "react-hook-form";
import { changePassword } from "@/app/admin/change-password/actions";
import { Button } from "@/components/evacor-ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/evacor-ui/form";
import { Input } from "@/components/evacor-ui/input";
import { changePasswordSchema, type ChangePasswordInput } from "@/lib/validation/password";
import { attempt } from "@/lib/attempt";

const FIELDS: { name: FieldPath<ChangePasswordInput>; label: string; autoComplete: string }[] = [
  { name: "currentPassword", label: "Current password", autoComplete: "current-password" },
  { name: "newPassword", label: "New password", autoComplete: "new-password" },
  { name: "confirmPassword", label: "Confirm new password", autoComplete: "new-password" },
];

export default function ChangePasswordForm() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const form = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  });

  const onSubmit = form.handleSubmit((values) => {
    setError(null);
    startTransition(async () => {
      const result = await attempt(() => changePassword(values));
      if (!result.ok) {
        for (const [path, message] of Object.entries(result.fieldErrors ?? {})) {
          form.setError(path as FieldPath<ChangePasswordInput>, { message });
        }
        setError(result.error);
        return;
      }
      router.replace("/admin");
      router.refresh();
    });
  });

  return (
    <Form {...form}>
      <form onSubmit={onSubmit} className="ev-signin-body" noValidate>
        {FIELDS.map(({ name, label, autoComplete }) => (
          <FormField
            key={name}
            control={form.control}
            name={name}
            render={({ field }) => (
              <FormItem>
                <FormLabel>{label}</FormLabel>
                <FormControl>
                  <Input type="password" autoComplete={autoComplete} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        ))}
        {error && (
          <p role="alert" className="m-0 text-[13px] text-ind-crimson-b">
            {error}
          </p>
        )}
        <Button type="submit" variant="accent" className="ev-signin-block" disabled={pending} aria-busy={pending || undefined}>
          {pending ? "Saving..." : "Save password"}
        </Button>
      </form>
    </Form>
  );
}
