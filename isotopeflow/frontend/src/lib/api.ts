/**
 * IsotopeFlow v2.0 — API Client Library
 * ====================================
 * Connects 100% to live FastAPI backend endpoints with environment-driven base URL.
 * Handles timeouts, network failures, and typed responses cleanly.
 */

export const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

// Derive root URL for health checks (e.g., http://localhost:8000)
export const ROOT_BASE = API_BASE.replace(/\/api\/v1\/?$/, "");

// -----------------------------------------------------------------------------
// Interfaces & Types
// -----------------------------------------------------------------------------

export interface SystemHealth {
  status: "ok" | "degraded" | "offline";
  database: string;
  environment: string;
  version: string;
  error?: string;
}

export interface IsotopeInfo {
  isotope: string;
  half_life_hours: number;
  decay_constant_lambda: number;
  decay_constant_per_second: number;
}

export interface DecayCalculationResponse {
  isotope: string;
  initial_activity_mbq: number;
  elapsed_hours: number;
  half_life_hours: number;
  decay_constant_lambda: number;
  remaining_activity_mbq: number;
  fraction_remaining: number;
  percent_decayed: number;
}

export interface GeneratorTimePoint {
  hours: number;
  mo99_activity_mbq: number;
  tc99m_activity_mbq: number;
  ratio: number;
}

export interface GeneratorIngrowthResponse {
  initial_mo99_mbq: number;
  hours: number;
  steps: number;
  peak_time_hours: number;
  peak_tc99m_mbq: number;
  time_points: GeneratorTimePoint[];
}

export interface ReverseDecayResponse {
  isotope: string;
  required_activity_mbq: number;
  transit_hours: number;
  half_life_hours: number;
  dispatch_activity_mbq: number;
  decay_loss_mbq: number;
  loss_percentage: number;
}

export interface ForecastStep {
  forecast_date: string;
  horizon_step: number;
  q10_mbq: number;
  q50_mbq: number;
  q90_mbq: number;
}

export interface ForecastResponse {
  hospital_id: string;
  isotope: string;
  horizon_days: number;
  model_version: string;
  predictions: ForecastStep[];
}

export interface MetricDetail {
  pinball_loss_q10: number;
  pinball_loss_q50: number;
  pinball_loss_q90: number;
  mean_pinball_loss: number;
  picp_coverage_percentage: number;
  mpiw_bandwidth_mbq: number;
  mae_q50_mbq: number;
}

export interface ForecastBenchmarkResponse {
  target_isotope: string;
  holdout_records: number;
  models: Record<string, MetricDetail>;
}

export interface InventoryEvaluationResponse {
  isotope: string;
  hospital_id: string;
  current_stock_mbq: number;
  incoming_pipeline_mbq: number;
  effective_stock_mbq: number;
  q50_lead_demand_mbq: number;
  q90_lead_demand_mbq: number;
  safety_stock_raw_mbq: number;
  reorder_point_s: number;
  order_up_to_S: number;
  action: "REORDER" | "HOLD";
  recommended_order_mbq: number;
  rationale: string;
  parameters: {
    half_life_hours: number;
    lambda_per_hour: number;
    review_period_hours: number;
    lead_time_hours: number;
  };
}

export interface MonteCarloPolicyStat {
  mean_cost_inr: number;
  std_cost_inr: number;
  mean_service_level: number;
  mean_waste_percentage: number;
  mean_stockouts: number;
}

export interface Inventory30RepResponse {
  replications: number;
  isotope: string;
  horizon_days: number;
  results: {
    P1_Unadjusted: MonteCarloPolicyStat;
    P2_Deterministic: MonteCarloPolicyStat;
    P3_DecayAdjusted_sS: MonteCarloPolicyStat;
  };
  comparison: {
    waste_reduction_vs_P1_pct: number;
    waste_reduction_vs_P2_pct: number;
    cost_reduction_vs_P1_pct: number;
    cost_reduction_vs_P2_pct: number;
    service_level_P3_pct: number;
  };
}

export interface HospitalStop {
  id: string;
  name: string;
  city: string;
  demand_mbq: number;
  time_window_start_h: number;
  time_window_end_h: number;
  clinical_priority: number;
}

export interface RouteStopDetail {
  stop_index: number;
  hospital_id: string;
  hospital_name: string;
  city: string;
  arrival_time_hours: number;
  arrival_time_formatted: string;
  time_window: string;
  delivered_activity_mbq: number;
  required_dispatch_activity_mbq: number;
  decay_loss_mbq: number;
  is_on_time: boolean;
  transit_time_from_prev_hours: number;
}

export interface SolvedRoute {
  vehicle_id: number;
  stops_count: number;
  total_distance_km: number;
  total_transit_hours: number;
  vehicle_ti: number;
  max_ti_limit: number;
  ti_compliant: boolean;
  initial_dispatch_mbq: number;
  delivered_mbq: number;
  decay_loss_mbq: number;
  stops: RouteStopDetail[];
}

export interface RoutingSolveResponse {
  corridor: string;
  isotope: string;
  total_hospitals_served: number;
  total_distance_km: number;
  total_transit_time_hours: number;
  max_vehicle_ti: number;
  total_initial_dispatch_mbq: number;
  total_delivered_mbq: number;
  total_decay_loss_mbq: number;
  decay_loss_percentage: number;
  routes: SolvedRoute[];
}

export interface CorridorBenchmarkMethodResult {
  total_distance_km: number;
  total_transit_time_hours: number;
  total_delivered_mbq: number;
  total_initial_dispatch_mbq: number;
  total_decay_loss_mbq: number;
  decay_loss_percentage: number;
  on_time_stops: number;
  total_stops: number;
  on_time_percentage: number;
  vehicle_ti: number;
  ti_compliant: boolean;
}

export interface CorridorBenchmarkResponse {
  delhi_ncr: Record<string, CorridorBenchmarkMethodResult>;
  mumbai_pune: Record<string, CorridorBenchmarkMethodResult>;
}

export interface WasteClassificationResponse {
  lot_id: string;
  isotope: string;
  activity_concentration_bq_g: number;
  clearance_level_bq_g: number;
  is_below_clearance: boolean;
  clearance_time_remaining_hours: number;
  clearance_time_remaining_days: number;
  projected_clearance_date: string;
  recommended_stream: string;
  regulatory_status: string;
  escalation_level: "STANDARD_RSO_REVIEW" | "URGENT_ANOMALY_ESCALATION";
  human_review_required: true;
  rso_action_instructions: string;
  compliance_notes: string[];
}

export interface ClearanceLevelItem {
  isotope: string;
  half_life: string;
  clearance_level_bq_g: number;
  aerb_reference: string;
  standard_stream: string;
}

// -----------------------------------------------------------------------------
// Fetch Helper
// -----------------------------------------------------------------------------

async function fetchApi<T>(path: string, options?: RequestInit): Promise<T> {
  const url = `${API_BASE}${path.startsWith("/") ? path : `/${path}`}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options?.headers || {}),
    },
    // Avoid caching live API responses
    cache: "no-store",
  });

  if (!response.ok) {
    let errorDetail = `HTTP ${response.status} ${response.statusText}`;
    try {
      const errorJson = await response.json();
      if (errorJson.detail) {
        errorDetail = typeof errorJson.detail === "string" ? errorJson.detail : JSON.stringify(errorJson.detail);
      }
    } catch {
      // ignore parse error
    }
    throw new Error(errorDetail);
  }

  return response.json();
}

// -----------------------------------------------------------------------------
// API Functions
// -----------------------------------------------------------------------------

export const api = {
  /**
   * Health check to detect backend liveness & database status.
   */
  async checkHealth(): Promise<SystemHealth> {
    try {
      // First try /api/v1/health, fallback to root /health
      const res = await fetch(`${API_BASE}/health`, { cache: "no-store", signal: AbortSignal.timeout(4000) })
        .catch(() => fetch(`${ROOT_BASE}/health`, { cache: "no-store", signal: AbortSignal.timeout(4000) }));
      
      if (!res.ok) {
        return {
          status: "offline",
          database: "unknown",
          environment: "unknown",
          version: "unknown",
          error: `HTTP ${res.status}`,
        };
      }
      return await res.json();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Connection failed";
      return {
        status: "offline",
        database: "disconnected",
        environment: "unknown",
        version: "unknown",
        error: msg,
      };
    }
  },

  /**
   * 1. Decay & Bateman Endpoints
   */
  async getIsotopes(): Promise<{ isotopes: IsotopeInfo[] }> {
    return fetchApi<{ isotopes: IsotopeInfo[] }>("/decay/isotopes");
  },

  async calculateDecay(
    isotope: string,
    initialActivityMbq: number,
    elapsedHours: number
  ): Promise<DecayCalculationResponse> {
    return fetchApi<DecayCalculationResponse>("/decay/calculate", {
      method: "POST",
      body: JSON.stringify({
        isotope,
        initial_activity_mbq: initialActivityMbq,
        elapsed_hours: elapsedHours,
      }),
    });
  },

  async getGeneratorIngrowth(
    initialMo99Mbq: number = 37000.0,
    hours: number = 72.0,
    steps: number = 72
  ): Promise<GeneratorIngrowthResponse> {
    return fetchApi<GeneratorIngrowthResponse>("/decay/generator-ingrowth", {
      method: "POST",
      body: JSON.stringify({
        initial_mo99_mbq: initialMo99Mbq,
        hours,
        steps,
      }),
    });
  },

  async backCalculateDecay(
    isotope: string,
    requiredActivityMbq: number,
    transitHours: number
  ): Promise<ReverseDecayResponse> {
    return fetchApi<ReverseDecayResponse>("/decay/back-calculate", {
      method: "POST",
      body: JSON.stringify({
        isotope,
        required_activity_mbq: requiredActivityMbq,
        transit_hours: transitHours,
      }),
    });
  },

  /**
   * 2. Forecasting & Demand
   */
  async getForecastPredictions(
    hospitalId: string = "AIIMS_DELHI",
    isotope: string = "Tc-99m",
    horizonDays: number = 7
  ): Promise<ForecastResponse> {
    return fetchApi<ForecastResponse>("/forecast/predict", {
      method: "POST",
      body: JSON.stringify({
        hospital_id: hospitalId,
        isotope,
        horizon_days: horizonDays,
      }),
    });
  },

  async getForecastBenchmark(): Promise<ForecastBenchmarkResponse> {
    return fetchApi<ForecastBenchmarkResponse>("/forecast/benchmark");
  },

  /**
   * 3. Inventory & Policy
   */
  async evaluateInventory(
    isotope: string = "Tc-99m",
    hospitalId: string = "AIIMS_DELHI",
    currentStockMbq: number = 8500.0,
    incomingPipelineMbq: number = 0.0
  ): Promise<InventoryEvaluationResponse> {
    return fetchApi<InventoryEvaluationResponse>("/inventory/evaluate", {
      method: "POST",
      body: JSON.stringify({
        isotope,
        hospital_id: hospitalId,
        current_stock_mbq: currentStockMbq,
        incoming_pipeline_mbq: incomingPipelineMbq,
      }),
    });
  },

  async getInventory30RepBenchmark(): Promise<Inventory30RepResponse> {
    return fetchApi<Inventory30RepResponse>("/inventory/benchmark-30rep");
  },

  /**
   * 4. Routing & VRPTW-D
   */
  async getRoutingHospitals(corridor: string = "delhi_ncr"): Promise<{ corridor: string; count: number; hospitals: HospitalStop[] }> {
    return fetchApi<{ corridor: string; count: number; hospitals: HospitalStop[] }>(`/routing/hospitals?corridor=${encodeURIComponent(corridor)}`);
  },

  async solveRouting(
    corridor: string = "delhi_ncr",
    isotope: string = "Tc-99m",
    maxVehicleTi: number = 10.0,
    speedKmh: number = 35.0
  ): Promise<RoutingSolveResponse> {
    return fetchApi<RoutingSolveResponse>("/routing/solve", {
      method: "POST",
      body: JSON.stringify({
        corridor,
        isotope,
        max_vehicle_ti: maxVehicleTi,
        speed_kmh: speedKmh,
      }),
    });
  },

  async getCorridorBenchmark(): Promise<CorridorBenchmarkResponse> {
    return fetchApi<CorridorBenchmarkResponse>("/routing/corridor-benchmark");
  },

  /**
   * 5. Waste Intelligence
   */
  async classifyWaste(
    lotId: string,
    isotope: string,
    currentActivityBq: number,
    massGrams: number,
    storageStartDate: string,
    mo99BreakthroughRatio: number = 0.0
  ): Promise<WasteClassificationResponse> {
    return fetchApi<WasteClassificationResponse>("/waste/classify", {
      method: "POST",
      body: JSON.stringify({
        lot_id: lotId,
        isotope,
        current_activity_bq: currentActivityBq,
        mass_grams: massGrams,
        storage_start_date: storageStartDate,
        mo99_breakthrough_ratio: mo99BreakthroughRatio,
      }),
    });
  },

  async getClearanceLevels(): Promise<{ clearance_levels: ClearanceLevelItem[] }> {
    return fetchApi<{ clearance_levels: ClearanceLevelItem[] }>("/waste/clearance-levels");
  },
};
