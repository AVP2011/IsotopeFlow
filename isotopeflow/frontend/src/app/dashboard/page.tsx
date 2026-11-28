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
  Layers,
  ArrowRight,
  TrendingDown,
  Truck,
  Sparkles,
  ShieldCheck,
} from "lucide-react";

export default function DashboardPage() {
  const [activeView, setActiveView] = useState<string>("overview");
  const [collapsed, setCollapsed] = useState<boolean>(false);
  const [mobileOpen, setMobileOpen] = useState<boolean>(false);
  const [isBackendHealthy, setIsBackendHealthy] = useState<boolean>(true);

  return (
    <div className="min-h-screen bg-[#0B0F19] text-zinc-100 flex">
      {/* Responsive Collapsible Sidebar */}
      <Sidebar
        activeView={activeView}
        setActiveView={setActiveView}
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
      />

      {/* Main Console Canvas (offset by sidebar width on desktop) */}
      <div
        className={`flex-1 flex flex-col min-h-screen transition-all duration-200 ${
          collapsed ? "lg:ml-16" : "lg:ml-64"
        }`}
      >
        {/* Sticky Dashboard Header */}
        <DashboardHeader
          activeView={activeView}
          setMobileOpen={setMobileOpen}
          onHealthStatusChange={setIsBackendHealthy}
        />

        {/* Content Area */}
        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto space-y-6">
          {/* Offline Warning Notice (if API unreachable) */}
          {!isBackendHealthy && (
            <div
              id="offline-notice-banner"
              className="p-3.5 rounded-xl bg-amber-950/40 border border-amber-600/60 text-xs font-mono text-amber-200 flex flex-wrap items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                <div>
                  <span className="font-bold text-white">Backend Offline or Re-establishing Connection: </span>
                  <span>
                    Connecting to FastAPI at{" "}
                    <code className="text-zinc-300 bg-zinc-900 px-1 py-0.5 rounded">
                      {process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1"}
                    </code>
                    . Retrying automatically.
                  </span>
                </div>
              </div>
              <span className="text-[11px] text-amber-400/80 bg-amber-950 px-2 py-0.5 rounded border border-amber-800">
                Auto-Retrying Every 30s
              </span>
            </div>
          )}

          {/* VIEW: EXECUTIVE OVERVIEW */}
          {activeView === "overview" && (
            <div className="space-y-6">
              {/* Top Global Telemetry KPI Board */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                <MetricCard
                  title="ON-TIME SERVICE LEVEL (P3)"
                  value="96.7%"
                  subtitle="vs. 64.2% Unadjusted Heuristic"
                  icon={<Activity className="w-4 h-4 text-emerald-400" />}
                  gauge={{
                    value: 96.7,
                    max: 100,
                    label: "96.7%",
                    color: "stroke-emerald-400",
                  }}
                  badge="30 Replications"
                  badgeColor="emerald"
                />
                <MetricCard
                  title="RADIOACTIVE WASTE REDUCTION"
                  value="-61.3%"
                  subtitle="Monte Carlo Empirical Benchmark"
                  icon={<TrendingDown className="w-4 h-4 text-emerald-400" />}
                  badge="Bateman Optimal"
                  badgeColor="emerald"
                />
                <MetricCard
                  title="ACTIVE CORRIDORS"
                  value="2 Regional"
                  subtitle="Delhi-NCR & Mumbai-Pune"
                  icon={<Truck className="w-4 h-4 text-blue-400" />}
                  badge="12 Nodes Monitored"
                  badgeColor="blue"
                />
                <MetricCard
                  title="AERB RSO CLEARANCE GATE"
                  value="ENFORCED"
                  subtitle="Human-in-the-Loop Counter-Signature"
                  icon={<ShieldCheck className="w-4 h-4 text-amber-400" />}
                  badge="Code SC/MED-2"
                  badgeColor="amber"
                />
              </div>

              {/* Quick Launch Operations Bento Grid */}
              <div className="rounded-xl bg-[#111827] border border-zinc-800 p-5 space-y-4">
                <div className="border-b border-zinc-800 pb-3">
                  <h3 className="text-xs font-semibold text-zinc-100 uppercase tracking-wider font-mono">
                    Operational Modules & Live Telemetry Interfaces
                  </h3>
                  <p className="text-xs text-zinc-400 mt-0.5 font-mono">
                    Select a subsystem below to inspect live telemetry and run optimization solvers.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Module 1 */}
                  <div
                    onClick={() => setActiveView("routing")}
                    className="p-4 rounded-lg bg-[#090D16] border border-zinc-800 hover:border-zinc-700 cursor-pointer transition group"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Truck className="w-4 h-4 text-emerald-400" />
                        <span className="text-xs font-bold text-white font-mono uppercase tracking-wider">
                          Corridor Logistics & VRPTW-D
                        </span>
                      </div>
                      <ArrowRight className="w-4 h-4 text-zinc-600 group-hover:text-white transition transform group-hover:translate-x-1" />
                    </div>
                    <p className="text-xs text-zinc-400 font-mono leading-relaxed">
                      Optimize radioactive delivery schedules across Delhi-NCR and Mumbai-Pune corridors with route-coupled $A_0$ dispatch back-calculation and AERB Transport Index limits.
                    </p>
                    <div className="mt-3 flex items-center gap-2 text-[10px] font-mono text-zinc-500">
                      <span className="text-emerald-400 bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-800">
                        100% On-Time Delivery
                      </span>
                      <span>•</span>
                      <span>2-Opt Heuristic</span>
                    </div>
                  </div>

                  {/* Module 2 */}
                  <div
                    onClick={() => setActiveView("forecast")}
                    className="p-4 rounded-lg bg-[#090D16] border border-zinc-800 hover:border-zinc-700 cursor-pointer transition group"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Radio className="w-4 h-4 text-blue-400" />
                        <span className="text-xs font-bold text-white font-mono uppercase tracking-wider">
                          Demand Forecast & (s, S) Policy
                        </span>
                      </div>
                      <ArrowRight className="w-4 h-4 text-zinc-600 group-hover:text-white transition transform group-hover:translate-x-1" />
                    </div>
                    <p className="text-xs text-zinc-400 font-mono leading-relaxed">
                      Multi-quantile GBDT clinical demand forecasting ($Q_{10}/Q_{50}/Q_{90}$) paired with closed-form non-double-counted Bateman inventory compensation.
                    </p>
                    <div className="mt-3 flex items-center gap-2 text-[10px] font-mono text-zinc-500">
                      <span className="text-blue-400 bg-blue-950/60 px-1.5 py-0.5 rounded border border-blue-800">
                        78.6% Holdout PICP
                      </span>
                      <span>•</span>
                      <span>-59.4% Cost/Dose</span>
                    </div>
                  </div>

                  {/* Module 3 */}
                  <div
                    onClick={() => setActiveView("decay")}
                    className="p-4 rounded-lg bg-[#090D16] border border-zinc-800 hover:border-zinc-700 cursor-pointer transition group"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-amber-400" />
                        <span className="text-xs font-bold text-white font-mono uppercase tracking-wider">
                          Analytical Bateman Physics Engine
                        </span>
                      </div>
                      <ArrowRight className="w-4 h-4 text-zinc-600 group-hover:text-white transition transform group-hover:translate-x-1" />
                    </div>
                    <p className="text-xs text-zinc-400 font-mono leading-relaxed">
                      Simulate parent-daughter transient equilibrium for ⁹⁹Mo → ⁹⁹ᵐTc generator columns with theoretical peak elution time (22.85h) and forward/reverse calculators.
                    </p>


                    <div className="mt-3 flex items-center gap-2 text-[10px] font-mono text-zinc-500">
                      <span className="text-amber-400 bg-amber-950/60 px-1.5 py-0.5 rounded border border-amber-800">
                        Peak at 22.85h
                      </span>
                      <span>•</span>
                      <span>Analytical Solution</span>
                    </div>
                  </div>

                  {/* Module 4 */}
                  <div
                    onClick={() => setActiveView("waste")}
                    className="p-4 rounded-lg bg-[#090D16] border border-zinc-800 hover:border-zinc-700 cursor-pointer transition group"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <ShieldAlert className="w-4 h-4 text-rose-400" />
                        <span className="text-xs font-bold text-white font-mono uppercase tracking-wider">
                          AERB Waste Intelligence & RSO Gate
                        </span>
                      </div>
                      <ArrowRight className="w-4 h-4 text-zinc-600 group-hover:text-white transition transform group-hover:translate-x-1" />
                    </div>
                    <p className="text-xs text-zinc-400 font-mono leading-relaxed">
                      Classify medical radioactive waste streams under AERB Code SC/MED-2, monitor 12-bay lead storage vaults, and detect parent Mo-99 breakthrough contamination.
                    </p>
                    <div className="mt-3 flex items-center gap-2 text-[10px] font-mono text-zinc-500">
                      <span className="text-rose-400 bg-rose-950/60 px-1.5 py-0.5 rounded border border-rose-800">
                        Mandatory RSO Gate
                      </span>
                      <span>•</span>
                      <span>Anomaly Detection</span>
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
