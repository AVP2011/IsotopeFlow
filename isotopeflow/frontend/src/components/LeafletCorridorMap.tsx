"use client";

import React, { useEffect, useMemo, useState } from "react";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  Circle,
  useMap,
} from "react-leaflet";
import { SolvedRoute } from "@/lib/api";
import { useTheme } from "@/context/ThemeContext";

interface NodePoint {
  id: string;
  name: string;
  city: string;
  lat: number;
  lng: number;
  isDepot?: boolean;
}

// Delhi-NCR corridor coordinates
const DELHI_NODES: NodePoint[] = [
  { id: "DEPOT", name: "Okhla Cyclotron Hub", city: "New Delhi", lat: 28.5283, lng: 77.2750, isDepot: true },
  { id: "AIIMS", name: "AIIMS New Delhi", city: "New Delhi", lat: 28.5672, lng: 77.2100 },
  { id: "SAFDARJUNG", name: "Safdarjung Hospital", city: "New Delhi", lat: 28.5701, lng: 77.2065 },
  { id: "MAX_SAKET", name: "Max Super Speciality", city: "Saket", lat: 28.5276, lng: 77.2132 },
  { id: "FORTIS_GGN", name: "Fortis Memorial", city: "Gurugram", lat: 28.4595, lng: 77.0725 },
  { id: "MEDANTA_GGN", name: "Medanta - The Medicity", city: "Gurugram", lat: 28.4385, lng: 77.0425 },
];

// Mumbai-Pune corridor coordinates
const MUMBAI_NODES: NodePoint[] = [
  { id: "DEPOT", name: "BRIT Radiopharmacy Hub", city: "Parel, Mumbai", lat: 18.9986, lng: 72.8436, isDepot: true },
  { id: "TMH", name: "Tata Memorial Hospital", city: "Parel", lat: 19.0041, lng: 72.8430 },
  { id: "KEM", name: "KEM Hospital", city: "Parel", lat: 19.0033, lng: 72.8421 },
  { id: "ACTREC", name: "ACTREC Cancer Center", city: "Navi Mumbai", lat: 19.0435, lng: 73.0722 },
  { id: "RUBY_HALL", name: "Ruby Hall Clinic", city: "Pune", lat: 18.5312, lng: 73.8767 },
  { id: "JEHANGIR", name: "Jehangir Hospital", city: "Pune", lat: 18.5290, lng: 73.8745 },
];

// Custom HTML Markers matching rich black & white aesthetic
function createMarkerIcon(label: string, isDepot?: boolean, isLate?: boolean, isDark = true) {
  let bg = isDark ? "#18181B" : "#FFFFFF";
  let border = isDark ? "#3F3F46" : "#E4E4E7";
  let text = isDark ? "#FAFAFA" : "#09090B";
  let dot = isDark ? "#FFFFFF" : "#000000";

  if (isDepot) {
    bg = isDark ? "#FFFFFF" : "#000000";
    border = isDark ? "#FFFFFF" : "#000000";
    text = isDark ? "#000000" : "#FFFFFF";
    dot = isDark ? "#000000" : "#FFFFFF";
  } else if (isLate) {
    bg = isDark ? "#000000" : "#000000";
    border = isDark ? "#FAFAFA" : "#000000";
    text = "#FFFFFF";
    dot = "#FAFAFA";
  }

  return L.divIcon({
    className: "leaflet-custom-marker",
    html: `
      <div style="
        background: ${bg};
        border: 1.5px solid ${border};
        color: ${text};
        border-radius: 8px;
        padding: 3px 9px;
        font-family: inherit;
        font-size: 11px;
        font-weight: 600;
        box-shadow: ${isDark ? "0 4px 16px rgba(0,0,0,0.8)" : "0 4px 12px rgba(0,0,0,0.1)"};
        white-space: nowrap;
        transform: translate(-50%, -50%);
        display: inline-flex;
        align-items: center;
        gap: 6px;
      ">
        <span style="width: 6px; height: 6px; border-radius: 50%; background: ${dot};"></span>
        ${label}
      </div>
    `,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

// Controller to auto-pan and fit bounds when corridor changes
function MapViewController({ center, zoom }: { center: [number, number]; zoom: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, zoom, { animate: true });
  }, [center, zoom, map]);
  return null;
}

// Leaflet.heat integration layer using ESM HeatLayer
function HeatmapLayer({ points, isDark = true }: { points: [number, number, number][]; isDark?: boolean }) {
  const map = useMap();

  useEffect(() => {
    if (!map || typeof window === "undefined" || points.length === 0) return;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let heatLayerInstance: any = null;
    let cancelled = false;

    // Dynamically import ESM HeatLayer from leaflet.heat
    import("leaflet.heat")
      .then((mod) => {
        if (cancelled || !map) return;
        const HeatLayerClass = mod.HeatLayer;
        if (HeatLayerClass) {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          heatLayerInstance = new (HeatLayerClass as any)(points, {
            radius: 32,
            blur: 20,
            maxZoom: 13,
            max: 1.0,
            minOpacity: 0.3,
            gradient: isDark
              ? {
                  0.2: "#3F3F46",
                  0.5: "#71717A",
                  0.8: "#D4D4D8",
                  1.0: "#FFFFFF",
                }
              : {
                  0.2: "#A1A1AA",
                  0.5: "#71717A",
                  0.8: "#3F3F46",
                  1.0: "#000000",
                },
          });
          heatLayerInstance.addTo(map);
        }
      })
      .catch((err) => {
        console.warn("Leaflet.heat layer warning:", err);
      });

    return () => {
      cancelled = true;
      if (heatLayerInstance && map) {
        try {
          map.removeLayer(heatLayerInstance);
        } catch {
          // ignore cleanup error if map already torn down
        }
      }
    };
  }, [map, points, isDark]);

  return null;
}

interface LeafletCorridorMapProps {
  corridor: string;
  isotope: string;
  routes: SolvedRoute[];
}

export default function LeafletCorridorMap({
  corridor,
  isotope,
  routes,
}: LeafletCorridorMapProps) {
  const { theme } = useTheme();
  const isDark = theme !== "light";

  const nodes = corridor === "delhi_ncr" ? DELHI_NODES : MUMBAI_NODES;

  const { center, zoom } = useMemo(() => {
    if (corridor === "delhi_ncr") {
      return { center: [28.52, 77.16] as [number, number], zoom: 11 };
    }
    return { center: [18.78, 73.35] as [number, number], zoom: 9 };
  }, [corridor]);

  const depot = nodes.find((n) => n.isDepot) || nodes[0];
  const primaryRoute = routes?.[0];
  const stops = primaryRoute?.stops || [];

  // Polyline positions: Depot -> Stop 1 -> Stop 2 -> ... -> Depot
  const routePositions = useMemo(() => {
    const pts: [number, number][] = [[depot.lat, depot.lng]];
    stops.forEach((stop) => {
      const match = nodes.find((n) => stop.hospital_name.includes(n.name.split(" ")[0]));
      if (match) {
        pts.push([match.lat, match.lng]);
      }
    });
    pts.push([depot.lat, depot.lng]);
    return pts;
  }, [depot, stops, nodes]);

  // Generate heatmap points with decay heat intensity along stops & legs
  const heatmapPoints = useMemo(() => {
    const pts: [number, number, number][] = [];

    // Depot origin has peak dispatch radiation heat (intensity 1.0)
    pts.push([depot.lat, depot.lng, 1.0]);

    stops.forEach((stop, idx) => {
      const match = nodes.find((n) => stop.hospital_name.includes(n.name.split(" ")[0]));
      if (match) {
        // Activity concentration intensity scaled based on decay
        const intensity = Math.max(0.35, 0.9 - idx * 0.08);
        pts.push([match.lat, match.lng, intensity]);

        // Interpolated midpoints along transit leg
        const prev = idx === 0 ? depot : nodes.find((n) => stops[idx - 1]?.hospital_name.includes(n.name.split(" ")[0])) || depot;
        const midLat = (prev.lat + match.lat) / 2;
        const midLng = (prev.lng + match.lng) / 2;
        pts.push([midLat, midLng, intensity * 0.7]);
      }
    });

    return pts;
  }, [depot, stops, nodes]);

  // Select Carto tile based on current theme
  const tileUrl = isDark
    ? "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
    : "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png";

  return (
    <div className="relative w-full h-[380px] rounded-xl overflow-hidden border border-slate-200 dark:border-zinc-800 bg-slate-100 dark:bg-[#090D16]">
      <MapContainer
        center={center}
        zoom={zoom}
        scrollWheelZoom={false}
        className="w-full h-full z-10"
        style={{ background: isDark ? "#09090B" : "#F8FAFC" }}
      >
        <MapViewController center={center} zoom={zoom} />

        {/* CARTO Basemap Tiles (Dark Matter in dark mode, Positron in light mode) */}
        <TileLayer
          key={tileUrl}
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
          url={tileUrl}
          subdomains="abcd"
          maxZoom={19}
        />

        {/* Leaflet.heat Decay Heatmap Layer */}
        <HeatmapLayer points={heatmapPoints} isDark={isDark} />

        {/* Reach Radius from Depot */}
        <Circle
          center={[depot.lat, depot.lng]}
          radius={corridor === "delhi_ncr" ? 18000 : 45000}
          pathOptions={{
            color: isDark ? "#A1A1AA" : "#71717A",
            fillColor: isDark ? "#FFFFFF" : "#000000",
            fillOpacity: 0.03,
            weight: 1,
            dashArray: "4, 6",
          }}
        />

        {/* Optimized Dispatch Delivery Polyline */}
        {routePositions.length > 2 && (
          <Polyline
            positions={routePositions}
            pathOptions={{
              color: isDark ? "#FFFFFF" : "#000000",
              weight: 2,
              opacity: 0.85,
              dashArray: "6, 4",
            }}
          />
        )}

        {/* Depot Hub Marker */}
        <Marker
          position={[depot.lat, depot.lng]}
          icon={createMarkerIcon("DEPOT: " + depot.name.split(" ")[0], true, false, isDark)}
        >
          <Popup>
            <div className="p-1 font-sans text-xs">
              <div className="font-bold text-blue-600 dark:text-blue-400">{depot.name}</div>
              <div className="text-[11px] text-slate-500 dark:text-zinc-400 mt-1">Origin Radiopharmacy Hub</div>
              <div className="text-[10px] text-slate-600 dark:text-zinc-500 mt-0.5 font-mono">
                Dispatch A₀: {Math.round(primaryRoute?.initial_dispatch_mbq || 0).toLocaleString()} MBq
              </div>
            </div>
          </Popup>
        </Marker>

        {/* Hospital Stop Markers */}
        {nodes
          .filter((n) => !n.isDepot)
          .map((hospital) => {
            const stop = stops.find((s) => s.hospital_name.includes(hospital.name.split(" ")[0]));
            const isLate = stop ? !stop.is_on_time : false;
            const label = stop ? `#${stop.stop_index} ${hospital.name.split(" ")[0]}` : hospital.name.split(" ")[0];

            return (
              <Marker
                key={hospital.id}
                position={[hospital.lat, hospital.lng]}
                icon={createMarkerIcon(label, false, isLate, isDark)}
              >
                <Popup>
                  <div className="p-1 font-sans text-xs">
                    <div className="font-bold text-black dark:text-white">{hospital.name}</div>
                    <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">City: {hospital.city}</div>
                    {stop && (
                      <div className="mt-1.5 space-y-1 text-[11px] border-t border-zinc-200 dark:border-zinc-800 pt-1.5 font-mono tabular-nums">
                        <div>Arrival: <span className="font-semibold text-black dark:text-white">{stop.arrival_time_formatted}</span></div>
                        <div>Delivered: <span className="font-bold text-black dark:text-white">{Math.round(stop.delivered_activity_mbq).toLocaleString()} MBq</span></div>
                        <div>Decay Loss: <span className="text-zinc-600 dark:text-zinc-400">-{Math.round(stop.decay_loss_mbq).toLocaleString()} MBq</span></div>
                        <div className="text-zinc-500 dark:text-zinc-400">Window: {stop.time_window}</div>
                      </div>
                    )}
                  </div>
                </Popup>
              </Marker>
            );
          })}
      </MapContainer>
    </div>
  );
}
