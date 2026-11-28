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
  ExternalLink,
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
          className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 bg-[#0B0F19] border-r border-zinc-800 transition-all duration-200 flex flex-col justify-between ${
          mobileOpen ? "translate-x-0 w-64" : "-translate-x-full lg:translate-x-0"
        } ${collapsed ? "lg:w-16" : "lg:w-64"}`}
      >
        {/* Brand & Top Header */}
        <div>
          <div className="h-14 border-b border-zinc-800 flex items-center justify-between px-3.5">
            <Link
              href="/"
              className={`flex items-center gap-2.5 transition overflow-hidden ${
                collapsed ? "lg:justify-center w-full" : ""
              }`}
            >
              <div className="w-8 h-8 rounded-lg bg-zinc-900 border border-zinc-700/80 flex items-center justify-center shrink-0">
                <Radio className="w-4 h-4 text-emerald-400" />
              </div>
              {!collapsed && (
                <div className="leading-none">
                  <span className="font-bold text-white text-sm tracking-tight font-mono">
                    IsotopeFlow
                  </span>
                  <span className="text-[10px] text-zinc-500 font-mono block mt-0.5">
                    v2.0 CONSOLE
                  </span>
                </div>
              )}
            </Link>

            {/* Mobile close button */}
            <button
              onClick={() => setMobileOpen(false)}
              className="lg:hidden p-1 text-zinc-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="p-2 space-y-1 mt-2">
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
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-mono font-medium transition ${
                    isActive
                      ? "bg-zinc-800/80 text-white border border-zinc-700/80 shadow-sm"
                      : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/60 border border-transparent"
                  } ${collapsed ? "lg:justify-center px-0" : ""}`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? "text-emerald-400" : "text-zinc-400"
                    }`}
                  />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </nav>

          {/* Active Corridors Pill (when expanded) */}
          {!collapsed && (
            <div className="px-3 py-4 mt-2">
              <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 block mb-2 px-1">
                Active Corridors
              </span>
              <div className="space-y-1 text-[11px] font-mono text-zinc-400">
                <div className="flex items-center justify-between px-2 py-1.5 rounded bg-[#111827] border border-zinc-800">
                  <span className="flex items-center gap-1.5">
                    <MapPin className="w-3 h-3 text-emerald-400" />
                    Delhi-NCR Hub
                  </span>
                  <span className="text-[9px] text-emerald-400 bg-emerald-950/80 px-1.5 py-0.2 rounded border border-emerald-800/80">
                    6 Nodes
                  </span>
                </div>
                <div className="flex items-center justify-between px-2 py-1.5 rounded bg-[#111827] border border-zinc-800">
                  <span className="flex items-center gap-1.5">
                    <MapPin className="w-3 h-3 text-blue-400" />
                    Mumbai-Pune
                  </span>
                  <span className="text-[9px] text-blue-400 bg-blue-950/80 px-1.5 py-0.2 rounded border border-blue-800/80">
                    6 Nodes
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Metadata & Collapse Toggle */}
        <div className="p-3 border-t border-zinc-800 text-[11px] font-mono text-zinc-500">
          {!collapsed && (
            <div className="mb-3 space-y-1 px-1">
              <div className="text-[10px] text-zinc-400">AERB SC/MED-2 Gated</div>
              <div className="text-[9px] text-zinc-600">Strictly Advisory Support</div>
            </div>
          )}

          <div className="flex items-center justify-between pt-1">
            <Link
              href="/"
              className={`hover:text-zinc-300 flex items-center gap-1 ${
                collapsed ? "hidden" : "block"
              }`}
            >
              <span>← Landing Page</span>
            </Link>

            {/* Desktop Collapse Toggle */}
            <button
              onClick={() => setCollapsed(!collapsed)}
              title={collapsed ? "Expand Sidebar" : "Collapse Sidebar"}
              className="hidden lg:flex p-1 rounded hover:bg-zinc-800 text-zinc-400 hover:text-white ml-auto"
            >
              {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
