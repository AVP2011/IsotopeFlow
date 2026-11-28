"use client";

import React, { useEffect, useState, useCallback } from "react";
import { api, SystemHealth } from "@/lib/api";
import {
  Menu,
  CheckCircle2,
  AlertTriangle,
  Clock,
  RefreshCw,
  ExternalLink,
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
    <header className="sticky top-0 z-30 h-14 bg-[#0B0F19]/90 border-b border-zinc-800 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-4">
      {/* Left: Mobile hamburger & View title */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => setMobileOpen(true)}
          className="lg:hidden p-1.5 rounded-md hover:bg-zinc-800 text-zinc-400 hover:text-white"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="leading-tight">
          <h1 className="text-xs sm:text-sm font-bold text-white font-mono tracking-tight flex items-center gap-2">
            <span>{current.title}</span>
            <span className="hidden sm:inline-block w-1 h-1 rounded-full bg-zinc-600" />
            <span className="hidden sm:inline-block text-[11px] text-zinc-400 font-normal">
              {current.subtitle}
            </span>
          </h1>
        </div>
      </div>

      {/* Right: Live Health Pill & Time */}
      <div className="flex items-center gap-3 font-mono text-xs">
        {/* IST Clock */}
        <div className="hidden md:flex items-center gap-1.5 text-zinc-400 text-[11px]">
          <Clock className="w-3.5 h-3.5 text-zinc-500" />
          <span className="tabular-nums">{time || "Loading IST..."}</span>
        </div>

        {/* Live Health Badge Pill */}
        <div
          id="backend-health-badge"
          className={`flex items-center gap-2 px-2.5 py-1 rounded-full border text-[11px] font-medium transition ${
            isHealthy
              ? "bg-emerald-950/60 border-emerald-800/80 text-emerald-300"
              : "bg-rose-950/60 border-rose-800/80 text-rose-300"
          }`}
        >
          {isHealthy ? (
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          ) : (
            <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
          )}
          <span>{isHealthy ? "API ONLINE" : "API OFFLINE"}</span>
          <button
            onClick={checkStatus}
            disabled={loading}
            title="Ping Health"
            className="hover:text-white p-0.5"
          >
            <RefreshCw className={`w-3 h-3 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>

        <Link
          href="/"
          className="hidden sm:flex items-center gap-1 px-2.5 py-1 rounded border border-zinc-800 hover:bg-zinc-800 text-zinc-400 hover:text-white text-[11px] transition"
        >
          <span>Exit Console</span>
          <ExternalLink className="w-3 h-3" />
        </Link>
      </div>
    </header>
  );
}
