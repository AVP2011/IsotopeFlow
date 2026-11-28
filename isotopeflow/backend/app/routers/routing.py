"""
Decay-Aware Vehicle Routing Router — /api/v1/routing
"""

from __future__ import annotations

from typing import Any, Dict, List, Optional

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field

from app.services.decay_engine import KNOWN_ISOTOPES
from app.services.routing_network import (
    DELHI_NCR_DEPOT,
    DELHI_NCR_HOSPITALS,
    MUMBAI_PUNE_DEPOT,
    MUMBAI_PUNE_HOSPITALS,
    HospitalLocation,
    LogisticsNetwork,
)
from app.services.vrp_decay import (
    DeliveryStop,
    VRPSolverConfig,
    VRPTWDecaySolver,
    run_corridor_benchmark,
)

router = APIRouter(prefix="/routing", tags=["Decay-Aware Vehicle Routing (VRPTW-D)"])


class StopRequest(BaseModel):
    hospital_id: str
    clinical_activity_required_mbq: float = Field(..., gt=0.0)
    time_window_late_min: float = Field(180.0, gt=0.0)
    transport_index: float = Field(1.5, ge=0.0)


class SolveRouteRequest(BaseModel):
    corridor: str = Field("DELHI_NCR", description="'DELHI_NCR' or 'MUMBAI_PUNE'")
    isotope_code: str = "Tc-99m"
    stops: Optional[List[StopRequest]] = None
    max_vehicle_ti: float = Field(10.0, description="AERB vehicle TI capacity (default 10.0)")
    algorithm: str = Field("VRPTW_D", description="'VRPTW_D', 'DISTANCE_ONLY', or 'EARLIEST_DEADLINE'")


@router.get("/hospitals")
def get_corridor_hospitals(corridor: str = "DELHI_NCR") -> Dict[str, Any]:
    """Returns depot and hospital coordinates and service parameters for an Indian corridor."""
    if corridor.upper() == "DELHI_NCR":
        depot = DELHI_NCR_DEPOT
        hospitals = DELHI_NCR_HOSPITALS
    elif corridor.upper() == "MUMBAI_PUNE":
        depot = MUMBAI_PUNE_DEPOT
        hospitals = MUMBAI_PUNE_HOSPITALS
    else:
        raise HTTPException(status_code=400, detail="Invalid corridor. Use 'DELHI_NCR' or 'MUMBAI_PUNE'.")

    return {
        "corridor": corridor.upper(),
        "depot": {
            "id": depot.id,
            "name": depot.name,
            "city": depot.city,
            "latitude": depot.latitude,
            "longitude": depot.longitude,
        },
        "hospitals": [
            {
                "id": h.id,
                "name": h.name,
                "city": h.city,
                "latitude": h.latitude,
                "longitude": h.longitude,
                "service_time_min": h.service_time_min,
            }
            for h in hospitals
        ],
    }


@router.post("/solve")
def solve_routing(req: SolveRouteRequest) -> Dict[str, Any]:
    """
    Solves multi-stop routing taking into account physical radioactive decay,
    and returns exact back-calculated vial dispatch activity for each stop.
    """
    if req.isotope_code not in KNOWN_ISOTOPES:
        raise HTTPException(status_code=404, detail=f"Isotope '{req.isotope_code}' not found.")

    iso = KNOWN_ISOTOPES[req.isotope_code]

    if req.corridor.upper() == "DELHI_NCR":
        depot = DELHI_NCR_DEPOT
        hospital_pool = {h.id: h for h in DELHI_NCR_HOSPITALS}
    elif req.corridor.upper() == "MUMBAI_PUNE":
        depot = MUMBAI_PUNE_DEPOT
        hospital_pool = {h.id: h for h in MUMBAI_PUNE_HOSPITALS}
    else:
        raise HTTPException(status_code=400, detail="Corridor must be 'DELHI_NCR' or 'MUMBAI_PUNE'.")

    network = LogisticsNetwork(depot, list(hospital_pool.values()))
    config = VRPSolverConfig(max_vehicle_ti=req.max_vehicle_ti)
    solver = VRPTWDecaySolver(network, isotope=iso, config=config)

    # Prepare delivery stops
    stops: List[DeliveryStop] = []
    if req.stops:
        for s in req.stops:
            h = hospital_pool.get(s.hospital_id)
            if h:
                stops.append(
                    DeliveryStop(
                        hospital=h,
                        clinical_activity_required_mbq=s.clinical_activity_required_mbq,
                        time_window_late_min=s.time_window_late_min,
                        transport_index=s.transport_index,
                    )
                )
    else:
        # Default all corridor hospitals
        for h in list(hospital_pool.values())[:4]:
            stops.append(
                DeliveryStop(
                    hospital=h,
                    clinical_activity_required_mbq=550.0 if req.isotope_code == "Tc-99m" else 370.0,
                    time_window_late_min=180.0,
                    transport_index=1.5,
                )
            )

    if req.algorithm.upper() == "DISTANCE_ONLY":
        sol = solver.solve_distance_only(stops)
    elif req.algorithm.upper() == "EARLIEST_DEADLINE":
        sol = solver.solve_earliest_deadline_first(stops)
    else:
        sol = solver.solve_vrptw_decay(stops)

    return {
        "corridor": req.corridor.upper(),
        "isotope_code": req.isotope_code,
        "algorithm": sol.algorithm_name,
        "is_feasible": sol.is_feasible,
        "total_distance_km": sol.total_distance_km,
        "total_transit_time_min": sol.total_transit_time_min,
        "total_dispatch_activity_mbq": sol.total_dispatch_activity_mbq,
        "total_delivered_activity_mbq": sol.total_delivered_activity_mbq,
        "total_wasted_decay_mbq": sol.total_wasted_decay_mbq,
        "total_vehicle_ti": sol.total_vehicle_ti,
        "max_vehicle_ti_limit": sol.max_vehicle_ti_limit,
        "total_cost_inr": sol.total_cost_inr,
        "violations": sol.violations,
        "stops": [
            {
                "stop_id": v.stop_id,
                "hospital_name": v.hospital_name,
                "arrival_time_min": v.arrival_time_min,
                "departure_time_min": v.departure_time_min,
                "clinical_required_mbq": v.clinical_required_mbq,
                "required_dispatch_activity_mbq": v.required_dispatch_activity_mbq,
                "decay_loss_mbq": v.decay_loss_mbq,
                "is_decay_deadline_violated": v.is_decay_deadline_violated,
                "is_time_window_violated": v.is_time_window_violated,
                "transport_index": v.transport_index,
            }
            for v in sol.stops
        ],
    }


@router.get("/corridor-benchmark")
def get_corridor_benchmark(
    corridor: str = "DELHI_NCR",
    isotope_code: str = "Tc-99m",
) -> Dict[str, Any]:
    """Runs a 3-way benchmark (Distance-Only vs EDF vs VRPTW-D) on the specified corridor."""
    if corridor.upper() == "DELHI_NCR":
        depot = DELHI_NCR_DEPOT
        hospitals = DELHI_NCR_HOSPITALS
        stops = [
            DeliveryStop(h, clinical_activity_required_mbq=550.0, time_window_late_min=180.0, transport_index=1.5)
            for h in hospitals[:4]
        ]
    elif corridor.upper() == "MUMBAI_PUNE":
        depot = MUMBAI_PUNE_DEPOT
        hospitals = MUMBAI_PUNE_HOSPITALS
        stops = [
            DeliveryStop(h, clinical_activity_required_mbq=1850.0, time_window_late_min=360.0, transport_index=2.0)
            for h in hospitals[:4]
        ]
    else:
        raise HTTPException(status_code=400, detail="Invalid corridor.")

    iso = KNOWN_ISOTOPES.get(isotope_code, KNOWN_ISOTOPES["Tc-99m"])
    network = LogisticsNetwork(depot, hospitals)
    bench = run_corridor_benchmark(network, stops, iso, corridor_name=f"{corridor.upper()} Benchmark")

    return {
        "corridor": corridor.upper(),
        "isotope": iso.symbol,
        "summary_table": bench.summary_table(),
        "results": {
            "baseline_distance": bench.baseline_distance.summary_row(),
            "baseline_edf": bench.baseline_edf.summary_row(),
            "proposed_vrptw_d": bench.proposed_vrptw_d.summary_row(),
        },
    }
