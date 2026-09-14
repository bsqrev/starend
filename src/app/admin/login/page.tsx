import { redirect } from "next/navigation";
import LoginForm from "@/components/admin/login-form";
import { getAdminSession } from "@/lib/auth-guard";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  if (await getAdminSession()) redirect("/admin");

  return (
    <div className="grid min-h-screen place-items-center bg-ev-page px-4 py-10 font-sans sm:px-6 text-ev-fg">
      <div className="w-full max-w-sm">
        <p className="text-[12px] font-medium uppercase tracking-[0.12em] text-ev-muted">Brandsquare</p>
        <h1 className="mt-2 text-[26px] font-medium tracking-[-0.03em]">Redesign previews</h1>
        <p className="mt-1.5 text-[14px] text-ev-muted">Admin sign-in. Accounts are created by an admin.</p>
        <div className="mt-8 rounded-[8px] border border-ev-panel bg-ev-surface p-5 sm:p-6">
          <LoginForm />
        </div>
      </div>
    </div>
  );
}
