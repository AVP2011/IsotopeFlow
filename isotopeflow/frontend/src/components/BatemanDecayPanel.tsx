"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  api,
  IsotopeInfo,
  DecayCalculationResponse,
  GeneratorIngrowthResponse,
  ReverseDecayResponse,
} from "@/lib/api";
import { MetricCard } from "./MetricCard";
import { SkeletonCard, SkeletonTable } from "./Skeleton";
import {
  Clock,
  Radio,
  Flame,
  TrendingDown,
  RefreshCw,
  Sparkles,
  Zap,
} from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";

export function BatemanDecayPanel() {
  const [isotopes, setIsotopes] = useState<IsotopeInfo[]>([]);
  const [selectedIsotope, setSelectedIsotope] = useState<string>("Tc-99m");

  // Single Decay Calculator states
  const [initialActivity, setInitialActivity] = useState<number>(10000.0);
  const [elapsedHours, setElapsedHours] = useState<number>(6.01);
  const [decayResult, setDecayResult] = useState<DecayCalculationResponse | null>(null);

  // Bateman Ingrowth Generator states
  const [mo99Loading, setMo99Loading] = useState<number>(37000.0);
  const [generatorHours, setGeneratorHours] = useState<number>(72.0);
  const [generatorResult, setGeneratorResult] = useState<GeneratorIngrowthResponse | null>(null);

  // Reverse Dispatch Calculator states
  const [requiredActivity, setRequiredActivity] = useState<number>(5000.0);
  const [transitHours, setTransitHours] = useState<number>(2.5);
  const [reverseResult, setReverseResult] = useState<ReverseDecayResponse | null>(null);

  const [loading, setLoading] = useState<boolean>(true);
  const [calcLoading, setCalcLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const loadInitialData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [isoData, genData, decData, revData] = await Promise.all([
        api.getIsotopes(),
        api.getGeneratorIngrowth(mo99Loading, generatorHours, 72),
        api.calculateDecay(selectedIsotope, initialActivity, elapsedHours),
        api.backCalculateDecay(selectedIsotope, requiredActivity, transitHours),
      ]);
      setIsotopes(isoData.isotopes);
      setGeneratorResult(genData);
      setDecayResult(decData);
      setReverseResult(revData);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load live decay data";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [selectedIsotope, initialActivity, elapsedHours, mo99Loading, generatorHours, requiredActivity, transitHours]);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  const handleRecalculateDecay = async () => {
    setCalcLoading(true);
    try {
      const res = await api.calculateDecay(selectedIsotope, initialActivity, elapsedHours);
      setDecayResult(res);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Calculation failed");
    } finally {
      setCalcLoading(false);
    }
  };

  const handleRecalculateGenerator = async () => {
    setCalcLoading(true);
    try {
      const res = await api.getGeneratorIngrowth(mo99Loading, generatorHours, 72);
      setGeneratorResult(res);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Generator calculation failed");
    } finally {
      setCalcLoading(false);
    }
  };

  const handleRecalculateReverse = async () => {
    setCalcLoading(true);
    try {
      const res = await api.backCalculateDecay(selectedIsotope, requiredActivity, transitHours);
      setReverseResult(res);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Reverse calculation failed");
    } finally {
      setCalcLoading(false);
    }
  };

  // LineChart data mapping
  const chartPoints = (generatorResult?.time_points || []).map((pt) => ({
    hour: parseFloat(pt.hours.toFixed(1)),
    Mo99: Math.round(pt.mo99_activity_mbq),
    Tc99m: Math.round(pt.tc99m_activity_mbq),
  }));

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="p-4 rounded-xl bg-[#111827] border border-zinc-800">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-emerald-400" />
          <h2 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
            Analytical Decay & Bateman Ingrowth Physics Engine
          </h2>
        </div>
        <p className="text-xs text-zinc-400 mt-0.5 font-mono">
          Transient radioactive equilibrium (⁹⁹Mo → ⁹⁹ᵐTc) with route-coupled reverse dispatch back-calculation.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-950/40 border border-rose-800 text-xs font-mono text-rose-300">
          {error}
        </div>
      )}

      {/* KPI Stats Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <MetricCard
          title="OPTIMAL PEAK TIME (t_peak)"
          value={`${generatorResult?.peak_time_hours?.toFixed(2) || "22.85"} h`}
          subtitle="Theoretical Maximum Ingrowth"
          icon={<Clock className="w-4 h-4 text-emerald-400" />}
          badge="Closed-Form"
          badgeColor="emerald"
        />
        <MetricCard
          title="PEAK DAUGHTER ACTIVITY"
          value={`${Math.round(generatorResult?.peak_tc99m_mbq || 26400).toLocaleString()} MBq`}
          subtitle="Max Obtainable at Peak"
          icon={<Sparkles className="w-4 h-4 text-emerald-400" />}
        />
        <MetricCard
          title="BRANCHING RATIO (b)"
          value="0.876"
          subtitle="Mo-99 → Tc-99m Decay Channel"
          icon={<Radio className="w-4 h-4 text-zinc-400" />}
          badge="NNDC Verified"
          badgeColor="zinc"
        />
        <MetricCard
          title="DISPATCH LOSS (2.5h)"
          value={`${reverseResult?.loss_percentage?.toFixed(1) || "25.0"}%`}
          subtitle="Transit Decay Loss"
          icon={<Flame className="w-4 h-4 text-rose-400" />}
          badgeColor="rose"
          badge="Decay Loss"
        />
      </div>

      {/* Recharts Bateman Ingrowth Line Chart (Requirement #3) */}
      <div className="rounded-xl bg-[#111827] border border-zinc-800 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <h3 className="text-xs font-semibold text-zinc-100 uppercase tracking-wider font-mono">
              ⁹⁹Mo Parent Decay vs. ⁹⁹ᵐTc Daughter Ingrowth Equilibrium Curve
            </h3>
          </div>
          <div className="flex items-center gap-3 text-[11px] font-mono text-zinc-400">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400" /> ⁹⁹Mo Parent (t1/2 = 65.94h)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" /> ⁹⁹ᵐTc Daughter (t1/2 = 6.01h)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-400" /> Peak Elution (22.85h)
            </span>
          </div>
        </div>

        <div className="h-[280px] w-full pt-2">
          {loading ? (
            <div className="h-full flex items-center justify-center">
              <SkeletonTable rows={4} cols={4} />
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartPoints} margin={{ top: 10, right: 30, left: 10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1F2937" vertical={false} />
                <XAxis
                  dataKey="hour"
                  stroke="#6B7280"
                  fontSize={11}
                  fontFamily="monospace"
                  tickFormatter={(val) => `${val}h`}
                />
                <YAxis
                  stroke="#6B7280"
                  fontSize={11}
                  fontFamily="monospace"
                  tickFormatter={(val) => `${Math.round(val / 1000)}k`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0B0F19",
                    borderColor: "#374151",
                    borderRadius: "8px",
                    fontSize: "12px",
                    fontFamily: "monospace",
                  }}
                  itemStyle={{ color: "#E5E7EB" }}
                />
                <ReferenceLine
                  x={22.8}
                  stroke="#F43F5E"
                  strokeDasharray="4 4"
                  label={{
                    value: "t_peak = 22.85h",
                    fill: "#F43F5E",
                    fontSize: 10,
                    fontFamily: "monospace",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="Mo99"
                  stroke="#F59E0B"
                  strokeWidth={2}
                  dot={false}
                  name="⁹⁹Mo Parent (MBq)"
                />
                <Line
                  type="monotone"
                  dataKey="Tc99m"
                  stroke="#10B981"
                  strokeWidth={2.5}
                  dot={false}
                  name="⁹⁹ᵐTc Daughter (MBq)"
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Grid: Elution Parameters + Forward & Reverse Decay Calculators */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Generator Parameter Inputs */}
        <div className="rounded-xl bg-[#111827] border border-zinc-800 p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
            <h3 className="text-xs font-semibold text-zinc-100 uppercase tracking-wider font-mono flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              Generator Ingrowth Parameters
            </h3>
            <span className="text-[10px] font-mono text-zinc-400">Bateman Model</span>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs font-mono">
            <div>
              <label className="block text-zinc-400 text-[11px] mb-1">
                Mo-99 Loading (MBq / 1 Ci ≈ 37 GBq)
              </label>
              <input
                type="number"
                step="5000"
                min="1000"
                value={mo99Loading}
                onChange={(e) => setMo99Loading(parseFloat(e.target.value) || 37000)}
                className="w-full bg-[#090D16] border border-zinc-800 rounded px-2.5 py-1.5 text-zinc-200 focus:outline-none focus:border-zinc-600"
              />
            </div>
            <div>
              <label className="block text-zinc-400 text-[11px] mb-1">
                Ingrowth Timeline (hours)
              </label>
              <input
                type="number"
                step="12"
                min="12"
                max="168"
                value={generatorHours}
                onChange={(e) => setGeneratorHours(parseFloat(e.target.value) || 72)}
                className="w-full bg-[#090D16] border border-zinc-800 rounded px-2.5 py-1.5 text-zinc-200 focus:outline-none focus:border-zinc-600"
              />
            </div>
            <div className="col-span-2 flex justify-end pt-1">
              <button
                onClick={handleRecalculateGenerator}
                disabled={calcLoading}
                className="px-3 py-1 bg-zinc-100 hover:bg-white text-zinc-950 rounded text-xs font-mono font-semibold flex items-center gap-1.5 transition"
              >
                <RefreshCw className={`w-3 h-3 ${calcLoading ? "animate-spin text-zinc-800" : ""}`} />
                <span>Simulate Ingrowth</span>
              </button>
            </div>
          </div>

          {/* Sample Table of Ingrowth Points */}
          {generatorResult && (
            <div className="rounded border border-zinc-800 overflow-hidden">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-[#090D16] text-zinc-400 font-mono text-[11px] border-b border-zinc-800">
                  <tr>
                    <th className="py-1.5 px-3">Time</th>
                    <th className="py-1.5 px-3">Mo-99 (Parent)</th>
                    <th className="py-1.5 px-3">Tc-99m (Daughter)</th>
                    <th className="py-1.5 px-3 text-right">Daughter/Parent</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/80 font-mono text-zinc-300 tabular-nums">
                  {generatorResult.time_points
                    .filter((_, idx) => idx % Math.max(1, Math.floor(generatorResult.time_points.length / 6)) === 0)
                    .map((pt, i) => (
                      <tr key={i} className="hover:bg-zinc-800/30">
                        <td className="py-1.5 px-3 text-zinc-400">{pt.hours.toFixed(1)} h</td>
                        <td className="py-1.5 px-3 text-amber-400">
                          {Math.round(pt.mo99_activity_mbq).toLocaleString()} MBq
                        </td>
                        <td className="py-1.5 px-3 text-emerald-400 font-semibold">
                          {Math.round(pt.tc99m_activity_mbq).toLocaleString()} MBq
                        </td>
                        <td className="py-1.5 px-3 text-zinc-400 text-right">
                          {(pt.ratio * 100).toFixed(1)}%
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right: Forward & Reverse Calculators */}
        <div className="space-y-4">
          {/* Forward Single Isotope Decay */}
          <div className="rounded-xl bg-[#111827] border border-zinc-800 p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
              <h3 className="text-xs font-semibold text-zinc-100 uppercase tracking-wider font-mono flex items-center gap-1.5">
                <TrendingDown className="w-3.5 h-3.5 text-emerald-400" />
                Forward Decay: A(t) = A₀ · exp(-λt)
              </h3>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-xs font-mono">
              <div>
                <label className="block text-zinc-400 text-[11px] mb-1">Isotope</label>
                <select
                  value={selectedIsotope}
                  onChange={(e) => setSelectedIsotope(e.target.value)}
                  className="w-full bg-[#090D16] border border-zinc-800 rounded px-2 py-1.5 text-zinc-200 focus:outline-none"
                >
                  <option value="Tc-99m">Tc-99m (6.01h)</option>
                  <option value="F-18">F-18 (1.83h)</option>
                  <option value="Ga-68">Ga-68 (1.13h)</option>
                  <option value="Lu-177">Lu-177 (160.8h)</option>
                  <option value="I-131">I-131 (192.5h)</option>
                </select>
              </div>

              <div>
                <label className="block text-zinc-400 text-[11px] mb-1">A₀ (MBq)</label>
                <input
                  type="number"
                  step="1000"
                  value={initialActivity}
                  onChange={(e) => setInitialActivity(parseFloat(e.target.value) || 0)}
                  className="w-full bg-[#090D16] border border-zinc-800 rounded px-2 py-1.5 text-zinc-200 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-zinc-400 text-[11px] mb-1">Elapsed Time (h)</label>
                <input
                  type="number"
                  step="1"
                  value={elapsedHours}
                  onChange={(e) => setElapsedHours(parseFloat(e.target.value) || 0)}
                  className="w-full bg-[#090D16] border border-zinc-800 rounded px-2 py-1.5 text-zinc-200 focus:outline-none"
                />
              </div>

              <div className="col-span-3 flex justify-end pt-1">
                <button
                  onClick={handleRecalculateDecay}
                  disabled={calcLoading}
                  className="px-3 py-1 bg-zinc-100 hover:bg-white text-zinc-950 rounded text-xs font-mono font-semibold transition"
                >
                  Compute Remaining
                </button>
              </div>
            </div>

            {decayResult && (
              <div className="grid grid-cols-3 gap-2 pt-1 font-mono tabular-nums text-xs">
                <div className="p-2 rounded bg-[#090D16] border border-zinc-800">
                  <span className="text-[10px] text-zinc-500 block">Remaining A(t)</span>
                  <span className="text-sm font-bold text-emerald-400">
                    {Math.round(decayResult.remaining_activity_mbq).toLocaleString()} MBq
                  </span>
                </div>
                <div className="p-2 rounded bg-[#090D16] border border-zinc-800">
                  <span className="text-[10px] text-zinc-500 block">Retained</span>
                  <span className="text-sm font-bold text-zinc-200">
                    {(decayResult.fraction_remaining * 100).toFixed(1)}%
                  </span>
                </div>
                <div className="p-2 rounded bg-[#090D16] border border-zinc-800">
                  <span className="text-[10px] text-zinc-500 block">Decayed</span>
                  <span className="text-sm font-bold text-rose-400">
                    {decayResult.percent_decayed.toFixed(1)}%
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Reverse Dispatch Back-Calculator */}
          <div className="rounded-xl bg-[#111827] border border-zinc-800 p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
              <h3 className="text-xs font-semibold text-zinc-100 uppercase tracking-wider font-mono flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-amber-400" />
                Dispatch Back-Calculator: A₀ = A(t) · exp(+λt)
              </h3>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs font-mono">
              <div>
                <label className="block text-zinc-400 text-[11px] mb-1">
                  Required Dose at Hospital (MBq)
                </label>
                <input
                  type="number"
                  step="500"
                  value={requiredActivity}
                  onChange={(e) => setRequiredActivity(parseFloat(e.target.value) || 0)}
                  className="w-full bg-[#090D16] border border-zinc-800 rounded px-2 py-1.5 text-zinc-200 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-zinc-400 text-[11px] mb-1">
                  Transit Duration (hours)
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={transitHours}
                  onChange={(e) => setTransitHours(parseFloat(e.target.value) || 0)}
                  className="w-full bg-[#090D16] border border-zinc-800 rounded px-2 py-1.5 text-zinc-200 focus:outline-none"
                />
              </div>

              <div className="col-span-2 flex justify-end pt-1">
                <button
                  onClick={handleRecalculateReverse}
                  disabled={calcLoading}
                  className="px-3 py-1 bg-zinc-100 hover:bg-white text-zinc-950 rounded text-xs font-mono font-semibold transition"
                >
                  Compute Required A₀
                </button>
              </div>
            </div>

            {reverseResult && (
              <div className="grid grid-cols-2 gap-2 pt-1 font-mono tabular-nums text-xs">
                <div className="p-2 rounded bg-[#090D16] border border-zinc-800">
                  <span className="text-[10px] text-zinc-500 block">Required Dispatch A₀</span>
                  <span className="text-sm font-bold text-amber-400">
                    {Math.round(reverseResult.dispatch_activity_mbq).toLocaleString()} MBq
                  </span>
                </div>
                <div className="p-2 rounded bg-[#090D16] border border-zinc-800">
                  <span className="text-[10px] text-zinc-500 block">In-Transit Loss</span>
                  <span className="text-sm font-bold text-rose-400">
                    -{Math.round(reverseResult.decay_loss_mbq).toLocaleString()} MBq ({reverseResult.loss_percentage.toFixed(1)}%)
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
