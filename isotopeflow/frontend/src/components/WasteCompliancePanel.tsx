"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  api,
  WasteClassificationResponse,
  ClearanceLevelItem,
} from "@/lib/api";
import { SkeletonCard, SkeletonTable } from "./Skeleton";
import {
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  Lock,
  Clock,
  Radio,
  FileCheck,
  Send,
  RefreshCw,
  AlertOctagon,
} from "lucide-react";

export function WasteCompliancePanel() {
  const [lotId, setLotId] = useState<string>("LOT-TC99M-2026-001");
  const [isotope, setIsotope] = useState<string>("Tc-99m");
  const [activityBq, setActivityBq] = useState<number>(5000000.0); // 5 MBq = 5,000,000 Bq
  const [massGrams, setMassGrams] = useState<number>(500.0);
  const [storageStartDate, setStorageStartDate] = useState<string>("2026-11-20T08:00:00");
  const [breakthroughRatio, setBreakthroughRatio] = useState<number>(0.0);

  const [classification, setClassification] = useState<WasteClassificationResponse | null>(null);
  const [clearanceLevels, setClearanceLevels] = useState<ClearanceLevelItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [classifying, setClassifying] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [levels, cls] = await Promise.all([
        api.getClearanceLevels(),
        api.classifyWaste(lotId, isotope, activityBq, massGrams, storageStartDate, breakthroughRatio),
      ]);
      setClearanceLevels(levels.clearance_levels);
      setClassification(cls);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load live waste data";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [lotId, isotope, activityBq, massGrams, storageStartDate, breakthroughRatio]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleClassify = async () => {
    setClassifying(true);
    setError(null);
    try {
      const cls = await api.classifyWaste(
        lotId,
        isotope,
        activityBq,
        massGrams,
        storageStartDate,
        breakthroughRatio
      );
      setClassification(cls);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Classification failed";
      setError(msg);
    } finally {
      setClassifying(false);
    }
  };

  const applyPreset = (
    pLotId: string,
    pIsotope: string,
    pActivityBq: number,
    pMassG: number,
    pBreakthrough: number
  ) => {
    setLotId(pLotId);
    setIsotope(pIsotope);
    setActivityBq(pActivityBq);
    setMassGrams(pMassG);
    setBreakthroughRatio(pBreakthrough);
  };

  const isUrgent = classification?.escalation_level === "URGENT_ANOMALY_ESCALATION";

  return (
    <div className="space-y-6">
      {/* AERB Mandatory Gating Banner (Safety Boundary) */}
      <div className="p-5 rounded-2xl bg-gradient-to-r from-purple-950/40 via-rose-950/30 to-slate-950/60 border border-purple-500/40 backdrop-blur-md">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-xl bg-purple-500/20 text-purple-300 border border-purple-500/30 mt-0.5">
              <Lock className="w-5 h-5 text-purple-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-white">
                  AERB Nuclear Safety Gate: Human Radiological Safety Officer (RSO) Review Required
                </h2>
                <span className="px-2 py-0.5 rounded bg-rose-500/20 border border-rose-500/40 text-rose-300 text-[10px] font-mono font-bold">
                  AUTONOMOUS DISPOSAL STRICTLY PROHIBITED
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-1">
                Per Atomic Energy Regulatory Board (AERB) Code SC/MED-2 and IAEA Safety Standards Series No. GSR Part 3,
                this decision-support system is strictly advisory. All waste lot decay clearances and disposal transfers require explicit verification and sign-off by a certified Level-III RSO.
              </p>
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-950/40 border border-rose-800/60 text-xs text-rose-300">
          {error}
        </div>
      )}

      {/* Main Classification Form & Results */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Form: 5 Cols */}
        <div className="lg:col-span-5 rounded-2xl bg-slate-900/60 border border-slate-800/80 p-5 backdrop-blur-md space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Radio className="w-4 h-4 text-cyan-400" />
              <h3 className="text-sm font-semibold text-white">Waste Lot Assessment Input</h3>
            </div>
          </div>

          {/* Quick Presets */}
          <div>
            <div className="text-[11px] font-medium text-slate-400 mb-1.5">Load Clinical Preset:</div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  applyPreset("LOT-TC99M-DECAY-01", "Tc-99m", 4500000, 450, 0.0)
                }
                className="px-2.5 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-[11px] text-slate-300 text-left transition"
              >
                🏥 Spent Tc-99m Vial
              </button>
              <button
                type="button"
                onClick={() =>
                  applyPreset("LOT-F18-PET-02", "F-18", 12000000, 200, 0.0)
                }
                className="px-2.5 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-[11px] text-slate-300 text-left transition"
              >
                🔬 F-18 PET Syringes
              </button>
              <button
                type="button"
                onClick={() =>
                  applyPreset("LOT-I131-THYROID-03", "I-131", 80000000, 1000, 0.0)
                }
                className="px-2.5 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-[11px] text-slate-300 text-left transition"
              >
                💉 I-131 Therapeutic Residue
              </button>
              <button
                type="button"
                onClick={() =>
                  applyPreset("LOT-MO99-LEAK-ANOMALY", "Tc-99m", 15000000, 500, 0.00035)
                }
                className="px-2.5 py-1.5 rounded-lg bg-rose-950/40 hover:bg-rose-900/50 border border-rose-800/60 text-[11px] text-rose-300 text-left transition"
              >
                ⚠️ Breakthrough Anomaly Test
              </button>
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Lot / Container ID</label>
              <input
                type="text"
                value={lotId}
                onChange={(e) => setLotId(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white font-mono focus:border-cyan-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Radioisotope</label>
                <select
                  value={isotope}
                  onChange={(e) => setIsotope(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white font-mono focus:border-cyan-500 focus:outline-none"
                >
                  <option value="Tc-99m">Tc-99m</option>
                  <option value="F-18">F-18</option>
                  <option value="Ga-68">Ga-68</option>
                  <option value="I-131">I-131</option>
                  <option value="Lu-177">Lu-177</option>
                  <option value="Mo-99">Mo-99</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Mass (grams)</label>
                <input
                  type="number"
                  step="50"
                  min="1"
                  value={massGrams}
                  onChange={(e) => setMassGrams(parseFloat(e.target.value) || 1)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white font-mono focus:border-cyan-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">
                Current Activity (Bq) [1 MBq = 1,000,000 Bq]
              </label>
              <input
                type="number"
                step="100000"
                min="0"
                value={activityBq}
                onChange={(e) => setActivityBq(parseFloat(e.target.value) || 0)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white font-mono focus:border-cyan-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">
                Mo-99 Breakthrough Ratio (Threshold: 0.00015 = 0.015%)
              </label>
              <input
                type="number"
                step="0.00005"
                min="0"
                max="0.01"
                value={breakthroughRatio}
                onChange={(e) => setBreakthroughRatio(parseFloat(e.target.value) || 0)}
                className={`w-full bg-slate-950 border rounded-lg px-3 py-2 text-xs font-mono focus:outline-none ${
                  breakthroughRatio > 0.00015
                    ? "border-rose-500 text-rose-300"
                    : "border-slate-800 text-white focus:border-cyan-500"
                }`}
              />
            </div>

            <button
              id="classify-waste-btn"
              onClick={handleClassify}
              disabled={classifying || loading}
              className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 text-white font-semibold py-2.5 px-4 rounded-lg text-xs flex items-center justify-center gap-2 transition shadow-md shadow-purple-950/50 disabled:opacity-50"
            >
              {classifying ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Evaluating AERB Compliance...</span>
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  <span>Evaluate Waste Stream & Clearance</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right Results: 7 Cols */}
        <div className="lg:col-span-7 space-y-4">
          {loading ? (
            <SkeletonCard />
          ) : classification ? (
            <div className="rounded-2xl bg-slate-900/60 border border-slate-800/80 p-5 backdrop-blur-md space-y-4">
              {/* Header Status & Escalation Level */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
                <div className="flex items-center gap-2">
                  <FileCheck className="w-4 h-4 text-cyan-400" />
                  <h3 className="text-sm font-semibold text-white">
                    AERB Compliance Dossier: {classification.lot_id}
                  </h3>
                </div>

                {isUrgent ? (
                  <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-950 border border-rose-500 text-rose-300 text-xs font-bold animate-pulse">
                    <AlertOctagon className="w-3.5 h-3.5 text-rose-400" />
                    URGENT ANOMALY ESCALATION
                  </span>
                ) : (
                  <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-cyan-950 border border-cyan-700 text-cyan-300 text-xs font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400" />
                    STANDARD RSO REVIEW
                  </span>
                )}
              </div>

              {/* Status Alert Banner */}
              {isUrgent && (
                <div className="p-3.5 rounded-xl bg-rose-950/60 border border-rose-500/60 text-xs text-rose-200 space-y-1">
                  <div className="font-bold flex items-center gap-1.5 text-rose-300">
                    <AlertTriangle className="w-4 h-4 text-rose-400" />
                    CRITICAL: Breakthrough Contamination Detected
                  </div>
                  <p className="text-[11px] text-rose-300/90 leading-relaxed">
                    Parent isotope Mo-99 breakthrough ratio exceeds the AERB statutory limit (0.015%).
                    Vial is halted from disposal and segregated into secondary lead bunker pending RSO re-assay.
                  </p>
                </div>
              )}

              {/* Metrics Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                  <span className="text-[10px] text-slate-400">Activity Conc.</span>
                  <p className="text-base font-bold font-mono text-white mt-0.5">
                    {Math.round(classification.activity_concentration_bq_g).toLocaleString()} Bq/g
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                  <span className="text-[10px] text-slate-400">AERB Clearance Level</span>
                  <p className="text-base font-bold font-mono text-cyan-300 mt-0.5">
                    {classification.clearance_level_bq_g} Bq/g
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                  <span className="text-[10px] text-slate-400">Clearance Status</span>
                  <p className="text-base font-bold font-mono mt-0.5">
                    {classification.is_below_clearance ? (
                      <span className="text-emerald-400">Below Limit (Clear)</span>
                    ) : (
                      <span className="text-amber-400">Above Limit (Hold)</span>
                    )}
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                  <span className="text-[10px] text-slate-400">Clearance Countdown</span>
                  <p className="text-base font-bold font-mono text-amber-300 mt-0.5">
                    {classification.clearance_time_remaining_hours.toFixed(1)} h
                    <span className="text-[10px] text-slate-500 ml-1">
                      ({classification.clearance_time_remaining_days.toFixed(1)}d)
                    </span>
                  </p>
                </div>
              </div>

              {/* Recommended Stream & Instructions */}
              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-400">Recommended Disposal Stream:</span>
                  <span className="px-2 py-0.5 rounded bg-cyan-950/80 border border-cyan-800 text-cyan-300 font-mono font-semibold text-xs">
                    {classification.recommended_stream}
                  </span>
                </div>

                <div className="text-xs text-slate-300 leading-relaxed pt-1 border-t border-slate-800/80">
                  <span className="font-semibold text-cyan-400">RSO Action Protocol: </span>
                  {classification.rso_action_instructions}
                </div>
              </div>

              {/* Compliance Notes List */}
              {classification.compliance_notes && classification.compliance_notes.length > 0 && (
                <div className="space-y-1">
                  <span className="text-[11px] font-semibold text-slate-400">Regulatory Audit Notes:</span>
                  <ul className="space-y-1">
                    {classification.compliance_notes.map((note, idx) => (
                      <li key={idx} className="text-[11px] text-slate-400 flex items-start gap-1.5 font-mono">
                        <span className="text-cyan-500">•</span>
                        <span>{note}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : null}

          {/* Official AERB Clearance Levels Reference Table */}
          {clearanceLevels.length > 0 && (
            <div className="rounded-2xl bg-slate-900/60 border border-slate-800/80 p-4 backdrop-blur-md">
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-xs font-semibold text-white flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-cyan-400" />
                  Statutory AERB Clearance Levels (Code SC/MED-2)
                </h4>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-[11px]">
                  <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
                    <tr>
                      <th className="py-2 px-3">Isotope</th>
                      <th className="py-2 px-3">Half-Life</th>
                      <th className="py-2 px-3">Clearance (Bq/g)</th>
                      <th className="py-2 px-3">Standard Protocol</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 text-slate-300">
                    {clearanceLevels.map((lvl) => (
                      <tr key={lvl.isotope} className="hover:bg-slate-800/40">
                        <td className="py-1.5 px-3 font-mono font-bold text-cyan-300">{lvl.isotope}</td>
                        <td className="py-1.5 px-3 font-mono text-slate-400">{lvl.half_life}</td>
                        <td className="py-1.5 px-3 font-mono text-amber-300 font-semibold">
                          {lvl.clearance_level_bq_g.toLocaleString()} Bq/g
                        </td>
                        <td className="py-1.5 px-3 text-slate-400">{lvl.standard_stream}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
