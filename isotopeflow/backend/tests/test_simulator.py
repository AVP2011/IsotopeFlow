"""
Tests for Discrete-Event Simulator (M1 Milestone Validation).
Validates policy comparative performance (P1 vs P2 vs P3) under normal and disruption scenarios.
"""

import pytest
from app.services.simulator import SupplyChainSimulator, SimulationConfig


def test_p2_decay_aware_outperforms_p1_in_normal_scenario():
    """
    Under normal operations, P2 (decay-aware) must deliver full required clinical activity,
    whereas P1 (decay-unaware) will fail due to unmodeled transit decay.
    """
    config = SimulationConfig(num_days=30, warmup_days=5, seed=100)
    
    sim_p1 = SupplyChainSimulator(config)
    metrics_p1 = sim_p1.run(policy_type="P1")
    
    sim_p2 = SupplyChainSimulator(config)
    metrics_p2 = sim_p2.run(policy_type="P2")
    
    # P1 should have late / under-dosed deliveries because 550 MBq dispatched becomes ~504 MBq at arrival (after 45 min transit)
    assert metrics_p1.late_delivery_rate > 0.9, "P1 should suffer high under-dosed delivery rate"
    
    # P2 back-calculates 600+ MBq dispatch so arrival activity is ≥ 550 MBq
    assert metrics_p2.late_delivery_rate == 0.0, "P2 should have 0 late/under-dosed deliveries in normal scenario"
    assert metrics_p2.service_level == 1.0


def test_p3_stochastic_mitigates_courier_delays():
    """
    Under courier delays, P3 (stochastic buffer) should achieve lower late/under-dosed delivery rate than P2.
    """
    config = SimulationConfig(
        num_days=60,
        warmup_days=5,
        seed=200,
        courier_delay_prob=0.4,
        courier_delay_mean_min=25.0,
        courier_delay_std_min=5.0
    )
    
    metrics_p2 = SupplyChainSimulator(config).run("P2")
    metrics_p3 = SupplyChainSimulator(config).run("P3")
    
    assert metrics_p3.late_delivery_rate < metrics_p2.late_delivery_rate, (
        f"P3 late delivery rate ({metrics_p3.late_delivery_rate:.2f}) should be lower than P2 ({metrics_p2.late_delivery_rate:.2f})"
    )


def test_outage_scenario_impact():
    """
    Validates that a 3-day outage leads to expected stockouts during the measurement period after warmup.
    Outage runs from day 10 to day 13 (3 days). Warmup is 5 days, so measurement period is day 5 to 35 (30 days total).
    The outage days (10, 11, 12) fall squarely within measurement period.
    """
    config = SimulationConfig(
        num_days=30,
        warmup_days=5,
        seed=300,
        outage_start_day=10,
        outage_duration_days=3
    )
    
    metrics = SupplyChainSimulator(config).run("P2")
    assert metrics.stockout_orders == 3
    assert metrics.stockout_rate == 3 / 30
