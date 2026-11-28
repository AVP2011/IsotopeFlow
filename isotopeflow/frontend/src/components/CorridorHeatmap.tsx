"use client";

import React, { useState } from "react";
import { SolvedRoute } from "@/lib/api";
import { MapPin, Navigation, Radio, Info } from "lucide-react";

interface CorridorHeatmapProps {
  corridor: string;
  isotope: string;
  routes: SolvedRoute[];
}

interface NodePoint {
  id: string;
  name: string;
  city: string;
  lat: number;
  lng: number;
  isDepot?: boolean;
}

// Delhi-NCR corridor coordinates
const DELHI_NODES: NodePoint[] = [
  { id: "DEPOT", name: "Okhla Cyclotron Hub", city: "New Delhi", lat: 28.5283, lng: 77.2750, isDepot: true },
  { id: "AIIMS", name: "AIIMS New Delhi", city: "New Delhi", lat: 28.5672, lng: 77.2100 },
  { id: "SAFDARJUNG", name: "Safdarjung Hospital", city: "New Delhi", lat: 28.5701, lng: 77.2065 },
  { id: "MAX_SAKET", name: "Max Super Speciality", city: "Saket", lat: 28.5276, lng: 77.2132 },
  { id: "FORTIS_GGN", name: "Fortis Memorial", city: "Gurugram", lat: 28.4595, lng: 77.0725 },
  { id: "MEDANTA_GGN", name: "Medanta - The Medicity", city: "Gurugram", lat: 28.4385, lng: 77.0425 },
];

// Mumbai-Pune corridor coordinates
const MUMBAI_NODES: NodePoint[] = [
  { id: "DEPOT", name: "BRIT Radiopharmacy Hub", city: "Parel, Mumbai", lat: 18.9986, lng: 72.8436, isDepot: true },
  { id: "TMH", name: "Tata Memorial Hospital", city: "Parel", lat: 19.0041, lng: 72.8430 },
  { id: "KEM", name: "KEM Hospital", city: "Parel", lat: 19.0033, lng: 72.8421 },
  { id: "ACTREC", name: "ACTREC Cancer Center", city: "Navi Mumbai", lat: 19.0435, lng: 73.0722 },
  { id: "RUBY_HALL", name: "Ruby Hall Clinic", city: "Pune", lat: 18.5312, lng: 73.8767 },
  { id: "JEHANGIR", name: "Jehangir Hospital", city: "Pune", lat: 18.5290, lng: 73.8745 },
];

export function CorridorHeatmap({ corridor, isotope, routes }: CorridorHeatmapProps) {
  const [selectedNode, setSelectedNode] = useState<string | null>(null);

  const nodes = corridor === "delhi_ncr" ? DELHI_NODES : MUMBAI_NODES;

  // Project lat/lng to SVG viewBox (width 600, height 360)
  const lats = nodes.map((n) => n.lat);
  const lngs = nodes.map((n) => n.lng);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);

  const latSpan = maxLat - minLat || 0.05;
  const lngSpan = maxLng - minLng || 0.05;

  const padding = 50;
  const width = 640;
  const height = 340;

  const project = (lat: number, lng: number) => {
    // Normalization: lng -> X (left to right), lat -> Y (top to bottom, inverted)
    const x = padding + ((lng - minLng) / lngSpan) * (width - 2 * padding);
    const y = height - padding - ((lat - minLat) / latSpan) * (height - 2 * padding);
    return { x, y };
  };

  const depot = nodes.find((n) => n.isDepot) || nodes[0];
  const depotPt = project(depot.lat, depot.lng);

  // Route stops lookup from live solution
  const stops = routes?.[0]?.stops || [];

  return (
    <div className="rounded-xl bg-[#111827] border border-zinc-800 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-3">
        <div className="flex items-center gap-2">
          <Navigation className="w-4 h-4 text-emerald-400" />
          <h4 className="text-xs font-semibold text-zinc-100 uppercase tracking-wider font-mono">
            Corridor Decay-Reach & Delivery Topography ({corridor.replace("_", "-").toUpperCase()})
          </h4>
        </div>
        <div className="flex items-center gap-3 text-[11px] font-mono text-zinc-400">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-blue-500" /> Depot Hub
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400" /> On-Time Stop
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-rose-400" /> Decay Horizon
          </span>
        </div>
      </div>

      <div className="relative w-full overflow-hidden rounded-lg bg-[#090D16] border border-zinc-800/80">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto max-h-[360px] select-none"
        >
          {/* Subtle coordinate grid lines */}
          <defs>
            <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#1F2937" strokeWidth="0.5" />
            </pattern>
            {/* Decay heat gradient for transit line */}
            <linearGradient id="decayGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.8" />
              <stop offset="50%" stopColor="#10B981" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.8" />
            </linearGradient>
          </defs>

          <rect width={width} height={height} fill="url(#grid)" />

          {/* Theoretical decay reach circles from depot */}
          <circle
            cx={depotPt.x}
            cy={depotPt.y}
            r="110"
            fill="none"
            stroke="#10B981"
            strokeWidth="0.8"
            strokeDasharray="4 4"
            opacity="0.3"
          />
          <text
            x={depotPt.x + 115}
            y={depotPt.y - 10}
            fill="#10B981"
            fontSize="9"
            fontFamily="monospace"
            opacity="0.6"
          >
            {isotope} 1.5h Reach Radius
          </text>

          <circle
            cx={depotPt.x}
            cy={depotPt.y}
            r="190"
            fill="none"
            stroke="#F59E0B"
            strokeWidth="0.8"
            strokeDasharray="4 4"
            opacity="0.2"
          />
          <text
            x={depotPt.x + 195}
            y={depotPt.y - 10}
            fill="#F59E0B"
            fontSize="9"
            fontFamily="monospace"
            opacity="0.5"
          >
            Max Clinical Window
          </text>

          {/* Route path connections */}
          {stops.length > 0 && (
            <g>
              {stops.map((stop, i) => {
                const prev = i === 0 ? depotPt : project(nodes[i % nodes.length].lat, nodes[i % nodes.length].lng);
                const curr = project(nodes[(i + 1) % nodes.length].lat, nodes[(i + 1) % nodes.length].lng);
                return (
                  <line
                    key={stop.stop_index}
                    x1={prev.x}
                    y1={prev.y}
                    x2={curr.x}
                    y2={curr.y}
                    stroke="url(#decayGradient)"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeDasharray="6 3"
                  />
                );
              })}
            </g>
          )}

          {/* Nodes */}
          {nodes.map((node) => {
            const pt = project(node.lat, node.lng);
            const isSelected = selectedNode === node.id;
            const stopInfo = stops.find((s) => s.hospital_name.includes(node.name.split(" ")[0]));

            if (node.isDepot) {
              return (
                <g
                  key={node.id}
                  onClick={() => setSelectedNode(node.id)}
                  className="cursor-pointer"
                >
                  <circle cx={pt.x} cy={pt.y} r="10" fill="#1E3A8A" stroke="#3B82F6" strokeWidth="2" />
                  <circle cx={pt.x} cy={pt.y} r="4" fill="#60A5FA" />
                  <text
                    x={pt.x + 14}
                    y={pt.y + 4}
                    fill="#E0E7FF"
                    fontSize="11"
                    fontFamily="monospace"
                    fontWeight="bold"
                  >
                    {node.name}
                  </text>
                  <text
                    x={pt.x + 14}
                    y={pt.y + 16}
                    fill="#93C5FD"
                    fontSize="9"
                    fontFamily="monospace"
                  >
                    [DEPOT ORIGIN]
                  </text>
                </g>
              );
            }

            return (
              <g
                key={node.id}
                onClick={() => setSelectedNode(node.id)}
                className="cursor-pointer group"
              >
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isSelected ? "11" : "8"}
                  fill="#064E3B"
                  stroke={isSelected ? "#34D399" : "#10B981"}
                  strokeWidth="2"
                  className="transition-all"
                />
                <circle cx={pt.x} cy={pt.y} r="3" fill="#A7F3D0" />
                <text
                  x={pt.x + 12}
                  y={pt.y + 3}
                  fill="#F3F4F6"
                  fontSize="10"
                  fontFamily="monospace"
                >
                  {node.name.length > 20 ? `${node.name.slice(0, 18)}...` : node.name}
                </text>
                {stopInfo && (
                  <text
                    x={pt.x + 12}
                    y={pt.y + 14}
                    fill="#9CA3AF"
                    fontSize="8.5"
                    fontFamily="monospace"
                  >
                    Arr: {stopInfo.arrival_time_formatted} ({Math.round(stopInfo.delivered_activity_mbq)} MBq)
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        {/* Selected Node Overlay Tooltip */}
        {selectedNode && (
          <div className="absolute bottom-3 left-3 bg-[#111827]/95 border border-zinc-700/80 p-2.5 rounded-lg text-xs font-mono text-zinc-300 shadow-lg backdrop-blur-sm max-w-xs">
            <div className="font-bold text-white flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-emerald-400" />
              {nodes.find((n) => n.id === selectedNode)?.name}
            </div>
            <div className="text-[10px] text-zinc-400 mt-1">
              City: {nodes.find((n) => n.id === selectedNode)?.city} | Coordinates:{" "}
              {nodes.find((n) => n.id === selectedNode)?.lat.toFixed(4)},{" "}
              {nodes.find((n) => n.id === selectedNode)?.lng.toFixed(4)}
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between text-[11px] font-mono text-zinc-500 pt-1">
        <span className="flex items-center gap-1">
          <Info className="w-3 h-3 text-zinc-400" />
          Decay along legs computed via A(t) = A₀ · exp(-λ·t)
        </span>
        <span>AERB Vehicle Transport Index ≤ 10.0 TI Safe Limit</span>
      </div>
    </div>
  );
}
