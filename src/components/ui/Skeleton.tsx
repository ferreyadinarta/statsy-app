// Grey block standing in for content that is still loading.
export function Bone({ className = "" }: { className?: string }) {
  return <div className={`rounded-[2px] bg-[#e4dfd4] animate-pulse ${className}`} />;
}

export function CardBone({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-[4px] bg-white ${className}`} style={{ border: "1.5px solid #e4dfd4" }}>
      {children}
    </div>
  );
}

// Same frame as the signed-in pages, so nothing jumps when they arrive.
export function AppSkeleton({ mainClassName, children }: { mainClassName: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#f5f2eb]" aria-busy="true">
      <p role="status" className="sr-only">Loading</p>
      <header
        aria-hidden="true"
        className="sticky top-0 z-50 flex items-center justify-between px-4 sm:px-8 py-4"
        style={{ borderBottom: "1.5px solid #1a1714", background: "rgba(245,242,235,0.95)" }}
      >
        <span className="flex items-center gap-2">
          <span className="w-[9px] h-[9px] rounded-full bg-[#e8500a]" />
          <span style={{ fontFamily: "var(--font-head)", fontWeight: 900, fontSize: "1.2rem", letterSpacing: "-0.04em" }}>Statsy</span>
        </span>
        <span className="flex items-center gap-3 h-[34px]">
          <Bone className="w-7 h-7 !rounded-full" />
          <Bone className="h-3.5 w-32 hidden sm:block" />
        </span>
      </header>
      <main aria-hidden="true" className={`mx-auto px-4 sm:px-8 ${mainClassName}`}>{children}</main>
    </div>
  );
}

export function HeadingBone() {
  return (
    <div className="mb-7 pb-7" style={{ borderBottom: "1.5px solid #e4dfd4" }}>
      <Bone className="h-3 w-24 mb-3" />
      <Bone className="h-8 w-56 sm:w-72" />
      <Bone className="h-3.5 w-64 mt-3 max-w-full" />
    </div>
  );
}
