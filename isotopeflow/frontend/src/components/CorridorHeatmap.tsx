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
      <div className="w-full h-[380px] rounded-xl bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center font-mono text-xs text-zinc-500">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-black dark:bg-white animate-ping" />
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
    <div className="rounded-2xl bg-white dark:bg-[#09090B] border border-zinc-200 dark:border-zinc-800 p-5 space-y-4 shadow-xs transition-colors">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 dark:border-zinc-800 pb-3">
        <div className="flex items-center gap-2">
          <Navigation className="w-4 h-4 text-black dark:text-white" />
          <h4 className="text-xs sm:text-sm font-semibold text-black dark:text-white uppercase tracking-wider">
            CARTO {isDark ? "Dark Matter" : "Positron"} Corridor Map & Decay Heat Layer ({corridor.replace("_", "-").toUpperCase()})
          </h4>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-600 dark:text-zinc-400 font-mono">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-black dark:bg-white border border-zinc-400" /> Depot
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-zinc-400 dark:bg-zinc-500" /> Hospital
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-zinc-600 dark:bg-zinc-300" /> Thermal Intensity
          </span>
        </div>
      </div>

      {/* Interactive Leaflet Map with CARTO Dark Matter / Positron Tiles & leaflet.heat */}
      <DynamicLeafletCorridorMap
        corridor={corridor}
        isotope={isotope}
        routes={routes}
      />

      <div className="flex flex-wrap items-center justify-between text-xs text-zinc-500 pt-1 gap-2">
        <span className="flex items-center gap-1.5">
          <Radio className="w-3.5 h-3.5 text-black dark:text-white" />
          Thermal intensity plotted via leaflet.heat along delivery legs
        </span>
        <span className="font-mono text-[11px]">AERB Vehicle Transport Index ≤ 10.0 TI Compliant</span>
      </div>
    </div>
  );
}
