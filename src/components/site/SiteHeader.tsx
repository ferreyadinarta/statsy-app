import Link from "next/link";

const link = "inline-flex items-center min-h-11 no-underline hover:underline underline-offset-4 text-[#3d3830]";

export default function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 flex items-center justify-between gap-4 px-5 sm:px-12 py-2.5 bg-[#f5f2eb] border-b-[1.5px] border-[#e4dfd4]">
      <Link href="/" className="flex items-center gap-2 min-h-11 no-underline">
        <span className="w-[9px] h-[9px] rounded-full flex-shrink-0 bg-[#e8500a]" />
        <span className="text-xl font-black font-head tracking-[-0.035em] text-[#1a1714]">Statsy</span>
      </Link>
      <nav aria-label="Main" className="flex items-center gap-4 sm:gap-6 text-sm">
        <Link href="/tools" className={link}>
          <span className="hidden sm:inline">Free&nbsp;</span><span className="max-sm:capitalize">tools</span>
        </Link>
        <Link href="/blog" className={link}>Blog</Link>
        <Link href="/#pricing" className={`${link} max-sm:hidden`}>Pricing</Link>
        <Link href="/login" className={`${link} max-sm:hidden`}>Log in</Link>
        {/* A full page load, so signup can see which page sent the visitor. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/signup" className="btn btn-primary no-underline">Start free</a>
      </nav>
    </header>
  );
}
