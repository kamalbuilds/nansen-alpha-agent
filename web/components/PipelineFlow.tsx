"use client";

import { getPipelinePhases, getPipelineMetrics, getEndpointDistribution } from "@/lib/pipeline-data";

const PHASE_ICONS: Record<string, string> = {
  Discovery: "search",
  "Token Deep Dive": "target",
  "Whale Profiling": "whale",
  "Derivatives Intel": "chart",
  "Risk Assessment": "shield",
  "AI Analysis": "brain",
  Execution: "bolt",
};

const STATUS_COLORS: Record<string, string> = {
  complete: "bg-[#00ff88]",
  error: "bg-[#ff9f1c]",
  pending: "bg-[#4488ff] animate-pulse",
};

export function PipelineFlow() {
  const phases = getPipelinePhases();
  const metrics = getPipelineMetrics();
  const endpoints = getEndpointDistribution();

  return (
    <div className="space-y-6">
      {/* Pipeline Status */}
      <div className="grid grid-cols-4 gap-3">
        <StatCard label="Total CLI Calls" value={String(metrics.totalCalls)} highlight />
        <StatCard label="Unique Endpoints" value={String(metrics.uniqueEndpoints)} />
        <StatCard label="Pipeline Duration" value={metrics.pipelineDuration} />
        <StatCard label="Avg Latency" value={metrics.avgLatency} />
      </div>

      {/* Phase Flow */}
      <div className="relative">
        <div className="flex items-stretch gap-1">
          {phases.map((phase, i) => (
            <div key={phase.name} className="flex-1 relative group">
              <div className={`bg-[#0f1528] border border-[#1a2240] rounded-lg p-3 transition-all group-hover:border-[#4488ff]/30 group-hover:bg-[#0f1528]/90 ${
                phase.status === "error" ? "border-[#ff9f1c]/20" : ""
              }`}>
                {/* Phase number */}
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-mono text-[#4488ff]/60">Phase {i + 1}</span>
                  <div className={`w-2 h-2 rounded-full ${STATUS_COLORS[phase.status]}`} />
                </div>

                {/* Phase name */}
                <div className="text-xs font-mono font-bold text-[#e0e6f0]/80 mb-2 leading-tight min-h-[2rem]">
                  {phase.name}
                </div>

                {/* Stats */}
                <div className="space-y-1 text-[9px] font-mono">
                  <div className="flex justify-between">
                    <span className="text-[#e0e6f0]/30">Calls</span>
                    <span className="text-[#00ff88]/70">{phase.calls}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#e0e6f0]/30">Time</span>
                    <span className="text-[#4488ff]/70">{phase.duration}</span>
                  </div>
                </div>

                {/* Call proportion bar */}
                <div className="mt-2 h-1 bg-[#1a2240] rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{
                      width: `${(phase.calls / metrics.totalCalls) * 100}%`,
                      backgroundColor: phase.status === "error" ? "#ff9f1c" : "#00ff88",
                    }}
                  />
                </div>
              </div>

              {/* Arrow connector */}
              {i < phases.length - 1 && (
                <div className="absolute -right-1.5 top-1/2 transform -translate-y-1/2 z-10 text-[#4488ff]/30 text-xs">
                  ›
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Endpoint Distribution */}
      <div className="bg-[#0f1528] border border-[#1a2240] rounded-lg p-4">
        <h3 className="text-xs font-mono font-bold text-[#e0e6f0]/60 uppercase tracking-wider mb-3">
          Endpoint Distribution ({metrics.totalCalls} calls)
        </h3>
        <div className="space-y-1.5">
          {endpoints.slice(0, 8).map((ep) => (
            <div key={ep.endpoint} className="flex items-center gap-2">
              <span className="text-[10px] font-mono text-[#e0e6f0]/50 w-28 text-right truncate">{ep.endpoint}</span>
              <div className="flex-1 h-2 bg-[#1a2240] rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#4488ff] to-[#00ff88] transition-all duration-700"
                  style={{ width: `${(ep.calls / endpoints[0].calls) * 100}%` }}
                />
              </div>
              <span className="text-[10px] font-mono text-[#00ff88]/70 w-6 text-right">{ep.calls}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, highlight = false }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className={`bg-[#0f1528] border rounded-lg px-3 py-2 ${
      highlight ? "border-[#00ff88]/20 shadow-[0_0_10px_rgba(0,255,136,0.1)]" : "border-[#1a2240]"
    }`}>
      <div className="text-[9px] font-mono text-[#e0e6f0]/40 uppercase tracking-wider">{label}</div>
      <div className={`text-lg font-mono font-bold ${highlight ? "text-[#00ff88]" : "text-[#e0e6f0]"}`}>{value}</div>
    </div>
  );
}
