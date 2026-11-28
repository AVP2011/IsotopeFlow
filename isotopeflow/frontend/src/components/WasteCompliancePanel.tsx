"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  api,
  WasteClassificationResponse,
  ClearanceLevelItem,
} from "@/lib/api";
import { MetricCard } from "./MetricCard";
import { SkeletonCard } from "./Skeleton";
import {
  Lock,
  Clock,
  Radio,
  FileCheck,
  Send,
  RefreshCw,
  AlertOctagon,
  ShieldCheck,
  Flame,
  Grid,
} from "lucide-react";
import { useTheme } from "@/context/ThemeContext";

interface VaultBay {
  bayId: string;
  lotId: string;
  isotope: string;
  activityBq: number;
  massG: number;
  remainingHours: number;
  status: "CLEARED" | "SHORT" | "MODERATE" | "LONG_HOLD";
}

// 12-Bay Clinical Waste Vault Matrix
const INITIAL_VAULT_BAYS: VaultBay[] = [
  { bayId: "A-01", lotId: "LOT-TC99M-DECAY-01", isotope: "Tc-99m", activityBq: 4500, massG: 500, remainingHours: 0.0, status: "CLEARED" },
  { bayId: "A-02", lotId: "LOT-TC99M-DECAY-02", isotope: "Tc-99m", activityBq: 18000, massG: 450, remainingHours: 5.2, status: "SHORT" },
  { bayId: "A-03", lotId: "LOT-F18-PET-01", isotope: "F-18", activityBq: 85000, massG: 200, remainingHours: 7.4, status: "SHORT" },
  { bayId: "A-04", lotId: "LOT-GA68-SCAN-01", isotope: "Ga-68", activityBq: 12000, massG: 150, remainingHours: 1.8, status: "SHORT" },
  { bayId: "B-01", lotId: "LOT-TC99M-VIAL-03", isotope: "Tc-99m", activityBq: 5000000, massG: 500, remainingHours: 54.0, status: "MODERATE" },
  { bayId: "B-02", lotId: "LOT-I131-THYROID-01", isotope: "I-131", activityBq: 45000000, massG: 800, remainingHours: 98.5, status: "MODERATE" },
  { bayId: "B-03", lotId: "LOT-LU177-THERAPY-01", isotope: "Lu-177", activityBq: 80000000, massG: 1000, remainingHours: 142.0, status: "LONG_HOLD" },
  { bayId: "B-04", lotId: "LOT-MO99-GEN-COLUMN", isotope: "Mo-99", activityBq: 120000000, massG: 2500, remainingHours: 320.0, status: "LONG_HOLD" },
  { bayId: "C-01", lotId: "LOT-TC99M-SYRINGE-1", isotope: "Tc-99m", activityBq: 2200, massG: 300, remainingHours: 0.0, status: "CLEARED" },
  { bayId: "C-02", lotId: "LOT-I131-CAPSULE-02", isotope: "I-131", activityBq: 15000000, massG: 600, remainingHours: 76.0, status: "MODERATE" },
  { bayId: "C-03", lotId: "LOT-F18-TUBING-03", isotope: "F-18", activityBq: 45000, massG: 180, remainingHours: 4.1, status: "SHORT" },
  { bayId: "C-04", lotId: "LOT-MO99-BREAKTHROUGH", isotope: "Tc-99m", activityBq: 15000000, massG: 500, remainingHours: 650.0, status: "LONG_HOLD" },
];

export function WasteCompliancePanel() {
  const { theme } = useTheme();
  const [lotId, setLotId] = useState<string>("LOT-TC99M-2026-001");
  const [isotope, setIsotope] = useState<string>("Tc-99m");
  const [activityBq, setActivityBq] = useState<number>(5000000.0);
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

  const selectVaultBay = (bay: VaultBay) => {
    setLotId(bay.lotId);
    setIsotope(bay.isotope);
    setActivityBq(bay.activityBq);
    setMassGrams(bay.massG);
    if (bay.lotId.includes("BREAKTHROUGH")) {
      setBreakthroughRatio(0.00035);
    } else {
      setBreakthroughRatio(0.0);
    }
  };

  const isUrgent = classification?.escalation_level === "URGENT_ANOMALY_ESCALATION";

  return (
    <div className="space-y-6">
      {/* AERB Mandatory Gating Banner (Safety Boundary) */}
      <div className="p-5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800/80 shadow-sm transition-colors">
        <div className="flex items-start gap-3.5">
          <div className="p-2.5 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border border-amber-300 dark:border-amber-800/80 shrink-0">
            <Lock className="w-5 h-5" />
          </div>
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-bold text-amber-950 dark:text-amber-200 text-sm sm:text-base uppercase tracking-wider">
                AERB Nuclear Safety Gate: Human Radiological Safety Officer (RSO) Review Required
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950 border border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-400 text-[10px] font-bold">
                AUTONOMOUS CLEARANCE PROHIBITED
              </span>
            </div>
            <p className="text-xs sm:text-sm text-amber-900/80 dark:text-amber-300/80 leading-relaxed font-normal">
              Atomic Energy Regulatory Board (AERB) Code SC/MED-2 & IAEA GSR Part 3 mandates:
              Software output is strictly advisory decision-support. All waste lot clearances, exemptions, or transfer actions require formal counter-signature by an authorized Level-III RSO.
            </p>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs font-mono text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      {/* KPI Stats Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="ACTIVE LOT ID"
          value={lotId.length > 16 ? `${lotId.slice(0, 14)}...` : lotId}
          subtitle={`Isotope: ${isotope}`}
          icon={<Radio className="w-4 h-4 text-slate-500 dark:text-zinc-400" />}
        />
        <MetricCard
          title="CLEARANCE TIME REMAINING"
          value={`${classification?.clearance_time_remaining_hours?.toFixed(1) || "54.0"} h`}
          subtitle={`${classification?.clearance_time_remaining_days?.toFixed(1) || "2.3"} Days in Storage`}
          icon={<Clock className="w-4 h-4 text-amber-500 dark:text-amber-400" />}
          badge="AERB < 10 Bq/g"
          badgeColor="amber"
        />
        <MetricCard
          title="ESCALATION STATUS"
          value={isUrgent ? "URGENT" : "STANDARD"}
          subtitle={isUrgent ? "Mo-99 Contamination" : "Normal RSO Review"}
          icon={<ShieldCheck className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />}
          badge={classification?.escalation_level || "STANDARD_RSO_REVIEW"}
          badgeColor={isUrgent ? "rose" : "emerald"}
        />
        <MetricCard
          title="DISPOSAL STREAM"
          value={classification?.recommended_stream ? classification.recommended_stream.split(" ")[0] : "DIS"}
          subtitle={classification?.recommended_stream || "Decay-in-Storage"}
          icon={<FileCheck className="w-4 h-4 text-slate-500 dark:text-zinc-400" />}
        />
      </div>

      {/* Waste Vault Clearance Thermal Matrix */}
      <div className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-zinc-800 p-5 space-y-4 shadow-sm transition-colors">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-zinc-800/80 pb-3">
          <div className="flex items-center gap-2">
            <Grid className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <h3 className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-zinc-100 uppercase tracking-wider">
              Radiopharmacy Lead Bunker Vault Thermal Matrix (12-Bay Storage Map)
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-zinc-400">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" /> Cleared (&lt;10 Bq/g)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-blue-500" /> Short (&lt;24h)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-amber-500" /> Moderate (24-120h)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-rose-500" /> Long-Term / Anomaly
            </span>
          </div>
        </div>

        {/* 12-Bay Thermal Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-1">
          {INITIAL_VAULT_BAYS.map((bay) => {
            const isSelected = lotId === bay.lotId;
            const statusBg = {
              CLEARED: "border-emerald-300 dark:border-emerald-700/80 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-300",
              SHORT: "border-blue-300 dark:border-blue-700/80 bg-blue-50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-300",
              MODERATE: "border-amber-300 dark:border-amber-700/80 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-300",
              LONG_HOLD: "border-rose-300 dark:border-rose-700/80 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-300",
            }[bay.status];

            return (
              <div
                key={bay.bayId}
                onClick={() => selectVaultBay(bay)}
                className={`p-3 rounded-xl border cursor-pointer transition flex flex-col justify-between font-mono tabular-nums ${statusBg} ${
                  isSelected ? "ring-2 ring-slate-900 dark:ring-white shadow-md scale-[1.02]" : "hover:brightness-105 dark:hover:brightness-125"
                }`}
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold">{bay.bayId}</span>
                  <span className="font-semibold">{bay.isotope}</span>
                </div>
                <div className="my-2">
                  <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{bay.lotId}</div>
                  <div className="text-[10px] text-slate-500 dark:text-zinc-400 mt-0.5">
                    {Math.round(bay.activityBq / 1000).toLocaleString()} kBq
                  </div>
                </div>
                <div className="text-[11px] font-semibold border-t border-slate-200/60 dark:border-zinc-800/80 pt-1.5">
                  {bay.remainingHours === 0 ? "✓ CLEARED" : `${bay.remainingHours.toFixed(1)}h remaining`}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Classification Form & Dossier */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Form: 5 Cols */}
        <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-zinc-800 p-5 space-y-4 shadow-sm transition-colors">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-zinc-800/80 pb-3">
            <h3 className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-zinc-100 uppercase tracking-wider">
              Waste Assessment Input Parameters
            </h3>
          </div>

          <div className="space-y-3.5 pt-1">
            <div>
              <label className="block text-slate-600 dark:text-zinc-400 text-xs font-medium mb-1">Lot / Container Reference</label>
              <input
                type="text"
                value={lotId}
                onChange={(e) => setLotId(e.target.value)}
                className="w-full bg-slate-50 dark:bg-[#090D16] border border-slate-300 dark:border-zinc-800 rounded-lg px-3 py-2 text-slate-900 dark:text-zinc-200 font-mono text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-600 dark:text-zinc-400 text-xs font-medium mb-1">Radioisotope</label>
                <select
                  value={isotope}
                  onChange={(e) => setIsotope(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-[#090D16] border border-slate-300 dark:border-zinc-800 rounded-lg px-3 py-2 text-slate-900 dark:text-zinc-200 font-mono text-xs focus:outline-none"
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
                <label className="block text-slate-600 dark:text-zinc-400 text-xs font-medium mb-1">Mass (grams)</label>
                <input
                  type="number"
                  step="50"
                  min="1"
                  value={massGrams}
                  onChange={(e) => setMassGrams(parseFloat(e.target.value) || 1)}
                  className="w-full bg-slate-50 dark:bg-[#090D16] border border-slate-300 dark:border-zinc-800 rounded-lg px-3 py-2 text-slate-900 dark:text-zinc-200 font-mono text-xs focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-600 dark:text-zinc-400 text-xs font-medium mb-1">
                Current Activity (Bq) [1 MBq = 1,000,000 Bq]
              </label>
              <input
                type="number"
                step="100000"
                min="0"
                value={activityBq}
                onChange={(e) => setActivityBq(parseFloat(e.target.value) || 0)}
                className="w-full bg-slate-50 dark:bg-[#090D16] border border-slate-300 dark:border-zinc-800 rounded-lg px-3 py-2 text-slate-900 dark:text-zinc-200 font-mono text-xs focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-slate-600 dark:text-zinc-400 text-xs font-medium mb-1">
                Mo-99 Breakthrough Ratio (AERB Limit: 0.00015 = 0.015%)
              </label>
              <input
                type="number"
                step="0.00005"
                min="0"
                max="0.01"
                value={breakthroughRatio}
                onChange={(e) => setBreakthroughRatio(parseFloat(e.target.value) || 0)}
                className={`w-full bg-slate-50 dark:bg-[#090D16] border rounded-lg px-3 py-2 font-mono text-xs focus:outline-none ${
                  breakthroughRatio > 0.00015
                    ? "border-rose-500 text-rose-600 dark:text-rose-300 font-bold"
                    : "border-slate-300 dark:border-zinc-800 text-slate-900 dark:text-zinc-200 focus:border-zinc-600"
                }`}
              />
            </div>

            <button
              id="classify-waste-btn"
              onClick={handleClassify}
              disabled={classifying || loading}
              className="w-full bg-slate-900 dark:bg-zinc-100 hover:bg-slate-800 dark:hover:bg-white text-white dark:text-zinc-950 font-semibold py-2.5 px-4 rounded-lg flex items-center justify-center gap-2 transition shadow-sm disabled:opacity-50 text-xs sm:text-sm"
            >
              {classifying ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-white dark:text-zinc-800" />
                  <span>Evaluating AERB Compliance...</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>Evaluate Compliance Dossier</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right Dossier: 7 Cols */}
        <div className="lg:col-span-7 space-y-5">
          {loading ? (
            <SkeletonCard />
          ) : classification ? (
            <div className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-zinc-800 p-5 space-y-4 shadow-sm transition-colors text-xs">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-zinc-800/80 pb-3">
                <div className="flex items-center gap-2">
                  <FileCheck className="w-4 h-4 text-slate-500 dark:text-zinc-400" />
                  <h3 className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-zinc-100 uppercase tracking-wider">
                    AERB Compliance Dossier: <span className="font-mono">{classification.lot_id}</span>
                  </h3>
                </div>

                {isUrgent ? (
                  <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-100 dark:bg-rose-950 border border-rose-300 dark:border-rose-600 text-rose-800 dark:text-rose-300 font-bold text-xs animate-pulse">
                    <AlertOctagon className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                    URGENT ANOMALY ESCALATION
                  </span>
                ) : (
                  <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300 text-xs font-semibold">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    STANDARD RSO REVIEW
                  </span>
                )}
              </div>

              {isUrgent && (
                <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-700/80 text-rose-900 dark:text-rose-200 text-xs space-y-1.5">
                  <div className="font-bold text-rose-700 dark:text-rose-300 flex items-center gap-2">
                    <AlertOctagon className="w-4 h-4" />
                    BREAKTHROUGH CONTAMINATION ALERT
                  </div>
                  <p className="leading-relaxed">
                    Parent isotope Mo-99 breakthrough ratio exceeds the AERB statutory limit (0.015%).
                    Vial is halted from disposal and segregated into secondary lead bunker pending RSO re-assay.
                  </p>
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono tabular-nums">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#090D16] border border-slate-200 dark:border-zinc-800">
                  <span className="text-[10px] text-slate-500 dark:text-zinc-500 block uppercase font-sans">Activity Conc.</span>
                  <span className="text-sm font-bold text-slate-900 dark:text-white">
                    {Math.round(classification.activity_concentration_bq_g).toLocaleString()} Bq/g
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#090D16] border border-slate-200 dark:border-zinc-800">
                  <span className="text-[10px] text-slate-500 dark:text-zinc-500 block uppercase font-sans">Clearance Limit</span>
                  <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                    {classification.clearance_level_bq_g} Bq/g
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#090D16] border border-slate-200 dark:border-zinc-800">
                  <span className="text-[10px] text-slate-500 dark:text-zinc-500 block uppercase font-sans">Status</span>
                  <span className="text-sm font-bold">
                    {classification.is_below_clearance ? (
                      <span className="text-emerald-600 dark:text-emerald-400">Below Limit</span>
                    ) : (
                      <span className="text-amber-600 dark:text-amber-400">Hold</span>
                    )}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#090D16] border border-slate-200 dark:border-zinc-800">
                  <span className="text-[10px] text-slate-500 dark:text-zinc-500 block uppercase font-sans">Clearance Time</span>
                  <span className="text-sm font-bold text-amber-600 dark:text-amber-300">
                    {classification.clearance_time_remaining_hours.toFixed(1)} h
                  </span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#090D16] border border-slate-200 dark:border-zinc-800 space-y-2">
                <div className="flex flex-wrap items-center justify-between text-xs gap-2">
                  <span className="text-slate-600 dark:text-zinc-400 font-medium">Recommended Disposal Stream:</span>
                  <span className="px-2.5 py-0.5 rounded-md bg-slate-200 dark:bg-zinc-800 text-slate-900 dark:text-zinc-200 font-bold font-mono">
                    {classification.recommended_stream}
                  </span>
                </div>
                <div className="text-xs text-slate-700 dark:text-zinc-300 border-t border-slate-200/80 dark:border-zinc-800/80 pt-2 leading-relaxed">
                  <span className="font-bold text-slate-900 dark:text-zinc-200">RSO Protocol: </span>
                  {classification.rso_action_instructions}
                </div>
              </div>

              {classification.compliance_notes && classification.compliance_notes.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  <span className="text-[11px] text-slate-500 dark:text-zinc-500 uppercase tracking-wider block font-semibold">
                    Regulatory Audit Trails:
                  </span>
                  <ul className="space-y-1">
                    {classification.compliance_notes.map((note, idx) => (
                      <li key={idx} className="text-xs text-slate-600 dark:text-zinc-400 flex items-start gap-1.5 leading-normal">
                        <span className="text-slate-400 dark:text-zinc-600">•</span>
                        <span>{note}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : null}

          {/* AERB Clearance Levels Reference */}
          {clearanceLevels.length > 0 && (
            <div className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-zinc-800 p-4 shadow-sm transition-colors">
              <h4 className="text-xs font-semibold text-slate-900 dark:text-zinc-200 uppercase tracking-wider mb-2.5">
                Statutory AERB Clearance Levels (Code SC/MED-2)
              </h4>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-slate-50 dark:bg-[#090D16] text-slate-600 dark:text-zinc-400 border-b border-slate-200 dark:border-zinc-800 text-[11px] font-medium">
                    <tr>
                      <th className="py-2 px-3">Isotope</th>
                      <th className="py-2 px-3">Half-Life</th>
                      <th className="py-2 px-3">Limit (Bq/g)</th>
                      <th className="py-2 px-3">Disposal Stream</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80 font-mono text-slate-800 dark:text-zinc-300 tabular-nums">
                    {clearanceLevels.map((lvl) => (
                      <tr key={lvl.isotope} className="hover:bg-slate-50 dark:hover:bg-zinc-800/30">
                        <td className="py-2 px-3 font-bold text-slate-900 dark:text-zinc-200">{lvl.isotope}</td>
                        <td className="py-2 px-3 text-slate-500 dark:text-zinc-400">{lvl.half_life}</td>
                        <td className="py-2 px-3 text-amber-600 dark:text-amber-400 font-semibold">{lvl.clearance_level_bq_g} Bq/g</td>
                        <td className="py-2 px-3 text-slate-500 dark:text-zinc-400 font-sans">{lvl.standard_stream}</td>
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
