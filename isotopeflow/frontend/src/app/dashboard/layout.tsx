import React from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Operations Console — IsotopeFlow v2.0",
  description:
    "Live clinical radioisotope dispatch logistics, VRPTW-D solver, quantile forecasting, and AERB waste intelligence console.",
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="min-h-screen bg-[#0B0F19] text-zinc-100">{children}</div>;
}
