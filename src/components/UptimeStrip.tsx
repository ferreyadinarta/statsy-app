import { uptimeColor, type UptimeDay } from "@/lib/uptime";

export default function UptimeStrip({ days, height = 20 }: { days: UptimeDay[]; height?: number }) {
  const known = days.filter((d) => d.uptime !== null).length;
  return (
    <div
      className="flex items-end w-full gap-[2px]"
      style={{ height }}
      role="img"
      aria-label={`Daily uptime for the last ${days.length} days, ${known} with data`}
    >
      {days.map((d, i) => (
        <span
          key={d.day}
          // Phones only have room for the last 30 days.
          className={`flex-1 min-w-0 rounded-[1px] ${i < days.length - 30 ? "hidden sm:block" : ""}`}
          // Days without data stay short, so a new page doesn't look broken.
          style={{ height: d.uptime === null ? 4 : height, background: uptimeColor(d.uptime) }}
          title={`${d.day}: ${d.uptime === null ? "no data" : `${d.uptime}% uptime`}`}
        />
      ))}
    </div>
  );
}
