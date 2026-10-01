import Link from "next/link";
import BrandMark from "@/components/admin/brand-mark";
import ChangePasswordForm from "@/components/admin/change-password-form";
import { AuthCard, AuthFrame } from "@/components/suite-chrome/suite-auth";
import { requireSession } from "@/lib/auth-guard";
import { THEME_STORAGE_KEY } from "@/lib/theme";

export const dynamic = "force-dynamic";

export default async function ChangePasswordPage() {
  const session = await requireSession();
  const forced = session.user.mustChangePassword;

  return (
    <AuthFrame appName="Brandsquare" brand={{ mark: <BrandMark />, wordmark: true }} themeStorageKey={THEME_STORAGE_KEY}>
      <AuthCard
        title={forced ? "Choose your password" : "Change password"}
        subtitle={
          <>
            <span className="block truncate">{session.user.email}</span>
            {forced
              ? "You signed in with a temporary password. Pick your own to continue. At least 12 characters."
              : "At least 12 characters. You'll stay signed in here and be signed out everywhere else."}
          </>
        }
        footer={
          forced ? undefined : (
            <Link className="ev-signin-link" href="/admin">
              Back to dashboard
            </Link>
          )
        }
      >
        <ChangePasswordForm />
      </AuthCard>
    </AuthFrame>
  );
}
