"use client";

import React from "react";
import Link from "next/link";
import {
  Radio,
  ArrowRight,
  Activity,
  Layers,
  Clock,
  ShieldCheck,
  CheckCircle,
  Truck,
  TrendingDown,
  ShieldAlert,
  Terminal,
  ExternalLink,
} from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#0B0F19] text-zinc-100 flex flex-col font-sans selection:bg-zinc-800 selection:text-white">
      {/* 1. Technical Top Navbar */}
      <header className="h-14 border-b border-zinc-800/80 bg-[#0B0F19]/90 backdrop-blur-md sticky top-0 z-50 px-4 sm:px-8 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded bg-zinc-900 border border-zinc-700/80 flex items-center justify-center">
            <Radio className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <span className="font-bold text-white tracking-tight font-mono text-sm">
            IsotopeFlow <span className="text-zinc-500 text-xs font-normal">v2.0</span>
          </span>
          <span className="hidden sm:inline-block px-2 py-0.5 rounded text-[10px] font-mono text-zinc-400 bg-zinc-900 border border-zinc-800">
            India-Adapted Research Platform
          </span>
        </div>

        <div className="flex items-center gap-4 text-xs font-mono">
          <a
            href="https://github.com/AVP2011/MedSync"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden md:flex items-center gap-1.5 text-zinc-400 hover:text-white transition"
          >
            <span>GitHub</span>
            <ExternalLink className="w-3 h-3" />
          </a>
          <Link
            href="/dashboard"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-zinc-100 hover:bg-white text-zinc-950 font-semibold transition shadow-sm"
          >
            <span>Launch Console</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </header>

      {/* 2. Crisp Technical Hero */}
      <section className="py-20 sm:py-28 px-4 sm:px-8 max-w-5xl mx-auto text-center space-y-6">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-zinc-900/80 border border-zinc-800 text-[11px] font-mono text-zinc-300">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span>AERB Safety Code SC/MED-2 & IAEA GSR Part 3 Compliant</span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight leading-tight max-w-3xl mx-auto">
          Precision Decision Support for Radioactive Medical Supply Chains
        </h1>

        <p className="text-sm sm:text-base text-zinc-400 max-w-2xl mx-auto leading-relaxed">
          Eliminating clinical radioisotope stockouts and decay waste through Bateman-decay-coupled routing, quantile demand forecasting, and statutory AERB clearance gating.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
          <Link
            href="/dashboard"
            className="flex items-center gap-2 px-5 py-2.5 rounded bg-zinc-100 hover:bg-white text-zinc-950 font-mono font-semibold text-xs sm:text-sm transition shadow-sm"
          >
            <span>Open Operations Console</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <a
            href="#benchmarks"
            className="flex items-center gap-2 px-4 py-2.5 rounded bg-[#111827] hover:bg-zinc-800 border border-zinc-800 text-zinc-300 font-mono text-xs sm:text-sm transition"
          >
            <span>View Verified Benchmarks</span>
          </a>
        </div>
      </section>

      {/* 3. Verified Benchmarks Strip (M3/M4 Actual Results) */}
      <section id="benchmarks" className="border-y border-zinc-800 bg-[#111827]/60 py-8 px-4 sm:px-8">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-6">
            <span className="text-[11px] font-mono uppercase tracking-widest text-zinc-500">
              Empirical Results Across 30 Replications & Out-of-Time Holdout Set
            </span>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 font-mono tabular-nums">
            <div className="p-4 rounded-lg bg-[#090D16] border border-zinc-800 text-center">
              <span className="text-3xl sm:text-4xl font-bold text-emerald-400 block tracking-tight">
                96.7%
              </span>
              <span className="text-xs text-zinc-300 font-medium block mt-1">Clinical Service Level</span>
              <span className="text-[10px] text-zinc-500 block mt-0.5">vs. 64.2% Unadjusted Heuristic</span>
            </div>

            <div className="p-4 rounded-lg bg-[#090D16] border border-zinc-800 text-center">
              <span className="text-3xl sm:text-4xl font-bold text-emerald-400 block tracking-tight">
                -61.3%
              </span>
              <span className="text-xs text-zinc-300 font-medium block mt-1">Decay Waste Reduction</span>
              <span className="text-[10px] text-zinc-500 block mt-0.5">Monte Carlo 90-Day Evaluation</span>
            </div>

            <div className="p-4 rounded-lg bg-[#090D16] border border-zinc-800 text-center">
              <span className="text-3xl sm:text-4xl font-bold text-emerald-400 block tracking-tight">
                -59.4%
              </span>
              <span className="text-xs text-zinc-300 font-medium block mt-1">Operating Cost per Dose</span>
              <span className="text-[10px] text-zinc-500 block mt-0.5">INR Economic Model</span>
            </div>

            <div className="p-4 rounded-lg bg-[#090D16] border border-zinc-800 text-center">
              <span className="text-3xl sm:text-4xl font-bold text-emerald-400 block tracking-tight">
                118
              </span>
              <span className="text-xs text-zinc-300 font-medium block mt-1">Passing Unit Tests</span>
              <span className="text-[10px] text-zinc-500 block mt-0.5">100% Coverage (Pytest)</span>
            </div>
          </div>
        </div>
      </section>

      {/* 4. 4-Module Bento Grid */}
      <section className="py-16 px-4 sm:px-8 max-w-6xl mx-auto space-y-8 flex-1">
        <div className="text-center space-y-1">
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            Integrated Radioisotope Supply-Chain Subsystems
          </h2>
          <p className="text-xs sm:text-sm text-zinc-400 max-w-xl mx-auto font-mono">
            Bridging analytical nuclear physics, machine learning demand forecasting, and AERB compliance.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
          {/* Module 1 */}
          <div className="p-5 rounded-xl bg-[#111827] border border-zinc-800 space-y-3">
            <div className="flex items-center gap-2 text-emerald-400 font-bold uppercase tracking-wider">
              <Clock className="w-4 h-4" />
              <span>1. Analytical Bateman Physics Engine</span>
            </div>
            <p className="text-zinc-400 leading-relaxed font-sans text-xs">
              Closed-form solution for parent-daughter transient equilibrium (⁹⁹Mo → ⁹⁹ᵐTc) with exact 22.85h theoretical peak elution time, decay constant derivation, and route-coupled radiopharmacy dispatch back-calculation.
            </p>
            <div className="pt-2 border-t border-zinc-800/80 flex items-center justify-between text-[11px] text-zinc-500">
              <span>NNDC / IAEA NuDat 3.0</span>
              <span className="text-emerald-400">b = 0.876</span>
            </div>
          </div>

          {/* Module 2 */}
          <div className="p-5 rounded-xl bg-[#111827] border border-zinc-800 space-y-3">
            <div className="flex items-center gap-2 text-blue-400 font-bold uppercase tracking-wider">
              <Activity className="w-4 h-4" />
              <span>2. Multi-Quantile Forecasting & (s, S) Policy</span>
            </div>
            <p className="text-zinc-400 leading-relaxed font-sans text-xs">
              Leakage-free temporal feature pipeline forecasting Q10/Q50/Q90 demand uncertainty envelopes, feeding an analytical stochastic (s, S) inventory policy with non-double-counted decay compensation during lead and review times.
            </p>
            <div className="pt-2 border-t border-zinc-800/80 flex items-center justify-between text-[11px] text-zinc-500">
              <span>Out-of-Time Holdout Set</span>
              <span className="text-blue-400">78.6% PICP</span>
            </div>
          </div>

          {/* Module 3 */}
          <div className="p-5 rounded-xl bg-[#111827] border border-zinc-800 space-y-3">
            <div className="flex items-center gap-2 text-amber-400 font-bold uppercase tracking-wider">
              <Truck className="w-4 h-4" />
              <span>3. Decay-Aware Routing (VRPTW-D)</span>
            </div>
            <p className="text-zinc-400 leading-relaxed font-sans text-xs">
              Vehicle Routing Problem with Time Windows and Decay back-calculating required initial dispatch activity A₀ for each stop sequence across Delhi-NCR and Mumbai-Pune corridors under the statutory AERB 10.0 Transport Index limit.
            </p>
            <div className="pt-2 border-t border-zinc-800/80 flex items-center justify-between text-[11px] text-zinc-500">
              <span>2-Opt Local Search</span>
              <span className="text-amber-400">TI ≤ 10.0 Cat-III</span>
            </div>
          </div>

          {/* Module 4 */}
          <div className="p-5 rounded-xl bg-[#111827] border border-zinc-800 space-y-3">
            <div className="flex items-center gap-2 text-rose-400 font-bold uppercase tracking-wider">
              <ShieldAlert className="w-4 h-4 text-rose-400" />
              <span>4. AERB Waste Intelligence & RSO Gate</span>
            </div>
            <p className="text-zinc-400 leading-relaxed font-sans text-xs">
              AERB Code SC/MED-2 regulatory classifier tracking decay-in-storage vault clearance times, with parent Mo-99 breakthrough anomaly detection (&gt; 0.015%) and strictly enforced human-in-the-loop RSO review gating.
            </p>

            <div className="pt-2 border-t border-zinc-800/80 flex items-center justify-between text-[11px] text-zinc-500">
              <span>Autonomous Clearance Barred</span>
              <span className="text-rose-400">Mandatory RSO Gate</span>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Minimal Footer */}
      <footer className="border-t border-zinc-800 bg-[#0B0F19] py-8 px-4 sm:px-8 text-xs font-mono text-zinc-500">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div>
            <span className="text-zinc-400 font-bold">IsotopeFlow v2.0 Platform</span> — India Nuclear Medicine Supply-Chain Decision Support
            <p className="text-[10px] text-zinc-600 mt-0.5">
              India-Adapted Research Prototype | Synthetic Data Labeled | Advisory Decision-Support Only
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link href="/dashboard" className="text-zinc-400 hover:text-white transition">
              Launch Console →
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
