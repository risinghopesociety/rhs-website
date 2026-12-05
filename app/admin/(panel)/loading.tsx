import { Spinner } from "@/components/Busy";

/** Shown at once while an admin page is loading, so the menu click never feels stuck. */
export default function Loading() {
  return (
    <div role="status" aria-live="polite" className="py-4">
      <div className="fixed inset-x-0 top-0 z-50 h-1 overflow-hidden bg-green-wash"><div className="admin-bar h-full w-1/3 bg-green" /></div>
      <p className="flex items-center gap-3 text-lg font-medium text-ink"><Spinner className="size-5 text-green" />Loading…</p>
      <div className="mt-6 space-y-4" aria-hidden>
        <div className="h-8 w-1/3 animate-pulse rounded-lg bg-wash-strong" />
        <div className="h-28 animate-pulse rounded-2xl bg-wash" />
        <div className="h-28 animate-pulse rounded-2xl bg-wash" />
      </div>
    </div>
  );
}
