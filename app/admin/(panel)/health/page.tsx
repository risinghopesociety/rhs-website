import { Card, H1 } from "@/components/admin/ui";
import { requireModule } from "@/lib/admin/auth";
import { cloudinarySelfTest, type Step } from "@/lib/cloudinary";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata = { title: "Site health" };

const ENV: { name: string; need: "required" | "optional"; why: string }[] = [
  { name: "NEXT_PUBLIC_SUPABASE_URL", need: "required", why: "database address" },
  { name: "NEXT_PUBLIC_SUPABASE_ANON_KEY", need: "required", why: "public database key" },
  { name: "SUPABASE_SERVICE_ROLE_KEY", need: "required", why: "needed by the membership, help, contact and verify forms" },
  { name: "CLOUDINARY_CLOUD_NAME", need: "required", why: "photos, videos, APK" },
  { name: "CLOUDINARY_API_KEY", need: "required", why: "photos, videos, APK" },
  { name: "CLOUDINARY_API_SECRET", need: "required", why: "photos, videos, APK" },
  { name: "NEXT_PUBLIC_SITE_URL", need: "optional", why: "address printed in the card's QR code (default: rhs-pk.vercel.app)" },
  { name: "NEXT_PUBLIC_TURNSTILE_SITE_KEY", need: "optional", why: "spam protection on forms" },
  { name: "TURNSTILE_SECRET_KEY", need: "optional", why: "spam protection on forms" },
];

const TABLES: [string, string][] = [
  ["profiles", "0001"], ["site_content", "0001"], ["team_members", "0001"], ["news", "0001"], ["stories", "0001"], ["works", "0001"],
  ["bank_accounts", "0001"], ["counters", "0001"], ["members", "0001"], ["charity_donations", "0001"], ["grant_requests", "0001"],
  ["contact_messages", "0001"], ["app_versions", "0001"], ["audit_log", "0001"], ["validation_rules", "0003"], ["cash_entries", "0003"], ["rate_limits", "0004"],
];

const Row = ({ s }: { s: Step }) => (
  <li className="flex gap-3 py-2.5">
    <span aria-hidden className={`mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-full text-sm font-bold ${s.ok ? "bg-ok-wash text-ok-deep" : "bg-danger/10 text-danger"}`}>{s.ok ? "✓" : "✕"}</span>
    <span className="min-w-0"><span className="font-medium text-ink">{s.step}</span><span className="sr-only">{s.ok ? " passed" : " failed"}</span>{s.detail && <span className="mt-0.5 block break-words text-sm text-ink-soft">{s.detail}</span>}</span>
  </li>
);

export default async function HealthPage() {
  await requireModule("setup");

  const env: Step[] = ENV.map((e) => {
    const has = Boolean(process.env[e.name]);
    return { step: e.name, ok: has || e.need === "optional", detail: has ? undefined : e.need === "required" ? `MISSING. ${e.why}.` : `not set (optional): ${e.why}` };
  });

  const db = createAdminClient();
  const dbSteps: Step[] = [];
  if (!db) {
    dbSteps.push({ step: "Server connection to Supabase", ok: false, detail: "Cannot connect: SUPABASE_SERVICE_ROLE_KEY or NEXT_PUBLIC_SUPABASE_URL is missing. Every public form will say “Something went wrong” until this is fixed." });
  } else {
    dbSteps.push({ step: "Server connection to Supabase", ok: true });
    for (const [t, mig] of TABLES) {
      const { error } = await db.from(t).select("*", { count: "exact", head: true });
      dbSteps.push({ step: `Table ${t}`, ok: !error, detail: error ? (error.code === "42P01" ? `Missing. Run migration ${mig} in the Supabase SQL Editor.` : `${error.code ?? ""} ${error.message}`) : undefined });
    }
    const fn = async (label: string, mig: string, call: () => PromiseLike<{ error: { code?: string; message: string } | null }>) => {
      const { error } = await call();
      dbSteps.push({ step: `Function ${label}`, ok: !error, detail: error ? (error.code === "PGRST202" || error.code === "42883" ? `Missing. Run migration ${mig}.` : `${error.code ?? ""} ${error.message}`) : undefined });
    };
    await fn("next_number (registration and case numbers)", "0001 and 0002", () => db.rpc("next_number", { p_prefix: "HEALTH-" }));
    await fn("hit_rate_limit (protects verify and forms)", "0004", () => db.rpc("hit_rate_limit", { p_key: "health-check", p_max: 1000000, p_window: "1 hour" }));
    await fn("cash_summary (cashbook totals)", "0005", () => db.rpc("cash_summary", { p_month_start: "2026-01-01" }));
    await fn("sync_member_validity", "0003", () => db.rpc("sync_member_validity"));
  }

  const cloud = await cloudinarySelfTest();
  const all = [...env, ...dbSteps, ...cloud];
  const bad = all.filter((s) => !s.ok).length;

  return (
    <>
      <H1 sub="Checks that everything this website depends on is set up. Only names and results are shown, never secret values.">System check</H1>
      <Card className="mb-6">
        <p className={`text-xl font-semibold ${bad ? "text-danger" : "text-ok-deep"}`}>{bad ? `${bad} problem${bad > 1 ? "s" : ""} found` : "Everything looks fine"}</p>
        {bad > 0 && <p className="mt-1 text-ink-soft">Fix the items marked ✕ from the top down; one problem often causes the ones below it. After changing Vercel variables, redeploy.</p>}
      </Card>
      {[["Vercel environment variables", env], ["Supabase (database)", dbSteps], ["Cloudinary (files)", cloud]].map(([title, steps]) => (
        <Card key={title as string} className="mb-6">
          <h2 className="text-xl font-bold">{title as string}</h2>
          <ul className="mt-2 divide-y divide-line">{(steps as Step[]).map((s) => <Row key={s.step} s={s} />)}</ul>
        </Card>
      ))}
    </>
  );
}
