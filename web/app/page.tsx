import { api } from "@/lib/api";
import { NetflowHeatmap } from "@/components/NetflowHeatmap";
import { SyndicatePanel } from "@/components/SyndicatePanel";
import { DivergenceBoard } from "@/components/DivergenceBoard";
import { IntelligenceFeed } from "@/components/IntelligenceFeed";

export default function Dashboard() {
  const heatmapData = api.heatmap();
  const syndicateReport = api.syndicateReport();
  const divergenceData = api.divergence();
  const alphaSignals = api.alphaSignals();
  const aiAnalyses = api.aiAnalyses();
  const accuracyReport = api.accuracyReport();

  return (
    <div className="max-w-[1600px] mx-auto p-4 space-y-4">
      {/* Stats bar */}
      <div className="grid grid-cols-5 gap-3">
        <StatCard label="Signals Active" value={String(alphaSignals.length)} color="blue" />
        <StatCard label="Syndicates" value={String(syndicateReport.syndicates.length)} color="magenta" />
        <StatCard label="Accuracy" value={`${accuracyReport.accuracy_rate}%`} color="green" />
        <StatCard label="Avg 24h Return" value={`${accuracyReport.avg_return_24h > 0 ? '+' : ''}${accuracyReport.avg_return_24h}%`} color={accuracyReport.avg_return_24h >= 0 ? "green" : "red"} />
        <StatCard label="Wallets Tracked" value={String(syndicateReport.total_wallets_analyzed)} color="blue" />
      </div>

      {/* 4-panel grid */}
      <div className="grid grid-cols-2 gap-4 min-h-[calc(100vh-180px)]">
        <Panel title="Multi-Chain Netflow Heatmap" icon="heatmap">
          <NetflowHeatmap data={heatmapData} />
        </Panel>
        <Panel title="Syndicate Detection" icon="syndicate">
          <SyndicatePanel syndicates={syndicateReport.syndicates} />
        </Panel>
        <Panel title="SM vs Market Divergence" icon="divergence">
          <DivergenceBoard data={divergenceData} />
        </Panel>
        <Panel title="AI Intelligence Feed" icon="ai">
          <IntelligenceFeed signals={alphaSignals} analyses={aiAnalyses} />
        </Panel>
      </div>
    </div>
  );
}

function StatCard({ label, value, color }: { label: string; value: string; color: string }) {
  const colorMap: Record<string, string> = {
    green: 'text-[#00ff88] border-[#00ff88]/20',
    red: 'text-[#ff3366] border-[#ff3366]/20',
    blue: 'text-[#4488ff] border-[#4488ff]/20',
    magenta: 'text-[#cc44ff] border-[#cc44ff]/20',
  };
  const classes = colorMap[color] || colorMap.blue;

  return (
    <div className={`bg-[#0f1528] border ${classes.split(' ')[1]} rounded-lg px-3 py-2`}>
      <div className="text-[10px] font-mono text-[#e0e6f0]/50 uppercase tracking-wider">{label}</div>
      <div className={`text-lg font-mono font-bold ${classes.split(' ')[0]}`}>{value}</div>
    </div>
  );
}

function Panel({ title, icon, children }: { title: string; icon: string; children: React.ReactNode }) {
  const iconMap: Record<string, string> = {
    heatmap: '🌡️',
    syndicate: '🕸️',
    divergence: '📊',
    ai: '🧠',
  };

  return (
    <div className="bg-[#0f1528] border border-[#1a2240] rounded-lg overflow-hidden flex flex-col">
      <div className="px-3 py-2 border-b border-[#1a2240] flex items-center gap-2">
        <span className="text-sm">{iconMap[icon]}</span>
        <span className="text-xs font-mono font-bold text-[#e0e6f0]/80 uppercase tracking-wider">{title}</span>
      </div>
      <div className="flex-1 p-3 overflow-auto">
        {children}
      </div>
    </div>
  );
}
