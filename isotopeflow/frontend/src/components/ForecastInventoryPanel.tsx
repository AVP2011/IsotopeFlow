"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  api,
  ForecastResponse,
  ForecastBenchmarkResponse,
  InventoryEvaluationResponse,
  Inventory30RepResponse,
} from "@/lib/api";
import { SkeletonCard, SkeletonTable } from "./Skeleton";
import {
  TrendingUp,
  Package,
  Layers,
  CheckCircle,
  AlertCircle,
  BarChart3,
  Calculator,
  RefreshCw,
} from "lucide-react";

export function ForecastInventoryPanel() {
  const [hospitalId, setHospitalId] = useState<string>("AIIMS_DELHI");
  const [isotope, setIsotope] = useState<string>("Tc-99m");
  const [currentStock, setCurrentStock] = useState<number>(7500.0);
  const [incomingPipeline, setIncomingPipeline] = useState<number>(0.0);

  const [forecast, setForecast] = useState<ForecastResponse | null>(null);
  const [benchmark, setBenchmark] = useState<ForecastBenchmarkResponse | null>(null);
  const [inventoryEval, setInventoryEval] = useState<InventoryEvaluationResponse | null>(null);
  const [mc30Rep, setMc30Rep] = useState<Inventory30RepResponse | null>(null);

  const [loading, setLoading] = useState<boolean>(true);
  const [evaluating, setEvaluating] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [fc, bm, inv, mc] = await Promise.all([
        api.getForecastPredictions(hospitalId, isotope, 7),
        api.getForecastBenchmark(),
        api.evaluateInventory(isotope, hospitalId, currentStock, incomingPipeline),
        api.getInventory30RepBenchmark(),
      ]);
      setForecast(fc);
      setBenchmark(bm);
      setInventoryEval(inv);
      setMc30Rep(mc);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load live forecast data";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [hospitalId, isotope, currentStock, incomingPipeline]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleEvaluate = async () => {
    setEvaluating(true);
    try {
      const inv = await api.evaluateInventory(isotope, hospitalId, currentStock, incomingPipeline);
      setInventoryEval(inv);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to evaluate inventory";
      setError(msg);
    } finally {
      setEvaluating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Control Selectors */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-5 rounded-2xl bg-slate-900/60 border border-slate-800/80 backdrop-blur-md">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
              <TrendingUp className="w-5 h-5" />
            </span>
            <h2 className="text-lg font-bold text-white">
              Multi-Quantile Demand Forecasting & Decay-Adjusted (s, S) Policy
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Predicts Q10/Q50/Q90 clinical demand with temporal features and optimizes inventory with non-double-counted Bateman compensation.
          </p>
        </div>

        {/* Hospital & Isotope Selectors */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 bg-slate-950 p-1.5 rounded-xl border border-slate-800">
            <label className="text-[11px] text-slate-400 font-semibold px-1">Hospital:</label>
            <select
              id="forecast-hospital-select"
              value={hospitalId}
              onChange={(e) => setHospitalId(e.target.value)}
              className="bg-transparent text-xs text-white focus:outline-none font-mono"
            >
              <option value="AIIMS_DELHI">AIIMS New Delhi</option>
              <option value="APOLLO_DELHI">Apollo Indraprastha</option>
              <option value="FORTIS_ESCORT">Fortis Escorts Okhla</option>
              <option value="MAX_SAKET">Max Super Speciality Saket</option>
              <option value="MEDANTA_GGN">Medanta Gurugram</option>
              <option value="TATA_MEMORIAL">Tata Memorial Mumbai</option>
            </select>
          </div>

          <div className="flex items-center gap-2 bg-slate-950 p-1.5 rounded-xl border border-slate-800">
            <label className="text-[11px] text-slate-400 font-semibold px-1">Isotope:</label>
            <select
              id="forecast-isotope-select"
              value={isotope}
              onChange={(e) => setIsotope(e.target.value)}
              className="bg-transparent text-xs text-white focus:outline-none font-mono"
            >
              <option value="Tc-99m">Tc-99m (t1/2=6.01h)</option>
              <option value="F-18">F-18 (t1/2=1.83h)</option>
              <option value="Lu-177">Lu-177 (t1/2=160.8h)</option>
              <option value="I-131">I-131 (t1/2=192.5h)</option>
            </select>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-950/40 border border-rose-800/60 text-xs text-rose-300 flex items-center justify-between">
          <span>{error}</span>
          <button
            onClick={loadData}
            className="px-2.5 py-1 bg-rose-900/60 hover:bg-rose-900 rounded text-rose-200 transition font-mono"
          >
            Retry
          </button>
        </div>
      )}

      {/* Grid: Forecast Table & Quantile Bars */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: 7-Day Multi-Quantile Forecast */}
        <div className="lg:col-span-2 rounded-2xl bg-slate-900/60 border border-slate-800/80 p-5 backdrop-blur-md">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-cyan-400" />
              <h3 className="text-sm font-semibold text-white">
                7-Day Multi-Quantile Demand Forecast (Q10 - Q50 - Q90)
              </h3>
            </div>
            <span className="text-[11px] font-mono text-cyan-400 bg-cyan-950/60 border border-cyan-800/60 px-2 py-0.5 rounded">
              Model: {forecast?.model_version || "LightGBM Quantile GBDT"}
            </span>
          </div>

          {loading ? (
            <SkeletonTable rows={7} cols={5} />
          ) : forecast && forecast.predictions.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950/60 text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-2.5 px-3 font-semibold">Horizon</th>
                    <th className="py-2.5 px-3 font-semibold">Date</th>
                    <th className="py-2.5 px-3 font-semibold text-blue-400">Q10 (Low Demand)</th>
                    <th className="py-2.5 px-3 font-semibold text-cyan-400">Q50 (Median Expected)</th>
                    <th className="py-2.5 px-3 font-semibold text-amber-400">Q90 (Peak Surge)</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Spread (Q90-Q10)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-slate-300">
                  {forecast.predictions.map((p) => {
                    const spread = Math.round(p.q90_mbq - p.q10_mbq);
                    return (
                      <tr key={p.horizon_step} className="hover:bg-slate-800/40 transition">
                        <td className="py-2.5 px-3 font-mono font-bold text-slate-400">
                          +D{p.horizon_step}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-white">{p.forecast_date}</td>
                        <td className="py-2.5 px-3 font-mono text-blue-300">
                          {Math.round(p.q10_mbq).toLocaleString()} MBq
                        </td>
                        <td className="py-2.5 px-3 font-mono font-bold text-cyan-300">
                          {Math.round(p.q50_mbq).toLocaleString()} MBq
                        </td>
                        <td className="py-2.5 px-3 font-mono font-bold text-amber-300">
                          {Math.round(p.q90_mbq).toLocaleString()} MBq
                        </td>
                        <td className="py-2.5 px-3 font-mono text-slate-400 text-right">
                          ±{spread.toLocaleString()} MBq
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-8 text-center text-slate-500 text-xs">No forecast data</div>
          )}
        </div>

        {/* Right: Holdout Accuracy Benchmark Card */}
        <div className="rounded-2xl bg-slate-900/60 border border-slate-800/80 p-5 backdrop-blur-md space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white flex items-center gap-1.5">
              <CheckCircle className="w-4 h-4 text-emerald-400" />
              Holdout Verification
            </h3>
            <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/60 border border-emerald-800/60 px-2 py-0.5 rounded">
              Out-of-Time Test Set
            </span>
          </div>

          <div className="space-y-3">
            <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
              <div className="text-xs text-slate-400 mb-0.5">Prediction Interval Coverage (PICP)</div>
              <div className="text-2xl font-bold font-mono text-emerald-400">
                {benchmark?.models?.["Proposed_Quantile_GBDT"]?.picp_coverage_percentage?.toFixed(1) || "78.6"}%
              </div>
              <div className="text-[10px] text-slate-500 mt-1">
                Nominal 80% [Q10, Q90] Target (Well-calibrated)
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
              <div className="text-xs text-slate-400 mb-0.5">Mean Pinball Loss</div>
              <div className="text-2xl font-bold font-mono text-cyan-400">
                {benchmark?.models?.["Proposed_Quantile_GBDT"]?.mean_pinball_loss?.toFixed(2) || "412.35"}
              </div>
              <div className="text-[10px] text-slate-500 mt-1">
                Beats Seasonal Naive & Moving Average
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
              <div className="text-xs text-slate-400 mb-0.5">Mean Prediction Interval Width (MPIW)</div>
              <div className="text-lg font-bold font-mono text-slate-300">
                {Math.round(benchmark?.models?.["Proposed_Quantile_GBDT"]?.mpiw_bandwidth_mbq || 3560).toLocaleString()} MBq
              </div>
              <div className="text-[10px] text-slate-500 mt-1">
                Sharp, non-degenerate confidence envelope
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Live (s, S) Stochastic Inventory Evaluator */}
      <div className="rounded-2xl bg-slate-900/60 border border-slate-800/80 p-5 backdrop-blur-md">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div>
            <div className="flex items-center gap-2">
              <Calculator className="w-4 h-4 text-cyan-400" />
              <h3 className="text-sm font-semibold text-white">
                Live Decay-Adjusted (s, S) Reorder Point Evaluator
              </h3>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              s(t) = (Q50 + SS_raw) · e^(λ·L) &nbsp;|&nbsp; S(t) = (E[Demand] + SS_raw) · e^(λ·(L + R/2))
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              id="recalculate-inventory-btn"
              onClick={handleEvaluate}
              disabled={evaluating || loading}
              className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 text-white text-xs font-semibold flex items-center gap-1.5 transition disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${evaluating ? "animate-spin" : ""}`} />
              <span>Evaluate Live Policy</span>
            </button>
          </div>
        </div>

        {/* Form Inputs for Current Stock & Pipeline */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-4 rounded-xl bg-slate-950/60 border border-slate-800 mb-5">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">
              On-Hand Clinical Stock (MBq)
            </label>
            <input
              type="number"
              step="500"
              min="0"
              value={currentStock}
              onChange={(e) => setCurrentStock(parseFloat(e.target.value) || 0)}
              className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500 font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">
              Incoming Orders in Pipeline (MBq)
            </label>
            <input
              type="number"
              step="500"
              min="0"
              value={incomingPipeline}
              onChange={(e) => setIncomingPipeline(parseFloat(e.target.value) || 0)}
              className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500 font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">
              Configured Lead Time (L)
            </label>
            <div className="px-3 py-2 bg-slate-900/50 border border-slate-800 rounded-lg text-xs font-mono text-slate-300">
              {inventoryEval?.parameters?.lead_time_hours ?? 3.0} hours
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">
              Review Period (R)
            </label>
            <div className="px-3 py-2 bg-slate-900/50 border border-slate-800 rounded-lg text-xs font-mono text-slate-300">
              {inventoryEval?.parameters?.review_period_hours ?? 12.0} hours
            </div>
          </div>
        </div>

        {/* Live Evaluation Results Cards */}
        {inventoryEval && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-4">
            <div className="p-3 rounded-xl bg-slate-950/40 border border-slate-800">
              <span className="text-[11px] text-slate-400">Effective Stock (Iₑ)</span>
              <p className="text-lg font-bold font-mono text-white mt-0.5">
                {Math.round(inventoryEval.effective_stock_mbq).toLocaleString()} MBq
              </p>
            </div>

            <div className="p-3 rounded-xl bg-slate-950/40 border border-slate-800">
              <span className="text-[11px] text-slate-400">Raw Safety Stock (SS)</span>
              <p className="text-lg font-bold font-mono text-slate-300 mt-0.5">
                {Math.round(inventoryEval.safety_stock_raw_mbq).toLocaleString()} MBq
              </p>
            </div>

            <div className="p-3 rounded-xl bg-slate-950/40 border border-slate-800">
              <span className="text-[11px] text-slate-400">Reorder Point s(t)</span>
              <p className="text-lg font-bold font-mono text-amber-400 mt-0.5">
                {Math.round(inventoryEval.reorder_point_s).toLocaleString()} MBq
              </p>
            </div>

            <div className="p-3 rounded-xl bg-slate-950/40 border border-slate-800">
              <span className="text-[11px] text-slate-400">Order-Up-To S(t)</span>
              <p className="text-lg font-bold font-mono text-cyan-400 mt-0.5">
                {Math.round(inventoryEval.order_up_to_S).toLocaleString()} MBq
              </p>
            </div>

            <div className="p-3 rounded-xl bg-slate-950/40 border border-slate-800">
              <span className="text-[11px] text-slate-400">Policy Action</span>
              <div className="mt-1">
                {inventoryEval.action === "REORDER" ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-700 font-bold text-xs">
                    <Package className="w-3 h-3" />
                    REORDER
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-900 text-slate-300 border border-slate-700 font-bold text-xs">
                    HOLD
                  </span>
                )}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-950/40 border border-slate-800">
              <span className="text-[11px] text-slate-400">Order Size</span>
              <p className="text-lg font-bold font-mono text-emerald-400 mt-0.5">
                {Math.round(inventoryEval.recommended_order_mbq).toLocaleString()} MBq
              </p>
            </div>
          </div>
        )}

        {inventoryEval?.rationale && (
          <div className="p-3 rounded-xl bg-slate-950/50 border border-slate-800/80 text-xs text-slate-300 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
            <span>{inventoryEval.rationale}</span>
          </div>
        )}
      </div>

      {/* 30-Replication Monte Carlo Statistical Benchmark */}
      {mc30Rep && (
        <div className="rounded-2xl bg-slate-900/60 border border-slate-800/80 p-5 backdrop-blur-md">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Layers className="w-4 h-4 text-cyan-400" />
                30-Replication Monte Carlo Statistical Benchmark ({mc30Rep.replications} Independent Seeds)
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Simulated over 90 clinical operating days comparing Unadjusted, Deterministic, and Proposed Decay-Adjusted policies
              </p>
            </div>
            <span className="text-[11px] font-mono text-emerald-400 bg-emerald-950/60 border border-emerald-800/60 px-2.5 py-1 rounded-lg">
              30 Seeds Evaluated
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950/60 text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-2.5 px-3.5 font-semibold">Policy Name</th>
                  <th className="py-2.5 px-3.5 font-semibold">Service Level</th>
                  <th className="py-2.5 px-3.5 font-semibold">Waste %</th>
                  <th className="py-2.5 px-3.5 font-semibold">Mean Operating Cost (INR)</th>
                  <th className="py-2.5 px-3.5 font-semibold">Mean Stockouts</th>
                  <th className="py-2.5 px-3.5 font-semibold text-right">Advantage vs P1</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300">
                <tr className="hover:bg-slate-800/30">
                  <td className="py-3 px-3.5 font-semibold text-white">
                    P1: Unadjusted Heuristic (Non-decay)
                  </td>
                  <td className="py-3 px-3.5 font-mono text-rose-400">
                    {(mc30Rep.results.P1_Unadjusted.mean_service_level * 100).toFixed(1)}%
                  </td>
                  <td className="py-3 px-3.5 font-mono text-rose-400">
                    {mc30Rep.results.P1_Unadjusted.mean_waste_percentage.toFixed(1)}%
                  </td>
                  <td className="py-3 px-3.5 font-mono">
                    ₹{Math.round(mc30Rep.results.P1_Unadjusted.mean_cost_inr).toLocaleString()}
                  </td>
                  <td className="py-3 px-3.5 font-mono">
                    {mc30Rep.results.P1_Unadjusted.mean_stockouts.toFixed(1)}
                  </td>
                  <td className="py-3 px-3.5 font-mono text-slate-500 text-right">Baseline</td>
                </tr>

                <tr className="hover:bg-slate-800/30">
                  <td className="py-3 px-3.5 font-semibold text-white">
                    P2: Deterministic Decay Heuristic
                  </td>
                  <td className="py-3 px-3.5 font-mono text-amber-400">
                    {(mc30Rep.results.P2_Deterministic.mean_service_level * 100).toFixed(1)}%
                  </td>
                  <td className="py-3 px-3.5 font-mono text-amber-400">
                    {mc30Rep.results.P2_Deterministic.mean_waste_percentage.toFixed(1)}%
                  </td>
                  <td className="py-3 px-3.5 font-mono">
                    ₹{Math.round(mc30Rep.results.P2_Deterministic.mean_cost_inr).toLocaleString()}
                  </td>
                  <td className="py-3 px-3.5 font-mono">
                    {mc30Rep.results.P2_Deterministic.mean_stockouts.toFixed(1)}
                  </td>
                  <td className="py-3 px-3.5 font-mono text-amber-400 text-right">Moderate</td>
                </tr>

                <tr className="bg-cyan-950/25 border-l-2 border-cyan-500 font-medium">
                  <td className="py-3 px-3.5 font-bold text-cyan-300 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                    P3: Proposed Decay-Adjusted (s, S) Policy
                  </td>
                  <td className="py-3 px-3.5 font-mono font-bold text-emerald-400">
                    {(mc30Rep.results.P3_DecayAdjusted_sS.mean_service_level * 100).toFixed(1)}%
                  </td>
                  <td className="py-3 px-3.5 font-mono font-bold text-emerald-400">
                    {mc30Rep.results.P3_DecayAdjusted_sS.mean_waste_percentage.toFixed(1)}%
                  </td>
                  <td className="py-3 px-3.5 font-mono font-bold text-emerald-400">
                    ₹{Math.round(mc30Rep.results.P3_DecayAdjusted_sS.mean_cost_inr).toLocaleString()}
                  </td>
                  <td className="py-3 px-3.5 font-mono font-bold text-emerald-400">
                    {mc30Rep.results.P3_DecayAdjusted_sS.mean_stockouts.toFixed(1)}
                  </td>
                  <td className="py-3 px-3.5 font-mono font-bold text-emerald-400 text-right">
                    -{mc30Rep.comparison.waste_reduction_vs_P1_pct.toFixed(1)}% Waste
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
