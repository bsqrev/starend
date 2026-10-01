import { redirect } from "next/navigation";
import BrandMark from "@/components/admin/brand-mark";
import LoginForm from "@/components/admin/login-form";
import { AuthCard, AuthFrame } from "@/components/suite-chrome/suite-auth";
import { getAdminSession } from "@/lib/auth-guard";
import { THEME_STORAGE_KEY } from "@/lib/theme";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  if (await getAdminSession()) redirect("/admin");

  return (
    <AuthFrame appName="Brandsquare" brand={{ mark: <BrandMark />, wordmark: true }} themeStorageKey={THEME_STORAGE_KEY}>
      <AuthCard title="Sign in" subtitle="Admin sign-in. Accounts are created by an admin.">
        <LoginForm />
      </AuthCard>
    </AuthFrame>
  );
}
