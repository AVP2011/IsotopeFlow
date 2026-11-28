"use client";

import React, { useState } from "react";
import { Sidebar } from "@/components/Sidebar";
import { DashboardHeader } from "@/components/DashboardHeader";
import { MetricCard } from "@/components/MetricCard";
import { RoutingDispatchPanel } from "@/components/RoutingDispatchPanel";
import { ForecastInventoryPanel } from "@/components/ForecastInventoryPanel";
import { BatemanDecayPanel } from "@/components/BatemanDecayPanel";
import { WasteCompliancePanel } from "@/components/WasteCompliancePanel";
import {
  Activity,
  Radio,
  Clock,
  ShieldAlert,
  AlertTriangle,
  ArrowRight,
  TrendingDown,
  Truck,
  ShieldCheck,
} from "lucide-react";

export default function DashboardPage() {
  const [activeView, setActiveView] = useState<string>("overview");
  const [collapsed, setCollapsed] = useState<boolean>(false);
  const [mobileOpen, setMobileOpen] = useState<boolean>(false);
  const [isBackendHealthy, setIsBackendHealthy] = useState<boolean>(true);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B0F19] text-slate-900 dark:text-zinc-100 flex transition-colors">
      {/* Responsive Collapsible Sidebar */}
      <Sidebar
        activeView={activeView}
        setActiveView={setActiveView}
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
      />

      {/* Main Console Canvas */}
      <div
        className={`flex-1 flex flex-col min-h-screen transition-all duration-200 ${
          collapsed ? "lg:ml-20" : "lg:ml-64"
        }`}
      >
        {/* Sticky Dashboard Header with Theme Toggle */}
        <DashboardHeader
          activeView={activeView}
          setMobileOpen={setMobileOpen}
          onHealthStatusChange={setIsBackendHealthy}
        />

        {/* Content Area */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {/* Offline Warning Notice */}
          {!isBackendHealthy && (
            <div
              id="offline-notice-banner"
              className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/80 text-xs text-amber-800 dark:text-amber-200 flex flex-wrap items-center justify-between gap-3 shadow-xs"
            >
              <div className="flex items-center gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
                <div>
                  <span className="font-bold">Backend API Offline or Initializing: </span>
                  <span>
                    Connecting to FastAPI at{" "}
                    <code className="text-slate-900 dark:text-zinc-200 bg-amber-100 dark:bg-zinc-900 px-1.5 py-0.5 rounded font-mono">
                      {process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1"}
                    </code>
                    . Retrying automatically.
                  </span>
                </div>
              </div>
              <span className="text-[11px] font-mono text-amber-700 dark:text-amber-400 bg-amber-100 dark:bg-amber-950 px-2.5 py-1 rounded-md border border-amber-300 dark:border-amber-800">
                Auto-Retrying Every 30s
              </span>
            </div>
          )}

          {/* VIEW: EXECUTIVE OVERVIEW */}
          {activeView === "overview" && (
            <div className="space-y-6">
              {/* Top Global Telemetry KPI Board */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <MetricCard
                  title="ON-TIME SERVICE LEVEL (P3)"
                  value="96.7%"
                  subtitle="vs. 64.2% Unadjusted Heuristic"
                  icon={<Activity className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />}
                  gauge={{
                    value: 96.7,
                    max: 100,
                    label: "96.7%",
                    color: "stroke-emerald-500",
                  }}
                  badge="30 Monte Carlo Replications"
                  badgeColor="emerald"
                />
                <MetricCard
                  title="RADIOACTIVE WASTE REDUCTION"
                  value="-61.3%"
                  subtitle="Monte Carlo 90-Day Empirical Result"
                  icon={<TrendingDown className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />}
                  badge="Bateman Optimal"
                  badgeColor="emerald"
                />
                <MetricCard
                  title="REGIONAL CORRIDORS"
                  value="2 Active"
                  subtitle="Delhi-NCR Hub & Mumbai-Pune"
                  icon={<Truck className="w-4 h-4 text-blue-600 dark:text-blue-400" />}
                  badge="12 Clinical Nodes"
                  badgeColor="blue"
                />
                <MetricCard
                  title="AERB RSO REVIEW GATE"
                  value="ENFORCED"
                  subtitle="Human RSO Sign-Off Mandatory"
                  icon={<ShieldCheck className="w-4 h-4 text-amber-600 dark:text-amber-400" />}
                  badge="Code SC/MED-2"
                  badgeColor="amber"
                />
              </div>

              {/* Quick Launch Operations Bento Grid */}
              <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-zinc-800 p-6 space-y-5 shadow-xs">
                <div className="border-b border-slate-200 dark:border-zinc-800 pb-4">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider font-sans">
                    Operational Modules & Live Telemetry Interfaces
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
                    Select any subsystem below to run live solvers, inspect forecasts, and manage waste dossiers.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Module 1 */}
                  <div
                    onClick={() => setActiveView("routing")}
                    className="p-5 rounded-xl bg-slate-50 dark:bg-[#090D16] border border-slate-200 dark:border-zinc-800 hover:border-slate-300 dark:hover:border-zinc-700 cursor-pointer transition group flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2.5">
                          <div className="p-1.5 rounded-lg bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                            <Truck className="w-4 h-4" />
                          </div>
                          <span className="text-sm font-bold text-slate-900 dark:text-white">
                            Corridor Logistics & VRPTW-D
                          </span>
                        </div>
                        <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white transition transform group-hover:translate-x-1" />
                      </div>
                      <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed mt-2">
                        Optimize radioactive delivery schedules across Delhi-NCR and Mumbai-Pune with route-coupled $A_0$ dispatch back-calculation and AERB Transport Index limits.
                      </p>
                    </div>
                    <div className="mt-4 flex items-center gap-2 text-xs font-mono">
                      <span className="text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">
                        100% On-Time Delivery
                      </span>
                      <span className="text-slate-400 dark:text-zinc-600">•</span>
                      <span className="text-slate-500 dark:text-zinc-400">2-Opt Local Search</span>
                    </div>
                  </div>

                  {/* Module 2 */}
                  <div
                    onClick={() => setActiveView("forecast")}
                    className="p-5 rounded-xl bg-slate-50 dark:bg-[#090D16] border border-slate-200 dark:border-zinc-800 hover:border-slate-300 dark:hover:border-zinc-700 cursor-pointer transition group flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2.5">
                          <div className="p-1.5 rounded-lg bg-blue-100 dark:bg-blue-950/80 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800">
                            <Radio className="w-4 h-4" />
                          </div>
                          <span className="text-sm font-bold text-slate-900 dark:text-white">
                            Demand Forecast & (s, S) Policy
                          </span>
                        </div>
                        <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white transition transform group-hover:translate-x-1" />
                      </div>
                      <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed mt-2">
                        Multi-quantile GBDT clinical demand forecasting ($Q_{10}/Q_{50}/Q_{90}$) paired with closed-form non-double-counted Bateman inventory compensation.
                      </p>
                    </div>
                    <div className="mt-4 flex items-center gap-2 text-xs font-mono">
                      <span className="text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded border border-blue-200 dark:border-blue-800">
                        78.6% Holdout Coverage
                      </span>
                      <span className="text-slate-400 dark:text-zinc-600">•</span>
                      <span className="text-slate-500 dark:text-zinc-400">-59.4% Cost/Dose</span>
                    </div>
                  </div>

                  {/* Module 3 */}
                  <div
                    onClick={() => setActiveView("decay")}
                    className="p-5 rounded-xl bg-slate-50 dark:bg-[#090D16] border border-slate-200 dark:border-zinc-800 hover:border-slate-300 dark:hover:border-zinc-700 cursor-pointer transition group flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2.5">
                          <div className="p-1.5 rounded-lg bg-amber-100 dark:bg-amber-950/80 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800">
                            <Clock className="w-4 h-4" />
                          </div>
                          <span className="text-sm font-bold text-slate-900 dark:text-white">
                            Analytical Bateman Physics Engine
                          </span>
                        </div>
                        <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white transition transform group-hover:translate-x-1" />
                      </div>
                      <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed mt-2">
                        Simulate parent-daughter transient equilibrium for ⁹⁹Mo → ⁹⁹ᵐTc generator columns with theoretical peak elution time (22.85h) and forward/reverse calculators.
                      </p>

                    </div>
                    <div className="mt-4 flex items-center gap-2 text-xs font-mono">
                      <span className="text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60 px-2 py-0.5 rounded border border-amber-200 dark:border-amber-800">
                        Peak at 22.85h
                      </span>
                      <span className="text-slate-400 dark:text-zinc-600">•</span>
                      <span className="text-slate-500 dark:text-zinc-400">Exact Physics</span>
                    </div>
                  </div>

                  {/* Module 4 */}
                  <div
                    onClick={() => setActiveView("waste")}
                    className="p-5 rounded-xl bg-slate-50 dark:bg-[#090D16] border border-slate-200 dark:border-zinc-800 hover:border-slate-300 dark:hover:border-zinc-700 cursor-pointer transition group flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2.5">
                          <div className="p-1.5 rounded-lg bg-rose-100 dark:bg-rose-950/80 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-800">
                            <ShieldAlert className="w-4 h-4" />
                          </div>
                          <span className="text-sm font-bold text-slate-900 dark:text-white">
                            AERB Waste Intelligence & RSO Gate
                          </span>
                        </div>
                        <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white transition transform group-hover:translate-x-1" />
                      </div>
                      <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed mt-2">
                        Classify medical radioactive waste streams under AERB Code SC/MED-2, monitor 12-bay lead storage vaults, and detect parent Mo-99 breakthrough contamination.
                      </p>
                    </div>
                    <div className="mt-4 flex items-center gap-2 text-xs font-mono">
                      <span className="text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/60 px-2 py-0.5 rounded border border-rose-200 dark:border-rose-800">
                        Mandatory RSO Gate
                      </span>
                      <span className="text-slate-400 dark:text-zinc-600">•</span>
                      <span className="text-slate-500 dark:text-zinc-400">Anomaly Detection</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* VIEW: OPERATIONAL PANELS */}
          {activeView === "routing" && <RoutingDispatchPanel />}
          {activeView === "forecast" && <ForecastInventoryPanel />}
          {activeView === "decay" && <BatemanDecayPanel />}
          {activeView === "waste" && <WasteCompliancePanel />}
        </main>
      </div>
    </div>
  );
}
