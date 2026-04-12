"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import type { GraphNode, GraphLink } from "@/lib/types";

interface WhaleNetwork3DProps {
  nodes: GraphNode[];
  links: GraphLink[];
  width?: number;
  height?: number;
}

const GROUP_COLORS: Record<string, string> = {
  "chain-base": "#4488ff",
  "chain-solana": "#9945FF",
  "chain-ethereum": "#627EEA",
  "chain-arbitrum": "#28A0F0",
};

function getNodeColor(node: GraphNode): string {
  if (node.id.startsWith("token-")) return "#00ff88";
  if (node.isController) return "#ff3366";
  return GROUP_COLORS[node.group] || "#4488ff";
}

export function WhaleNetwork3D({ nodes, links, width, height }: WhaleNetwork3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const fgRef = useRef<any>(null);
  const [ForceGraph, setForceGraph] = useState<any>(null);

  useEffect(() => {
    import("react-force-graph-3d").then((mod) => {
      setForceGraph(() => mod.default);
    });
  }, []);

  const handleNodeClick = useCallback((node: any) => {
    if (fgRef.current) {
      const distance = 80;
      const distRatio = 1 + distance / Math.hypot(node.x, node.y, node.z);
      fgRef.current.cameraPosition(
        { x: node.x * distRatio, y: node.y * distRatio, z: node.z * distRatio },
        node,
        1500
      );
    }
  }, []);

  useEffect(() => {
    if (fgRef.current) {
      fgRef.current.d3Force("charge")?.strength(-120);
      fgRef.current.d3Force("link")?.distance(40);
    }
  }, [ForceGraph]);

  if (!ForceGraph) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-[#4488ff] font-mono text-sm animate-pulse">
          Loading 3D Network...
        </div>
      </div>
    );
  }

  const graphData = {
    nodes: nodes.map((n) => ({
      ...n,
      color: getNodeColor(n),
      val: n.size,
    })),
    links: links.map((l) => ({
      source: l.source,
      target: l.target,
      value: l.value,
    })),
  };

  return (
    <div ref={containerRef} className="relative w-full h-full">
      <ForceGraph
        ref={fgRef}
        graphData={graphData}
        width={width || 800}
        height={height || 500}
        backgroundColor="rgba(10, 14, 26, 0)"
        nodeLabel={(node: any) => `<div style="background:#0f1528;border:1px solid #1a2240;padding:4px 8px;border-radius:4px;font-family:monospace;font-size:11px;color:#e0e6f0">${node.label}<br/><span style="color:${node.color};font-size:10px">${node.id.startsWith('token-') ? 'Token' : node.isController ? 'Controller' : 'Wallet'}</span></div>`}
        nodeColor={(node: any) => node.color}
        nodeOpacity={0.9}
        nodeResolution={16}
        linkColor={() => "rgba(68, 136, 255, 0.3)"}
        linkWidth={(link: any) => Math.max(0.5, link.value / 3)}
        linkOpacity={0.4}
        linkDirectionalParticles={3}
        linkDirectionalParticleWidth={1.5}
        linkDirectionalParticleColor={() => "#00ff88"}
        linkDirectionalParticleSpeed={0.005}
        onNodeClick={handleNodeClick}
        enableNodeDrag={true}
        enableNavigationControls={true}
        showNavInfo={false}
      />
      {/* Legend */}
      <div className="absolute bottom-3 left-3 bg-[#0f1528]/90 border border-[#1a2240] rounded-lg px-3 py-2 text-[10px] font-mono space-y-1">
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-[#00ff88]" />
          <span className="text-[#e0e6f0]/60">Token Node</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-[#ff3366]" />
          <span className="text-[#e0e6f0]/60">Controller Hub</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-[#4488ff]" />
          <span className="text-[#e0e6f0]/60">Base Wallet</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-[#9945FF]" />
          <span className="text-[#e0e6f0]/60">Solana Wallet</span>
        </div>
      </div>
    </div>
  );
}
