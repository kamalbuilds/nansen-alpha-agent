"use client";

import { getPipelinePhases, getPipelineMetrics, getEndpointDistribution } from "@/lib/pipeline-data";

const PHASE_META: Record<string, { icon: string; desc: string; output: string }> = {
  Discovery: {
    icon: "D",
    desc: "Token screener, search, trending scan",
    output: "5 tokens identified across 2 chains",
  },
  "Token Deep Dive": {
    icon: "T",
    desc: "Indicators, flows, buy/sell, holders analysis",
    output: "Price action + volume signals extracted",
  },
  "Whale Profiling": {
    icon: "W",
    desc: "Wallet profiler, SM trades, holdings",
    output: "4 whales profiled, 3 clusters detected",
  },
  "Derivatives Intel": {
    icon: "I",
    desc: "Options flow, funding rates, exposure",
    output: "Derivatives exposure mapped",
  },
  "Risk Assessment": {
    icon: "R",
    desc: "8-factor scoring, grade assignment",
    output: "Risk grades: 2A, 1B, 1C, 1D assigned",
  },
  "AI Analysis": {
    icon: "A",
    desc: "LLM synthesis of all signals",
    output: "AI synthesis (partial, error recovery)",
  },
  Execution: {
    icon: "E",
    desc: "Trade quotes, execution strategy",
    output: "Final recommendations output",
  },
};

export function PipelineFlow() {
  const phases = getPipelinePhases();
  const metrics = getPipelineMetrics();
  const endpoints = getEndpointDistribution();
  const maxDuration = Math.max(...phases.map((p) => parseFloat(p.duration)));
  const totalDuration = phases.reduce((s, p) => s + parseFloat(p.duration), 0);

  return (
    <div className="space-y-5">
      {/* Metric Cards */}
      <div className="grid grid-cols-4 gap-3">
        <MetricCard icon="zap" label="Total API Calls" value="52" sub="Real Nansen endpoints" accent="green" />
        <MetricCard icon="link" label="Unique Endpoints" value="15" sub="Across 7 phases" accent="blue" />
        <MetricCard icon="clock" label="Pipeline Duration" value="115.6s" sub="End-to-end execution" accent="cyan" />
        <MetricCard icon="signal" label="Avg Latency" value="2.2s" sub="Per API call" accent="purple" />
      </div>

      {/* Pipeline Waterfall */}
      <div className="bg-[#080d1a] border border-[#1a2240] rounded-xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-[#1a2240]">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-[#00ff88] shadow-[0_0_6px_#00ff8880]" />
            <span className="text-xs font-mono font-bold text-[#e0e6f0]/60 uppercase tracking-wider">
              Pipeline Execution Flow
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-[9px] font-mono text-[#00ff88]/40">6 complete</span>
            <span className="text-[9px] font-mono text-[#ff9f1c]/40">1 partial</span>
          </div>
        </div>

        {/* Phases */}
        <div className="relative">
          {/* Vertical timeline line */}
          <div className="absolute left-[29px] top-0 bottom-0 w-px bg-gradient-to-b from-[#4488ff]/20 via-[#00ff88]/15 to-[#4488ff]/10" />

          {phases.map((phase, i) => {
            const duration = parseFloat(phase.duration);
            const pct = (duration / totalDuration) * 100;
            const barWidth = Math.max((duration / maxDuration) * 100, 8);
            const isError = phase.status === "error";
            const meta = PHASE_META[phase.name] || { icon: "?", desc: "", output: "" };
            const cumulative = phases.slice(0, i + 1).reduce((s, p) => s + parseFloat(p.duration), 0);

            return (
              <div key={phase.name}>
                <div className="group flex items-center gap-0 px-3 py-2.5 hover:bg-[#0f1528]/60 transition-colors relative">
                  {/* Timeline node */}
                  <div className="relative z-10 shrink-0 w-[34px] flex justify-center">
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-mono font-bold border ${
                        isError
                          ? "bg-[#ff9f1c]/10 border-[#ff9f1c]/30 text-[#ff9f1c]"
                          : "bg-[#00ff88]/8 border-[#00ff88]/20 text-[#00ff88]/80"
                      }`}
                    >
                      {i + 1}
                    </div>
                  </div>

                  {/* Phase info */}
                  <div className="w-36 shrink-0 pl-2">
                    <div className="text-[11px] font-mono font-bold text-[#e0e6f0]/80 leading-tight">{phase.name}</div>
                    <div className="text-[8px] font-mono text-[#e0e6f0]/25 leading-tight mt-0.5">{meta.desc}</div>
                  </div>

                  {/* Duration bar */}
                  <div className="flex-1 px-3">
                    <div className="h-7 bg-[#0f1528] rounded relative overflow-hidden">
                      <div
                        className="h-full rounded transition-all duration-1000 relative"
                        style={{
                          width: `${barWidth}%`,
                          background: isError
                            ? "linear-gradient(90deg, rgba(255,159,28,0.2), rgba(255,159,28,0.4))"
                            : `linear-gradient(90deg, rgba(0,255,136,0.1), rgba(68,136,255,${0.15 + pct * 0.005}))`,
                          borderLeft: isError ? "2px solid #ff9f1c" : "2px solid #00ff88",
                        }}
                      >
                        {/* Animated shimmer */}
                        <div
                          className="absolute inset-0 opacity-30"
                          style={{
                            background:
                              "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.02) 50%, transparent 100%)",
                            animation: "shimmer 3s ease-in-out infinite",
                          }}
                        />
                        {/* Inner label */}
                        <div className="absolute inset-0 flex items-center px-2">
                          <span className="text-[8px] font-mono text-[#e0e6f0]/40 truncate">{meta.output}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Stats */}
                  <div className="flex items-center gap-2.5 shrink-0">
                    <div className="text-right w-14">
                      <div
                        className={`text-xs font-mono font-bold tabular-nums ${isError ? "text-[#ff9f1c]" : "text-[#00ff88]/80"}`}
                      >
                        {phase.duration}
                      </div>
                      <div className="text-[8px] font-mono text-[#e0e6f0]/20 tabular-nums">{pct.toFixed(0)}% time</div>
                    </div>
                    <div className="bg-[#4488ff]/8 border border-[#4488ff]/12 rounded px-1.5 py-0.5 w-14 text-center">
                      <span className="text-[10px] font-mono font-bold text-[#4488ff]/70 tabular-nums">
                        {phase.calls}
                      </span>
                      <span className="text-[8px] font-mono text-[#4488ff]/30 ml-0.5">calls</span>
                    </div>
                    <div
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        isError
                          ? "bg-[#ff9f1c] shadow-[0_0_4px_rgba(255,159,28,0.6)]"
                          : "bg-[#00ff88] shadow-[0_0_4px_rgba(0,255,136,0.5)]"
                      }`}
                    />
                  </div>
                </div>

                {/* Flow connector with output annotation */}
                {i < phases.length - 1 && (
                  <div className="relative flex items-center py-0 pl-[29px]">
                    <div className="relative z-10 w-px h-1.5 bg-[#4488ff]/10" />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Timeline footer */}
        <div className="px-5 py-2.5 border-t border-[#1a2240] flex items-center gap-3">
          <div className="flex items-center gap-4 text-[9px] font-mono text-[#e0e6f0]/20">
            <span>Heaviest: Whale Profiling (28.1%)</span>
            <span className="text-[#1a2240]">|</span>
            <span>Fastest: AI Analysis (1.3%)</span>
            <span className="text-[#1a2240]">|</span>
            <span>Most calls: Whale Profiling (17)</span>
          </div>
          <div className="flex-1" />
          <div className="text-[9px] font-mono text-[#e0e6f0]/15">{totalDuration.toFixed(1)}s total execution</div>
        </div>
      </div>

      {/* Bottom: Endpoints + Time distribution side by side */}
      <div className="grid grid-cols-2 gap-4">
        {/* Endpoint Distribution */}
        <div className="bg-[#080d1a] border border-[#1a2240] rounded-xl p-4">
          <div className="text-xs font-mono font-bold text-[#e0e6f0]/60 uppercase tracking-wider mb-3">
            Endpoint Distribution ({metrics.totalCalls} calls)
          </div>
          <div className="space-y-1.5">
            {endpoints.slice(0, 8).map((ep, i) => (
              <div key={ep.endpoint} className="flex items-center gap-2">
                <span className="text-[9px] font-mono text-[#4488ff]/30 w-3 text-right tabular-nums">{i + 1}</span>
                <span className="text-[10px] font-mono text-[#e0e6f0]/45 w-28 truncate">{ep.endpoint}</span>
                <div className="flex-1 h-1.5 bg-[#0f1528] rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${(ep.calls / endpoints[0].calls) * 100}%`,
                      background: "linear-gradient(90deg, #4488ff, #00ff88)",
                    }}
                  />
                </div>
                <span className="text-[10px] font-mono text-[#00ff88]/60 w-5 text-right tabular-nums">{ep.calls}</span>
              </div>
            ))}
          </div>
          {endpoints.length > 8 && (
            <div className="text-[8px] font-mono text-[#e0e6f0]/15 mt-2 text-right">
              +{endpoints.length - 8} more endpoints
            </div>
          )}
        </div>

        {/* Phase Time Breakdown */}
        <div className="bg-[#080d1a] border border-[#1a2240] rounded-xl p-4">
          <div className="text-xs font-mono font-bold text-[#e0e6f0]/60 uppercase tracking-wider mb-3">
            Time Distribution by Phase
          </div>
          <div className="space-y-2">
            {phases.map((phase, i) => {
              const duration = parseFloat(phase.duration);
              const pct = (duration / totalDuration) * 100;
              const isError = phase.status === "error";
              return (
                <div key={phase.name} className="flex items-center gap-2">
                  <div
                    className={`w-4 h-4 rounded flex items-center justify-center text-[8px] font-mono font-bold ${
                      isError
                        ? "bg-[#ff9f1c]/10 text-[#ff9f1c]/60"
                        : "bg-[#00ff88]/5 text-[#00ff88]/50"
                    }`}
                  >
                    {i + 1}
                  </div>
                  <span className="text-[10px] font-mono text-[#e0e6f0]/45 w-28 truncate">{phase.name}</span>
                  <div className="flex-1 h-1.5 bg-[#0f1528] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${pct}%`,
                        background: isError
                          ? "linear-gradient(90deg, #ff9f1c, #ff6633)"
                          : "linear-gradient(90deg, #00ff88, #4488ff)",
                      }}
                    />
                  </div>
                  <span
                    className={`text-[10px] font-mono w-12 text-right tabular-nums ${isError ? "text-[#ff9f1c]/60" : "text-[#e0e6f0]/35"}`}
                  >
                    {phase.duration}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Stacked bar */}
          <div className="mt-4 pt-3 border-t border-[#1a2240]">
            <div className="text-[8px] font-mono text-[#e0e6f0]/20 mb-1.5">Cumulative timeline</div>
            <div className="h-3 rounded-full overflow-hidden flex">
              {phases.map((phase, i) => {
                const duration = parseFloat(phase.duration);
                const pct = (duration / totalDuration) * 100;
                const isError = phase.status === "error";
                const hue = isError ? 30 : 140 + i * 20;
                return (
                  <div
                    key={phase.name}
                    className="h-full relative group"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: isError ? `hsla(30, 100%, 55%, 0.4)` : `hsla(${hue}, 80%, 50%, 0.2)`,
                      borderRight: i < phases.length - 1 ? "1px solid #080d1a" : "none",
                    }}
                    title={`${phase.name}: ${phase.duration}`}
                  />
                );
              })}
            </div>
            <div className="flex justify-between mt-1">
              <span className="text-[8px] font-mono text-[#e0e6f0]/15">0s</span>
              <span className="text-[8px] font-mono text-[#e0e6f0]/15">{totalDuration.toFixed(1)}s</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function MetricCard({
  icon,
  label,
  value,
  sub,
  accent,
}: {
  icon: string;
  label: string;
  value: string;
  sub: string;
  accent: string;
}) {
  const colors: Record<string, { border: string; text: string; glow: string; iconBg: string }> = {
    green: {
      border: "border-[#00ff88]/12",
      text: "text-[#00ff88]",
      glow: "shadow-[0_0_12px_rgba(0,255,136,0.04)]",
      iconBg: "bg-[#00ff88]/8",
    },
    blue: {
      border: "border-[#4488ff]/12",
      text: "text-[#4488ff]",
      glow: "shadow-[0_0_12px_rgba(68,136,255,0.04)]",
      iconBg: "bg-[#4488ff]/8",
    },
    cyan: {
      border: "border-[#00ccff]/12",
      text: "text-[#00ccff]",
      glow: "shadow-[0_0_12px_rgba(0,204,255,0.04)]",
      iconBg: "bg-[#00ccff]/8",
    },
    purple: {
      border: "border-[#cc44ff]/12",
      text: "text-[#cc44ff]",
      glow: "shadow-[0_0_12px_rgba(204,68,255,0.04)]",
      iconBg: "bg-[#cc44ff]/8",
    },
  };
  const c = colors[accent] || colors.blue;

  const iconSvg: Record<string, React.ReactNode> = {
    zap: (
      <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M9 1L3 9h4.5l-1 6L13 7H8.5L9 1z" />
      </svg>
    ),
    link: (
      <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M6.5 9.5a3.5 3.5 0 005 0l2-2a3.5 3.5 0 00-5-5l-1 1" />
        <path d="M9.5 6.5a3.5 3.5 0 00-5 0l-2 2a3.5 3.5 0 005 5l1-1" />
      </svg>
    ),
    clock: (
      <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
        <circle cx="8" cy="8" r="6" />
        <path d="M8 4v4l2.5 2.5" />
      </svg>
    ),
    signal: (
      <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M2 12h2V8H2v4zM6 12h2V5H6v7zM10 12h2V2h-2v10zM14 12h2V7h-2v5z" />
      </svg>
    ),
  };

  return (
    <div className={`bg-[#080d1a] border ${c.border} ${c.glow} rounded-xl px-4 py-3`}>
      <div className="flex items-center gap-2 mb-1.5">
        <div className={`w-6 h-6 rounded-lg ${c.iconBg} ${c.text} flex items-center justify-center`}>
          {iconSvg[icon] || null}
        </div>
        <span className="text-[9px] font-mono text-[#e0e6f0]/35 uppercase tracking-wider">{label}</span>
      </div>
      <div className={`text-xl font-mono font-bold ${c.text} tabular-nums`}>{value}</div>
      <div className="text-[9px] font-mono text-[#e0e6f0]/18 mt-0.5">{sub}</div>
    </div>
  );
}
