import { formatMoney, formatShortDate } from "@/lib/logic/money";
import type { WeekPoint } from "@/lib/logic/progress";

const STROKES = ["#e6e1da", "#b7a18a"];

export function PaceChart({ weeks, names }: { weeks: WeekPoint[]; names: string[] }) {
  if (weeks.length === 0) {
    return <p className="text-sm text-muted-foreground">The chart starts when the goal does.</p>;
  }

  const peak = Math.max(0, ...weeks.flatMap((week) => [...week.totals, week.pace ?? 0]));
  if (peak <= 0) {
    return <p className="text-sm text-muted-foreground">No income logged on this goal yet.</p>;
  }

  const width = 640;
  const height = 228;
  const pad = { l: 76, r: 20, t: 16, b: 32 };
  const innerW = width - pad.l - pad.r;
  const innerH = height - pad.t - pad.b;
  const max = peak;
  const x = (index: number) =>
    pad.l + (weeks.length === 1 ? innerW / 2 : (index / (weeks.length - 1)) * innerW);
  const y = (value: number) => pad.t + innerH - (value / max) * innerH;
  const line = (values: number[]) =>
    values.map((value, index) => `${index === 0 ? "M" : "L"}${x(index).toFixed(1)},${y(value).toFixed(1)}`).join(" ");

  const pace = weeks.map((week) => week.pace).filter((value): value is number => value != null);
  const latest = weeks.at(-1);
  const summary = names
    .map((name, index) => `${name} ${formatMoney(latest?.totals[index] ?? 0)}`)
    .join(", ");

  return (
    <figure className="grid gap-4">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`Cumulative progress. ${summary}.`}
        className="h-auto w-full"
      >
        {[0, 0.5, 1].map((step) => {
          const value = max * step;
          const yy = y(value);
          return (
            <g key={step}>
              <line x1={pad.l} x2={width - pad.r} y1={yy} y2={yy} stroke="rgba(255,255,255,0.08)" />
              <text x={pad.l - 8} y={yy + 4} textAnchor="end" fill="#9a958e" fontSize="11">
                {formatMoney(value)}
              </text>
            </g>
          );
        })}
        {pace.length === weeks.length ? (
          <path d={line(weeks.map((week) => week.pace ?? 0))} fill="none" stroke="#6a6560" strokeDasharray="4 4" strokeWidth="1.5" />
        ) : null}
        {names.map((name, series) => (
          <path
            key={name}
            d={line(weeks.map((week) => week.totals[series] ?? 0))}
            fill="none"
            stroke={STROKES[series] ?? "#e6e1da"}
            strokeWidth="1.75"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        ))}
        {[0, Math.floor((weeks.length - 1) / 2), weeks.length - 1]
          .filter((value, index, all) => all.indexOf(value) === index)
          .map((index) => {
            const anchor = index === 0 ? "start" : index === weeks.length - 1 ? "end" : "middle";
            return (
              <text key={index} x={x(index)} y={height - 8} textAnchor={anchor} fill="#9a958e" fontSize="11">
                {formatShortDate(weeks[index]!.week)}
              </text>
            );
          })}
      </svg>
      <figcaption className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
        {names.map((name, index) => (
          <span key={name} className="inline-flex items-center gap-2">
            <span className="inline-block h-px w-6" style={{ background: STROKES[index] ?? "#e6e1da" }} />
            {name}
          </span>
        ))}
        {pace.length === weeks.length ? (
          <span className="inline-flex items-center gap-2">
            <span className="inline-block h-px w-6 border-t border-dashed border-[#6a6560]" />
            Even pace
          </span>
        ) : (
          <span>Set a target date to draw the pace line.</span>
        )}
      </figcaption>
    </figure>
  );
}
