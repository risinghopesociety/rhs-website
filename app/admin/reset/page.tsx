import { redirect } from "next/navigation";
import { PBtn } from "@/components/Busy";
import { AuthShell } from "@/components/admin/AuthShell";
import { PasswordField } from "@/components/admin/PasswordField";
import { createClient } from "@/lib/supabase/server";
import { setNewPassword } from "./actions";

const ERR: Record<string, string> = { short: "Use at least 8 characters.", match: "The two passwords are not the same.", fail: "Could not change the password. Ask for a new reset link." };

export default async function ResetPage({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const { e } = await searchParams;
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) redirect("/admin/login?e=config");
  const { data } = await (await createClient()).auth.getUser();
  if (!data.user) redirect("/admin/login?e=link");
  return (
    <AuthShell subtitle="Choose a new password">
      <form action={setNewPassword} className="mt-6 space-y-4">
        {e && ERR[e] && <p role="alert" className="rounded-lg bg-danger/10 px-4 py-3 font-medium text-danger">{ERR[e]}</p>}
        <PasswordField id="password" name="password" label="New password" autoComplete="new-password" minLength={8} />
        <PasswordField id="again" name="again" label="Repeat new password" autoComplete="new-password" minLength={8} />
        <PBtn type="submit" className="w-full btn-press h-12 rounded-lg bg-green px-6 font-medium text-white hover:bg-green-deep disabled:bg-green-disabled">Change password</PBtn>
      </form>
    </AuthShell>
  );
}
