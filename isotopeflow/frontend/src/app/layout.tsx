import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "IsotopeFlow v2.0 — Nuclear Medicine Logistics & Decision Support",
  description:
    "India-Adapted AI-Enabled Medical Radioisotope Supply-Chain Planning, Bateman Decay Physics, VRPTW-D Routing, and AERB Waste Compliance Dossier.",
  keywords: [
    "Radioisotope Logistics",
    "Nuclear Medicine",
    "Bateman Equation",
    "VRPTW-D",
    "AERB Compliance",
    "Technetium-99m",
    "Fluorine-18",
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full dark`}
    >
      <body className="min-h-full bg-[#080C15] text-slate-100 antialiased selection:bg-cyan-500/30 selection:text-cyan-200">
        {children}
      </body>
    </html>
  );
}
