import { uptimeColor, type UptimeDay } from "@/lib/uptime";

function dayLabel(d: UptimeDay): string {
  if (d.uptime !== null) return `${d.uptime}% uptime`;
  return d.quiet ? "no incident reported" : "no data";
}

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
          style={{ height, background: uptimeColor(d.uptime, d.quiet) }}
          title={`${d.day}: ${dayLabel(d)}`}
        />
      ))}
    </div>
  );
}
