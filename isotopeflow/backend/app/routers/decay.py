"""
Radioactive Decay & Physics Engine Router — /api/v1/decay
"""

from __future__ import annotations

from typing import Any, Dict, List, Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.services.decay_engine import (
    KNOWN_ISOTOPES,
    compute_activity,
    compute_clearance_time_seconds,
    compute_required_dispatch_activity,
    compute_tc99m_ingrowth,
)


router = APIRouter(prefix="/decay", tags=["Radioactive Decay Physics Engine"])


class BackCalculationRequest(BaseModel):
    required_arrival_activity_mbq: float = Field(..., gt=0.0)
    isotope_symbol: str
    transit_duration_hours: float = Field(..., gt=0.0)


@router.get("/isotopes")
def list_isotopes() -> List[Dict[str, Any]]:
    """Returns all IAEA-verified radioisotopes in registry with physical constants."""
    results = []
    for symbol, iso in KNOWN_ISOTOPES.items():
        results.append({
            "symbol": iso.symbol,
            "half_life_seconds": iso.half_life_seconds,
            "half_life_hours": round(iso.half_life_seconds / 3600.0, 4),
            "decay_mode": iso.decay_mode,
            "lambda_per_second": iso.lambda_per_second,
            "lambda_per_hour": iso.lambda_per_hour,
            "source_reference": iso.source_reference,
        })
    return results


@router.get("/calculate")
def calculate_decay(
    a0_mbq: float,
    isotope_symbol: str,
    elapsed_hours: float,
) -> Dict[str, Any]:
    """Calculates remaining radioactive activity A(t) = A0 * exp(-lambda * t)."""
    if isotope_symbol not in KNOWN_ISOTOPES:
        raise HTTPException(status_code=404, detail=f"Isotope '{isotope_symbol}' not found in registry.")
    if a0_mbq < 0.0 or elapsed_hours < 0.0:
        raise HTTPException(status_code=400, detail="Initial activity and elapsed time must be non-negative.")

    iso = KNOWN_ISOTOPES[isotope_symbol]
    activity = compute_activity(a0_mbq, iso.lambda_per_second, elapsed_hours * 3600.0)
    decayed_mbq = a0_mbq - activity

    return {
        "isotope": iso.symbol,
        "initial_activity_mbq": a0_mbq,
        "elapsed_hours": elapsed_hours,
        "remaining_activity_mbq": round(activity, 4),
        "decayed_activity_mbq": round(decayed_mbq, 4),
        "retention_percentage": round((activity / a0_mbq * 100.0), 2) if a0_mbq > 0 else 0.0,
        "source_reference": iso.source_reference,
    }


@router.get("/generator-ingrowth")
def generator_ingrowth(
    mo99_initial_mbq: float,
    hours_since_elution: float,
    elution_efficiency: float = 0.95,
) -> Dict[str, Any]:
    """
    Simulates Bateman parent-daughter decay and daughter ingrowth (Mo-99 -> Tc-99m)
    inside a clinical technetium generator.
    """
    if mo99_initial_mbq < 0.0 or hours_since_elution < 0.0:
        raise HTTPException(status_code=400, detail="Inputs must be non-negative.")
    if not (0.0 < elution_efficiency <= 1.0):
        raise HTTPException(status_code=400, detail="Elution efficiency must be between 0.0 and 1.0.")

    res = compute_tc99m_ingrowth(
        mo99_at_elution_mbq=mo99_initial_mbq,
        t_since_elution_hours=hours_since_elution,
        elution_efficiency=elution_efficiency,
    )
    return {
        "mo99_initial_mbq": mo99_initial_mbq,
        "hours_since_elution": hours_since_elution,
        "elution_efficiency": elution_efficiency,
        "tc99m_theoretical_mbq": round(res.tc99m_activity_mbq, 2),
        "tc99m_elutable_mbq": round(res.tc99m_elutable_mbq, 2),
        "mo99_remaining_mbq": round(res.mo99_remaining_mbq, 2),
        "peak_ingrowth_time_hours": 22.85,
    }


@router.post("/back-calculate")
def back_calculate_dispatch(req: BackCalculationRequest) -> Dict[str, Any]:
    """
    Calculates initial dispatch activity required at radiopharmacy departure (t=0)
    to ensure the vial meets minimum clinical activity at hospital arrival.
    """
    if req.isotope_symbol not in KNOWN_ISOTOPES:
        raise HTTPException(status_code=404, detail=f"Isotope '{req.isotope_symbol}' not found.")

    iso = KNOWN_ISOTOPES[req.isotope_symbol]
    dispatch_mbq = compute_required_dispatch_activity(
        required_arrival_activity_mbq=req.required_arrival_activity_mbq,
        decay_constant_per_second=iso.lambda_per_second,
        transit_duration_seconds=req.transit_duration_hours * 3600.0,
    )
    return {
        "isotope": iso.symbol,
        "required_arrival_activity_mbq": req.required_arrival_activity_mbq,
        "transit_duration_hours": req.transit_duration_hours,
        "required_dispatch_activity_mbq": round(dispatch_mbq, 2),
        "expected_transit_decay_mbq": round(dispatch_mbq - req.required_arrival_activity_mbq, 2),
    }


@router.get("/clearance-time")
def clearance_time(
    current_activity_mbq: float,
    clearance_threshold_mbq: float,
    isotope_symbol: str,
) -> Dict[str, Any]:
    """Calculates hours until radioactive source decays below clearance threshold."""
    if isotope_symbol not in KNOWN_ISOTOPES:
        raise HTTPException(status_code=404, detail=f"Isotope '{isotope_symbol}' not found.")

    iso = KNOWN_ISOTOPES[isotope_symbol]
    seconds = compute_clearance_time_seconds(
        current_activity_mbq=current_activity_mbq,
        clearance_threshold_mbq=clearance_threshold_mbq,
        decay_constant_per_second=iso.lambda_per_second,
    )
    hours = seconds / 3600.0
    return {
        "isotope": iso.symbol,
        "current_activity_mbq": current_activity_mbq,
        "clearance_threshold_mbq": clearance_threshold_mbq,
        "hours_until_clearance": round(hours, 2),
        "days_until_clearance": round(hours / 24.0, 2),
    }

