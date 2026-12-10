"use client";

import { useState } from "react";
import { niceTicks, useWidth } from "./chart-utils";
import { ChartTable } from "./line-chart";

const PAD = { top: 12, right: 8, bottom: 26, left: 48 };

/** Columns (magnitude per period): one hue, 4 px rounded tops on the baseline, a 2 px gap, a hover tooltip. */
export function BarChart({ title, labels, values, height = 220, format = String, color = "var(--primary)" }: { title: string; labels: string[]; values: number[]; height?: number; format?: (n: number) => string; color?: string }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const ticks = niceTicks(Math.max(...values), 2);
  const max = ticks[ticks.length - 1];
  const plotW = width - PAD.left - PAD.right;
  const plotH = height - PAD.top - PAD.bottom;
  const slot = plotW / Math.max(values.length, 1);
  const barW = Math.max(4, Math.min(40, slot - 2));
  // Labels need about 36 px each; on a narrow chart, label every other bar, counting back from the latest.
  const labelEvery = Math.ceil(36 / slot);
  const y = (v: number) => PAD.top + plotH - (v / max) * plotH;
  return (
    <figure className="grid min-w-0 grid-cols-1 gap-3">
      <div ref={ref} className="relative w-full min-w-0">
        <svg width={width} height={height} role="img" aria-label={`${title}, ${labels[0]} to ${labels[labels.length - 1]}`} className="block">
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} className="stroke-border" />
              <text x={PAD.left - 6} y={y(t)} dy="0.32em" textAnchor="end" className="fill-muted-foreground text-[10px] tabular-nums">
                {format(t)}
              </text>
            </g>
          ))}
          {values.map((v, i) => {
            const cx = PAD.left + slot * i + slot / 2;
            const top = y(Math.max(v, 0));
            const h = PAD.top + plotH - top;
            return (
              <g key={i} onPointerEnter={() => setHover(i)} onPointerDown={() => setHover(i)} onPointerLeave={() => setHover(null)}>
                <rect x={cx - slot / 2} y={PAD.top} width={slot} height={plotH} fill="transparent" />
                {h > 0 && <path d={`M${cx - barW / 2},${top + h} V${top + Math.min(4, h)} Q${cx - barW / 2},${top} ${cx - barW / 2 + Math.min(4, barW / 2)},${top} H${cx + barW / 2 - Math.min(4, barW / 2)} Q${cx + barW / 2},${top} ${cx + barW / 2},${top + Math.min(4, h)} V${top + h} Z`} fill={color} opacity={hover === null || hover === i ? 1 : 0.55} />}
                {(values.length - 1 - i) % labelEvery === 0 && (
                  <text x={cx} y={height - 6} textAnchor="middle" className="fill-muted-foreground text-[10px]">
                    {labels[i]}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
        {hover !== null && (
          <div role="status" className="pointer-events-none absolute top-0 z-10 rounded-lg border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md" style={{ left: Math.min(Math.max(PAD.left + slot * hover + slot / 2 - 60, 0), width - 130) }}>
            <p className="font-medium">{labels[hover]}</p>
            <p className="tabular-nums">{format(values[hover])}</p>
          </div>
        )}
      </div>
      <ChartTable title={title} labels={labels} columns={[{ name: title, values }]} format={format} />
    </figure>
  );
}
