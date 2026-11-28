import React from "react";

interface MetricCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  badge?: string;
  badgeColor?: "emerald" | "amber" | "rose" | "blue" | "zinc";
  icon?: React.ReactNode;
  gauge?: {
    value: number;
    max: number;
    label?: string;
    color?: string;
  };
}

export function MetricCard({
  title,
  value,
  subtitle,
  badge,
  badgeColor = "zinc",
  icon,
  gauge,
}: MetricCardProps) {
  const badgeClasses = {
    emerald: "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400",
    amber: "bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-400",
    rose: "bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-400",
    blue: "bg-blue-50 dark:bg-blue-950/60 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-400",
    zinc: "bg-slate-100 dark:bg-zinc-800 border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-300",
  }[badgeColor];

  // SVG Radial Gauge calculation
  let strokeDashoffset = 0;
  const radius = 22;
  const circumference = 2 * Math.PI * radius;
  if (gauge) {
    const fraction = Math.min(Math.max(gauge.value / gauge.max, 0), 1);
    strokeDashoffset = circumference * (1 - fraction);
  }

  return (
    <div className="p-5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-zinc-800 shadow-xs flex flex-col justify-between hover:border-slate-300 dark:hover:border-zinc-700 transition">
      <div className="flex items-center justify-between gap-2 mb-3">
        <span className="text-xs font-semibold text-slate-500 dark:text-zinc-400 uppercase tracking-wider font-sans">
          {title}
        </span>
        {icon && <span className="text-slate-400 dark:text-zinc-400">{icon}</span>}
      </div>

      <div className="flex items-baseline justify-between gap-3">
        <div>
          <div className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white font-mono tabular-nums tracking-tight">
            {value}
          </div>
          {subtitle && (
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1 font-sans">
              {subtitle}
            </p>
          )}
        </div>

        {gauge && (
          <div className="relative w-14 h-14 shrink-0 flex items-center justify-center">
            <svg className="w-14 h-14 -rotate-90 transform" viewBox="0 0 54 54">
              <circle
                cx="27"
                cy="27"
                r={radius}
                className="stroke-slate-200 dark:stroke-zinc-800"
                strokeWidth="4"
                fill="transparent"
              />
              <circle
                cx="27"
                cy="27"
                r={radius}
                className={gauge.color || "stroke-emerald-500"}
                strokeWidth="4"
                fill="transparent"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
              />
            </svg>
            <span className="absolute text-[11px] font-mono tabular-nums text-slate-700 dark:text-zinc-300 font-bold">
              {gauge.label || `${Math.round((gauge.value / gauge.max) * 100)}%`}
            </span>
          </div>
        )}
      </div>

      {badge && (
        <div className="mt-3.5 pt-3 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-between">
          <span className={`text-[10px] font-mono font-medium px-2.5 py-0.5 rounded-full border ${badgeClasses}`}>
            {badge}
          </span>
        </div>
      )}
    </div>
  );
}
