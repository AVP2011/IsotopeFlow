"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  api,
  IsotopeInfo,
  DecayCalculationResponse,
  GeneratorIngrowthResponse,
  ReverseDecayResponse,
} from "@/lib/api";
import { SkeletonCard, SkeletonTable } from "./Skeleton";
import {
  Clock,
  Radio,
  Flame,
  ArrowRight,
  TrendingDown,
  RefreshCw,
  Sparkles,
} from "lucide-react";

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

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800/80 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <span className="p-1.5 rounded-lg bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
            <Clock className="w-5 h-5" />
          </span>
          <h2 className="text-lg font-bold text-white">
            Analytical Decay & Bateman Ingrowth Physics Engine
          </h2>
        </div>
        <p className="text-xs text-slate-400 mt-1">
          Exact closed-form solutions for transient equilibrium (Mo-99 → Tc-99m), radioactive decay back-calculation, and isotope half-lives.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-950/40 border border-rose-800/60 text-xs text-rose-300">
          {error}
        </div>
      )}

      {/* Grid: Bateman Generator on Left, Single Decay & Reverse Dispatch on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Bateman Generator Ingrowth (Mo-99 -> Tc-99m) */}
        <div className="rounded-2xl bg-slate-900/60 border border-slate-800/80 p-5 backdrop-blur-md space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <h3 className="text-sm font-semibold text-white">
                ⁹⁹Mo → ⁹⁹ᵐTc Generator Transient Equilibrium
              </h3>
            </div>
            <span className="text-[10px] font-mono text-amber-400 bg-amber-950/60 border border-amber-800/60 px-2 py-0.5 rounded">
              Branching Ratio: 0.876
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-slate-950/60 border border-slate-800">
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">
                Mo-99 Loading (MBq / 1 Ci ≈ 37 GBq)
              </label>
              <input
                type="number"
                step="5000"
                min="1000"
                value={mo99Loading}
                onChange={(e) => setMo99Loading(parseFloat(e.target.value) || 37000)}
                className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-white font-mono focus:border-cyan-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">
                Ingrowth Timeline (hours)
              </label>
              <input
                type="number"
                step="12"
                min="12"
                max="168"
                value={generatorHours}
                onChange={(e) => setGeneratorHours(parseFloat(e.target.value) || 72)}
                className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-white font-mono focus:border-cyan-500 focus:outline-none"
              />
            </div>
            <div className="col-span-2 flex justify-end">
              <button
                onClick={handleRecalculateGenerator}
                disabled={calcLoading}
                className="px-3 py-1 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 rounded text-xs font-semibold flex items-center gap-1 transition"
              >
                <RefreshCw className={`w-3 h-3 ${calcLoading ? "animate-spin" : ""}`} />
                <span>Simulate Ingrowth</span>
              </button>
            </div>
          </div>

          {loading ? (
            <SkeletonCard />
          ) : generatorResult ? (
            <div className="space-y-3">
              {/* Highlight Peak Card */}
              <div className="p-3.5 rounded-xl bg-gradient-to-r from-amber-950/40 via-cyan-950/30 to-slate-950/50 border border-amber-500/30 flex items-center justify-between">
                <div>
                  <div className="text-[11px] text-amber-300/80 font-medium">
                    Maximum Daughter Activity (Optimal Elution)
                  </div>
                  <div className="text-xl font-bold font-mono text-amber-300 mt-0.5">
                    {Math.round(generatorResult.peak_tc99m_mbq).toLocaleString()} MBq
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] text-slate-400">Peak Time (t_peak)</div>
                  <div className="text-xl font-bold font-mono text-cyan-300 mt-0.5">
                    {generatorResult.peak_time_hours.toFixed(2)} hours
                  </div>
                </div>
              </div>

              {/* Sample Ingrowth Curve Points */}
              <div className="rounded-xl border border-slate-800 overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
                    <tr>
                      <th className="py-2 px-3">Time</th>
                      <th className="py-2 px-3 text-amber-400">Mo-99 (Parent)</th>
                      <th className="py-2 px-3 text-cyan-400">Tc-99m (Daughter)</th>
                      <th className="py-2 px-3 text-right">Daughter/Parent</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 text-slate-300">
                    {generatorResult.time_points
                      .filter((_, idx) => idx % Math.max(1, Math.floor(generatorResult.time_points.length / 8)) === 0)
                      .map((pt, i) => (
                        <tr key={i} className="hover:bg-slate-800/40">
                          <td className="py-2 px-3 font-mono text-slate-400">{pt.hours.toFixed(1)} h</td>
                          <td className="py-2 px-3 font-mono text-amber-300">
                            {Math.round(pt.mo99_activity_mbq).toLocaleString()} MBq
                          </td>
                          <td className="py-2 px-3 font-mono text-cyan-300 font-bold">
                            {Math.round(pt.tc99m_activity_mbq).toLocaleString()} MBq
                          </td>
                          <td className="py-2 px-3 font-mono text-slate-400 text-right">
                            {(pt.ratio * 100).toFixed(1)}%
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : null}
        </div>

        {/* Right: Forward & Reverse Decay Calculators */}
        <div className="space-y-6">
          {/* Forward Single Isotope Decay Calculator */}
          <div className="rounded-2xl bg-slate-900/60 border border-slate-800/80 p-5 backdrop-blur-md space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TrendingDown className="w-4 h-4 text-cyan-400" />
                <h3 className="text-sm font-semibold text-white">
                  Forward Radioactive Decay Calculator: A(t) = A₀ · e^(−λt)
                </h3>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 p-3 rounded-xl bg-slate-950/60 border border-slate-800">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Isotope</label>
                <select
                  value={selectedIsotope}
                  onChange={(e) => setSelectedIsotope(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-white font-mono focus:border-cyan-500 focus:outline-none"
                >
                  <option value="Tc-99m">Tc-99m (6.01h)</option>
                  <option value="F-18">F-18 (1.83h)</option>
                  <option value="Ga-68">Ga-68 (1.13h)</option>
                  <option value="Lu-177">Lu-177 (160.8h)</option>
                  <option value="I-131">I-131 (192.5h)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1">A₀ (MBq)</label>
                <input
                  type="number"
                  step="1000"
                  value={initialActivity}
                  onChange={(e) => setInitialActivity(parseFloat(e.target.value) || 0)}
                  className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-white font-mono focus:border-cyan-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Elapsed Time (h)</label>
                <input
                  type="number"
                  step="1"
                  value={elapsedHours}
                  onChange={(e) => setElapsedHours(parseFloat(e.target.value) || 0)}
                  className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-white font-mono focus:border-cyan-500 focus:outline-none"
                />
              </div>

              <div className="col-span-3 flex justify-end">
                <button
                  onClick={handleRecalculateDecay}
                  disabled={calcLoading}
                  className="px-3 py-1 bg-cyan-600/30 hover:bg-cyan-600/50 text-cyan-200 border border-cyan-500/40 rounded text-xs font-semibold flex items-center gap-1 transition"
                >
                  <RefreshCw className={`w-3 h-3 ${calcLoading ? "animate-spin" : ""}`} />
                  <span>Compute Remaining</span>
                </button>
              </div>
            </div>

            {decayResult && (
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                  <span className="text-[10px] text-slate-400">Remaining A(t)</span>
                  <p className="text-base font-bold font-mono text-cyan-300 mt-0.5">
                    {Math.round(decayResult.remaining_activity_mbq).toLocaleString()} MBq
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                  <span className="text-[10px] text-slate-400">Fraction Retained</span>
                  <p className="text-base font-bold font-mono text-white mt-0.5">
                    {(decayResult.fraction_remaining * 100).toFixed(1)}%
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                  <span className="text-[10px] text-slate-400">Decayed Fraction</span>
                  <p className="text-base font-bold font-mono text-rose-400 mt-0.5">
                    {decayResult.percent_decayed.toFixed(1)}%
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Reverse Radiopharmacy Dispatch Back-Calculator */}
          <div className="rounded-2xl bg-slate-900/60 border border-slate-800/80 p-5 backdrop-blur-md space-y-4">
            <div className="flex items-center gap-2">
              <Flame className="w-4 h-4 text-amber-400" />
              <h3 className="text-sm font-semibold text-white">
                Radiopharmacy Dispatch Back-Calculator: A₀ = A(t) · e^(+λt)
              </h3>
            </div>

            <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-slate-950/60 border border-slate-800">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">
                  Required Dose at Hospital (MBq)
                </label>
                <input
                  type="number"
                  step="500"
                  value={requiredActivity}
                  onChange={(e) => setRequiredActivity(parseFloat(e.target.value) || 0)}
                  className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-white font-mono focus:border-cyan-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1">
                  Transit Duration (hours)
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={transitHours}
                  onChange={(e) => setTransitHours(parseFloat(e.target.value) || 0)}
                  className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-white font-mono focus:border-cyan-500 focus:outline-none"
                />
              </div>

              <div className="col-span-2 flex justify-end">
                <button
                  onClick={handleRecalculateReverse}
                  disabled={calcLoading}
                  className="px-3 py-1 bg-amber-600/30 hover:bg-amber-600/50 text-amber-200 border border-amber-500/40 rounded text-xs font-semibold flex items-center gap-1 transition"
                >
                  <RefreshCw className={`w-3 h-3 ${calcLoading ? "animate-spin" : ""}`} />
                  <span>Compute Initial Dispatch A₀</span>
                </button>
              </div>
            </div>

            {reverseResult && (
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                  <span className="text-[10px] text-slate-400">Required Dispatch A₀</span>
                  <p className="text-lg font-bold font-mono text-amber-400 mt-0.5">
                    {Math.round(reverseResult.dispatch_activity_mbq).toLocaleString()} MBq
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                  <span className="text-[10px] text-slate-400">Decay Loss During Transit</span>
                  <p className="text-lg font-bold font-mono text-rose-400 mt-0.5">
                    {Math.round(reverseResult.decay_loss_mbq).toLocaleString()} MBq ({reverseResult.loss_percentage.toFixed(1)}%)
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
