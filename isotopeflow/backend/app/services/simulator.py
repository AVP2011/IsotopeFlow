"""
IsotopeFlow Discrete-Event Supply Chain Simulator — M1 Core
============================================================
Simulates daily radioisotope supply, dispatch, decay loss, transit delay,
stock-outs, and waste generation under different operational policies.
"""

from __future__ import annotations

import random
from dataclasses import dataclass
from app.services.decay_engine import (
    KNOWN_ISOTOPES,
    compute_activity,
    compute_tc99m_ingrowth,
    compute_required_dispatch_activity,
)


@dataclass
class SimulationConfig:
    num_days: int = 90
    warmup_days: int = 14
    seed: int = 42
    # Scenario controls
    outage_start_day: int | None = None
    outage_duration_days: int = 0
    courier_delay_prob: float = 0.0
    courier_delay_mean_min: float = 0.0
    courier_delay_std_min: float = 0.0
    demand_surge_factor: float = 1.0


@dataclass
class SimulationMetrics:
    total_ordered_mbq: float = 0.0
    total_dispatched_mbq: float = 0.0
    total_delivered_mbq: float = 0.0
    total_administered_mbq: float = 0.0
    total_wasted_mbq: float = 0.0
    
    total_orders: int = 0
    fulfilled_orders: int = 0
    stockout_orders: int = 0
    late_deliveries: int = 0

    @property
    def stockout_rate(self) -> float:
        return (self.stockout_orders / self.total_orders) if self.total_orders > 0 else 0.0

    @property
    def late_delivery_rate(self) -> float:
        return (self.late_deliveries / self.fulfilled_orders) if self.fulfilled_orders > 0 else 0.0

    @property
    def service_level(self) -> float:
        return (self.fulfilled_orders / self.total_orders) if self.total_orders > 0 else 0.0


class SupplyChainSimulator:
    def __init__(self, config: SimulationConfig):
        self.config = config
        random.seed(self.config.seed)
        self.isotope = KNOWN_ISOTOPES["Tc-99m"]

    def run(self, policy_type: str = "P1") -> SimulationMetrics:
        metrics = SimulationMetrics()
        
        # Generator is replenished/replaced weekly in nuclear pharmacy operations (e.g. 50,000 MBq fresh generator every 7 days)
        fresh_generator_mo99_mbq = 50000.0  
        mo99_current_mbq = fresh_generator_mo99_mbq
        
        for day in range(self.config.num_days + self.config.warmup_days):
            is_warmup = day < self.config.warmup_days
            
            # Weekly generator replacement (every 7 days)
            if day > 0 and day % 7 == 0:
                mo99_current_mbq = fresh_generator_mo99_mbq

            # Check for supplier outage scenario
            in_outage = False
            if self.config.outage_start_day is not None:
                if self.config.outage_start_day <= day < (self.config.outage_start_day + self.config.outage_duration_days):
                    in_outage = True

            # Hospital Clinical Demand for the day
            base_required_mbq = 550.0 * self.config.demand_surge_factor
            if not is_warmup:
                metrics.total_orders += 1

            # Dispatch Planning based on Policy
            planned_transit_hours = 0.75  # 45 mins
            
            if policy_type == "P1":
                dispatch_activity_mbq = base_required_mbq
            elif policy_type == "P2":
                dispatch_activity_mbq = compute_required_dispatch_activity(
                    base_required_mbq, self.isotope.lambda_per_second, planned_transit_hours * 3600
                )
            elif policy_type == "P3":
                buffer_factor = 1.15
                dispatch_activity_mbq = compute_required_dispatch_activity(
                    base_required_mbq * buffer_factor, self.isotope.lambda_per_second, planned_transit_hours * 3600
                )
            else:
                raise ValueError(f"Unknown policy: {policy_type}")

            if not is_warmup:
                metrics.total_ordered_mbq += base_required_mbq

            # Generator Elution check
            if in_outage:
                available_in_generator = 0.0
            else:
                # Elute generator after 24h ingrowth
                bateman_res = compute_tc99m_ingrowth(
                    mo99_at_elution_mbq=mo99_current_mbq,
                    t_since_elution_hours=24.0,
                    elution_efficiency=0.95
                )
                available_in_generator = bateman_res.tc99m_elutable_mbq
                mo99_current_mbq = bateman_res.mo99_remaining_mbq

            # Stockout check at Radiopharmacy
            if available_in_generator < dispatch_activity_mbq:
                if not is_warmup:
                    metrics.stockout_orders += 1
                continue  # Cannot fulfill order

            # Fulfill & Dispatch
            if not is_warmup:
                metrics.total_dispatched_mbq += dispatch_activity_mbq
                metrics.fulfilled_orders += 1

            # Transit & Delay Simulation
            actual_transit_hours = planned_transit_hours
            if random.random() < self.config.courier_delay_prob:
                delay_min = max(0.0, random.gauss(self.config.courier_delay_mean_min, self.config.courier_delay_std_min))
                actual_transit_hours += (delay_min / 60.0)

            # Arrival & Decay Calculation
            arrived_activity_mbq = compute_activity(
                dispatch_activity_mbq,
                self.isotope.lambda_per_second,
                actual_transit_hours * 3600
            )

            if not is_warmup:
                metrics.total_delivered_mbq += arrived_activity_mbq

            # Check if arrival meets clinical requirement
            if arrived_activity_mbq < base_required_mbq:
                if not is_warmup:
                    metrics.late_deliveries += 1
                    metrics.total_wasted_mbq += arrived_activity_mbq
            else:
                if not is_warmup:
                    metrics.total_administered_mbq += base_required_mbq
                    metrics.total_wasted_mbq += (arrived_activity_mbq - base_required_mbq)

        return metrics
