"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  api,
  RoutingSolveResponse,
  CorridorBenchmarkResponse,
} from "@/lib/api";
import { CorridorHeatmap } from "./CorridorHeatmap";
import { MetricCard } from "./MetricCard";
import { SkeletonCard, SkeletonTable } from "./Skeleton";
import {
  CheckCircle,
  Truck,
  MapPin,
  Clock,
  Radio,
  Zap,
  Play,
  RotateCcw,
  Gauge,
  ShieldCheck,
} from "lucide-react";

export function RoutingDispatchPanel() {
  const [corridor, setCorridor] = useState<string>("delhi_ncr");
  const [isotope, setIsotope] = useState<string>("Tc-99m");
  const [maxVehicleTi, setMaxVehicleTi] = useState<number>(10.0);
  const [speedKmh, setSpeedKmh] = useState<number>(35.0);

  const [routeResult, setRouteResult] = useState<RoutingSolveResponse | null>(null);
  const [benchmark, setBenchmark] = useState<CorridorBenchmarkResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [solving, setSolving] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [solved, bm] = await Promise.all([
        api.solveRouting(corridor, isotope, maxVehicleTi, speedKmh),
        api.getCorridorBenchmark(),
      ]);
      setRouteResult(solved);
      setBenchmark(bm);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load live routing data";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [corridor, isotope, maxVehicleTi, speedKmh]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSolve = async () => {
    setSolving(true);
    setError(null);
    try {
      const solved = await api.solveRouting(corridor, isotope, maxVehicleTi, speedKmh);
      setRouteResult(solved);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to solve route";
      setError(msg);
    } finally {
      setSolving(false);
    }
  };

  const primaryRoute = routeResult?.routes?.[0];
  const corridorBenchmarkData = benchmark
    ? corridor === "delhi_ncr"
      ? benchmark.delhi_ncr
      : benchmark.mumbai_pune
    : null;

  return (
    <div className="space-y-6">
      {/* Corridor Selector & Configuration Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-zinc-800 shadow-xs">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
              <Truck className="w-4 h-4" />
            </div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider font-sans">
              Decay-Aware Vehicle Routing with Time Windows (VRPTW-D)
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
            Route-coupled radioactive payload dispatch back-calculation under AERB Transport Index limits.
          </p>
        </div>

        {/* Corridor Pill Switcher */}
        <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-[#090D16] p-1.5 rounded-lg border border-slate-200 dark:border-zinc-800">
          <button
            id="corridor-delhi-btn"
            onClick={() => setCorridor("delhi_ncr")}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-all ${
              corridor === "delhi_ncr"
                ? "bg-white dark:bg-zinc-800 text-slate-900 dark:text-white shadow-xs font-semibold"
                : "text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200"
            }`}
          >
            Delhi-NCR (Urban)
          </button>
          <button
            id="corridor-mumbai-btn"
            onClick={() => setCorridor("mumbai_pune")}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-all ${
              corridor === "mumbai_pune"
                ? "bg-white dark:bg-zinc-800 text-slate-900 dark:text-white shadow-xs font-semibold"
                : "text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200"
            }`}
          >
            Mumbai-Pune (Intercity)
          </button>
        </div>
      </div>

      {/* Parameter Control Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-zinc-800 text-xs shadow-xs">
        <div>
          <label className="block text-slate-600 dark:text-zinc-400 text-xs font-medium mb-1.5">
            Payload Radioisotope
          </label>
          <select
            id="routing-isotope-select"
            value={isotope}
            onChange={(e) => setIsotope(e.target.value)}
            className="w-full bg-slate-50 dark:bg-[#090D16] border border-slate-200 dark:border-zinc-800 rounded-lg px-3 py-2 text-slate-800 dark:text-zinc-200 focus:outline-none focus:border-blue-500 font-mono text-xs"
          >
            <option value="Tc-99m">Tc-99m (t1/2 = 6.01 h)</option>
            <option value="F-18">F-18 (t1/2 = 1.83 h)</option>
            <option value="Ga-68">Ga-68 (t1/2 = 1.13 h)</option>
            <option value="Lu-177">Lu-177 (t1/2 = 160.8 h)</option>
            <option value="I-131">I-131 (t1/2 = 192.5 h)</option>
          </select>
        </div>

        <div>
          <label className="block text-slate-600 dark:text-zinc-400 text-xs font-medium mb-1.5">
            AERB TI Limit (Pkg Cat-III)
          </label>
          <div className="flex items-center gap-2">
            <input
              type="number"
              step="0.5"
              min="1.0"
              max="50.0"
              value={maxVehicleTi}
              onChange={(e) => setMaxVehicleTi(parseFloat(e.target.value) || 10.0)}
              className="w-full bg-slate-50 dark:bg-[#090D16] border border-slate-200 dark:border-zinc-800 rounded-lg px-3 py-2 text-slate-800 dark:text-zinc-200 focus:outline-none focus:border-blue-500 font-mono text-xs"
            />
            <span className="text-slate-500 dark:text-zinc-500 font-mono text-xs">TI</span>
          </div>
        </div>

        <div>
          <label className="block text-slate-600 dark:text-zinc-400 text-xs font-medium mb-1.5">
            Average Corridor Speed
          </label>
          <div className="flex items-center gap-2">
            <input
              type="number"
              step="5"
              min="15"
              max="90"
              value={speedKmh}
              onChange={(e) => setSpeedKmh(parseFloat(e.target.value) || 35.0)}
              className="w-full bg-slate-50 dark:bg-[#090D16] border border-slate-200 dark:border-zinc-800 rounded-lg px-3 py-2 text-slate-800 dark:text-zinc-200 focus:outline-none focus:border-blue-500 font-mono text-xs"
            />
            <span className="text-slate-500 dark:text-zinc-500 font-mono text-xs">km/h</span>
          </div>
        </div>

        <div className="flex items-end">
          <button
            id="solve-routing-btn"
            onClick={handleSolve}
            disabled={solving || loading}
            className="w-full bg-slate-900 hover:bg-slate-800 dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-950 font-semibold py-2 px-3 rounded-lg flex items-center justify-center gap-2 transition disabled:opacity-50 text-xs shadow-xs"
          >
            {solving ? (
              <>
                <RotateCcw className="w-3.5 h-3.5 animate-spin" />
                <span>Solving 2-Opt...</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Optimize Dispatch</span>
              </>
            )}
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/80 text-xs text-rose-700 dark:text-rose-300 flex items-center justify-between">
          <span>{error}</span>
          <button onClick={loadData} className="px-2.5 py-1 bg-rose-100 dark:bg-rose-900/60 rounded text-rose-800 dark:text-rose-200 font-medium">
            Retry
          </button>
        </div>
      )}

      {/* KPI Cards */}
      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : routeResult ? (
        <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
          <MetricCard
            title="STOPS SERVED"
            value={routeResult.total_hospitals_served}
            subtitle="100% Demand Met"
            icon={<MapPin className="w-4 h-4 text-slate-400 dark:text-zinc-400" />}
          />
          <MetricCard
            title="TOTAL DISTANCE"
            value={`${routeResult.total_distance_km.toFixed(1)} km`}
            subtitle="Calibrated Matrix"
            icon={<Truck className="w-4 h-4 text-slate-400 dark:text-zinc-400" />}
          />
          <MetricCard
            title="TRANSIT TIME"
            value={`${routeResult.total_transit_time_hours.toFixed(2)} h`}
            subtitle="Incl. Handover Delays"
            icon={<Clock className="w-4 h-4 text-slate-400 dark:text-zinc-400" />}
          />
          <MetricCard
            title="DISPATCH REQ. (A₀)"
            value={`${Math.round(routeResult.total_initial_dispatch_mbq).toLocaleString()} MBq`}
            subtitle="At Radiopharmacy"
            icon={<Zap className="w-4 h-4 text-amber-500" />}
            badge="Route-Coupled"
            badgeColor="amber"
          />
          <MetricCard
            title="IN-TRANSIT DECAY"
            value={`${routeResult.decay_loss_percentage.toFixed(1)}%`}
            subtitle={`-${Math.round(routeResult.total_decay_loss_mbq).toLocaleString()} MBq`}
            icon={<Radio className="w-4 h-4 text-rose-500" />}
            badge="Thermal Loss"
            badgeColor="rose"
          />
          <MetricCard
            title="AERB TI LIMIT"
            value={`${primaryRoute?.vehicle_ti.toFixed(2) || "0.00"}`}
            subtitle={`Limit: ${maxVehicleTi.toFixed(1)} TI`}
            icon={<ShieldCheck className="w-4 h-4 text-emerald-500" />}
            gauge={{
              value: primaryRoute?.vehicle_ti || 0,
              max: maxVehicleTi,
              label: `${Math.round(((primaryRoute?.vehicle_ti || 0) / maxVehicleTi) * 100)}%`,
              color: "stroke-emerald-500",
            }}
          />
        </div>
      ) : null}

      {/* CARTO Dark Matter Leaflet Heatmap */}
      <CorridorHeatmap
        corridor={corridor}
        isotope={isotope}
        routes={routeResult?.routes || []}
      />

      {/* Delivery Schedule Monospace Table */}
      <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-zinc-800 overflow-hidden shadow-xs">
        <div className="p-4 border-b border-slate-200 dark:border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-slate-400 dark:text-zinc-400" />
            <h3 className="text-xs font-bold text-slate-900 dark:text-zinc-100 uppercase tracking-wider font-sans">
              Route-Coupled Delivery Schedule & Bateman Decay Loss
            </h3>
          </div>
          <span className="text-xs font-mono text-slate-500 dark:text-zinc-500">
            Corridor: {corridor.toUpperCase()}
          </span>
        </div>

        {loading ? (
          <div className="p-4">
            <SkeletonTable rows={6} cols={7} />
          </div>
        ) : primaryRoute && primaryRoute.stops.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 dark:bg-[#090D16] text-slate-500 dark:text-zinc-400 font-mono border-b border-slate-200 dark:border-zinc-800 text-[11px]">
                <tr>
                  <th className="py-3 px-4">Stop</th>
                  <th className="py-3 px-4">Hospital Node</th>
                  <th className="py-3 px-4">Arrival (tᵢ)</th>
                  <th className="py-3 px-4">Time Window</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Delivered Activity</th>
                  <th className="py-3 px-4 text-right">Dispatch Req. (A₀)</th>
                  <th className="py-3 px-4 text-right">Decay Loss</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80 font-mono text-slate-700 dark:text-zinc-300 tabular-nums">
                {primaryRoute.stops.map((stop) => (
                  <tr key={stop.stop_index} className="hover:bg-slate-50/80 dark:hover:bg-zinc-800/40 transition">
                    <td className="py-3 px-4 font-bold text-slate-400 dark:text-zinc-400">#{stop.stop_index}</td>
                    <td className="py-3 px-4 font-sans">
                      <span className="font-semibold text-slate-900 dark:text-white block">{stop.hospital_name}</span>
                      <span className="text-[11px] text-slate-400 dark:text-zinc-500">{stop.city}</span>
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">
                      {stop.arrival_time_formatted}
                      <span className="text-slate-400 dark:text-zinc-500 text-[10px] ml-1 font-normal">
                        (+{stop.transit_time_from_prev_hours.toFixed(2)}h)
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-zinc-400">{stop.time_window}</td>
                    <td className="py-3 px-4">
                      {stop.is_on_time ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/80 text-[11px] font-semibold">
                          <CheckCircle className="w-3 h-3 text-emerald-500" />
                          On-Time
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-800/80 text-[11px] font-semibold">
                          Late Window
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-semibold text-slate-900 dark:text-white">
                      {Math.round(stop.delivered_activity_mbq).toLocaleString()} MBq
                    </td>
                    <td className="py-3 px-4 text-right font-semibold text-amber-600 dark:text-amber-400">
                      {Math.round(stop.required_dispatch_activity_mbq).toLocaleString()} MBq
                    </td>
                    <td className="py-3 px-4 text-right text-rose-600 dark:text-rose-400">
                      -{Math.round(stop.decay_loss_mbq).toLocaleString()} MBq
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </div>

      {/* 3-Algorithm Comparative Benchmark Table */}
      {corridorBenchmarkData && (
        <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-zinc-800 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4 border-b border-slate-200 dark:border-zinc-800 pb-3">
            <h3 className="text-xs font-bold text-slate-900 dark:text-zinc-200 uppercase tracking-wider font-sans flex items-center gap-2">
              <Gauge className="w-4 h-4 text-emerald-500" />
              Algorithm Benchmark Evaluation ({corridor.replace("_", "-").toUpperCase()})
            </h3>
            <span className="text-[11px] font-mono text-slate-600 dark:text-zinc-400 bg-slate-100 dark:bg-zinc-800 px-2.5 py-0.5 rounded-full">
              Verified Benchmark
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 dark:bg-[#090D16] text-slate-500 dark:text-zinc-400 font-mono border-b border-slate-200 dark:border-zinc-800 text-[11px]">
                <tr>
                  <th className="py-2.5 px-3.5">Method</th>
                  <th className="py-2.5 px-3.5">Distance</th>
                  <th className="py-2.5 px-3.5">Transit Time</th>
                  <th className="py-2.5 px-3.5">Delivered</th>
                  <th className="py-2.5 px-3.5">Decay Loss</th>
                  <th className="py-2.5 px-3.5">On-Time %</th>
                  <th className="py-2.5 px-3.5">Vehicle TI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80 font-mono text-slate-700 dark:text-zinc-300 tabular-nums">
                {Object.entries(corridorBenchmarkData).map(([key, res]) => {
                  const isProposed = key === "proposed_vrptw_d";
                  const label =
                    key === "baseline_distance_only"
                      ? "Baseline 1: Distance-Only TSP"
                      : key === "baseline_edf"
                      ? "Baseline 2: Earliest-Deadline-First"
                      : "Proposed: VRPTW-D Solver";

                  return (
                    <tr
                      key={key}
                      className={
                        isProposed
                          ? "bg-emerald-50/50 dark:bg-zinc-800/40 border-l-3 border-emerald-500 font-semibold"
                          : "hover:bg-slate-50 dark:hover:bg-zinc-800/20"
                      }
                    >
                      <td className="py-3 px-3.5 font-sans">
                        <span className={isProposed ? "text-emerald-700 dark:text-emerald-400 font-bold" : "text-slate-800 dark:text-zinc-300"}>
                          {label}
                        </span>
                      </td>
                      <td className="py-3 px-3.5">{res.total_distance_km.toFixed(1)} km</td>
                      <td className="py-3 px-3.5">{res.total_transit_time_hours.toFixed(2)} h</td>
                      <td className="py-3 px-3.5">{Math.round(res.total_delivered_mbq).toLocaleString()} MBq</td>
                      <td className="py-3 px-3.5 text-rose-600 dark:text-rose-400">{res.decay_loss_percentage.toFixed(1)}%</td>
                      <td className="py-3 px-3.5">
                        <span
                          className={
                            res.on_time_percentage === 100
                              ? "text-emerald-600 dark:text-emerald-400 font-bold"
                              : res.on_time_percentage >= 80
                              ? "text-amber-600 dark:text-amber-400"
                              : "text-rose-600 dark:text-rose-400"
                          }
                        >
                          {res.on_time_percentage.toFixed(0)}%
                        </span>
                      </td>
                      <td className="py-3 px-3.5 text-slate-500 dark:text-zinc-400">{res.vehicle_ti.toFixed(2)} TI</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
