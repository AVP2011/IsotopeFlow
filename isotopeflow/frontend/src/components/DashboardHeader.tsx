"use client";

import React, { useEffect, useState, useCallback } from "react";
import { api, SystemHealth } from "@/lib/api";
import { useTheme } from "@/context/ThemeContext";
import {
  Menu,
  CheckCircle2,
  AlertTriangle,
  Clock,
  RefreshCw,
  ExternalLink,
  Sun,
  Moon,
} from "lucide-react";
import Link from "next/link";

interface DashboardHeaderProps {
  activeView: string;
  setMobileOpen: (open: boolean) => void;
  onHealthStatusChange?: (isHealthy: boolean) => void;
}

export function DashboardHeader({
  activeView,
  setMobileOpen,
  onHealthStatusChange,
}: DashboardHeaderProps) {
  const { theme, toggleTheme } = useTheme();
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
    const interval = setInterval(checkStatus, 30000);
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

  const viewTitles: Record<string, { title: string; subtitle: string }> = {
    overview: {
      title: "Operations Command Center",
      subtitle: "Live telemetry, active corridor metrics & AERB regulatory status",
    },
    routing: {
      title: "Corridor Logistics & VRPTW-D Solver",
      subtitle: "Payload dispatch back-calculation with 2-Opt corridor optimization",
    },
    forecast: {
      title: "Demand Forecasting & (s, S) Inventory",
      subtitle: "Quantile uncertainty envelopes & Bateman inventory compensation",
    },
    decay: {
      title: "Analytical Decay & Bateman Ingrowth",
      subtitle: "Transient equilibrium simulation & dispatch back-calculation",
    },
    waste: {
      title: "AERB Waste Intelligence Dossier",
      subtitle: "Decay-in-storage vault tracking with mandatory RSO sign-off gate",
    },
  };

  const current = viewTitles[activeView] || viewTitles.overview;

  return (
    <header className="sticky top-0 z-30 h-16 bg-white/95 dark:bg-[#0B0F19]/95 border-b border-slate-200 dark:border-zinc-800 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-4 transition-colors">
      {/* Left: Mobile hamburger & View title */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => setMobileOpen(true)}
          className="lg:hidden p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-500 dark:text-zinc-400"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="leading-tight">
          <h1 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <span>{current.title}</span>
            <span className="hidden sm:inline-block w-1.5 h-1.5 rounded-full bg-slate-300 dark:bg-zinc-700" />
            <span className="hidden sm:inline-block text-xs text-slate-500 dark:text-zinc-400 font-normal">
              {current.subtitle}
            </span>
          </h1>
        </div>
      </div>

      {/* Right: Theme Toggle, Time & Live Health Pill */}
      <div className="flex items-center gap-3 text-xs">
        {/* IST Clock */}
        <div className="hidden md:flex items-center gap-1.5 text-slate-500 dark:text-zinc-400 text-xs font-mono">
          <Clock className="w-3.5 h-3.5 text-slate-400 dark:text-zinc-500" />
          <span className="tabular-nums">{time || "Loading IST..."}</span>
        </div>

        {/* Live Health Badge Pill */}
        <div
          id="backend-health-badge"
          className={`flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-medium font-mono transition ${
            isHealthy
              ? "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300"
              : "bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300"
          }`}
        >
          {isHealthy ? (
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          ) : (
            <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
          )}
          <span>{isHealthy ? "API ONLINE" : "API OFFLINE"}</span>
          <button
            onClick={checkStatus}
            disabled={loading}
            title="Ping Health"
            className="hover:opacity-75 p-0.5 ml-0.5"
          >
            <RefreshCw className={`w-3 h-3 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>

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
          href="/"
          className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white transition"
        >
          <span>Exit Console</span>
          <ExternalLink className="w-3 h-3" />
        </Link>
      </div>
    </header>
  );
}
