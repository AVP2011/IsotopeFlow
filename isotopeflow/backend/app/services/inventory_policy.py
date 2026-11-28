"""
Decay-Adjusted Stochastic (s, S) Inventory Policy — Milestone 3 (Step 3.3)
===========================================================================
Implements radioactive-decay-compensated (s, S) inventory control for
short-lived and therapeutic radioisotopes.

Fixes implemented:
1. Fix double-counted decay on S(t):
   SS_raw = max(0.0, Q90 - Q50)
   s(t) = (Q50_lead + SS_raw) * exp(+lambda * L)
   S(t) = (expected_cycle_demand + SS_raw) * exp(+lambda * (L + R_eff))
   where R_eff = R / 2.0 (continuous consumption during review period R).
2. Isotope-specific review periods (R) and lead times (L):
   Realistic (R_hours, L_hours) per isotope to prevent exponential explosion:
   - F-18 (t1/2=1.83h): R=2.0h, L=1.0h
   - Tc-99m (t1/2=6.01h): R=12.0h, L=3.0h
   - I-131 (t1/2=8.02d): R=72.0h, L=24.0h
   - Lu-177 (t1/2=6.65d): R=72.0h, L=24.0h
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Any, Dict, List, Optional, Tuple

import numpy as np
from app.services.decay_engine import KNOWN_ISOTOPES, IsotopePhysics


@dataclass(frozen=True)
class IsotopeLogisticsConfig:
    """Logistics parameters calibrated to physical nuclide half-life and supply chain."""
    isotope_code: str
    review_period_hours: float
    lead_time_hours: float
    effective_holding_factor: float = 0.5  # R_eff = review_period_hours * factor
    dose_mbq: float = 550.0
    cost_per_mbq: float = 5.0          # INR per MBq ordered
    order_dispatch_fixed_cost: float = 1500.0  # INR per courier dispatch
    waste_cost_per_mbq: float = 1.0    # INR per MBq waste disposal
    stockout_penalty_per_scan: float = 10000.0  # INR penalty per canceled scan


# Standard realistic logistics parameters
DEFAULT_LOGISTICS_CONFIGS: Dict[str, IsotopeLogisticsConfig] = {
    "F-18": IsotopeLogisticsConfig(
        isotope_code="F-18",
        review_period_hours=2.0,
        lead_time_hours=1.0,
        dose_mbq=370.0,
        cost_per_mbq=12.0,
        order_dispatch_fixed_cost=2500.0,
    ),
    "Tc-99m": IsotopeLogisticsConfig(
        isotope_code="Tc-99m",
        review_period_hours=12.0,
        lead_time_hours=3.0,
        dose_mbq=550.0,
        cost_per_mbq=4.0,
        order_dispatch_fixed_cost=1500.0,
    ),
    "I-131": IsotopeLogisticsConfig(
        isotope_code="I-131",
        review_period_hours=72.0,
        lead_time_hours=24.0,
        dose_mbq=1850.0,
        cost_per_mbq=6.0,
        order_dispatch_fixed_cost=3000.0,
    ),
    "Lu-177": IsotopeLogisticsConfig(
        isotope_code="Lu-177",
        review_period_hours=72.0,
        lead_time_hours=24.0,
        dose_mbq=7400.0,
        cost_per_mbq=15.0,
        order_dispatch_fixed_cost=4000.0,
    ),
}


@dataclass
class InventoryPolicyDecision:
    """Decision output generated at an inventory review epoch."""
    should_order: bool
    order_activity_mbq: float
    reorder_point_s: float
    order_up_to_S: float
    effective_inventory_mbq: float
    safety_stock_raw_mbq: float


class DecayAdjustedInventoryPolicy:
    """
    Evaluates radioisotope inventory levels and computes decay-compensated
    reorder decisions under three operational policies:
    - P1: Unadjusted Practitioner Heuristic (classic s,S ignoring decay)
    - P2: Deterministic Decay-Aware (s,S with decay back-calc, zero safety stock)
    - P3: Stochastic Quantile Decay-Aware (s,S with decay back-calc + quantile safety buffer)
    """

    def __init__(
        self,
        isotope_physics: Optional[IsotopePhysics] = None,
        logistics_config: Optional[IsotopeLogisticsConfig] = None,
    ):
        self.isotope = isotope_physics or KNOWN_ISOTOPES["Tc-99m"]
        self.config = logistics_config or DEFAULT_LOGISTICS_CONFIGS.get(
            self.isotope.symbol,
            DEFAULT_LOGISTICS_CONFIGS["Tc-99m"]
        )
        self.lambda_hr = self.isotope.lambda_per_hour

    def compute_decayed_inventory(
        self,
        initial_activity_mbq: float,
        elapsed_hours: float,
    ) -> float:
        """Physical radioactive decay: A(t) = A0 * exp(-lambda * t)."""
        if initial_activity_mbq <= 0.0 or elapsed_hours <= 0.0:
            return max(0.0, initial_activity_mbq)
        return float(initial_activity_mbq * math.exp(-self.lambda_hr * elapsed_hours))

    def evaluate_order(
        self,
        current_inventory_mbq: float,
        q50_demand_mbq: float,
        q90_demand_mbq: float,
        policy_type: str = "P3",
    ) -> InventoryPolicyDecision:
        """
        Computes reorder threshold s(t), target level S(t), and dispatch quantity Q(t).
        """
        R = self.config.review_period_hours
        L = self.config.lead_time_hours
        R_eff = R * self.config.effective_holding_factor

        # Normalized demand rates
        lead_demand = q50_demand_mbq * (L / 24.0)
        cycle_demand = q50_demand_mbq * (R / 24.0)

        if policy_type == "P1":
            # P1 Heuristic: Unadjusted classical (s, S) without decay compensation
            ss_raw = 0.0
            s = lead_demand
            S = cycle_demand + lead_demand
            effective_inv = max(0.0, current_inventory_mbq)
            should_order = effective_inv <= s
            order_qty = max(0.0, S - effective_inv) if should_order else 0.0

            return InventoryPolicyDecision(
                should_order=should_order,
                order_activity_mbq=order_qty,
                reorder_point_s=s,
                order_up_to_S=S,
                effective_inventory_mbq=effective_inv,
                safety_stock_raw_mbq=ss_raw,
            )

        elif policy_type == "P2":
            # P2 Deterministic: Decay-adjusted, zero stochastic safety stock
            ss_raw = 0.0
            decay_lead = math.exp(self.lambda_hr * L)
            decay_cycle = math.exp(self.lambda_hr * (L + R_eff))

            s = lead_demand * decay_lead
            S = (cycle_demand + lead_demand) * decay_cycle

            effective_inv = max(0.0, current_inventory_mbq)
            should_order = effective_inv <= s
            order_qty = max(0.0, S - effective_inv) if should_order else 0.0

            return InventoryPolicyDecision(
                should_order=should_order,
                order_activity_mbq=order_qty,
                reorder_point_s=s,
                order_up_to_S=S,
                effective_inventory_mbq=effective_inv,
                safety_stock_raw_mbq=ss_raw,
            )

        elif policy_type == "P3":
            # P3 Stochastic Quantile: Full decay compensation with single-decayed safety buffer
            # Mandatory Fix 1: SS_raw defined without decay first
            ss_raw = max(0.0, q90_demand_mbq - q50_demand_mbq) * math.sqrt((L + R) / 24.0)

            # Decay compensation applied once
            decay_lead = math.exp(self.lambda_hr * L)
            decay_cycle = math.exp(self.lambda_hr * (L + R_eff))

            s = (lead_demand + ss_raw) * decay_lead
            S = (cycle_demand + lead_demand + ss_raw) * decay_cycle

            effective_inv = max(0.0, current_inventory_mbq)
            should_order = effective_inv <= s
            order_qty = max(0.0, S - effective_inv) if should_order else 0.0

            return InventoryPolicyDecision(
                should_order=should_order,
                order_activity_mbq=order_qty,
                reorder_point_s=s,
                order_up_to_S=S,
                effective_inventory_mbq=effective_inv,
                safety_stock_raw_mbq=ss_raw,
            )

        else:
            raise ValueError(f"Unknown inventory policy: {policy_type}")
