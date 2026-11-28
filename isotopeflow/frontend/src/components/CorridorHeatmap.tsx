"use client";

import React from "react";
import dynamic from "next/dynamic";
import { SolvedRoute } from "@/lib/api";
import { Navigation, Radio } from "lucide-react";
import { useTheme } from "@/context/ThemeContext";

// Dynamically load Leaflet + leaflet.heat with ssr: false
const DynamicLeafletCorridorMap = dynamic(
  () => import("./LeafletCorridorMap"),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-[380px] rounded-xl bg-slate-100 dark:bg-[#090D16] border border-slate-200 dark:border-zinc-800 flex items-center justify-center font-mono text-xs text-slate-500 dark:text-zinc-500">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
          <span>Loading CARTO Telemetry Map & Thermal Heat Layer...</span>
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
  const { theme } = useTheme();
  const isDark = theme === "dark";

  return (
    <div className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-zinc-800 p-5 space-y-4 shadow-sm transition-colors">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-zinc-800/80 pb-3">
        <div className="flex items-center gap-2">
          <Navigation className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <h4 className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-zinc-100 uppercase tracking-wider">
            CARTO {isDark ? "Dark Matter" : "Positron"} Corridor Map & Decay Heat Layer ({corridor.replace("_", "-").toUpperCase()})
          </h4>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-zinc-400">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-500" /> Origin Depot
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Hospital Node
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> Decay Heat
          </span>
        </div>
      </div>

      {/* Interactive Leaflet Map with CARTO Dark Matter / Positron Tiles & leaflet.heat */}
      <DynamicLeafletCorridorMap
        corridor={corridor}
        isotope={isotope}
        routes={routes}
      />

      <div className="flex flex-wrap items-center justify-between text-xs text-slate-500 dark:text-zinc-500 pt-1 gap-2">
        <span className="flex items-center gap-1.5">
          <Radio className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
          Thermal intensity plotted via leaflet.heat along delivery legs
        </span>
        <span className="font-mono text-[11px]">AERB Vehicle Transport Index ≤ 10.0 TI Compliant</span>
      </div>
    </div>
  );
}
