import { LogoMark } from "@/components/Logo";
import { signIn } from "./actions";
import { PBtn } from "@/components/Busy";

const MESSAGES: Record<string, string> = {
  invalid: "Wrong email or password.",
  noaccess: "This account has no staff role yet. Ask a super admin to give you one.",
  config: "The database is not connected yet (Supabase keys are missing).",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const { e } = await searchParams;
  return (
    <main className="grid min-h-dvh place-items-center px-5">
      <div className="w-full max-w-sm rounded-[1.75rem] border border-line bg-surface card-gloss p-8 card-gloss shadow-xl shadow-ink/5">
        <div className="flex items-center gap-3">
          <LogoMark className="size-12" />
          <div>
            <p className="font-display text-xl font-semibold text-ink">Rising Hope Society</p>
            <p className="text-sm text-muted">Staff sign-in</p>
          </div>
        </div>
        {e && MESSAGES[e] && <p role="alert" className="mt-6 rounded-2xl bg-danger/10 px-4 py-3 font-medium text-danger">{MESSAGES[e]}</p>}
        <form action={signIn} className="mt-6 space-y-4">
          <div>
            <label htmlFor="email" className="font-medium text-ink">Email</label>
            <input id="email" name="email" type="email" required autoComplete="username" className="mt-2 w-full rounded-2xl border border-line px-4 py-3 text-ink focus:border-ink focus:outline-none" />
          </div>
          <div>
            <label htmlFor="password" className="font-medium text-ink">Password</label>
            <input id="password" name="password" type="password" required autoComplete="current-password" className="mt-2 w-full rounded-2xl border border-line px-4 py-3 text-ink focus:border-ink focus:outline-none" />
          </div>
          <PBtn type="submit" className="gloss w-full rounded-xl bg-green px-6 py-3.5 font-semibold text-white hover:bg-green-deep">Sign in</PBtn>
        </form>
      </div>
    </main>
  );
}
