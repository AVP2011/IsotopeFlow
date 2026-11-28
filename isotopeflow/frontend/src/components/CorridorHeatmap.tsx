"use client";

import React from "react";
import dynamic from "next/dynamic";
import { SolvedRoute } from "@/lib/api";
import { Navigation, Info, Radio } from "lucide-react";

// Dynamically load Leaflet + leaflet.heat with ssr: false
const DynamicLeafletCorridorMap = dynamic(
  () => import("./LeafletCorridorMap"),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-[380px] rounded-lg bg-[#090D16] border border-zinc-800 flex items-center justify-center font-mono text-xs text-zinc-500">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          <span>Loading CARTO Dark Matter Telemetry Map & Thermal Heat Layer...</span>
        </div>
      </div>
    ),
  }
);

interface CorridorHeatmapProps {
  corridor: string;
  isotope: string;
  routes: SolvedRoute[];
}

export function CorridorHeatmap({ corridor, isotope, routes }: CorridorHeatmapProps) {
  return (
    <div className="rounded-xl bg-[#111827] border border-zinc-800 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-3">
        <div className="flex items-center gap-2">
          <Navigation className="w-4 h-4 text-emerald-400" />
          <h4 className="text-xs font-semibold text-zinc-100 uppercase tracking-wider font-mono">
            CARTO Dark Matter Corridor Map & Decay Heat Layer ({corridor.replace("_", "-").toUpperCase()})
          </h4>
        </div>
        <div className="flex items-center gap-3 text-[11px] font-mono text-zinc-400">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-blue-500" /> Origin Depot
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400" /> Hospital Node
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-rose-400" /> Decay Heat
          </span>
        </div>
      </div>

      {/* Interactive Leaflet Map with CARTO Dark Matter Tiles & leaflet.heat */}
      <DynamicLeafletCorridorMap
        corridor={corridor}
        isotope={isotope}
        routes={routes}
      />

      <div className="flex flex-wrap items-center justify-between text-[11px] font-mono text-zinc-500 pt-1 gap-2">
        <span className="flex items-center gap-1.5">
          <Radio className="w-3 h-3 text-emerald-400" />
          Thermal intensity plotted via leaflet.heat along delivery legs
        </span>
        <span>AERB Vehicle Transport Index ≤ 10.0 TI Compliant</span>
      </div>
    </div>
  );
}
