"use client";

import type { RiskFactor } from "@/lib/pipeline-data";

interface RiskRadarProps {
  factors: RiskFactor[];
  grade: string;
  score: number;
  size?: number;
}

const GRADE_COLORS: Record<string, { fill: string; stroke: string; glow: string }> = {
  A: { fill: "rgba(0, 255, 136, 0.15)", stroke: "#00ff88", glow: "0 0 20px rgba(0, 255, 136, 0.4)" },
  B: { fill: "rgba(68, 136, 255, 0.15)", stroke: "#4488ff", glow: "0 0 20px rgba(68, 136, 255, 0.4)" },
  C: { fill: "rgba(255, 159, 28, 0.15)", stroke: "#ff9f1c", glow: "0 0 20px rgba(255, 159, 28, 0.4)" },
  D: { fill: "rgba(255, 51, 102, 0.15)", stroke: "#ff3366", glow: "0 0 20px rgba(255, 51, 102, 0.4)" },
  F: { fill: "rgba(255, 0, 0, 0.15)", stroke: "#ff0000", glow: "0 0 20px rgba(255, 0, 0, 0.4)" },
};

export function RiskRadar({ factors, grade, score, size = 220 }: RiskRadarProps) {
  const center = size / 2;
  const maxRadius = size / 2 - 30;
  const numAxes = factors.length;
  const angleStep = (2 * Math.PI) / numAxes;
  const colors = GRADE_COLORS[grade] || GRADE_COLORS.C;

  const getPoint = (index: number, value: number) => {
    const angle = index * angleStep - Math.PI / 2;
    const r = (value / 10) * maxRadius;
    return {
      x: center + r * Math.cos(angle),
      y: center + r * Math.sin(angle),
    };
  };

  const dataPoints = factors.map((f, i) => getPoint(i, f.score));
  const dataPath = dataPoints.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ") + " Z";

  const gridLevels = [2, 4, 6, 8, 10];

  return (
    <div className="relative inline-flex flex-col items-center">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <defs>
          <filter id={`glow-${grade}`}>
            <feGaussianBlur stdDeviation="3" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {gridLevels.map((level) => {
          const gridPoints = Array.from({ length: numAxes }, (_, i) => getPoint(i, level));
          const gridPath = gridPoints.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ") + " Z";
          return (
            <path
              key={level}
              d={gridPath}
              fill="none"
              stroke="rgba(26, 34, 64, 0.6)"
              strokeWidth="0.5"
            />
          );
        })}

        {factors.map((_, i) => {
          const endPoint = getPoint(i, 10);
          return (
            <line
              key={i}
              x1={center}
              y1={center}
              x2={endPoint.x}
              y2={endPoint.y}
              stroke="rgba(26, 34, 64, 0.4)"
              strokeWidth="0.5"
            />
          );
        })}

        <path
          d={dataPath}
          fill={colors.fill}
          stroke={colors.stroke}
          strokeWidth="1.5"
          filter={`url(#glow-${grade})`}
        />

        {dataPoints.map((point, i) => (
          <circle
            key={i}
            cx={point.x}
            cy={point.y}
            r={factors[i].pass ? 3 : 2}
            fill={factors[i].pass ? colors.stroke : "#ff3366"}
            filter={`url(#glow-${grade})`}
          />
        ))}

        {factors.map((factor, i) => {
          const labelPoint = getPoint(i, 12);
          return (
            <text
              key={i}
              x={labelPoint.x}
              y={labelPoint.y}
              textAnchor="middle"
              dominantBaseline="middle"
              className="fill-[#e0e6f0]/50 text-[8px] font-mono"
            >
              {factor.name}
            </text>
          );
        })}

        <text
          x={center}
          y={center - 8}
          textAnchor="middle"
          className="fill-current text-2xl font-mono font-bold"
          style={{ fill: colors.stroke }}
        >
          {grade}
        </text>
        <text
          x={center}
          y={center + 10}
          textAnchor="middle"
          className="fill-[#e0e6f0]/50 text-[10px] font-mono"
        >
          {score}/10
        </text>
      </svg>
    </div>
  );
}
