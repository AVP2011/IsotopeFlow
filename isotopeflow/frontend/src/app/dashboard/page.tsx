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
    <div className="min-h-screen bg-white dark:bg-black text-black dark:text-white flex transition-colors">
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
          {/* Offline Warning Notice (Monochrome High Contrast) */}
          {!isBackendHealthy && (
            <div
              id="offline-notice-banner"
              className="p-4 rounded-2xl bg-black text-white dark:bg-white dark:text-black border border-black dark:border-white text-xs flex flex-wrap items-center justify-between gap-3 shadow-md"
            >
              <div className="flex items-center gap-3">
                <AlertTriangle className="w-5 h-5 shrink-0" />
                <div>
                  <span className="font-bold">Backend API Offline or Initializing: </span>
                  <span>
                    Connecting to FastAPI at{" "}
                    <code className="text-white dark:text-black bg-zinc-800 dark:bg-zinc-200 px-1.5 py-0.5 rounded font-mono">
                      {process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1"}
                    </code>
                    . Retrying automatically.
                  </span>
                </div>
              </div>
              <span className="text-[11px] font-mono bg-zinc-800 text-white dark:bg-zinc-200 dark:text-black px-2.5 py-1 rounded-md">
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
                  icon={<Activity className="w-4 h-4 text-zinc-400" />}
                  gauge={{
                    value: 96.7,
                    max: 100,
                    label: "96.7%",
                    color: "stroke-black dark:stroke-white",
                  }}
                  badge="30 Monte Carlo Replications"
                  badgeColor="zinc"
                />
                <MetricCard
                  title="RADIOACTIVE WASTE REDUCTION"
                  value="-61.3%"
                  subtitle="Monte Carlo 90-Day Empirical Result"
                  icon={<TrendingDown className="w-4 h-4 text-zinc-400" />}
                  badge="Bateman Optimal"
                  badgeColor="zinc"
                />
                <MetricCard
                  title="REGIONAL CORRIDORS"
                  value="2 Active"
                  subtitle="Delhi-NCR Hub & Mumbai-Pune"
                  icon={<Truck className="w-4 h-4 text-zinc-400" />}
                  badge="12 Clinical Nodes"
                  badgeColor="zinc"
                />
                <MetricCard
                  title="AERB RSO REVIEW GATE"
                  value="ENFORCED"
                  subtitle="Human RSO Sign-Off Mandatory"
                  icon={<ShieldCheck className="w-4 h-4 text-zinc-400" />}
                  badge="Code SC/MED-2"
                  badgeColor="zinc"
                />
              </div>

              {/* Quick Launch Operations Bento Grid */}
              <div className="rounded-2xl bg-white dark:bg-[#09090B] border border-zinc-200 dark:border-zinc-800 p-6 space-y-5 shadow-xs transition-colors">
                <div className="border-b border-zinc-200 dark:border-zinc-800 pb-4">
                  <h3 className="text-sm font-bold text-black dark:text-white uppercase tracking-wider font-sans">
                    Operational Modules & Live Telemetry Interfaces
                  </h3>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                    Select any subsystem below to run live solvers, inspect forecasts, and manage waste dossiers.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Module 1 */}
                  <div
                    onClick={() => setActiveView("routing")}
                    className="p-5 rounded-2xl bg-zinc-50 dark:bg-black border border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600 cursor-pointer transition group flex flex-col justify-between shadow-2xs"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2.5">
                          <div className="p-1.5 rounded-lg bg-zinc-200 dark:bg-zinc-800 text-black dark:text-white">
                            <Truck className="w-4 h-4" />
                          </div>
                          <span className="text-sm font-bold text-black dark:text-white">
                            Corridor Logistics & VRPTW-D
                          </span>
                        </div>
                        <ArrowRight className="w-4 h-4 text-zinc-400 group-hover:text-black dark:group-hover:text-white transition transform group-hover:translate-x-1" />
                      </div>
                      <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed mt-2">
                        Optimize radioactive delivery schedules across Delhi-NCR and Mumbai-Pune with route-coupled $A_0$ dispatch back-calculation and AERB Transport Index limits.
                      </p>
                    </div>
                    <div className="mt-4 flex items-center gap-2 text-xs font-mono">
                      <span className="text-zinc-800 dark:text-zinc-200 bg-zinc-200 dark:bg-zinc-800 px-2.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700">
                        100% On-Time Delivery
                      </span>
                      <span className="text-zinc-400 dark:text-zinc-600">•</span>
                      <span className="text-zinc-500">2-Opt Local Search</span>
                    </div>
                  </div>

                  {/* Module 2 */}
                  <div
                    onClick={() => setActiveView("forecast")}
                    className="p-5 rounded-2xl bg-zinc-50 dark:bg-black border border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600 cursor-pointer transition group flex flex-col justify-between shadow-2xs"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2.5">
                          <div className="p-1.5 rounded-lg bg-zinc-200 dark:bg-zinc-800 text-black dark:text-white">
                            <Radio className="w-4 h-4" />
                          </div>
                          <span className="text-sm font-bold text-black dark:text-white">
                            Demand Forecast & (s, S) Policy
                          </span>
                        </div>
                        <ArrowRight className="w-4 h-4 text-zinc-400 group-hover:text-black dark:group-hover:text-white transition transform group-hover:translate-x-1" />
                      </div>
                      <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed mt-2">
                        Multi-quantile GBDT clinical demand forecasting ($Q_{10}/Q_{50}/Q_{90}$) paired with closed-form non-double-counted Bateman inventory compensation.
                      </p>
                    </div>
                    <div className="mt-4 flex items-center gap-2 text-xs font-mono">
                      <span className="text-zinc-800 dark:text-zinc-200 bg-zinc-200 dark:bg-zinc-800 px-2.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700">
                        78.6% Holdout Coverage
                      </span>
                      <span className="text-zinc-400 dark:text-zinc-600">•</span>
                      <span className="text-zinc-500">-59.4% Cost/Dose</span>
                    </div>
                  </div>

                  {/* Module 3 */}
                  <div
                    onClick={() => setActiveView("decay")}
                    className="p-5 rounded-2xl bg-zinc-50 dark:bg-black border border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600 cursor-pointer transition group flex flex-col justify-between shadow-2xs"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2.5">
                          <div className="p-1.5 rounded-lg bg-zinc-200 dark:bg-zinc-800 text-black dark:text-white">
                            <Clock className="w-4 h-4" />
                          </div>
                          <span className="text-sm font-bold text-black dark:text-white">
                            Analytical Bateman Physics Engine
                          </span>
                        </div>
                        <ArrowRight className="w-4 h-4 text-zinc-400 group-hover:text-black dark:group-hover:text-white transition transform group-hover:translate-x-1" />
                      </div>
                      <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed mt-2">
                        Simulate parent-daughter transient equilibrium for ⁹⁹Mo → ⁹⁹ᵐTc generator columns with theoretical peak elution time (22.85h) and forward/reverse calculators.
                      </p>
                    </div>
                    <div className="mt-4 flex items-center gap-2 text-xs font-mono">
                      <span className="text-zinc-800 dark:text-zinc-200 bg-zinc-200 dark:bg-zinc-800 px-2.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700">
                        Peak at 22.85h
                      </span>
                      <span className="text-zinc-400 dark:text-zinc-600">•</span>
                      <span className="text-zinc-500">Exact Physics</span>
                    </div>
                  </div>

                  {/* Module 4 */}
                  <div
                    onClick={() => setActiveView("waste")}
                    className="p-5 rounded-2xl bg-zinc-50 dark:bg-black border border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600 cursor-pointer transition group flex flex-col justify-between shadow-2xs"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2.5">
                          <div className="p-1.5 rounded-lg bg-zinc-200 dark:bg-zinc-800 text-black dark:text-white">
                            <ShieldAlert className="w-4 h-4" />
                          </div>
                          <span className="text-sm font-bold text-black dark:text-white">
                            AERB Waste Intelligence & RSO Gate
                          </span>
                        </div>
                        <ArrowRight className="w-4 h-4 text-zinc-400 group-hover:text-black dark:group-hover:text-white transition transform group-hover:translate-x-1" />
                      </div>
                      <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed mt-2">
                        Classify medical radioactive waste streams under AERB Code SC/MED-2, monitor 12-bay lead storage vaults, and detect parent Mo-99 breakthrough contamination.
                      </p>
                    </div>
                    <div className="mt-4 flex items-center gap-2 text-xs font-mono">
                      <span className="text-zinc-800 dark:text-zinc-200 bg-zinc-200 dark:bg-zinc-800 px-2.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700">
                        Mandatory RSO Gate
                      </span>
                      <span className="text-zinc-400 dark:text-zinc-600">•</span>
                      <span className="text-zinc-500">Anomaly Detection</span>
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
