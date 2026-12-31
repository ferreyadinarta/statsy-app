import SiteFooter from "@/components/site/SiteFooter";
import SiteHeader from "@/components/site/SiteHeader";

export default function ToolsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-[#f5f2eb] text-[#1a1714]">
      <SiteHeader />
      <main className="flex-1 w-full max-w-[1180px] mx-auto px-5 sm:px-12 pt-7 sm:pt-11 pb-16 sm:pb-24">{children}</main>
      <SiteFooter />
    </div>
  );
}
