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
  if (node.id.startsWith("token-")) return 3.5;
  if (node.isController) return 2.8;
  if (node.id.startsWith("whale-")) return 2.2;
  return 1.5;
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
      const distance = 40;
      const distRatio = 1 + distance / Math.hypot(node.x || 1, node.y || 1, node.z || 1);
      fgRef.current.cameraPosition(
        { x: (node.x || 0) * distRatio, y: (node.y || 0) * distRatio, z: (node.z || 0) * distRatio },
        node,
        1000
      );
    }
  }, []);

  const handleZoom = useCallback((direction: "in" | "out" | "reset") => {
    if (!fgRef.current) return;
    const cam = fgRef.current.camera();
    if (direction === "reset") {
      fgRef.current.cameraPosition({ x: 0, y: 0, z: 120 }, { x: 0, y: 0, z: 0 }, 800);
      return;
    }
    const factor = direction === "in" ? 0.7 : 1.4;
    fgRef.current.cameraPosition(
      { x: cam.position.x * factor, y: cam.position.y * factor, z: cam.position.z * factor },
      undefined,
      400
    );
  }, []);

  useEffect(() => {
    if (fgRef.current) {
      fgRef.current.d3Force("charge")?.strength(-40);
      fgRef.current.d3Force("link")?.distance(25);
      fgRef.current.d3Force("center")?.strength(0.8);
      setTimeout(() => {
        if (fgRef.current) {
          fgRef.current.cameraPosition({ x: 0, y: 0, z: 120 }, { x: 0, y: 0, z: 0 }, 0);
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

    const radius = node.__radius || 2;
    const color = node.color || "#4488ff";

    const geometry = new THREE.SphereGeometry(radius, 32, 32);
    const material = new THREE.MeshPhongMaterial({
      color: new THREE.Color(color),
      transparent: true,
      opacity: 0.92,
      shininess: 100,
      emissive: new THREE.Color(color),
      emissiveIntensity: 0.15,
    });
    const sphere = new THREE.Mesh(geometry, material);
    group.add(sphere);

    const glowGeometry = new THREE.SphereGeometry(radius * 1.2, 16, 16);
    const glowMaterial = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color),
      transparent: true,
      opacity: 0.06,
    });
    const glow = new THREE.Mesh(glowGeometry, glowMaterial);
    group.add(glow);

    if (node.label && node.label.length <= 12) {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d")!;
      const isToken = node.id.startsWith("token-");
      const fontSize = isToken ? 32 : 22;
      canvas.width = 256;
      canvas.height = 64;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      ctx.shadowColor = "rgba(0,0,0,0.9)";
      ctx.shadowBlur = 6;
      ctx.shadowOffsetX = 1;
      ctx.shadowOffsetY = 1;
      ctx.font = `bold ${fontSize}px monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = isToken ? "#ffffff" : "#c0c8e0";
      ctx.fillText(node.label, canvas.width / 2, canvas.height / 2);

      const texture = new THREE.CanvasTexture(canvas);
      texture.needsUpdate = true;

      const spriteMaterial = new THREE.SpriteMaterial({
        map: texture,
        transparent: true,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(spriteMaterial);
      const scale = isToken ? 16 : 12;
      sprite.scale.set(scale, scale * 0.25, 1);
      sprite.position.set(0, radius + 3, 0);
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
        linkColor={() => "rgba(68, 180, 255, 0.25)"}
        linkWidth={0.4}
        linkOpacity={0.3}
        linkDirectionalParticles={3}
        linkDirectionalParticleWidth={1.2}
        linkDirectionalParticleColor={() => "#00ff88"}
        linkDirectionalParticleSpeed={0.006}
        onNodeClick={handleNodeClick}
        enableNodeDrag={true}
        enableNavigationControls={true}
        showNavInfo={false}
      />

      {/* Zoom Controls */}
      <div className="absolute top-3 right-3 flex flex-col gap-1.5">
        <button
          onClick={() => handleZoom("in")}
          className="w-8 h-8 bg-[#0a0e1a]/90 border border-[#4488ff]/30 rounded-lg text-[#4488ff] font-mono font-bold text-lg hover:bg-[#4488ff]/10 hover:border-[#4488ff]/50 transition-all flex items-center justify-center backdrop-blur-sm"
          title="Zoom In"
        >
          +
        </button>
        <button
          onClick={() => handleZoom("out")}
          className="w-8 h-8 bg-[#0a0e1a]/90 border border-[#4488ff]/30 rounded-lg text-[#4488ff] font-mono font-bold text-lg hover:bg-[#4488ff]/10 hover:border-[#4488ff]/50 transition-all flex items-center justify-center backdrop-blur-sm"
          title="Zoom Out"
        >
          −
        </button>
        <button
          onClick={() => handleZoom("reset")}
          className="w-8 h-8 bg-[#0a0e1a]/90 border border-[#4488ff]/30 rounded-lg text-[#4488ff] font-mono text-[9px] hover:bg-[#4488ff]/10 hover:border-[#4488ff]/50 transition-all flex items-center justify-center backdrop-blur-sm"
          title="Reset View"
        >
          ⟳
        </button>
      </div>

      {/* Legend */}
      <div className="absolute bottom-3 left-3 bg-[#0a0e1a]/90 border border-[#1a2240] rounded-lg px-3 py-2.5 text-[10px] font-mono space-y-1.5 backdrop-blur-sm">
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-[#00ff88] shadow-[0_0_4px_rgba(0,255,136,0.5)]" />
          <span className="text-[#e0e6f0]/60">Token</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-[#ff3366] shadow-[0_0_4px_rgba(255,51,102,0.5)]" />
          <span className="text-[#e0e6f0]/60">Hub</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-[#4488ff] shadow-[0_0_4px_rgba(68,136,255,0.5)]" />
          <span className="text-[#e0e6f0]/60">Base</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-[#9945FF] shadow-[0_0_4px_rgba(153,69,255,0.5)]" />
          <span className="text-[#e0e6f0]/60">Solana</span>
        </div>
      </div>

      {/* Controls hint */}
      <div className="absolute bottom-3 right-3 bg-[#0a0e1a]/70 border border-[#1a2240] rounded-lg px-2.5 py-1.5 text-[8px] font-mono text-[#e0e6f0]/30 backdrop-blur-sm">
        Click node to focus | Drag to rotate | Scroll to zoom
      </div>
    </div>
  );
}
