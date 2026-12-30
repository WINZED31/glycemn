import React, { useState } from 'react';

export interface ChartPoint {
  label: string;
  value: number;
}

interface GlucoseChartProps {
  points: ChartPoint[];
  targetLow?: number;
  targetHigh?: number;
  heightClass?: string;
}

export const GlucoseChart: React.FC<GlucoseChartProps> = ({
  points,
  targetLow = 70,
  targetHigh = 140,
  heightClass = 'h-36',
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const width = 320;
  const height = 112;
  const padX = 18;
  const padY = 12;

  const minVal = 40;
  const maxVal = 230;

  const mapY = (val: number) => {
    const clamped = Math.max(minVal, Math.min(maxVal, val));
    const ratio = (clamped - minVal) / (maxVal - minVal);
    return height - padY - ratio * (height - padY * 2);
  };

  const stepX = points.length > 1 ? (width - padX * 2) / (points.length - 1) : 0;
  const coords = points.map((pt, idx) => ({
    ...pt,
    x: padX + idx * stepX,
    y: mapY(pt.value),
  }));

  const polylineStr = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
  const yHigh = mapY(targetHigh);
  const yLow = mapY(targetLow);
  const bandHeight = Math.max(8, yLow - yHigh);

  const activePoint = hoveredIdx !== null ? coords[hoveredIdx] : null;

  return (
    <div className="w-full relative select-none">
      {activePoint && (
        <div
          className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 -translate-y-full rounded-md bg-on-surface text-surface-container-lowest px-2.5 py-1 text-xs font-medium whitespace-nowrap shadow-sm"
          style={{ left: `${(activePoint.x / width) * 100}%` }}
        >
          <span className="font-mono tabular-nums" dir="ltr">
            {activePoint.value} mg/dL
          </span>
          <span className="mx-1.5 opacity-60">•</span>
          <span>{activePoint.label}</span>
        </div>
      )}

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className={`w-full ${heightClass} overflow-visible`}
        role="img"
        aria-label="رسم بياني لمستويات السكر"
      >
        {/* Target zone band */}
        <rect
          x="0"
          y={yHigh}
          width={width}
          height={bandHeight}
          rx="6"
          fill="#DCFCE7"
          opacity="0.6"
        />
        <line
          x1="0"
          y1={yHigh}
          x2={width}
          y2={yHigh}
          stroke="#15803D"
          strokeWidth="1"
          strokeDasharray="3 3"
          opacity="0.5"
        />
        <line
          x1="0"
          y1={yLow}
          x2={width}
          y2={yLow}
          stroke="#15803D"
          strokeWidth="1"
          strokeDasharray="3 3"
          opacity="0.5"
        />

        {/* Subtle range labels */}
        <text
          x={width - 4}
          y={yHigh - 3}
          textAnchor="end"
          fontSize="8"
          fill="#15803D"
          fontFamily="Source Code Pro, monospace"
          opacity="0.75"
        >
          {targetHigh}
        </text>
        <text
          x={width - 4}
          y={yLow + 9}
          textAnchor="end"
          fontSize="8"
          fill="#15803D"
          fontFamily="Source Code Pro, monospace"
          opacity="0.75"
        >
          {targetLow}
        </text>

        {/* Trend polyline */}
        <polyline
          fill="none"
          stroke="#006194"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={polylineStr}
        />

        {/* Interactive data points */}
        {coords.map((c, idx) => {
          const isLast = idx === coords.length - 1;
          const color =
            c.value < targetLow
              ? '#BA1A1A'
              : c.value > targetHigh
                ? '#B45309'
                : isLast
                  ? '#006194'
                  : '#15803D';
          const isHovered = hoveredIdx === idx;
          return (
            <g
              key={`${c.label}-${idx}`}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              onFocus={() => setHoveredIdx(idx)}
              onBlur={() => setHoveredIdx(null)}
              tabIndex={0}
              className="cursor-pointer outline-none"
            >
              <circle cx={c.x} cy={c.y} r="12" fill="transparent" />
              {isHovered && <circle cx={c.x} cy={c.y} r="8" fill={color} opacity="0.18" />}
              <circle
                cx={c.x}
                cy={c.y}
                r={isHovered ? 6 : isLast || c.value < targetLow || c.value > targetHigh ? 5 : 4.5}
                fill={color}
                stroke="#FFFFFF"
                strokeWidth="1.5"
              />
            </g>
          );
        })}
      </svg>

      <div className="flex items-center justify-between text-xs text-on-surface-variant pt-2 px-1">
        {points.map((pt, idx) => (
          <button
            key={`${pt.label}-lbl-${idx}`}
            type="button"
            onClick={() => setHoveredIdx(hoveredIdx === idx ? null : idx)}
            className={`transition-colors whitespace-nowrap ${
              hoveredIdx === idx ? 'text-primary font-semibold' : 'hover:text-on-surface'
            }`}
          >
            {pt.label}
          </button>
        ))}
      </div>
    </div>
  );
};
