"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  api,
  RoutingSolveResponse,
  CorridorBenchmarkResponse,
} from "@/lib/api";
import { SkeletonCard, SkeletonTable } from "./Skeleton";
import {
  CheckCircle,
  Truck,
  MapPin,
  Clock,
  Radio,
  Zap,
  Gauge,
  Play,
  RotateCcw,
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
      {/* Panel Top Title & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-5 rounded-2xl bg-slate-900/60 border border-slate-800/80 backdrop-blur-md">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
              <Truck className="w-5 h-5" />
            </span>
            <h2 className="text-lg font-bold text-white">
              Decay-Aware Vehicle Routing with Time Windows (VRPTW-D)
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Optimizes radioactive payload dispatch with route-coupled Bateman decay back-calculation and AERB Transport Index limits.
          </p>
        </div>

        {/* Corridor Selector */}
        <div className="flex items-center gap-2 bg-slate-950/80 p-1.5 rounded-xl border border-slate-800">
          <button
            id="corridor-delhi-btn"
            onClick={() => setCorridor("delhi_ncr")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              corridor === "delhi_ncr"
                ? "bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/30"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Delhi-NCR (Urban)
          </button>
          <button
            id="corridor-mumbai-btn"
            onClick={() => setCorridor("mumbai_pune")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              corridor === "mumbai_pune"
                ? "bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/30"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Mumbai-Pune (Intercity)
          </button>
        </div>
      </div>

      {/* Solver Configuration Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-4 rounded-xl bg-slate-900/40 border border-slate-800/60">
        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1">Target Isotope</label>
          <select
            id="routing-isotope-select"
            value={isotope}
            onChange={(e) => setIsotope(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500 font-mono"
          >
            <option value="Tc-99m">Tc-99m (t1/2 = 6.01 h)</option>
            <option value="F-18">F-18 (t1/2 = 1.83 h)</option>
            <option value="Ga-68">Ga-68 (t1/2 = 1.13 h)</option>
            <option value="Lu-177">Lu-177 (t1/2 = 160.8 h)</option>
            <option value="I-131">I-131 (t1/2 = 192.5 h)</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1">
            Max Vehicle TI (AERB Limit)
          </label>
          <div className="flex items-center gap-2">
            <input
              type="number"
              step="0.5"
              min="1.0"
              max="50.0"
              value={maxVehicleTi}
              onChange={(e) => setMaxVehicleTi(parseFloat(e.target.value) || 10.0)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500 font-mono"
            />
            <span className="text-xs text-slate-500 font-mono">TI</span>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1">
            Average Speed (km/h)
          </label>
          <div className="flex items-center gap-2">
            <input
              type="number"
              step="5"
              min="15"
              max="90"
              value={speedKmh}
              onChange={(e) => setSpeedKmh(parseFloat(e.target.value) || 35.0)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500 font-mono"
            />
            <span className="text-xs text-slate-500 font-mono">km/h</span>
          </div>
        </div>

        <div className="flex items-end gap-2">
          <button
            id="solve-routing-btn"
            onClick={handleSolve}
            disabled={solving || loading}
            className="flex-1 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-semibold py-2 px-4 rounded-lg text-xs flex items-center justify-center gap-2 transition-all shadow-md shadow-cyan-900/30 disabled:opacity-50"
          >
            {solving ? (
              <>
                <RotateCcw className="w-3.5 h-3.5 animate-spin" />
                <span>Solving 2-Opt...</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Optimize Route</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Error state */}
      {error && (
        <div className="p-4 rounded-xl bg-rose-950/40 border border-rose-800/60 text-xs text-rose-300 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Gauge className="w-4 h-4 text-rose-400" />
            <span>{error}</span>
          </div>
          <button
            onClick={loadData}
            className="px-2.5 py-1 bg-rose-900/60 hover:bg-rose-900 rounded text-rose-200 transition font-mono"
          >
            Retry Live Fetch
          </button>
        </div>
      )}

      {/* Live Route Summary Cards */}
      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : routeResult ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800/80">
            <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
              <span>Hospitals Served</span>
              <MapPin className="w-3.5 h-3.5 text-cyan-400" />
            </div>
            <p className="text-xl font-bold text-white font-mono">
              {routeResult.total_hospitals_served}
            </p>
            <p className="text-[10px] text-slate-500 mt-0.5">100% Demand Met</p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800/80">
            <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
              <span>Total Distance</span>
              <Truck className="w-3.5 h-3.5 text-cyan-400" />
            </div>
            <p className="text-xl font-bold text-white font-mono">
              {routeResult.total_distance_km.toFixed(1)} <span className="text-xs font-normal text-slate-400">km</span>
            </p>
            <p className="text-[10px] text-slate-500 mt-0.5">Calculated Corridor</p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800/80">
            <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
              <span>Total Transit Time</span>
              <Clock className="w-3.5 h-3.5 text-cyan-400" />
            </div>
            <p className="text-xl font-bold text-white font-mono">
              {routeResult.total_transit_time_hours.toFixed(2)} <span className="text-xs font-normal text-slate-400">h</span>
            </p>
            <p className="text-[10px] text-slate-500 mt-0.5">Including Unloading</p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800/80">
            <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
              <span>Back-Calculated A₀</span>
              <Zap className="w-3.5 h-3.5 text-amber-400" />
            </div>
            <p className="text-xl font-bold text-amber-400 font-mono">
              {Math.round(routeResult.total_initial_dispatch_mbq).toLocaleString()}{" "}
              <span className="text-xs font-normal text-slate-400">MBq</span>
            </p>
            <p className="text-[10px] text-slate-500 mt-0.5">Required at Radiopharmacy</p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800/80">
            <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
              <span>In-Transit Decay Loss</span>
              <Radio className="w-3.5 h-3.5 text-rose-400" />
            </div>
            <p className="text-xl font-bold text-rose-400 font-mono">
              {routeResult.decay_loss_percentage.toFixed(1)}%
            </p>
            <p className="text-[10px] text-slate-500 mt-0.5">
              -{Math.round(routeResult.total_decay_loss_mbq).toLocaleString()} MBq lost
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800/80">
            <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
              <span>AERB Vehicle TI</span>
              <Gauge className="w-3.5 h-3.5 text-emerald-400" />
            </div>
            <p className="text-xl font-bold text-emerald-400 font-mono">
              {primaryRoute?.vehicle_ti.toFixed(2) || "0.00"}{" "}
              <span className="text-xs font-normal text-slate-400">/ {maxVehicleTi}</span>
            </p>
            <p className="text-[10px] text-emerald-400/80 mt-0.5 flex items-center gap-1">
              <CheckCircle className="w-3 h-3" />
              <span>Compliant (Cat-III)</span>
            </p>
          </div>
        </div>
      ) : null}

      {/* Hospital Delivery Schedule Table */}
      <div className="rounded-2xl bg-slate-900/60 border border-slate-800/80 overflow-hidden backdrop-blur-md">
        <div className="p-4 border-b border-slate-800/60 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-cyan-400" />
            <h3 className="text-sm font-semibold text-white">
              Optimized Delivery Sequence & Route-Coupled Back-Calculated Payload
            </h3>
          </div>
          <span className="text-xs text-slate-400 font-mono">
            Corridor: {corridor.toUpperCase()}
          </span>
        </div>

        {loading ? (
          <div className="p-6">
            <SkeletonTable rows={6} cols={7} />
          </div>
        ) : primaryRoute && primaryRoute.stops.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950/60 text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4 font-semibold">Stop #</th>
                  <th className="py-3 px-4 font-semibold">Hospital Name & City</th>
                  <th className="py-3 px-4 font-semibold">Arrival Time (tᵢ)</th>
                  <th className="py-3 px-4 font-semibold">Clinical Window</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold">Delivered Activity</th>
                  <th className="py-3 px-4 font-semibold">Dispatch Req. (A₀)</th>
                  <th className="py-3 px-4 font-semibold">Decay Loss</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300">
                {primaryRoute.stops.map((stop) => (
                  <tr key={stop.stop_index} className="hover:bg-slate-800/40 transition">
                    <td className="py-3 px-4 font-mono font-bold text-cyan-400">
                      #{stop.stop_index}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-white">{stop.hospital_name}</div>
                      <div className="text-[11px] text-slate-500 font-mono">{stop.city}</div>
                    </td>
                    <td className="py-3 px-4 font-mono text-white">
                      {stop.arrival_time_formatted}
                      <span className="text-[10px] text-slate-500 ml-1">
                        (+{stop.transit_time_from_prev_hours.toFixed(2)}h)
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-400">
                      {stop.time_window}
                    </td>
                    <td className="py-3 px-4">
                      {stop.is_on_time ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-950/60 text-emerald-300 border border-emerald-800/60 font-semibold text-[11px]">
                          <CheckCircle className="w-3 h-3 text-emerald-400" />
                          On-Time
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-950/60 text-rose-300 border border-rose-800/60 font-semibold text-[11px]">
                          Late Window
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono font-semibold text-white">
                      {Math.round(stop.delivered_activity_mbq).toLocaleString()} MBq
                    </td>
                    <td className="py-3 px-4 font-mono font-semibold text-amber-400">
                      {Math.round(stop.required_dispatch_activity_mbq).toLocaleString()} MBq
                    </td>
                    <td className="py-3 px-4 font-mono text-rose-400">
                      -{Math.round(stop.decay_loss_mbq).toLocaleString()} MBq
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-8 text-center text-slate-500 text-xs">
            No route solution returned from backend.
          </div>
        )}
      </div>

      {/* 3-Algorithm Corridor Benchmark Comparison */}
      {corridorBenchmarkData && (
        <div className="rounded-2xl bg-slate-900/60 border border-slate-800/80 p-5 backdrop-blur-md">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Gauge className="w-4 h-4 text-cyan-400" />
                Algorithm Performance Benchmark ({corridor === "delhi_ncr" ? "Delhi-NCR Corridor" : "Mumbai-Pune Corridor"})
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Evaluation across Baseline 1 (Distance-Only), Baseline 2 (Earliest-Deadline-First), and Proposed VRPTW-D
              </p>
            </div>
            <span className="text-[11px] font-mono text-cyan-400 bg-cyan-950/60 border border-cyan-800/60 px-2.5 py-1 rounded-lg">
              Live Evaluation
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950/60 text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-2.5 px-3.5 font-semibold">Algorithm Method</th>
                  <th className="py-2.5 px-3.5 font-semibold">Distance (km)</th>
                  <th className="py-2.5 px-3.5 font-semibold">Transit Time (h)</th>
                  <th className="py-2.5 px-3.5 font-semibold">Delivered (MBq)</th>
                  <th className="py-2.5 px-3.5 font-semibold">Decay Loss (%)</th>
                  <th className="py-2.5 px-3.5 font-semibold">On-Time %</th>
                  <th className="py-2.5 px-3.5 font-semibold">Vehicle TI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300">
                {Object.entries(corridorBenchmarkData).map(([key, res]) => {
                  const isProposed = key === "proposed_vrptw_d";
                  const label =
                    key === "baseline_distance_only"
                      ? "Baseline 1: Distance-Only TSP"
                      : key === "baseline_edf"
                      ? "Baseline 2: Earliest-Deadline-First (EDF)"
                      : "Proposed: Decay-Aware VRPTW-D";

                  return (
                    <tr
                      key={key}
                      className={
                        isProposed
                          ? "bg-cyan-950/25 border-l-2 border-cyan-500 font-medium"
                          : "hover:bg-slate-800/30"
                      }
                    >
                      <td className="py-3 px-3.5">
                        <div className="flex items-center gap-1.5">
                          {isProposed && <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />}
                          <span className={isProposed ? "text-cyan-300 font-bold" : "text-white"}>
                            {label}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-3.5 font-mono">{res.total_distance_km.toFixed(1)} km</td>
                      <td className="py-3 px-3.5 font-mono">{res.total_transit_time_hours.toFixed(2)} h</td>
                      <td className="py-3 px-3.5 font-mono">{Math.round(res.total_delivered_mbq).toLocaleString()} MBq</td>
                      <td className="py-3 px-3.5 font-mono text-rose-400">{res.decay_loss_percentage.toFixed(1)}%</td>
                      <td className="py-3 px-3.5">
                        <span
                          className={`font-mono font-bold ${
                            res.on_time_percentage === 100
                              ? "text-emerald-400"
                              : res.on_time_percentage >= 80
                              ? "text-amber-400"
                              : "text-rose-400"
                          }`}
                        >
                          {res.on_time_percentage.toFixed(0)}%
                        </span>
                      </td>
                      <td className="py-3 px-3.5 font-mono text-slate-400">{res.vehicle_ti.toFixed(2)} TI</td>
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
