"""
IsotopeFlow Discrete-Event Supply Chain Simulator — M1 & M3 Core
================================================================
Simulates daily radioisotope supply, dispatch, decay loss, transit delay,
stock-outs, waste generation, and cost models under different operational policies.

Includes:
- Discrete-Event Simulator (M1)
- 30-Replication Monte Carlo Statistical Benchmark with 95% Confidence Intervals (M3)
"""

from __future__ import annotations

import math
import random
from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional, Tuple

import numpy as np
from app.services.decay_engine import (
    KNOWN_ISOTOPES,
    compute_activity,
    compute_required_dispatch_activity,
    compute_tc99m_ingrowth,
)
from app.services.inventory_policy import (
    DEFAULT_LOGISTICS_CONFIGS,
    DecayAdjustedInventoryPolicy,
    IsotopeLogisticsConfig,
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

    # Financial Cost Metrics (INR)
    cost_per_mbq: float = 5.0
    courier_cost_per_dispatch: float = 1500.0
    waste_handling_cost_per_mbq: float = 1.0
    stockout_penalty_per_order: float = 10000.0

    @property
    def stockout_rate(self) -> float:
        return (self.stockout_orders / self.total_orders) if self.total_orders > 0 else 0.0

    @property
    def late_delivery_rate(self) -> float:
        return (self.late_deliveries / self.fulfilled_orders) if self.fulfilled_orders > 0 else 0.0

    @property
    def service_level(self) -> float:
        # Service level: orders delivered on time and meeting clinical activity requirement
        on_time_fulfilled = max(0, self.fulfilled_orders - self.late_deliveries)
        return (on_time_fulfilled / self.total_orders) if self.total_orders > 0 else 0.0

    @property
    def total_cost_inr(self) -> float:
        procurement = self.total_dispatched_mbq * self.cost_per_mbq
        transport = self.fulfilled_orders * self.courier_cost_per_dispatch
        waste = self.total_wasted_mbq * self.waste_handling_cost_per_mbq
        penalties = (self.stockout_orders + self.late_deliveries) * self.stockout_penalty_per_order
        return procurement + transport + waste + penalties

    @property
    def cost_per_successful_dose_inr(self) -> float:
        on_time = max(0, self.fulfilled_orders - self.late_deliveries)
        return (self.total_cost_inr / on_time) if on_time > 0 else float("inf")


class SupplyChainSimulator:
    def __init__(self, config: SimulationConfig):
        self.config = config
        random.seed(self.config.seed)
        self.isotope = KNOWN_ISOTOPES["Tc-99m"]

    def run(self, policy_type: str = "P1") -> SimulationMetrics:
        metrics = SimulationMetrics()

        # Generator is replenished/replaced weekly in nuclear pharmacy operations (50,000 MBq fresh generator every 7 days)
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
                    elution_efficiency=0.95,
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
                actual_transit_hours += delay_min / 60.0

            # Arrival & Decay Calculation
            arrived_activity_mbq = compute_activity(
                dispatch_activity_mbq,
                self.isotope.lambda_per_second,
                actual_transit_hours * 3600,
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
                    metrics.total_wasted_mbq += arrived_activity_mbq - base_required_mbq

        return metrics


@dataclass
class PolicyStatisticalSummary:
    """Mean, standard deviation, and 95% confidence interval for a metric across replications."""
    mean: float
    std: float
    ci_lower: float
    ci_upper: float

    def format_ci(self, unit: str = "", decimals: int = 2) -> str:
        fmt = f"{{:.{decimals}f}}"
        m = fmt.format(self.mean)
        s = fmt.format(self.std)
        l = fmt.format(self.ci_lower)
        u = fmt.format(self.ci_upper)
        return f"{m} +/- {s} [{l}, {u}] {unit}".strip()


@dataclass
class ReplicationBenchmarkSummary:
    """Consolidated summary comparing P1, P2, and P3 over 30 independent replications."""
    num_replications: int
    service_level: Dict[str, PolicyStatisticalSummary]
    stockout_rate: Dict[str, PolicyStatisticalSummary]
    wasted_activity_mbq: Dict[str, PolicyStatisticalSummary]
    cost_per_dose_inr: Dict[str, PolicyStatisticalSummary]

    def summary_table(self) -> str:
        lines = [
            "+-------------------------------------------------------------------------------------------------------------+",
            f"| ISOTOPEFLOW M3: 30-REPLICATION MONTE CARLO STATISTICAL BENCHMARK (N={self.num_replications}, 95% CONFIDENCE INTERVALS)        |",
            "+-------------------------------------------------------------------------------------------------------------+",
            "| Metric / Policy           | P1 (Unadjusted Heuristic)       | P2 (Deterministic Decay)        | P3 (Stochastic Quantile)        |",
            "+---------------------------+---------------------------------+---------------------------------+---------------------------------+",
        ]

        def fmt_stat(stat: PolicyStatisticalSummary, mult: float, dec: int, unit: str) -> str:
            if not math.isfinite(stat.mean):
                return "N/A (0% on-time)"
            m = f"{stat.mean * mult:.{dec}f}"
            s = f"{stat.std * mult:.{dec}f}"
            l = f"{stat.ci_lower * mult:.{dec}f}"
            u = f"{stat.ci_upper * mult:.{dec}f}"
            return f"{m} +/- {s} [{l}, {u}] {unit}".strip()

        def row(name: str, metric_dict: Dict[str, PolicyStatisticalSummary], unit: str, mult: float = 1.0, dec: int = 1) -> str:
            s1 = fmt_stat(metric_dict["P1"], mult, dec, unit)
            s2 = fmt_stat(metric_dict["P2"], mult, dec, unit)
            s3 = fmt_stat(metric_dict["P3"], mult, dec, unit)
            return f"| {name:<25} | {s1:<31} | {s2:<31} | {s3:<31} |"

        lines.append(row("Service Level (%)", self.service_level, "%", mult=100.0, dec=1))
        lines.append(row("Stockout Rate (%)", self.stockout_rate, "%", mult=100.0, dec=1))
        lines.append(row("Wasted Activity (MBq)", self.wasted_activity_mbq, "MBq", mult=1.0, dec=1))
        lines.append(row("Cost per Dose (INR)", self.cost_per_dose_inr, "INR", mult=1.0, dec=0))
        lines.append("+-------------------------------------------------------------------------------------------------------------+")
        return "\n".join(lines)



def run_30_replication_benchmark(
    seeds: Optional[List[int]] = None,
    num_days: int = 60,
    warmup_days: int = 14,
    courier_delay_prob: float = 0.35,
    courier_delay_mean_min: float = 25.0,
    courier_delay_std_min: float = 8.0,
    demand_surge_factor: float = 1.10,
    outage_start_day: Optional[int] = 30,
    outage_duration_days: int = 2,
) -> ReplicationBenchmarkSummary:
    """
    Executes exactly 30 independent replications with fixed random seeds
    comparing P1 (Unadjusted), P2 (Deterministic), and P3 (Stochastic Quantile) policies.
    """
    replication_seeds = seeds if seeds is not None else list(range(30))
    n_reps = len(replication_seeds)
    # Student's t critical value for df = n_reps - 1 (for 30 reps, t_29 = 2.0452)
    t_crit = 2.0452 if n_reps == 30 else 1.96

    results: Dict[str, Dict[str, List[float]]] = {
        "P1": {"service_level": [], "stockout_rate": [], "wasted_mbq": [], "cost_per_dose": []},
        "P2": {"service_level": [], "stockout_rate": [], "wasted_mbq": [], "cost_per_dose": []},
        "P3": {"service_level": [], "stockout_rate": [], "wasted_mbq": [], "cost_per_dose": []},
    }

    for seed in replication_seeds:
        cfg = SimulationConfig(
            num_days=num_days,
            warmup_days=warmup_days,
            seed=seed,
            courier_delay_prob=courier_delay_prob,
            courier_delay_mean_min=courier_delay_mean_min,
            courier_delay_std_min=courier_delay_std_min,
            demand_surge_factor=demand_surge_factor,
            outage_start_day=outage_start_day,
            outage_duration_days=outage_duration_days,
        )
        for policy in ["P1", "P2", "P3"]:
            sim = SupplyChainSimulator(cfg)
            m = sim.run(policy_type=policy)
            results[policy]["service_level"].append(m.service_level)
            results[policy]["stockout_rate"].append(m.stockout_rate)
            results[policy]["wasted_mbq"].append(m.total_wasted_mbq)
            results[policy]["cost_per_dose"].append(m.cost_per_successful_dose_inr)

    def compute_stats(values: List[float]) -> PolicyStatisticalSummary:
        valid_vals = [v for v in values if math.isfinite(v)]
        if not valid_vals:
            return PolicyStatisticalSummary(
                mean=float("inf"),
                std=0.0,
                ci_lower=float("inf"),
                ci_upper=float("inf"),
            )
        arr = np.array(valid_vals, dtype=float)
        mean_val = float(np.mean(arr))
        std_val = float(np.std(arr, ddof=1)) if len(arr) > 1 else 0.0
        margin = t_crit * (std_val / math.sqrt(len(arr))) if len(arr) > 1 else 0.0
        return PolicyStatisticalSummary(
            mean=mean_val,
            std=std_val,
            ci_lower=mean_val - margin,
            ci_upper=mean_val + margin,
        )


    summary = ReplicationBenchmarkSummary(
        num_replications=n_reps,
        service_level={p: compute_stats(results[p]["service_level"]) for p in ["P1", "P2", "P3"]},
        stockout_rate={p: compute_stats(results[p]["stockout_rate"]) for p in ["P1", "P2", "P3"]},
        wasted_activity_mbq={p: compute_stats(results[p]["wasted_mbq"]) for p in ["P1", "P2", "P3"]},
        cost_per_dose_inr={p: compute_stats(results[p]["cost_per_dose"]) for p in ["P1", "P2", "P3"]},
    )

    return summary
