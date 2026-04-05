"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import type { Syndicate } from "@/lib/types";

const SYNDICATE_COLORS: Record<number, string> = {
  0: '#00ff88',
  1: '#4488ff',
  2: '#cc44ff',
  3: '#ff9f1c',
};

export default function SyndicatesPage() {
  const report = api.syndicateReport();
  const graphData = api.syndicateGraph();
  const [selected, setSelected] = useState<Syndicate | null>(null);

  return (
    <div className="max-w-[1600px] mx-auto p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-sm font-mono font-bold text-[#e0e6f0]/80 uppercase tracking-wider">
          Syndicate Detection Engine
        </h1>
        <div className="text-[10px] font-mono text-[#e0e6f0]/40">
          {report.total_wallets_analyzed} wallets | {report.total_trades_analyzed} trades analyzed
        </div>
      </div>

      <div className="grid grid-cols-[1fr_400px] gap-4 min-h-[calc(100vh-140px)]">
        {/* Graph visualization */}
        <div className="bg-[#0f1528] border border-[#1a2240] rounded-lg overflow-hidden">
          <div className="px-3 py-2 border-b border-[#1a2240]">
            <span className="text-xs font-mono text-[#e0e6f0]/60 uppercase tracking-wider">
              Wallet Relationship Graph
            </span>
          </div>
          <div className="p-4 h-[calc(100%-40px)]">
            <SyndicateGraph
              nodes={graphData.nodes}
              links={graphData.links}
              syndicates={report.syndicates}
              onSelectSyndicate={setSelected}
              selectedId={selected?.id}
            />
          </div>
        </div>

        {/* Syndicate list + detail */}
        <div className="space-y-3 overflow-auto">
          {report.syndicates.map((syn, idx) => (
            <button
              key={syn.id}
              onClick={() => setSelected(selected?.id === syn.id ? null : syn)}
              className={`w-full text-left bg-[#0f1528] border rounded-lg p-3 transition-all ${
                selected?.id === syn.id
                  ? 'border-[#4488ff]/50 bg-[#4488ff]/5'
                  : 'border-[#1a2240] hover:border-[#1a2240]/80'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: SYNDICATE_COLORS[idx] || '#4488ff' }}
                  />
                  <span className="font-mono font-bold text-sm">{syn.token}</span>
                </div>
                <span className={`font-mono font-bold text-sm ${
                  syn.coordination_score >= 80 ? 'text-[#00ff88]' :
                  syn.coordination_score >= 60 ? 'text-[#4488ff]' : 'text-yellow-400'
                }`}>
                  {syn.coordination_score}/100
                </span>
              </div>

              {/* Coordination bar */}
              <div className="h-1.5 bg-[#1a2240] rounded-full overflow-hidden mb-2">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${syn.coordination_score}%`,
                    backgroundColor: SYNDICATE_COLORS[idx] || '#4488ff',
                  }}
                />
              </div>

              <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[10px] font-mono">
                <div className="text-[#e0e6f0]/40">
                  Wallets: <span className="text-[#e0e6f0]/70">{syn.wallets.length}</span>
                </div>
                <div className="text-[#e0e6f0]/40">
                  Value: <span className="text-[#00ff88]/70">${(syn.total_value_usd / 1e6).toFixed(1)}M</span>
                </div>
                <div className="text-[#e0e6f0]/40">
                  Chains: <span className="text-[#4488ff]/70">{syn.chains.join(', ')}</span>
                </div>
                <div className="text-[#e0e6f0]/40">
                  Window: <span className="text-[#e0e6f0]/70">{syn.window_minutes}m</span>
                </div>
              </div>

              {/* Expanded detail */}
              {selected?.id === syn.id && (
                <div className="mt-3 pt-3 border-t border-[#1a2240]">
                  <div className="text-[10px] font-mono text-[#cc44ff]/60 mb-1.5">
                    Controller: {syn.controller}
                  </div>
                  <div className="text-[10px] font-mono text-[#e0e6f0]/40 mb-1">Wallets:</div>
                  <div className="space-y-0.5 max-h-32 overflow-auto">
                    {syn.wallets.map((w) => (
                      <div
                        key={w}
                        className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                          w === syn.controller
                            ? 'text-[#cc44ff]/80 bg-[#cc44ff]/10'
                            : 'text-[#e0e6f0]/50'
                        }`}
                      >
                        {w}
                        {w === syn.controller && <span className="ml-1 text-[8px]">(controller)</span>}
                      </div>
                    ))}
                  </div>
                  <div className="mt-2 text-[10px] font-mono text-[#e0e6f0]/30">
                    First trade: {new Date(syn.first_trade_time).toLocaleTimeString()} |
                    Last: {new Date(syn.last_trade_time).toLocaleTimeString()}
                  </div>
                </div>
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// SVG-based force-directed graph visualization
function SyndicateGraph({
  nodes,
  links,
  syndicates,
  onSelectSyndicate,
  selectedId,
}: {
  nodes: { id: string; label: string; group: string; size: number; isController: boolean }[];
  links: { source: string; target: string; value: number }[];
  syndicates: Syndicate[];
  onSelectSyndicate: (s: Syndicate | null) => void;
  selectedId?: string;
}) {
  // Simple circular layout per syndicate cluster
  const width = 700;
  const height = 500;
  const synGroups = new Map<string, typeof nodes>();

  for (const node of nodes) {
    if (!synGroups.has(node.group)) synGroups.set(node.group, []);
    synGroups.get(node.group)!.push(node);
  }

  const positions = new Map<string, { x: number; y: number }>();
  const groupCenters = new Map<string, { x: number; y: number }>();
  const groupIds = Array.from(synGroups.keys());

  groupIds.forEach((groupId, gi) => {
    const angle = (gi / groupIds.length) * Math.PI * 2;
    const cx = width / 2 + Math.cos(angle) * 160;
    const cy = height / 2 + Math.sin(angle) * 140;
    groupCenters.set(groupId, { x: cx, y: cy });

    const groupNodes = synGroups.get(groupId)!;
    groupNodes.forEach((node, ni) => {
      const nodeAngle = (ni / groupNodes.length) * Math.PI * 2;
      const radius = 40 + groupNodes.length * 8;
      positions.set(node.id, {
        x: cx + Math.cos(nodeAngle) * radius,
        y: cy + Math.sin(nodeAngle) * radius,
      });
    });
  });

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full">
      <defs>
        {groupIds.map((gid, i) => (
          <radialGradient key={gid} id={`glow-${i}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={SYNDICATE_COLORS[i] || '#4488ff'} stopOpacity="0.15" />
            <stop offset="100%" stopColor={SYNDICATE_COLORS[i] || '#4488ff'} stopOpacity="0" />
          </radialGradient>
        ))}
      </defs>

      {/* Group circles */}
      {groupIds.map((gid, i) => {
        const center = groupCenters.get(gid)!;
        const groupNodes = synGroups.get(gid)!;
        const radius = 55 + groupNodes.length * 10;
        const syn = syndicates[i];
        const isSelected = selectedId === gid;

        return (
          <g key={gid}>
            <circle
              cx={center.x}
              cy={center.y}
              r={radius}
              fill={`url(#glow-${i})`}
              stroke={SYNDICATE_COLORS[i] || '#4488ff'}
              strokeOpacity={isSelected ? 0.5 : 0.15}
              strokeWidth={isSelected ? 2 : 1}
              className="cursor-pointer"
              onClick={() => onSelectSyndicate(isSelected ? null : syn)}
            />
            <text
              x={center.x}
              y={center.y - radius - 8}
              textAnchor="middle"
              fill={SYNDICATE_COLORS[i] || '#4488ff'}
              fontSize="11"
              fontFamily="monospace"
              opacity={0.7}
            >
              {syn?.token} ({syn?.coordination_score})
            </text>
          </g>
        );
      })}

      {/* Links */}
      {links.map((link, i) => {
        const s = positions.get(link.source);
        const t = positions.get(link.target);
        if (!s || !t) return null;
        return (
          <line
            key={i}
            x1={s.x}
            y1={s.y}
            x2={t.x}
            y2={t.y}
            stroke="#4488ff"
            strokeOpacity={0.15}
            strokeWidth={0.5}
          />
        );
      })}

      {/* Nodes */}
      {nodes.map((node) => {
        const pos = positions.get(node.id);
        if (!pos) return null;
        const groupIdx = groupIds.indexOf(node.group);
        const color = SYNDICATE_COLORS[groupIdx] || '#4488ff';

        return (
          <g key={node.id}>
            <circle
              cx={pos.x}
              cy={pos.y}
              r={node.isController ? 6 : 3.5}
              fill={node.isController ? color : `${color}80`}
              stroke={node.isController ? '#fff' : 'none'}
              strokeWidth={node.isController ? 1 : 0}
              strokeOpacity={0.3}
            />
            {node.isController && (
              <text
                x={pos.x}
                y={pos.y + 14}
                textAnchor="middle"
                fill={color}
                fontSize="8"
                fontFamily="monospace"
                opacity={0.6}
              >
                {node.label}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
