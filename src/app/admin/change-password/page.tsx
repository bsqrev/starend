import Link from "next/link";
import ChangePasswordForm from "@/components/admin/change-password-form";
import { requireSession } from "@/lib/auth-guard";

export const dynamic = "force-dynamic";

export default async function ChangePasswordPage() {
  const session = await requireSession();
  const forced = session.user.mustChangePassword;

  return (
    <div className="grid min-h-screen place-items-center bg-ev-page px-4 sm:px-6 py-12 font-sans text-ev-fg">
      <div className="w-full max-w-sm">
        {!forced && (
          <Link href="/admin" className="text-[13px] text-ev-muted hover:text-ev-fg">
            Back to dashboard
          </Link>
        )}
        <p className="mt-3 text-[12px] font-medium uppercase tracking-[0.12em] text-ev-muted">{session.user.email}</p>
        <h1 className="mt-2 text-[26px] font-medium tracking-[-0.03em]">
          {forced ? "Choose your password" : "Change password"}
        </h1>
        <p className="mt-1.5 text-[14px] text-ev-muted">
          {forced
            ? "You signed in with a temporary password. Pick your own to continue. At least 12 characters."
            : "At least 12 characters. You'll stay signed in here and be signed out everywhere else."}
        </p>
        <div className="mt-8 rounded-[8px] border border-ev-panel bg-ev-surface p-6">
          <ChangePasswordForm />
        </div>
      </div>
    </div>
  );
}
