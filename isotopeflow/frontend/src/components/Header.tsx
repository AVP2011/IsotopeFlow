"use client";

import React, { useEffect, useState, useCallback } from "react";
import { api, SystemHealth } from "@/lib/api";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Radio,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";

interface HeaderProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onHealthStatusChange?: (isHealthy: boolean) => void;
}

export function Header({ activeTab, setActiveTab, onHealthStatusChange }: HeaderProps) {
  const [health, setHealth] = useState<SystemHealth>({
    status: "offline",
    database: "checking...",
    environment: "production",
    version: "2.0.0",
  });
  const [loading, setLoading] = useState(true);
  const [time, setTime] = useState<string>("");

  const checkStatus = useCallback(async () => {
    setLoading(true);
    try {
      const h = await api.checkHealth();
      setHealth(h);
      if (onHealthStatusChange) {
        onHealthStatusChange(h.status === "ok");
      }
    } catch {
      setHealth({
        status: "offline",
        database: "disconnected",
        environment: "unknown",
        version: "2.0.0",
        error: "Backend offline",
      });
      if (onHealthStatusChange) {
        onHealthStatusChange(false);
      }
    } finally {
      setLoading(false);
    }
  }, [onHealthStatusChange]);

  useEffect(() => {
    checkStatus();
    const interval = setInterval(checkStatus, 30000); // 30s ping
    return () => clearInterval(interval);
  }, [checkStatus]);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTime(
        now.toLocaleTimeString("en-IN", {
          timeZone: "Asia/Kolkata",
          hour12: false,
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }) + " IST"
      );
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  const isHealthy = health.status === "ok";

  return (
    <header className="border-b border-slate-800/80 bg-slate-950/70 backdrop-blur-xl sticky top-0 z-50">
      {/* Top Banner for AERB Gating & Status */}
      <div className="bg-gradient-to-r from-amber-950/40 via-cyan-950/40 to-slate-950/40 border-b border-slate-800/40 px-4 py-1.5 text-xs text-slate-300 flex flex-wrap justify-between items-center gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-2 w-2 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-500"></span>
          </span>
          <span className="font-semibold text-cyan-400">AERB Safe Transport & Waste Code SC/MED-2 Active</span>
          <span className="text-slate-500">|</span>
          <span className="text-slate-400">Human-In-The-Loop RSO Clearance Strictly Enforced</span>
        </div>

        <div className="flex items-center gap-4 text-slate-400">
          <div className="flex items-center gap-1.5 font-mono">
            <Clock className="w-3.5 h-3.5 text-cyan-400" />
            <span>{time || "Loading IST..."}</span>
          </div>
          <div className="hidden sm:flex items-center gap-1 text-slate-400 font-mono text-[11px]">
            <span>DB:</span>
            <span
              className={
                health.database === "connected"
                  ? "text-emerald-400 font-bold"
                  : "text-amber-400 font-bold"
              }
            >
              {health.database}
            </span>
          </div>
        </div>
      </div>

      {/* Main Header Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-4">
        {/* Logo & Brand */}
        <div className="flex items-center gap-3">
          <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-600/30 border border-cyan-500/40 shadow-lg shadow-cyan-950/50">
            <Radio className="w-5 h-5 text-cyan-400 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-1.5">
                IsotopeFlow <span className="text-cyan-400 font-mono text-sm px-1.5 py-0.5 rounded bg-cyan-950/80 border border-cyan-800/60">v2.0</span>
              </h1>
              <span className="hidden md:inline text-[11px] font-medium text-slate-400 bg-slate-800/60 border border-slate-700/50 px-2 py-0.5 rounded-full">
                India-Adapted AI Decision Support
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Radioisotope Lifecycle, VRPTW-D Logistics & Waste Intelligence
            </p>
          </div>
        </div>

        {/* Live Backend Health Badge (Production Requirement #3) */}
        <div className="flex items-center gap-3">
          <div
            id="backend-health-badge"
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium transition-all ${
              isHealthy
                ? "bg-emerald-950/40 border-emerald-500/40 text-emerald-300 shadow-sm shadow-emerald-950/50"
                : "bg-rose-950/50 border-rose-500/50 text-rose-300 shadow-sm shadow-rose-950/50"
            }`}
          >
            {isHealthy ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 animate-bounce" />
            )}
            <div>
              <div className="flex items-center gap-1.5 font-semibold">
                <span>{isHealthy ? "API ONLINE" : "API OFFLINE / WAKING UP"}</span>
                <span
                  className={`inline-block w-2 h-2 rounded-full ${
                    isHealthy ? "bg-emerald-400 animate-ping" : "bg-rose-400"
                  }`}
                />
              </div>
              <p className="text-[10px] text-slate-400 font-mono">
                {isHealthy
                  ? `FastAPI ${health.version} • v1 Live`
                  : health.error || "Retrying connection..."}
              </p>
            </div>
            <button
              onClick={checkStatus}
              disabled={loading}
              title="Ping Backend Health"
              className="ml-1 p-1 hover:bg-slate-800/80 rounded transition text-slate-400 hover:text-white"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <nav className="flex space-x-1 sm:space-x-2 border-t border-slate-800/60 pt-2 pb-2.5 overflow-x-auto text-xs sm:text-sm">
          {[
            { id: "routing", label: "VRPTW-D Logistics & Corridors", icon: Activity },
            { id: "forecast", label: "Demand Forecasting & (s,S) Policy", icon: Radio },
            { id: "decay", label: "Bateman Ingrowth & Decay", icon: Clock },
            { id: "waste", label: "AERB Waste Intelligence", icon: ShieldAlert },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`tab-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg font-medium whitespace-nowrap transition-all ${
                  isActive
                    ? "bg-cyan-500/15 text-cyan-300 border border-cyan-500/40 shadow-sm shadow-cyan-950/50"
                    : "text-slate-400 hover:text-slate-200 hover:bg-slate-900/60 border border-transparent"
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? "text-cyan-400" : "text-slate-400"}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
