"use client";

import React, { useState } from "react";

export interface TrendPoint {
  label: string;
  subLabel?: string;
  value: number;
  secondaryValue?: number;
  highlight?: boolean;
}

export function InteractiveTrendChart({
  points,
  valuePrefix = "",
  valueSuffix = "",
  emptyLabel = "No activity recorded yet.",
}: {
  points: TrendPoint[];
  valuePrefix?: string;
  valueSuffix?: string;
  emptyLabel?: string;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (!points || points.length === 0) {
    return <p className="py-10 text-center text-xs text-[#7B7E87]">{emptyLabel}</p>;
  }

  const maxVal = Math.max(1, ...points.map((p) => p.value));
  const width = 560;
  const height = 190;
  const padX = 28;
  const padTop = 20;
  const padBottom = 34;
  const chartH = height - padTop - padBottom;
  const stepX = points.length > 1 ? (width - padX * 2) / (points.length - 1) : 0;
  const barWidth = Math.min(34, Math.max(16, (width - padX * 2) / Math.max(points.length * 2, 1)));

  const coords = points.map((p, i) => {
    const x = points.length === 1 ? width / 2 : padX + i * stepX;
    const ratio = p.value / maxVal;
    const y = padTop + chartH - ratio * chartH;
    return { x, y, barH: Math.max(4, ratio * chartH), point: p };
  });

  const linePath = coords
    .map((c, i) => `${i === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(" ");

  const areaPath =
    coords.length > 0
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padTop + chartH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padTop + chartH).toFixed(1)} Z`
      : "";

  const activeCoord = hoveredIdx !== null ? coords[hoveredIdx] : null;

  return (
    <div className="relative w-full select-none">
      {activeCoord && (
        <div className="mb-2 flex items-center justify-between rounded-lg border border-[#FFE1D7] bg-[#FFF8F5] px-3 py-1.5 text-xs">
          <span className="font-bold text-[#101010]">
            {activeCoord.point.label} {activeCoord.point.subLabel ? `(${activeCoord.point.subLabel})` : ""}
          </span>
          <span className="font-extrabold tabular-nums text-[#FF5830]">
            {valuePrefix}
            {activeCoord.point.value.toLocaleString()}
            {valueSuffix}
          </span>
        </div>
      )}

      <svg viewBox={`0 0 ${width} ${height}`} className="h-52 w-full overflow-visible">
        <defs>
          <linearGradient id="netcoderAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FF5830" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#FF5830" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {/* Horizontal Gridlines */}
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const y = padTop + chartH - t * chartH;
          return (
            <line
              key={t}
              x1={padX - 10}
              x2={width - padX + 10}
              y1={y}
              y2={y}
              stroke="#E5E7EB"
              strokeDasharray={t === 0 ? undefined : "3 4"}
              strokeWidth="1"
            />
          );
        })}

        {/* Area Fill */}
        {areaPath && <path d={areaPath} fill="url(#netcoderAreaGrad)" />}

        {/* Bars */}
        {coords.map((c, i) => {
          const isActive = hoveredIdx === i || c.point.highlight;
          return (
            <g
              key={i}
              onMouseEnter={() => setHoveredIdx(i)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-pointer"
            >
              <rect
                x={c.x - barWidth / 2}
                y={padTop + chartH - c.barH}
                width={barWidth}
                height={c.barH}
                rx={6}
                fill={isActive ? "#FF5830" : "#101010"}
                fillOpacity={hoveredIdx === i ? 0.9 : c.point.highlight ? 0.8 : 0.14}
              />
              <text
                x={c.x}
                y={height - 14}
                textAnchor="middle"
                className="fill-[#6B7280] text-[10px] font-semibold"
              >
                {c.point.label}
              </text>
              {c.point.subLabel && (
                <text
                  x={c.x}
                  y={height - 2}
                  textAnchor="middle"
                  className="fill-[#9CA3AF] text-[9px] font-medium"
                >
                  {c.point.subLabel}
                </text>
              )}
            </g>
          );
        })}

        {/* Trend Line */}
        <path d={linePath} fill="none" stroke="#FF5830" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />

        {/* Data Points */}
        {coords.map((c, i) => (
          <circle
            key={`dot-${i}`}
            cx={c.x}
            cy={c.y}
            r={hoveredIdx === i ? 5.5 : 3.8}
            fill="#FFFFFF"
            stroke="#FF5830"
            strokeWidth="2.5"
            className="pointer-events-none transition-all"
          />
        ))}
      </svg>
    </div>
  );
}

export interface DonutSlice {
  label: string;
  value: number;
  color: string;
}

export function DonutBreakdownChart({
  slices,
  centerValue,
  centerLabel,
}: {
  slices: DonutSlice[];
  centerValue: string | number;
  centerLabel: string;
}) {
  const total = Math.max(
    0,
    slices.reduce((acc, s) => acc + Math.max(0, s.value), 0)
  );
  const size = 148;
  const strokeWidth = 18;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  let offset = 0;

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row">
      <div className="relative flex h-[148px] w-[148px] shrink-0 items-center justify-center">
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#F1F2F4"
            strokeWidth={strokeWidth}
          />
          {total > 0 &&
            slices.map((s) => {
              if (s.value <= 0) return null;
              const segLen = (s.value / total) * circumference;
              const dashArray = `${segLen} ${circumference - segLen}`;
              const dashOffset = -offset;
              offset += segLen;
              return (
                <circle
                  key={s.label}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={strokeWidth}
                  strokeDasharray={dashArray}
                  strokeDashoffset={dashOffset}
                  strokeLinecap="butt"
                />
              );
            })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-xl font-extrabold tabular-nums text-[#101010]">{centerValue}</span>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#7B7E87]">{centerLabel}</span>
        </div>
      </div>

      <div className="w-full flex-1 space-y-2">
        {slices.map((s) => {
          const pct = total > 0 ? Math.round((s.value / total) * 100) : 0;
          return (
            <div key={s.label} className="flex items-center justify-between gap-3 rounded-lg bg-[#FAFAFA] px-3 py-2 text-xs">
              <span className="flex items-center gap-2 truncate font-semibold text-[#101010]">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: s.color }} />
                <span className="truncate capitalize">{s.label.replace(/_/g, " ")}</span>
              </span>
              <span className="shrink-0 font-bold tabular-nums text-[#52545A]">
                {s.value.toLocaleString()} <span className="text-[10px] font-medium text-[#9CA3AF]">({pct}%)</span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function HorizontalBarChart({
  items,
  valuePrefix = "",
  valueSuffix = "",
}: {
  items: Array<{ label: string; subLabel?: string; value: number; color?: string }>;
  valuePrefix?: string;
  valueSuffix?: string;
}) {
  const max = Math.max(1, ...items.map((i) => i.value));

  return (
    <div className="space-y-3">
      {items.map((item, idx) => {
        const pct = Math.max(4, Math.round((item.value / max) * 100));
        return (
          <div key={`${item.label}-${idx}`} className="space-y-1">
            <div className="flex items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <p className="truncate font-semibold text-[#101010]">{item.label}</p>
                {item.subLabel && <p className="text-[10px] text-[#7B7E87]">{item.subLabel}</p>}
              </div>
              <span className="shrink-0 font-extrabold tabular-nums text-[#101010]">
                {valuePrefix}
                {item.value.toLocaleString()}
                {valueSuffix}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#F1F2F4]">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${Math.min(100, pct)}%`,
                  backgroundColor: item.color || (idx === 0 ? "#FF5830" : "#101010"),
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
