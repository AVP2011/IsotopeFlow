"""
Decay-Adjusted Inventory Management Router — /api/v1/inventory
"""

from __future__ import annotations

from typing import Any, Dict, List, Optional

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field

from app.services.decay_engine import KNOWN_ISOTOPES
from app.services.inventory_policy import (
    DEFAULT_LOGISTICS_CONFIGS,
    DecayAdjustedInventoryPolicy,
    IsotopeLogisticsConfig,
)
from app.services.simulator import run_30_replication_benchmark

router = APIRouter(prefix="/inventory", tags=["Decay-Adjusted Inventory Control"])


class InventoryEvaluationRequest(BaseModel):
    isotope_code: str = "Tc-99m"
    current_inventory_mbq: float = Field(..., ge=0.0)
    q50_demand_mbq: float = Field(..., gt=0.0)
    q90_demand_mbq: float = Field(..., gt=0.0)
    policy_type: str = Field("P3", description="P1 (Unadjusted), P2 (Deterministic), P3 (Stochastic Quantile)")


@router.get("/logistics-configs")
def get_logistics_configs() -> Dict[str, Any]:
    """Returns nuclide-specific review period R and lead time L logistics parameters."""
    out = {}
    for code, cfg in DEFAULT_LOGISTICS_CONFIGS.items():
        out[code] = {
            "isotope_code": cfg.isotope_code,
            "review_period_hours": cfg.review_period_hours,
            "lead_time_hours": cfg.lead_time_hours,
            "effective_holding_factor": cfg.effective_holding_factor,
            "dose_mbq": cfg.dose_mbq,
            "cost_per_mbq": cfg.cost_per_mbq,
            "order_dispatch_fixed_cost": cfg.order_dispatch_fixed_cost,
        }
    return out


@router.post("/evaluate")
def evaluate_inventory(req: InventoryEvaluationRequest) -> Dict[str, Any]:
    """
    Evaluates current physical stock against the decay-adjusted reorder point s(t),
    and computes optimal order-up-to level S(t) and dispatch quantity Q(t).
    """
    if req.isotope_code not in KNOWN_ISOTOPES:
        raise HTTPException(status_code=404, detail=f"Isotope '{req.isotope_code}' not found in registry.")

    iso = KNOWN_ISOTOPES[req.isotope_code]
    policy = DecayAdjustedInventoryPolicy(iso)
    dec = policy.evaluate_order(
        current_inventory_mbq=req.current_inventory_mbq,
        q50_demand_mbq=req.q50_demand_mbq,
        q90_demand_mbq=req.q90_demand_mbq,
        policy_type=req.policy_type,
    )

    return {
        "isotope_code": req.isotope_code,
        "policy_type": req.policy_type,
        "current_inventory_mbq": req.current_inventory_mbq,
        "should_order": dec.should_order,
        "recommended_order_activity_mbq": round(dec.order_activity_mbq, 2),
        "reorder_point_s_mbq": round(dec.reorder_point_s, 2),
        "order_up_to_S_mbq": round(dec.order_up_to_S, 2),
        "safety_stock_raw_mbq": round(dec.safety_stock_raw_mbq, 2),
        "review_period_hours": policy.config.review_period_hours,
        "lead_time_hours": policy.config.lead_time_hours,
    }


@router.get("/benchmark-30rep")
def get_30_replication_benchmark(
    num_replications: int = Query(30, ge=5, le=30),
) -> Dict[str, Any]:
    """
    Runs or returns the 30-replication Monte Carlo statistical benchmark
    comparing P1 (Unadjusted), P2 (Deterministic), and P3 (Stochastic Quantile) policies.
    """
    summary = run_30_replication_benchmark(seeds=list(range(num_replications)))

    def serialize_summary(d):
        return {k: {"mean": round(v.mean, 4), "std": round(v.std, 4), "ci_lower": round(v.ci_lower, 4), "ci_upper": round(v.ci_upper, 4)} for k, v in d.items()}

    return {
        "num_replications": summary.num_replications,
        "service_level": serialize_summary(summary.service_level),
        "stockout_rate": serialize_summary(summary.stockout_rate),
        "wasted_activity_mbq": serialize_summary(summary.wasted_activity_mbq),
        "cost_per_dose_inr": serialize_summary(summary.cost_per_dose_inr),
        "summary_table": summary.summary_table(),
    }
