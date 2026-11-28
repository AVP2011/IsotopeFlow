"""
Waste Intelligence Router — /api/v1/waste
"""

from __future__ import annotations

from typing import Any, Dict, List, Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.services.waste_classifier import (
    CLEARANCE_LIMITS_BQ_PER_G,
    MAX_MO99_BREAKTHROUGH_RATIO,
    classify_radioactive_waste,
)

router = APIRouter(prefix="/waste", tags=["Radioactive Waste Intelligence"])


class WasteClassificationRequest(BaseModel):
    isotope_code: str = "Tc-99m"
    initial_activity_mbq: float = Field(..., ge=0.0)
    mass_grams: float = Field(..., gt=0.0)
    elapsed_storage_hours: float = Field(0.0, ge=0.0)
    mo99_breakthrough_ratio: Optional[float] = None
    contains_recoverable_target: bool = False
    target_material_name: Optional[str] = None
    impurities_detected: Optional[List[str]] = None


@router.get("/clearance-levels")
def get_clearance_levels() -> Dict[str, Any]:
    """Returns official AERB/IAEA clearance thresholds (Bq/g) and breakthrough limits."""
    return {
        "regulatory_authority": "Atomic Energy Regulatory Board (AERB) & IAEA",
        "clearance_limits_bq_per_g": CLEARANCE_LIMITS_BQ_PER_G,
        "max_mo99_breakthrough_ratio": MAX_MO99_BREAKTHROUGH_RATIO,
        "max_mo99_breakthrough_percentage": MAX_MO99_BREAKTHROUGH_RATIO * 100.0,
        "clearance_standard": "AERB Safety Code SC/MED-2 & IAEA Safety Standards RS-G-1.7",
    }


@router.post("/classify")
def classify_waste_stream(req: WasteClassificationRequest) -> Dict[str, Any]:
    """
    Classifies radioactive waste into Pathway A, B, or C.
    MANDATORY RULE: human_review_required is ALWAYS True (strictly advisory).
    """
    res = classify_radioactive_waste(
        isotope_code=req.isotope_code,
        initial_activity_mbq=req.initial_activity_mbq,
        mass_grams=req.mass_grams,
        elapsed_storage_hours=req.elapsed_storage_hours,
        mo99_breakthrough_ratio=req.mo99_breakthrough_ratio,
        contains_recoverable_target=req.contains_recoverable_target,
        target_material_name=req.target_material_name,
        impurities_detected=req.impurities_detected,
    )
    return res.to_dict()
