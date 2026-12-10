"use client";

import { useState } from "react";
import { niceTicks, useWidth } from "./chart-utils";

export interface LineSeries {
  name: string;
  /** A CSS colour, e.g. "var(--chart-1)". */
  color: string;
  values: number[];
}

const PAD = { top: 12, right: 64, bottom: 26, left: 36 };

/**
 * A line chart (trend over time), drawn at the container's real width. 2 px lines; for two or more
 * series a legend plus direct labels at the line ends; a crosshair tooltip on hover or touch; a
 * dashed `reference` line (e.g. capacity); and a table view.
 */
export function LineChart({ title, labels, series, reference, height = 220, format = String }: { title: string; labels: string[]; series: LineSeries[]; reference?: { name: string; values: number[] }; height?: number; format?: (n: number) => string }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const n = labels.length;
  const ticks = niceTicks(Math.max(...series.flatMap((s) => s.values), ...(reference?.values ?? [])));
  const max = ticks[ticks.length - 1];
  const plotW = width - PAD.left - PAD.right;
  const plotH = height - PAD.top - PAD.bottom;
  const x = (i: number) => PAD.left + (n <= 1 ? plotW / 2 : (i / (n - 1)) * plotW);
  const y = (v: number) => PAD.top + plotH - (v / max) * plotH;
  const path = (values: number[]) => values.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("");
  const xTicks = n > 2 ? [0, Math.floor((n - 1) / 2), n - 1] : [...Array(n).keys()];

  // Direct labels at the right end, nudged apart when they'd collide.
  const ends = series.map((s) => ({ name: s.name, color: s.color, y: y(s.values[n - 1] ?? 0) })).sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 13) ends[i].y = ends[i - 1].y + 13;

  function onPointer(event: React.PointerEvent<SVGRectElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const i = Math.round(((event.clientX - box.left) / box.width) * (n - 1));
    setHover(Math.min(n - 1, Math.max(0, i)));
  }

  return (
    <figure className="grid min-w-0 grid-cols-1 gap-3">
      {series.length > 1 && (
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground" aria-label={`${title}: legend`}>
          {series.map((s) => (
            <li key={s.name} className="flex items-center gap-1.5">
              <span aria-hidden className="h-0.5 w-4 rounded-full" style={{ background: s.color }} />
              {s.name}
            </li>
          ))}
          {reference && (
            <li className="flex items-center gap-1.5">
              <span aria-hidden className="w-4 border-t-2 border-dashed border-muted-foreground" />
              {reference.name}
            </li>
          )}
        </ul>
      )}
      <div ref={ref} className="relative w-full min-w-0">
        <svg width={width} height={height} role="img" aria-label={`${title}, ${labels[0]} to ${labels[n - 1]}`} className="block overflow-visible">
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} className="stroke-border" strokeWidth={1} />
              <text x={PAD.left - 6} y={y(t)} dy="0.32em" textAnchor="end" className="fill-muted-foreground text-[10px] tabular-nums">
                {format(t)}
              </text>
            </g>
          ))}
          {xTicks.map((i) => (
            <text key={i} x={x(i)} y={height - 6} textAnchor={i === 0 ? "start" : i === n - 1 ? "end" : "middle"} className="fill-muted-foreground text-[10px]">
              {labels[i]}
            </text>
          ))}
          {reference && <path d={path(reference.values)} fill="none" className="stroke-muted-foreground" strokeWidth={1.5} strokeDasharray="4 4" />}
          {series.map((s) => (
            <path key={s.name} d={path(s.values)} fill="none" stroke={s.color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          ))}
          {series.length <= 4 &&
            ends.map((e) => (
              <text key={e.name} x={width - PAD.right + 6} y={e.y} dy="0.32em" className="fill-foreground text-[11px] font-medium">
                {e.name}
              </text>
            ))}
          {hover !== null && (
            <g pointerEvents="none">
              <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={PAD.top + plotH} className="stroke-muted-foreground" strokeWidth={1} />
              {series.map((s) => (
                <circle key={s.name} cx={x(hover)} cy={y(s.values[hover] ?? 0)} r={4} fill={s.color} className="stroke-card" strokeWidth={2} />
              ))}
            </g>
          )}
          <rect x={PAD.left} y={PAD.top} width={plotW} height={plotH} fill="transparent" onPointerMove={onPointer} onPointerDown={onPointer} onPointerLeave={() => setHover(null)} />
        </svg>
        {hover !== null && (
          <div
            role="status"
            className="pointer-events-none absolute top-0 z-10 min-w-36 rounded-lg border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md"
            style={{ left: Math.min(Math.max(x(hover) - 72, 0), width - 150) }}
          >
            <p className="mb-1 font-medium">{labels[hover]}</p>
            {series.map((s) => (
              <p key={s.name} className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-1.5">
                  <span aria-hidden className="size-2 rounded-full" style={{ background: s.color }} />
                  {s.name}
                </span>
                <span className="tabular-nums">{format(s.values[hover] ?? 0)}</span>
              </p>
            ))}
            {reference && (
              <p className="flex justify-between gap-3 text-muted-foreground">
                <span>{reference.name}</span>
                <span className="tabular-nums">{format(reference.values[hover] ?? 0)}</span>
              </p>
            )}
          </div>
        )}
      </div>
      <ChartTable title={title} labels={labels} columns={[...series.map((s) => ({ name: s.name, values: s.values })), ...(reference ? [reference] : [])]} format={format} />
    </figure>
  );
}

/** The same numbers as a table, for screen readers and anyone who prefers figures. */
export function ChartTable({ title, labels, columns, format = String }: { title: string; labels: string[]; columns: { name: string; values: number[] }[]; format?: (n: number) => string }) {
  return (
    <details className="text-sm">
      <summary className="cursor-pointer text-xs text-muted-foreground hover:text-foreground">Show as a table</summary>
      <div className="mt-2 max-h-72 overflow-auto rounded-lg border">
        <table className="w-full text-xs">
          <caption className="sr-only">{title}</caption>
          <thead className="sticky top-0 bg-muted">
            <tr>
              <th className="px-2 py-1.5 text-left font-medium">Date</th>
              {columns.map((c) => (
                <th key={c.name} className="px-2 py-1.5 text-right font-medium">
                  {c.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {labels.map((label, i) => (
              <tr key={label + i} className="border-t">
                <td className="px-2 py-1">{label}</td>
                {columns.map((c) => (
                  <td key={c.name} className="px-2 py-1 text-right tabular-nums">
                    {format(c.values[i] ?? 0)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
