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
    emerald: "bg-emerald-950/60 border-emerald-800/80 text-emerald-400",
    amber: "bg-amber-950/60 border-amber-800/80 text-amber-400",
    rose: "bg-rose-950/60 border-rose-800/80 text-rose-400",
    blue: "bg-blue-950/60 border-blue-800/80 text-blue-400",
    zinc: "bg-zinc-800/80 border-zinc-700/80 text-zinc-300",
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
    <div className="p-4 rounded-xl bg-[#111827] border border-zinc-800/90 shadow-sm flex flex-col justify-between hover:border-zinc-700 transition">
      <div className="flex items-center justify-between gap-2 mb-2">
        <span className="text-xs font-medium text-zinc-400 tracking-wide">{title}</span>
        {icon && <span className="text-zinc-400">{icon}</span>}
      </div>

      <div className="flex items-baseline justify-between gap-3">
        <div>
          <div className="text-2xl font-bold text-white font-mono tabular-nums tracking-tight">
            {value}
          </div>
          {subtitle && (
            <p className="text-[11px] text-zinc-500 mt-1 font-mono tracking-tight">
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
                className="stroke-zinc-800"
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
            <span className="absolute text-[10px] font-mono tabular-nums text-zinc-300 font-semibold">
              {gauge.label || `${Math.round((gauge.value / gauge.max) * 100)}%`}
            </span>
          </div>
        )}
      </div>

      {badge && (
        <div className="mt-3 pt-2.5 border-t border-zinc-800/80 flex items-center justify-between">
          <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${badgeClasses}`}>
            {badge}
          </span>
        </div>
      )}
    </div>
  );
}
