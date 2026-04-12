"use client";

import { useEffect, useRef, useState, useCallback, useMemo } from "react";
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

function getNodeRadius(node: GraphNode): number {
  if (node.id.startsWith("token-")) return 6;
  if (node.isController) return 5;
  if (node.id.startsWith("whale-")) return 4;
  return 3;
}

export function WhaleNetwork3D({ nodes, links, width, height }: WhaleNetwork3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const fgRef = useRef<any>(null);
  const [GraphModule, setGraphModule] = useState<{ ForceGraph: any; THREE: any } | null>(null);

  useEffect(() => {
    Promise.all([
      import("react-force-graph-3d"),
      import("three"),
    ]).then(([fgMod, threeMod]) => {
      setGraphModule({ ForceGraph: fgMod.default, THREE: threeMod });
    });
  }, []);

  const handleNodeClick = useCallback((node: any) => {
    if (fgRef.current) {
      const distance = 60;
      const distRatio = 1 + distance / Math.hypot(node.x || 1, node.y || 1, node.z || 1);
      fgRef.current.cameraPosition(
        { x: (node.x || 0) * distRatio, y: (node.y || 0) * distRatio, z: (node.z || 0) * distRatio },
        node,
        1200
      );
    }
  }, []);

  useEffect(() => {
    if (fgRef.current) {
      fgRef.current.d3Force("charge")?.strength(-60);
      fgRef.current.d3Force("link")?.distance(30);
      fgRef.current.d3Force("center")?.strength(1);
      setTimeout(() => {
        if (fgRef.current) {
          fgRef.current.cameraPosition({ x: 0, y: 0, z: 150 }, { x: 0, y: 0, z: 0 }, 0);
        }
      }, 100);
    }
  }, [GraphModule]);

  const graphData = useMemo(() => ({
    nodes: nodes.map((n) => ({
      ...n,
      color: getNodeColor(n),
      val: n.size,
      __radius: getNodeRadius(n),
    })),
    links: links.map((l) => ({
      source: l.source,
      target: l.target,
      value: l.value,
    })),
  }), [nodes, links]);

  const nodeThreeObject = useCallback((node: any) => {
    if (!GraphModule) return undefined;
    const { THREE } = GraphModule;
    const group = new THREE.Group();

    const radius = node.__radius || 4;
    const color = node.color || "#4488ff";

    const geometry = new THREE.SphereGeometry(radius, 24, 24);
    const material = new THREE.MeshPhongMaterial({
      color: new THREE.Color(color),
      transparent: true,
      opacity: 0.9,
      shininess: 80,
    });
    const sphere = new THREE.Mesh(geometry, material);
    group.add(sphere);

    const glowGeometry = new THREE.SphereGeometry(radius * 1.4, 16, 16);
    const glowMaterial = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color),
      transparent: true,
      opacity: 0.12,
    });
    const glow = new THREE.Mesh(glowGeometry, glowMaterial);
    group.add(glow);

    if (node.label && node.label.length <= 10) {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d")!;
      const fontSize = node.id.startsWith("token-") ? 28 : 20;
      canvas.width = 256;
      canvas.height = 64;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      ctx.shadowColor = "rgba(0,0,0,0.8)";
      ctx.shadowBlur = 4;
      ctx.shadowOffsetX = 1;
      ctx.shadowOffsetY = 1;
      ctx.font = `bold ${fontSize}px monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#ffffff";
      ctx.fillText(node.label, canvas.width / 2, canvas.height / 2);

      const texture = new THREE.CanvasTexture(canvas);
      texture.needsUpdate = true;

      const spriteMaterial = new THREE.SpriteMaterial({
        map: texture,
        transparent: true,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(spriteMaterial);
      const scale = node.id.startsWith("token-") ? 18 : 14;
      sprite.scale.set(scale, scale * 0.25, 1);
      sprite.position.set(0, radius + 5, 0);
      group.add(sprite);
    }

    return group;
  }, [GraphModule]);

  if (!GraphModule) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-[#4488ff] font-mono text-sm animate-pulse">
          Loading 3D Network...
        </div>
      </div>
    );
  }

  const { ForceGraph } = GraphModule;

  return (
    <div ref={containerRef} className="relative w-full h-full">
      <ForceGraph
        ref={fgRef}
        graphData={graphData}
        width={width || 800}
        height={height || 500}
        backgroundColor="rgba(10, 14, 26, 0)"
        nodeThreeObject={nodeThreeObject}
        nodeThreeObjectExtend={false}
        nodeLabel={(node: any) =>
          `<div style="background:#0a0e1a;border:1px solid ${node.color || '#4488ff'};padding:6px 10px;border-radius:6px;font-family:monospace;font-size:12px;color:#e0e6f0;box-shadow:0 0 12px ${node.color || '#4488ff'}40">
            <b style="color:${node.color}">${node.label}</b><br/>
            <span style="color:#e0e6f0aa;font-size:10px">${node.id.startsWith('token-') ? 'Token' : node.isController ? 'Controller Hub' : 'Wallet'}</span>
          </div>`
        }
        linkColor={(link: any) => {
          const val = link.value || 1;
          const alpha = Math.min(0.7, 0.3 + val * 0.05);
          return `rgba(68, 180, 255, ${alpha})`;
        }}
        linkWidth={(link: any) => Math.max(1, Math.min(3, (link.value || 1) / 2))}
        linkOpacity={0.6}
        linkDirectionalParticles={4}
        linkDirectionalParticleWidth={2}
        linkDirectionalParticleColor={() => "#00ff88"}
        linkDirectionalParticleSpeed={0.008}
        onNodeClick={handleNodeClick}
        enableNodeDrag={true}
        enableNavigationControls={true}
        showNavInfo={false}
      />

      {/* Legend */}
      <div className="absolute bottom-3 left-3 bg-[#0a0e1a]/95 border border-[#1a2240] rounded-lg px-4 py-3 text-[11px] font-mono space-y-1.5 backdrop-blur-sm">
        <div className="flex items-center gap-2.5">
          <div className="w-3 h-3 rounded-full bg-[#00ff88] shadow-[0_0_6px_rgba(0,255,136,0.5)]" />
          <span className="text-[#e0e6f0]/70">Token Node</span>
        </div>
        <div className="flex items-center gap-2.5">
          <div className="w-3 h-3 rounded-full bg-[#ff3366] shadow-[0_0_6px_rgba(255,51,102,0.5)]" />
          <span className="text-[#e0e6f0]/70">Controller Hub</span>
        </div>
        <div className="flex items-center gap-2.5">
          <div className="w-3 h-3 rounded-full bg-[#4488ff] shadow-[0_0_6px_rgba(68,136,255,0.5)]" />
          <span className="text-[#e0e6f0]/70">Base Wallet</span>
        </div>
        <div className="flex items-center gap-2.5">
          <div className="w-3 h-3 rounded-full bg-[#9945FF] shadow-[0_0_6px_rgba(153,69,255,0.5)]" />
          <span className="text-[#e0e6f0]/70">Solana Wallet</span>
        </div>
      </div>

      {/* Controls hint */}
      <div className="absolute top-3 right-3 bg-[#0a0e1a]/80 border border-[#1a2240] rounded-lg px-3 py-2 text-[9px] font-mono text-[#e0e6f0]/40 backdrop-blur-sm">
        <div>Left click: Focus node</div>
        <div>Right drag: Rotate</div>
        <div>Scroll: Zoom</div>
      </div>
    </div>
  );
}
