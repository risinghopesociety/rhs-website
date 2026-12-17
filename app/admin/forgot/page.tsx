import Link from "next/link";
import { PBtn } from "@/components/Busy";
import { AuthShell } from "@/components/admin/AuthShell";
import { PasswordField } from "@/components/admin/PasswordField";
import { requestCode, resetWithCode } from "./actions";

const ERR: Record<string, string> = {
  invalid: "Enter a valid email address.",
  rate: "Too many tries. Wait a few minutes and try again.",
  config: "The database is not connected yet.",
  code: "Enter the numeric code from the email.",
  short: "Use at least 8 characters for the new password.",
  match: "The two passwords are not the same.",
  bad: "That code is wrong or has expired. Check the email or go back and ask for a new code.",
  fail: "Could not change the password. Ask for a new code.",
};
const btn = "w-full btn-press h-12 rounded-lg bg-green px-6 font-medium text-white hover:bg-green-deep disabled:bg-green-disabled";
const input = "mt-2 min-h-14 w-full rounded-lg border border-line-strong px-4 py-3.5 text-ink focus:border-ink focus:shadow-[0_0_0_1px_#222] focus:outline-none";

export default async function ForgotPage({ searchParams }: { searchParams: Promise<{ e?: string; step?: string; email?: string }> }) {
  const { e, step, email } = await searchParams;
  const err = e && ERR[e] ? <p role="alert" className="rounded-lg bg-danger/10 px-4 py-3 font-medium text-danger">{ERR[e]}</p> : null;
  return (
    <AuthShell subtitle="Reset your password">
      {step === "code" && email ? (
        <form action={resetWithCode} className="mt-6 space-y-4">
          {err}
          <p className="text-muted">If <b className="text-ink">{email}</b> is a staff account, we emailed it a code. Enter it below with your new password.</p>
          <input type="hidden" name="email" value={email} />
          <div>
            <label htmlFor="code" className="text-sm font-medium text-ink">Code from email</label>
            <input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" required maxLength={10} dir="ltr" className={`${input} tracking-[0.3em]`} />
          </div>
          <PasswordField id="password" name="password" label="New password" autoComplete="new-password" minLength={8} />
          <PasswordField id="again" name="again" label="Repeat new password" autoComplete="new-password" minLength={8} />
          <PBtn type="submit" className={btn}>Change password</PBtn>
          <p className="text-center text-sm text-muted">No email? Check spam, or <Link href="/admin/forgot" className="font-medium text-ink underline">send a new code</Link>.</p>
        </form>
      ) : (
        <form action={requestCode} className="mt-6 space-y-4">
          {err}
          <p className="text-muted">Enter your staff email. We will email you a one-time code.</p>
          <div>
            <label htmlFor="email" className="text-sm font-medium text-ink">Email</label>
            <input id="email" name="email" type="email" required autoComplete="username" className={input} />
          </div>
          <PBtn type="submit" className={btn}>Send code</PBtn>
        </form>
      )}
      <p className="mt-6 flex flex-wrap items-center justify-center gap-x-5 text-center"><Link href="/admin/login" className="inline-flex min-h-11 items-center text-sm font-medium text-ink underline">Back to sign in</Link><Link href="/" className="inline-flex min-h-11 items-center text-sm font-medium text-ink underline">Home Page</Link></p>
    </AuthShell>
  );
}
