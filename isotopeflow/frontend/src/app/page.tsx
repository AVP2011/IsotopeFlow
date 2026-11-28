"use client";

import React, { useState } from "react";
import { Header } from "@/components/Header";
import { RoutingDispatchPanel } from "@/components/RoutingDispatchPanel";
import { ForecastInventoryPanel } from "@/components/ForecastInventoryPanel";
import { BatemanDecayPanel } from "@/components/BatemanDecayPanel";
import { WasteCompliancePanel } from "@/components/WasteCompliancePanel";
import { AlertTriangle, Server, ShieldCheck, HeartPulse } from "lucide-react";

export default function DashboardPage() {
  const [activeTab, setActiveTab] = useState<string>("routing");
  const [isBackendHealthy, setIsBackendHealthy] = useState<boolean>(true);

  return (
    <div className="min-h-screen bg-[#080C15] flex flex-col text-slate-100">
      {/* Top Header with live health badge */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onHealthStatusChange={setIsBackendHealthy}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Offline Warning Banner (Graceful Loading & Offline Handling - Requirement #3) */}
        {!isBackendHealthy && (
          <div
            id="offline-notice-banner"
            className="p-4 rounded-2xl bg-amber-950/40 border border-amber-500/40 text-amber-200 text-xs flex flex-wrap items-center justify-between gap-3 backdrop-blur-md"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-bold text-white text-sm">
                  Backend API Offline or Initializing
                </h2>
                <p className="text-slate-300 text-xs mt-0.5">
                  IsotopeFlow is attempting to connect to FastAPI at{" "}
                  <code className="text-cyan-400 font-mono bg-slate-900 px-1 py-0.5 rounded">
                    {process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1"}
                  </code>
                  . If running locally, ensure <code className="text-white font-mono">uvicorn app.main:app</code> is running on port 8000.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-3 py-1.5 rounded-lg bg-amber-900/60 border border-amber-700/60 text-amber-100 text-[11px] font-mono">
                Auto-Retrying Every 30s
              </span>
            </div>
          </div>
        )}

        {/* Dynamic Panel Mounting */}
        <section id="active-panel-container">
          {activeTab === "routing" && <RoutingDispatchPanel />}
          {activeTab === "forecast" && <ForecastInventoryPanel />}
          {activeTab === "decay" && <BatemanDecayPanel />}
          {activeTab === "waste" && <WasteCompliancePanel />}
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950/80 py-6 px-4 sm:px-6 lg:px-8 text-xs text-slate-500 mt-12">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <HeartPulse className="w-4 h-4 text-cyan-500" />
            <span className="font-semibold text-slate-400">
              IsotopeFlow v2.0 Decision Support Platform
            </span>
            <span>•</span>
            <span>India Nuclear Medicine Research & Logistics</span>
          </div>

          <div className="flex items-center gap-4 text-slate-500">
            <span className="flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              AERB Code SC/MED-2
            </span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <Server className="w-3.5 h-3.5 text-cyan-500" />
              FastAPI + Next.js 14
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
