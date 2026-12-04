export function PageHeader({ title, lead }: { title: string; lead?: string }) {
  return (
    <header className="border-b border-line bg-white">
      <div className="container-x py-10 sm:py-14">
        <h1 className="text-[1.75rem] font-bold sm:text-[2rem]">{title}</h1>
        {lead && <p className="mt-3 max-w-2xl text-base text-muted sm:text-lg">{lead}</p>}
      </div>
    </header>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-line bg-surface px-8 py-14 text-center text-base text-muted">
      {children}
    </div>
  );
}
