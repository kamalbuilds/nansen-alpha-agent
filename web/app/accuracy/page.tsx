"use client";

import { api } from "@/lib/api";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, Legend,
} from "recharts";
import type { SignalRecord } from "@/lib/types";

const GREEN = '#00ff88';
const RED = '#ff3366';
const BLUE = '#4488ff';
const PURPLE = '#cc44ff';

export default function AccuracyPage() {
  const signals = api.signalHistory();
  const report = api.accuracyReport();

  const resolved = signals.filter(s => s.outcome !== 'pending');
  const pending = signals.filter(s => s.outcome === 'pending');

  // Accuracy over time (rolling 5-signal window)
  const rollingAccuracy: { index: number; accuracy: number; token: string }[] = [];
  let correctCount = 0;
  for (let i = 0; i < resolved.length; i++) {
    if (resolved[i].outcome === 'correct') correctCount++;
    rollingAccuracy.push({
      index: i + 1,
      accuracy: Math.round((correctCount / (i + 1)) * 100),
      token: resolved[i].token,
    });
  }

  // By type data for pie chart
  const pieData = Object.entries(report.by_type).map(([type, data]) => ({
    name: type,
    value: data.total,
    rate: data.rate,
  }));

  // Return distribution
  const returnData = resolved
    .filter(s => s.price_24h_later && s.price_at_signal)
    .map(s => {
      const ret24h = ((s.price_24h_later! - s.price_at_signal) / s.price_at_signal) * 100;
      const ret48h = s.price_48h_later
        ? ((s.price_48h_later - s.price_at_signal) / s.price_at_signal) * 100
        : null;
      return {
        token: s.token,
        return_24h: Math.round(ret24h * 100) / 100,
        return_48h: ret48h ? Math.round(ret48h * 100) / 100 : null,
        outcome: s.outcome,
      };
    });

  const PIE_COLORS = [BLUE, PURPLE, GREEN];

  return (
    <div className="max-w-[1600px] mx-auto p-4 space-y-4">
      <h1 className="text-sm font-mono font-bold text-[#e0e6f0]/80 uppercase tracking-wider">
        Signal Accuracy Tracker
      </h1>

      {/* Stats row */}
      <div className="grid grid-cols-6 gap-3">
        <StatBox label="Total Signals" value={report.total_signals} />
        <StatBox label="Resolved" value={report.resolved_signals} />
        <StatBox label="Correct" value={report.correct} color={GREEN} />
        <StatBox label="Incorrect" value={report.incorrect} color={RED} />
        <StatBox label="Accuracy" value={`${report.accuracy_rate}%`} color={report.accuracy_rate >= 60 ? GREEN : RED} large />
        <StatBox label="Avg 24h" value={`${report.avg_return_24h > 0 ? '+' : ''}${report.avg_return_24h}%`} color={report.avg_return_24h >= 0 ? GREEN : RED} />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-3 gap-4">
        {/* Rolling accuracy */}
        <div className="bg-[#0f1528] border border-[#1a2240] rounded-lg p-4">
          <h3 className="text-[10px] font-mono text-[#e0e6f0]/50 uppercase mb-3">Rolling Accuracy</h3>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={rollingAccuracy}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1a2240" />
              <XAxis dataKey="index" tick={{ fill: '#e0e6f0', opacity: 0.3, fontSize: 10 }} />
              <YAxis domain={[0, 100]} tick={{ fill: '#e0e6f0', opacity: 0.3, fontSize: 10 }} />
              <Tooltip
                contentStyle={{ background: '#0f1528', border: '1px solid #1a2240', borderRadius: 8, fontSize: 11 }}
                labelStyle={{ color: '#e0e6f0', opacity: 0.5 }}
              />
              <Line type="monotone" dataKey="accuracy" stroke={GREEN} strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* By type pie */}
        <div className="bg-[#0f1528] border border-[#1a2240] rounded-lg p-4">
          <h3 className="text-[10px] font-mono text-[#e0e6f0]/50 uppercase mb-3">Signals by Type</h3>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie
                data={pieData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={45}
                outerRadius={70}
                label={({ name, payload }) => `${name} (${(payload as { rate?: number })?.rate ?? 0}%)`}
              >
                {pieData.map((_, i) => (
                  <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} fillOpacity={0.7} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{ background: '#0f1528', border: '1px solid #1a2240', borderRadius: 8, fontSize: 11 }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Return distribution */}
        <div className="bg-[#0f1528] border border-[#1a2240] rounded-lg p-4">
          <h3 className="text-[10px] font-mono text-[#e0e6f0]/50 uppercase mb-3">24h Returns</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={returnData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1a2240" />
              <XAxis dataKey="token" tick={{ fill: '#e0e6f0', opacity: 0.3, fontSize: 10 }} />
              <YAxis tick={{ fill: '#e0e6f0', opacity: 0.3, fontSize: 10 }} />
              <Tooltip
                contentStyle={{ background: '#0f1528', border: '1px solid #1a2240', borderRadius: 8, fontSize: 11 }}
              />
              <Bar dataKey="return_24h" radius={[4, 4, 0, 0]}>
                {returnData.map((entry, i) => (
                  <Cell key={i} fill={entry.return_24h >= 0 ? GREEN : RED} fillOpacity={0.7} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* By type breakdown */}
      <div className="grid grid-cols-3 gap-4">
        {Object.entries(report.by_type).map(([type, data]) => (
          <div key={type} className="bg-[#0f1528] border border-[#1a2240] rounded-lg p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-mono font-bold text-[#e0e6f0]/70 capitalize">{type}</span>
              <span className={`font-mono font-bold text-lg ${data.rate >= 60 ? 'text-[#00ff88]' : 'text-[#ff3366]'}`}>
                {data.rate}%
              </span>
            </div>
            <div className="h-2 bg-[#1a2240] rounded-full overflow-hidden mb-1">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${data.rate}%`,
                  backgroundColor: data.rate >= 60 ? GREEN : RED,
                }}
              />
            </div>
            <div className="text-[10px] font-mono text-[#e0e6f0]/30">
              {data.correct}/{data.total} correct
            </div>
          </div>
        ))}
      </div>

      {/* Signal history table */}
      <div className="bg-[#0f1528] border border-[#1a2240] rounded-lg overflow-hidden">
        <div className="px-3 py-2 border-b border-[#1a2240]">
          <span className="text-[10px] font-mono text-[#e0e6f0]/50 uppercase tracking-wider">
            Signal History
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs font-mono">
            <thead>
              <tr className="text-[#e0e6f0]/40 text-[10px] uppercase">
                <th className="text-left py-2 px-3">ID</th>
                <th className="text-left py-2 px-3">Token</th>
                <th className="text-left py-2 px-3">Type</th>
                <th className="text-left py-2 px-3">Direction</th>
                <th className="text-right py-2 px-3">Conviction</th>
                <th className="text-right py-2 px-3">Price</th>
                <th className="text-right py-2 px-3">24h</th>
                <th className="text-right py-2 px-3">48h</th>
                <th className="text-center py-2 px-3">Outcome</th>
              </tr>
            </thead>
            <tbody>
              {signals.map((s) => (
                <SignalRow key={s.id} signal={s} />
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function StatBox({ label, value, color, large }: { label: string; value: string | number; color?: string; large?: boolean }) {
  return (
    <div className="bg-[#0f1528] border border-[#1a2240] rounded-lg px-3 py-2">
      <div className="text-[10px] font-mono text-[#e0e6f0]/40 uppercase">{label}</div>
      <div className={`font-mono font-bold ${large ? 'text-2xl' : 'text-lg'}`} style={{ color: color || '#e0e6f0' }}>
        {value}
      </div>
    </div>
  );
}

function SignalRow({ signal: s }: { signal: SignalRecord }) {
  const ret24h = s.price_24h_later && s.price_at_signal
    ? ((s.price_24h_later - s.price_at_signal) / s.price_at_signal * 100)
    : null;
  const ret48h = s.price_48h_later && s.price_at_signal
    ? ((s.price_48h_later - s.price_at_signal) / s.price_at_signal * 100)
    : null;

  return (
    <tr className="border-t border-[#1a2240]/50 hover:bg-[#1a2240]/20">
      <td className="py-1.5 px-3 text-[#e0e6f0]/30">{s.id}</td>
      <td className="py-1.5 px-3 font-bold">{s.token}</td>
      <td className="py-1.5 px-3">
        <span className={`px-1.5 py-0.5 rounded text-[9px] ${
          s.type === 'convergence' ? 'bg-[#4488ff]/10 text-[#4488ff]' :
          s.type === 'syndicate' ? 'bg-[#cc44ff]/10 text-[#cc44ff]' :
          'bg-[#00ff88]/10 text-[#00ff88]'
        }`}>
          {s.type}
        </span>
      </td>
      <td className={`py-1.5 px-3 ${s.direction === 'bullish' ? 'text-[#00ff88]' : 'text-[#ff3366]'}`}>
        {s.direction === 'bullish' ? '▲' : '▼'} {s.direction}
      </td>
      <td className="py-1.5 px-3 text-right">{s.conviction}</td>
      <td className="py-1.5 px-3 text-right text-[#e0e6f0]/50">
        {s.price_at_signal < 1 ? s.price_at_signal.toFixed(7) : `$${s.price_at_signal.toLocaleString()}`}
      </td>
      <td className={`py-1.5 px-3 text-right ${ret24h !== null ? (ret24h >= 0 ? 'text-[#00ff88]' : 'text-[#ff3366]') : 'text-[#e0e6f0]/20'}`}>
        {ret24h !== null ? `${ret24h >= 0 ? '+' : ''}${ret24h.toFixed(2)}%` : '-'}
      </td>
      <td className={`py-1.5 px-3 text-right ${ret48h !== null ? (ret48h >= 0 ? 'text-[#00ff88]' : 'text-[#ff3366]') : 'text-[#e0e6f0]/20'}`}>
        {ret48h !== null ? `${ret48h >= 0 ? '+' : ''}${ret48h.toFixed(2)}%` : '-'}
      </td>
      <td className="py-1.5 px-3 text-center">
        <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
          s.outcome === 'correct' ? 'bg-[#00ff88]/10 text-[#00ff88]' :
          s.outcome === 'incorrect' ? 'bg-[#ff3366]/10 text-[#ff3366]' :
          'bg-yellow-400/10 text-yellow-400'
        }`}>
          {s.outcome?.toUpperCase() || 'PENDING'}
        </span>
      </td>
    </tr>
  );
}
