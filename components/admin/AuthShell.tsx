import { LogoMark } from "@/components/Logo";

export function AuthShell({ subtitle, children }: { subtitle: string; children: React.ReactNode }) {
  return (
    <main className="grid min-h-dvh place-items-center bg-wash px-5">
      <div className="w-full max-w-sm rounded-2xl border border-line bg-surface card-flat p-8">
        <div className="flex items-center gap-3">
          <LogoMark className="size-12" />
          <div>
            <p className="font-display text-xl font-semibold text-ink">Rising Hope Society</p>
            <p className="text-sm text-muted">{subtitle}</p>
          </div>
        </div>
        {children}
      </div>
    </main>
  );
}
