export function PageHeader({ title, lead }: { title: string; lead?: string }) {
  return (
    <header className="border-b border-line bg-gradient-to-b from-wash/70 to-paper">
      <div className="container-x py-14 sm:py-20">
        <h1 className="text-5xl font-semibold sm:text-6xl">{title}</h1>
        {lead && <p className="mt-5 max-w-2xl text-xl text-ink-soft">{lead}</p>}
      </div>
    </header>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-[1.5rem] border border-dashed border-line bg-surface px-8 py-14 text-center text-lg text-muted">
      {children}
    </div>
  );
}
