"use client";

import React from "react";
import Link from "next/link";
import { useTheme } from "@/context/ThemeContext";
import {
  Radio,
  ArrowRight,
  Activity,
  Clock,
  ShieldCheck,
  Truck,
  TrendingDown,
  ShieldAlert,
  ExternalLink,
  Sun,
  Moon,
} from "lucide-react";

export default function LandingPage() {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B0F19] text-slate-900 dark:text-zinc-100 flex flex-col font-sans transition-colors selection:bg-blue-500/20 selection:text-blue-500">
      {/* 1. Technical Top Navbar */}
      <header className="h-16 border-b border-slate-200 dark:border-zinc-800 bg-white/95 dark:bg-[#0B0F19]/95 backdrop-blur-md sticky top-0 z-50 px-4 sm:px-8 flex items-center justify-between transition-colors">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-zinc-900 border border-blue-200 dark:border-zinc-700 flex items-center justify-center">
            <Radio className="w-4 h-4 text-blue-600 dark:text-emerald-400" />
          </div>
          <span className="font-bold text-slate-900 dark:text-white tracking-tight font-sans text-base">
            IsotopeFlow <span className="text-slate-400 dark:text-zinc-500 text-xs font-mono font-normal">v2.0</span>
          </span>
          <span className="hidden sm:inline-block px-2.5 py-0.5 rounded-full text-xs font-mono text-slate-600 dark:text-zinc-400 bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800">
            India-Adapted Research Platform
          </span>
        </div>

        <div className="flex items-center gap-3.5 text-xs">
          <a
            href="https://github.com/AVP2011/MedSync"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden md:flex items-center gap-1.5 text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white transition font-mono"
          >
            <span>GitHub</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>

          {/* Theme Toggle Button */}
          <button
            onClick={toggleTheme}
            title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
            className="p-2 rounded-lg border border-slate-200 dark:border-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-600 dark:text-zinc-400 transition"
          >
            {theme === "dark" ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-slate-600" />
            )}
          </button>

          <Link
            href="/dashboard"
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 dark:bg-zinc-100 hover:bg-slate-800 dark:hover:bg-white text-white dark:text-zinc-950 font-semibold transition shadow-sm font-sans"
          >
            <span>Launch Console</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </header>

      {/* 2. Technical Hero */}
      <section className="py-20 sm:py-28 px-4 sm:px-8 max-w-5xl mx-auto text-center space-y-6">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 dark:bg-zinc-900/80 border border-emerald-200 dark:border-zinc-800 text-xs font-mono text-emerald-800 dark:text-zinc-300">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>AERB Safety Code SC/MED-2 & IAEA GSR Part 3 Compliant</span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-tight max-w-3xl mx-auto">
          Precision Decision Support for Radioactive Medical Supply Chains
        </h1>

        <p className="text-sm sm:text-base text-slate-600 dark:text-zinc-400 max-w-2xl mx-auto leading-relaxed">
          Eliminating clinical radioisotope stockouts and decay waste through Bateman-decay-coupled routing, quantile demand forecasting, and statutory AERB clearance gating.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3.5 pt-4">
          <Link
            href="/dashboard"
            className="flex items-center gap-2 px-6 py-3 rounded-lg bg-slate-900 dark:bg-zinc-100 hover:bg-slate-800 dark:hover:bg-white text-white dark:text-zinc-950 font-semibold text-sm transition shadow-sm"
          >
            <span>Open Operations Console</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <a
            href="#benchmarks"
            className="flex items-center gap-2 px-5 py-3 rounded-lg bg-white dark:bg-[#111827] hover:bg-slate-50 dark:hover:bg-zinc-800 border border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 text-sm transition shadow-2xs font-medium"
          >
            <span>View Verified Benchmarks</span>
          </a>
        </div>
      </section>

      {/* 3. Verified Benchmarks Strip */}
      <section id="benchmarks" className="border-y border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#111827]/60 py-10 px-4 sm:px-8 transition-colors">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-8">
            <span className="text-xs font-mono uppercase tracking-widest text-slate-500 dark:text-zinc-500">
              Empirical Results Across 30 Replications & Out-of-Time Holdout Set
            </span>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 font-mono tabular-nums">
            <div className="p-5 rounded-xl bg-slate-50 dark:bg-[#090D16] border border-slate-200 dark:border-zinc-800 text-center">
              <span className="text-3xl sm:text-4xl font-bold text-emerald-600 dark:text-emerald-400 block tracking-tight">
                96.7%
              </span>
              <span className="text-xs text-slate-700 dark:text-zinc-300 font-semibold block mt-1.5 font-sans">
                Clinical Service Level
              </span>
              <span className="text-[11px] text-slate-500 dark:text-zinc-500 block mt-0.5">
                vs. 64.2% Unadjusted Heuristic
              </span>
            </div>

            <div className="p-5 rounded-xl bg-slate-50 dark:bg-[#090D16] border border-slate-200 dark:border-zinc-800 text-center">
              <span className="text-3xl sm:text-4xl font-bold text-emerald-600 dark:text-emerald-400 block tracking-tight">
                -61.3%
              </span>
              <span className="text-xs text-slate-700 dark:text-zinc-300 font-semibold block mt-1.5 font-sans">
                Decay Waste Reduction
              </span>
              <span className="text-[11px] text-slate-500 dark:text-zinc-500 block mt-0.5">
                Monte Carlo 90-Day Evaluation
              </span>
            </div>

            <div className="p-5 rounded-xl bg-slate-50 dark:bg-[#090D16] border border-slate-200 dark:border-zinc-800 text-center">
              <span className="text-3xl sm:text-4xl font-bold text-emerald-600 dark:text-emerald-400 block tracking-tight">
                -59.4%
              </span>
              <span className="text-xs text-slate-700 dark:text-zinc-300 font-semibold block mt-1.5 font-sans">
                Cost Reduction per Dose
              </span>
              <span className="text-[11px] text-slate-500 dark:text-zinc-500 block mt-0.5">
                INR Economic Calibration
              </span>
            </div>

            <div className="p-5 rounded-xl bg-slate-50 dark:bg-[#090D16] border border-slate-200 dark:border-zinc-800 text-center">
              <span className="text-3xl sm:text-4xl font-bold text-emerald-600 dark:text-emerald-400 block tracking-tight">
                118
              </span>
              <span className="text-xs text-slate-700 dark:text-zinc-300 font-semibold block mt-1.5 font-sans">
                Passing Unit Tests
              </span>
              <span className="text-[11px] text-slate-500 dark:text-zinc-500 block mt-0.5">
                100% Suite Coverage (Pytest)
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 4. 4-Module Bento Grid */}
      <section className="py-16 px-4 sm:px-8 max-w-6xl mx-auto space-y-8 flex-1">
        <div className="text-center space-y-1.5">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Integrated Radioisotope Supply-Chain Subsystems
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-400 max-w-xl mx-auto">
            Bridging analytical nuclear physics, machine learning demand forecasting, and AERB compliance.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Module 1 */}
          <div className="p-6 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-zinc-800 space-y-3.5 shadow-xs">
            <div className="flex items-center gap-2.5 text-emerald-600 dark:text-emerald-400 font-bold uppercase tracking-wider text-xs">
              <Clock className="w-4 h-4" />
              <span>1. Analytical Bateman Physics Engine</span>
            </div>
            <p className="text-slate-600 dark:text-zinc-400 leading-relaxed text-xs sm:text-sm">
              Closed-form solution for parent-daughter transient equilibrium (⁹⁹Mo → ⁹⁹ᵐTc) with exact 22.85h theoretical peak elution time, decay constant derivation, and route-coupled radiopharmacy dispatch back-calculation.
            </p>
            <div className="pt-3 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-between text-xs font-mono text-slate-500 dark:text-zinc-500">
              <span>NNDC / IAEA NuDat 3.0</span>
              <span className="text-emerald-600 dark:text-emerald-400 font-semibold">b = 0.876</span>
            </div>
          </div>

          {/* Module 2 */}
          <div className="p-6 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-zinc-800 space-y-3.5 shadow-xs">
            <div className="flex items-center gap-2.5 text-blue-600 dark:text-blue-400 font-bold uppercase tracking-wider text-xs">
              <Activity className="w-4 h-4" />
              <span>2. Multi-Quantile Forecasting & (s, S) Policy</span>
            </div>
            <p className="text-slate-600 dark:text-zinc-400 leading-relaxed text-xs sm:text-sm">
              Leakage-free temporal feature pipeline forecasting Q10/Q50/Q90 demand uncertainty envelopes, feeding an analytical stochastic (s, S) inventory policy with non-double-counted decay compensation during lead and review times.
            </p>
            <div className="pt-3 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-between text-xs font-mono text-slate-500 dark:text-zinc-500">
              <span>Out-of-Time Holdout Set</span>
              <span className="text-blue-600 dark:text-blue-400 font-semibold">78.6% PICP</span>
            </div>
          </div>

          {/* Module 3 */}
          <div className="p-6 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-zinc-800 space-y-3.5 shadow-xs">
            <div className="flex items-center gap-2.5 text-amber-600 dark:text-amber-400 font-bold uppercase tracking-wider text-xs">
              <Truck className="w-4 h-4" />
              <span>3. Decay-Aware Routing (VRPTW-D)</span>
            </div>
            <p className="text-slate-600 dark:text-zinc-400 leading-relaxed text-xs sm:text-sm">
              Vehicle Routing Problem with Time Windows and Decay back-calculating required initial dispatch activity A₀ for each stop sequence across Delhi-NCR and Mumbai-Pune corridors under the statutory AERB 10.0 Transport Index limit.
            </p>
            <div className="pt-3 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-between text-xs font-mono text-slate-500 dark:text-zinc-500">
              <span>2-Opt Local Search</span>
              <span className="text-amber-600 dark:text-amber-400 font-semibold">TI ≤ 10.0 Cat-III</span>
            </div>
          </div>

          {/* Module 4 */}
          <div className="p-6 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-zinc-800 space-y-3.5 shadow-xs">
            <div className="flex items-center gap-2.5 text-rose-600 dark:text-rose-400 font-bold uppercase tracking-wider text-xs">
              <ShieldAlert className="w-4 h-4" />
              <span>4. AERB Waste Intelligence & RSO Gate</span>
            </div>
            <p className="text-slate-600 dark:text-zinc-400 leading-relaxed text-xs sm:text-sm">
              AERB Code SC/MED-2 regulatory classifier tracking decay-in-storage vault clearance times, with parent Mo-99 breakthrough anomaly detection (&gt; 0.015%) and strictly enforced human-in-the-loop RSO review gating.
            </p>
            <div className="pt-3 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-between text-xs font-mono text-slate-500 dark:text-zinc-500">
              <span>Autonomous Clearance Barred</span>
              <span className="text-rose-600 dark:text-rose-400 font-semibold">Mandatory RSO Gate</span>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Minimal Footer */}
      <footer className="border-t border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#0B0F19] py-8 px-4 sm:px-8 text-xs font-mono text-slate-500 dark:text-zinc-500 transition-colors">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div>
            <span className="text-slate-700 dark:text-zinc-300 font-bold">IsotopeFlow v2.0 Platform</span> — India Nuclear Medicine Supply-Chain Decision Support
            <p className="text-[11px] text-slate-400 dark:text-zinc-600 mt-0.5">
              India-Adapted Research Prototype | Synthetic Data Labeled | Advisory Decision-Support Only
            </p>
          </div>

          <div className="flex items-center gap-4">
            <Link href="/dashboard" className="text-slate-700 dark:text-zinc-300 hover:underline">
              Launch Console →
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
