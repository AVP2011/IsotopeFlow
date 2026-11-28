"use client";

import React from "react";
import Link from "next/link";
import {
  Activity,
  Radio,
  Clock,
  ShieldAlert,
  LayoutDashboard,
  ChevronLeft,
  ChevronRight,
  X,
  MapPin,
} from "lucide-react";

interface SidebarProps {
  activeView: string;
  setActiveView: (view: string) => void;
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
}

export function Sidebar({
  activeView,
  setActiveView,
  collapsed,
  setCollapsed,
  mobileOpen,
  setMobileOpen,
}: SidebarProps) {
  const navItems = [
    { id: "overview", label: "Executive Overview", icon: LayoutDashboard },
    { id: "routing", label: "Corridor Routing (VRPTW-D)", icon: Activity },
    { id: "forecast", label: "Forecast & (s, S) Policy", icon: Radio },
    { id: "decay", label: "Bateman Ingrowth & Decay", icon: Clock },
    { id: "waste", label: "AERB Waste Intelligence", icon: ShieldAlert },
  ];

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 bg-white dark:bg-[#0B0F19] border-r border-slate-200 dark:border-zinc-800 transition-all duration-200 flex flex-col justify-between ${
          mobileOpen ? "translate-x-0 w-64 shadow-2xl" : "-translate-x-full lg:translate-x-0"
        } ${collapsed ? "lg:w-20" : "lg:w-64"}`}
      >
        {/* Brand & Top Header */}
        <div>
          <div className="h-16 border-b border-slate-200 dark:border-zinc-800 flex items-center justify-between px-4">
            <Link
              href="/"
              className={`flex items-center gap-3 transition overflow-hidden ${
                collapsed ? "lg:justify-center w-full" : ""
              }`}
            >
              <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-zinc-900 border border-blue-200 dark:border-zinc-700 flex items-center justify-center shrink-0">
                <Radio className="w-4 h-4 text-blue-600 dark:text-emerald-400" />
              </div>
              {!collapsed && (
                <div className="leading-none">
                  <span className="font-bold text-slate-900 dark:text-white text-sm tracking-tight font-sans">
                    IsotopeFlow
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-zinc-500 font-mono block mt-1">
                    v2.0 CONSOLE
                  </span>
                </div>
              )}
            </Link>

            {/* Mobile close button */}
            <button
              onClick={() => setMobileOpen(false)}
              className="lg:hidden p-1.5 rounded text-slate-400 hover:text-slate-600 dark:hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="p-3 space-y-1 mt-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveView(item.id);
                    setMobileOpen(false);
                  }}
                  title={collapsed ? item.label : undefined}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium transition ${
                    isActive
                      ? "bg-slate-100 dark:bg-zinc-800 text-slate-900 dark:text-white font-semibold shadow-xs"
                      : "text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-900/60"
                  } ${collapsed ? "lg:justify-center px-0" : ""}`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive
                        ? "text-blue-600 dark:text-emerald-400"
                        : "text-slate-400 dark:text-zinc-400"
                    }`}
                  />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </nav>

          {/* Active Corridors Pill (when expanded) */}
          {!collapsed && (
            <div className="px-4 py-4 mt-2">
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 dark:text-zinc-500 block mb-2 px-1">
                Monitored Corridors
              </span>
              <div className="space-y-1.5 text-xs text-slate-600 dark:text-zinc-400">
                <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#111827] border border-slate-200 dark:border-zinc-800">
                  <span className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    Delhi-NCR
                  </span>
                  <span className="text-[10px] font-mono text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">
                    6 Nodes
                  </span>
                </div>
                <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#111827] border border-slate-200 dark:border-zinc-800">
                  <span className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    Mumbai-Pune
                  </span>
                  <span className="text-[10px] font-mono text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/80 px-2 py-0.5 rounded border border-blue-200 dark:border-blue-800">
                    6 Nodes
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Metadata & Collapse Toggle */}
        <div className="p-4 border-t border-slate-200 dark:border-zinc-800 text-xs text-slate-500 dark:text-zinc-500">
          {!collapsed && (
            <div className="mb-3 space-y-0.5 px-1 font-mono text-[11px]">
              <div className="text-slate-600 dark:text-zinc-400 font-medium">AERB SC/MED-2 Active</div>
              <div className="text-[10px] text-slate-400 dark:text-zinc-600">Advisory Decision-Support</div>
            </div>
          )}

          <div className="flex items-center justify-between pt-1">
            <Link
              href="/"
              className={`hover:text-slate-900 dark:hover:text-zinc-300 flex items-center gap-1.5 ${
                collapsed ? "hidden" : "block"
              }`}
            >
              <span>← Landing Page</span>
            </Link>

            {/* Desktop Collapse Toggle */}
            <button
              onClick={() => setCollapsed(!collapsed)}
              title={collapsed ? "Expand Sidebar" : "Collapse Sidebar"}
              className="hidden lg:flex p-1.5 rounded hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-400 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white ml-auto transition"
            >
              {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
