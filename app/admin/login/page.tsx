import { LogoMark } from "@/components/Logo";
import { signIn } from "./actions";
import Link from "next/link";
import { PBtn } from "@/components/Busy";
import { PasswordField } from "@/components/admin/PasswordField";

const MESSAGES: Record<string, string> = {
  invalid: "Wrong email or password.",
  rate: "Too many tries. Please wait 15 minutes and try again.",
  noaccess: "This account has no staff role yet. Ask a super admin to give you one.",
  reset: "Your password was changed. Sign in with the new one.",
  config: "The database is not connected yet (Supabase keys are missing).",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const { e } = await searchParams;
  return (
    <main className="grid min-h-dvh place-items-center bg-wash px-5">
      <div className="w-full max-w-sm rounded-2xl border border-line bg-surface card-flat p-8">
        <div className="flex items-center gap-3">
          <LogoMark className="size-12" />
          <div>
            <p className="font-display text-xl font-semibold text-ink">Rising Hope Society</p>
            <p className="text-sm text-muted">Staff sign-in</p>
          </div>
        </div>
        {e && MESSAGES[e] && <p role="alert" className={`mt-6 rounded-lg px-4 py-3 font-medium ${e === "reset" ? "bg-ok-wash text-ok-deep" : "bg-danger/10 text-danger"}`}>{MESSAGES[e]}</p>}
        <form action={signIn} className="mt-6 space-y-4">
          <div>
            <label htmlFor="email" className="text-sm font-medium text-ink">Email</label>
            <input id="email" name="email" type="email" required autoComplete="username" className="mt-2 min-h-14 w-full rounded-lg border border-line-strong px-4 py-3.5 text-ink focus:border-ink focus:shadow-[0_0_0_1px_#222] focus:outline-none" />
          </div>
          <PasswordField id="password" name="password" label="Password" autoComplete="current-password" />
          <p className="text-end"><Link href="/admin/forgot" className="text-sm font-medium text-ink underline">Forgot password?</Link></p>
          <PBtn type="submit" className="w-full btn-press h-12 rounded-lg bg-green px-6 font-medium text-white hover:bg-green-deep disabled:bg-green-disabled">Sign in</PBtn>
        </form>
        <p className="mt-5 border-t border-line pt-4 text-center"><Link href="/" className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-ink hover:underline"><span aria-hidden>←</span> Back to Home Page</Link></p>
      </div>
    </main>
  );
}
