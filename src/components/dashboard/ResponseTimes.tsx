import { formatMs } from "@/lib/time";
import { responseChartDays, responsePath, type ResponseDay } from "@/lib/uptime";

const WIDTH = 600;
const HEIGHT = 64;

function dayLabel(day: string): string {
  return new Date(day).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

export default function ResponseTimes({ days: allDays, serviceName }: { days?: ResponseDay[]; serviceName: string }) {
  const days = responseChartDays(allDays);
  if (days.length === 0) return null;
  const measured = days.flatMap((d) => (d.ms === null ? [] : [d.ms]));
  const fastest = Math.min(...measured);
  const slowest = Math.max(...measured);
  const latest = days.findLast((d) => d.ms !== null)!;
  const slot = WIDTH / (days.length - 1);
  const range = `Fastest day ${formatMs(fastest)}, slowest day ${formatMs(slowest)}`;

  return (
    <details className="mt-1.5 text-xs" style={{ color: "#665d50" }}>
      <summary className="cursor-pointer w-fit py-1 pointer-coarse:py-3 hover:text-[#1a1714]">Response times</summary>
      <div className="pt-1.5">
        <p>{range}</p>
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          preserveAspectRatio="none"
          className="block w-full h-16 mt-2 overflow-visible"
          style={{ borderBottom: "1px solid #e4dfd4" }}
          role="img"
          aria-label={`Average response time of ${serviceName} per day, ${dayLabel(days[0].day)} to ${dayLabel(days.at(-1)!.day)}. ${range}, latest ${formatMs(latest.ms!)} on ${dayLabel(latest.day)}.`}
        >
          <path
            d={responsePath(days, Math.max(slowest, 1), WIDTH, HEIGHT)}
            fill="none"
            stroke="#1a1714"
            strokeWidth={1.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
          {days.map((d, i) => (
            <rect key={d.day} x={(i - 0.5) * slot} y={0} width={slot} height={HEIGHT} fill="transparent">
              <title>{`${dayLabel(d.day)}: ${d.ms === null ? "no data" : `${formatMs(d.ms)} average`}`}</title>
            </rect>
          ))}
        </svg>
        <div className="flex justify-between mt-1.5">
          <span>{dayLabel(days[0].day)}</span>
          <span>{dayLabel(days.at(-1)!.day)}</span>
        </div>
      </div>
    </details>
  );
}
