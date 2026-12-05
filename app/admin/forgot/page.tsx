import Link from "next/link";
import { PBtn } from "@/components/Busy";
import { AuthShell } from "@/components/admin/AuthShell";
import { requestReset } from "./actions";

const ERR: Record<string, string> = { invalid: "Enter a valid email address.", rate: "Too many requests. Try again in a few minutes.", config: "The database is not connected yet." };

export default async function ForgotPage({ searchParams }: { searchParams: Promise<{ e?: string; sent?: string }> }) {
  const { e, sent } = await searchParams;
  return (
    <AuthShell subtitle="Reset your password">
      {sent ? (
        <p role="status" className="mt-6 rounded-lg bg-ok-wash px-4 py-3 font-medium text-ok-deep">If that email belongs to a staff account, a reset link is on its way. Check your inbox (and spam).</p>
      ) : (
        <form action={requestReset} className="mt-6 space-y-4">
          {e && ERR[e] && <p role="alert" className="rounded-lg bg-danger/10 px-4 py-3 font-medium text-danger">{ERR[e]}</p>}
          <p className="text-muted">Enter your staff email. We will send you a link to choose a new password.</p>
          <div>
            <label htmlFor="email" className="text-sm font-medium text-ink">Email</label>
            <input id="email" name="email" type="email" required autoComplete="username" className="mt-2 min-h-14 w-full rounded-lg border border-line-strong px-4 py-3.5 text-ink focus:border-ink focus:shadow-[0_0_0_1px_#222] focus:outline-none" />
          </div>
          <PBtn type="submit" className="w-full btn-press h-12 rounded-lg bg-green px-6 font-medium text-white hover:bg-green-deep disabled:bg-green-disabled">Send reset link</PBtn>
        </form>
      )}
      <p className="mt-6 text-center"><Link href="/admin/login" className="text-sm font-medium text-ink underline">Back to sign in</Link></p>
    </AuthShell>
  );
}
