import { nameFromUrl, normalizeUrl, slugify } from "@/lib/slug";

// Shows the page taking shape while the address is typed.
export default function PagePreview({ value }: { value: string }) {
  const url = normalizeUrl(value);
  const name = url ? nameFromUrl(url) : "Your app";
  const slug = slugify(name) || "your-app";
  return (
    <div aria-hidden="true" className="hidden lg:block w-[300px] flex-shrink-0 rounded-[4px] overflow-hidden" style={{ border: "1.5px solid #e4dfd4", background: "#f5f2eb" }}>
      <p className="px-4 py-2 text-xs truncate bg-white" style={{ borderBottom: "1.5px solid #e4dfd4", color: "#665d50" }}>
        {slug}.statsy.page
      </p>
      <div className="px-4 py-5" style={{ opacity: url ? 1 : 0.55, transition: "opacity 200ms ease-out" }}>
        <p className="truncate mb-3" style={{ fontFamily: "var(--font-head)", fontWeight: 900, fontSize: "1.3rem", letterSpacing: "-0.03em", wordSpacing: "0.06em" }}>
          {name}
        </p>
        <p className="flex items-center gap-2 rounded-[3px] px-3 py-2.5 text-sm font-bold" style={{ background: "#e8f5ee", border: "1.5px solid #1a7a4a", color: "#1a7a4a" }}>
          <span className="w-2 h-2 rounded-full" style={{ background: "#1a7a4a" }} />
          All systems operational
        </p>
        {/* Matches a real page on its first day. */}
        <div className="bg-white rounded-[3px] px-3 py-3 mt-2" style={{ border: "1.5px solid #e4dfd4" }}>
          <p className="flex justify-between text-xs font-semibold mb-1">
            Website <span style={{ color: "#1a7a4a" }}>Operational</span>
          </p>
          <p className="text-xs"><strong>100%</strong> <span style={{ color: "#665d50" }}>uptime today</span></p>
        </div>
      </div>
    </div>
  );
}
