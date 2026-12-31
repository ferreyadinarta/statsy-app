import Link from "next/link";

const LINKS = [
  ["/tools", "Free tools"],
  ["/blog", "Blog"],
  ["/#pricing", "Pricing"],
  ["https://status.statsy.page", "Status"],
  ["mailto:hello@statsy.page", "Contact"],
  ["/terms", "Terms"],
  ["/terms#privacy", "Privacy"],
];

export default function SiteFooter() {
  return (
    <footer className="flex flex-wrap items-center gap-x-6 gap-y-1 px-5 sm:px-12 py-5 border-t-[1.5px] border-[#1a1714] bg-[#f5f2eb] text-[15px] text-[#665d50]">
      <Link href="/" className="inline-flex items-center gap-2 min-h-11 no-underline text-lg font-black font-head tracking-[-0.035em] text-[#1a1714]">
        <span className="w-[9px] h-[9px] rounded-full bg-[#e8500a]" />
        Statsy
      </Link>
      {LINKS.map(([href, label]) => (
        <a key={href} href={href} className="inline-flex items-center min-h-11 no-underline hover:underline hover:text-[#1a1714] underline-offset-4">
          {label}
        </a>
      ))}
    </footer>
  );
}
