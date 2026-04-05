"use client";

import type { Syndicate } from "@/lib/types";

function scoreColor(score: number): string {
  if (score >= 80) return 'text-[#00ff88] glow-green';
  if (score >= 60) return 'text-[#4488ff] glow-blue';
  if (score >= 40) return 'text-yellow-400';
  return 'text-[#ff3366]';
}

function formatUsd(value: number): string {
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `$${(value / 1_000).toFixed(0)}K`;
  return `$${value.toFixed(0)}`;
}

function timeAgo(timestamp: number): string {
  const diff = Date.now() - timestamp;
  const minutes = Math.floor(diff / 60000);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h ago`;
}

export function SyndicatePanel({ syndicates }: { syndicates: Syndicate[] }) {
  return (
    <div className="space-y-2">
      {syndicates.map((syn) => (
        <div
          key={syn.id}
          className="bg-[#0a0e1a]/50 border border-[#1a2240] rounded-lg p-2.5 hover:border-[#4488ff]/30 transition-colors"
        >
          <div className="flex items-center justify-between mb-1.5">
            <div className="flex items-center gap-2">
              <span className="font-mono font-bold text-sm text-[#e0e6f0]">{syn.token}</span>
              <span className="text-[10px] font-mono text-[#e0e6f0]/40">{syn.id}</span>
            </div>
            <span className={`font-mono font-bold text-sm ${scoreColor(syn.coordination_score)}`}>
              {syn.coordination_score}
            </span>
          </div>

          <div className="grid grid-cols-4 gap-2 text-[10px] font-mono">
            <div>
              <span className="text-[#e0e6f0]/40 block">Wallets</span>
              <span className="text-[#e0e6f0]/80">{syn.wallets.length}</span>
            </div>
            <div>
              <span className="text-[#e0e6f0]/40 block">Chains</span>
              <span className="text-[#4488ff]/80">{syn.chains.join(', ')}</span>
            </div>
            <div>
              <span className="text-[#e0e6f0]/40 block">Value</span>
              <span className="text-[#00ff88]/80">{formatUsd(syn.total_value_usd)}</span>
            </div>
            <div>
              <span className="text-[#e0e6f0]/40 block">Window</span>
              <span className="text-[#e0e6f0]/60">{syn.window_minutes}m</span>
            </div>
          </div>

          <div className="mt-1.5 flex items-center justify-between text-[10px] font-mono">
            <span className="text-[#e0e6f0]/30">
              Controller: <span className="text-[#cc44ff]/60">{syn.controller?.slice(0, 10)}...</span>
            </span>
            <span className="text-[#e0e6f0]/30">{timeAgo(syn.first_trade_time)}</span>
          </div>

          {/* Coordination score bar */}
          <div className="mt-1.5 h-1 bg-[#1a2240] rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all"
              style={{
                width: `${syn.coordination_score}%`,
                backgroundColor: syn.coordination_score >= 80 ? '#00ff88' : syn.coordination_score >= 60 ? '#4488ff' : '#ff9f1c',
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
