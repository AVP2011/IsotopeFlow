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
  // Rich Monochrome Badges
  const badgeClasses = {
    emerald: "bg-zinc-100 dark:bg-zinc-900 border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100",
    amber: "bg-zinc-100 dark:bg-zinc-900 border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100",
    rose: "bg-black dark:bg-white border-black dark:border-white text-white dark:text-black font-bold",
    blue: "bg-zinc-100 dark:bg-zinc-900 border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100",
    zinc: "bg-zinc-100 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200",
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
    <div className="p-5 rounded-2xl bg-white dark:bg-[#09090B] border border-zinc-200 dark:border-zinc-800 shadow-xs flex flex-col justify-between hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors">
      <div className="flex items-center justify-between gap-2 mb-3">
        <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider font-sans">
          {title}
        </span>
        {icon && <span className="text-zinc-400 dark:text-zinc-500">{icon}</span>}
      </div>

      <div className="flex items-baseline justify-between gap-3">
        <div>
          <div className="text-2xl sm:text-3xl font-bold text-black dark:text-white font-mono tabular-nums tracking-tight">
            {value}
          </div>
          {subtitle && (
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 font-sans">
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
                className="stroke-zinc-200 dark:stroke-zinc-800"
                strokeWidth="3.5"
                fill="transparent"
              />
              <circle
                cx="27"
                cy="27"
                r={radius}
                className={gauge.color || "stroke-black dark:stroke-white"}
                strokeWidth="3.5"
                fill="transparent"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
              />
            </svg>
            <span className="absolute text-[11px] font-mono tabular-nums text-black dark:text-white font-bold">
              {gauge.label || `${Math.round((gauge.value / gauge.max) * 100)}%`}
            </span>
          </div>
        )}
      </div>

      {badge && (
        <div className="mt-3.5 pt-3 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between">
          <span className={`text-[10px] font-mono px-2.5 py-0.5 rounded-full border ${badgeClasses}`}>
            {badge}
          </span>
        </div>
      )}
    </div>
  );
}
