"use client";

import React, { useEffect, useState, useCallback } from "react";
import { api, SystemHealth } from "@/lib/api";
import { useTheme } from "@/context/ThemeContext";
import {
  Menu,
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
    <header className="sticky top-0 z-30 h-16 bg-white/95 dark:bg-black/95 border-b border-zinc-200 dark:border-zinc-800 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-4 transition-colors">
      {/* Left: Mobile hamburger & View title */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => setMobileOpen(true)}
          className="lg:hidden p-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-900 text-zinc-500 dark:text-zinc-400"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="leading-tight">
          <h1 className="text-sm sm:text-base font-bold text-black dark:text-white tracking-tight flex items-center gap-2">
            <span>{current.title}</span>
            <span className="hidden sm:inline-block w-1.5 h-1.5 rounded-full bg-zinc-300 dark:bg-zinc-700" />
            <span className="hidden sm:inline-block text-xs text-zinc-500 dark:text-zinc-400 font-normal">
              {current.subtitle}
            </span>
          </h1>
        </div>
      </div>

      {/* Right: Theme Toggle, Time & Live Health Pill */}
      <div className="flex items-center gap-3 text-xs">
        {/* IST Clock */}
        <div className="hidden md:flex items-center gap-1.5 text-zinc-500 dark:text-zinc-400 text-xs font-mono">
          <Clock className="w-3.5 h-3.5 text-zinc-400 dark:text-zinc-500" />
          <span className="tabular-nums">{time || "Loading IST..."}</span>
        </div>

        {/* Live Health Badge Pill (Monochrome) */}
        <div
          id="backend-health-badge"
          className={`flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-medium font-mono transition ${
            isHealthy
              ? "bg-zinc-100 dark:bg-zinc-900 border-zinc-300 dark:border-zinc-700 text-black dark:text-white"
              : "bg-black text-white dark:bg-white dark:text-black border-black dark:border-white font-bold"
          }`}
        >
          {isHealthy ? (
            <span className="w-2 h-2 rounded-full bg-black dark:bg-white animate-pulse" />
          ) : (
            <AlertTriangle className="w-3.5 h-3.5" />
          )}
          <span>{isHealthy ? "API ONLINE" : "API OFFLINE"}</span>
          <button
            onClick={checkStatus}
            disabled={loading}
            title="Ping Health"
            className="hover:opacity-60 p-0.5 ml-0.5"
          >
            <RefreshCw className={`w-3 h-3 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>

        {/* Theme Toggle Button */}
        <button
          onClick={toggleTheme}
          title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
          className="p-2 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-900 text-zinc-700 dark:text-zinc-300 transition"
        >
          {theme === "dark" ? (
            <Sun className="w-4 h-4 text-white" />
          ) : (
            <Moon className="w-4 h-4 text-black" />
          )}
        </button>

        <Link
          href="/"
          className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:text-black dark:hover:text-white transition"
        >
          <span>Exit Console</span>
          <ExternalLink className="w-3 h-3" />
        </Link>
      </div>
    </header>
  );
}
