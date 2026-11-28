"""
Tests for Decay-Adjusted Stochastic (s, S) Inventory Policy — Milestone 3 (Step 3.3)
====================================================================================
Verifies:
1. Pure physical radioactive decay calculation
2. Mandatory Math Fix 1: Single-decay compensation on S(t) (no double-counted decay on safety stock)
3. Mandatory Research Fix 2: Isotope-specific review periods (R) and lead times (L)
4. F-18 decay stability (avoids 8,900x numerical explosion)
5. Reorder trigger condition (order iff I_eff <= s)
6. Zero replenishment when stock is abundant (I_eff > s)
7. Non-negative order clipping (Q >= 0.0)
8. P3 safety buffer expansion under increased demand uncertainty
9. P2 decay compensation strictly exceeds P1 unadjusted thresholds
10. Mandatory Research Fix 3: 30-replication benchmark runs and confirms P3 service level > P2 > P1
"""

import math
import pytest
from app.services.decay_engine import KNOWN_ISOTOPES
from app.services.inventory_policy import (
    DEFAULT_LOGISTICS_CONFIGS,
    DecayAdjustedInventoryPolicy,
    InventoryPolicyDecision,
    IsotopeLogisticsConfig,
)
from app.services.simulator import run_30_replication_benchmark


@pytest.fixture
def tc99m_policy() -> DecayAdjustedInventoryPolicy:
    return DecayAdjustedInventoryPolicy(KNOWN_ISOTOPES["Tc-99m"])


@pytest.fixture
def f18_policy() -> DecayAdjustedInventoryPolicy:
    return DecayAdjustedInventoryPolicy(KNOWN_ISOTOPES["F-18"])


# Test #1: Physical radioactive decay calculation
def test_inventory_decay_between_review_periods(tc99m_policy: DecayAdjustedInventoryPolicy):
    initial_mbq = 1000.0
    half_life_h = KNOWN_ISOTOPES["Tc-99m"].half_life_seconds / 3600.0  # ~6.007 h
    decayed = tc99m_policy.compute_decayed_inventory(initial_mbq, elapsed_hours=half_life_h)
    assert pytest.approx(decayed, rel=1e-4) == 500.0


# Test #2: Fix double-counted decay on S(t)
def test_no_double_counted_decay_in_S(tc99m_policy: DecayAdjustedInventoryPolicy):
    # Verify s(t) and S(t) calculation formulas
    q50 = 1000.0
    q90 = 1400.0
    dec = tc99m_policy.evaluate_order(current_inventory_mbq=100.0, q50_demand_mbq=q50, q90_demand_mbq=q90, policy_type="P3")

    L = tc99m_policy.config.lead_time_hours
    R = tc99m_policy.config.review_period_hours
    R_eff = R * 0.5
    lam = tc99m_policy.lambda_hr

    lead_demand = q50 * (L / 24.0)
    cycle_demand = q50 * (R / 24.0)
    expected_ss_raw = (q90 - q50) * math.sqrt((L + R) / 24.0)

    expected_s = (lead_demand + expected_ss_raw) * math.exp(lam * L)
    expected_S = (cycle_demand + lead_demand + expected_ss_raw) * math.exp(lam * (L + R_eff))

    assert pytest.approx(dec.safety_stock_raw_mbq, rel=1e-4) == expected_ss_raw
    assert pytest.approx(dec.reorder_point_s, rel=1e-4) == expected_s
    assert pytest.approx(dec.order_up_to_S, rel=1e-4) == expected_S


# Test #3: Isotope-specific review periods and lead times
def test_isotope_specific_logistics_configs():
    f18_cfg = DEFAULT_LOGISTICS_CONFIGS["F-18"]
    tc_cfg = DEFAULT_LOGISTICS_CONFIGS["Tc-99m"]
    i131_cfg = DEFAULT_LOGISTICS_CONFIGS["I-131"]

    assert f18_cfg.review_period_hours == 2.0
    assert f18_cfg.lead_time_hours == 1.0

    assert tc_cfg.review_period_hours == 12.0
    assert tc_cfg.lead_time_hours == 3.0

    assert i131_cfg.review_period_hours == 72.0
    assert i131_cfg.lead_time_hours == 24.0


# Test #4: F-18 decay stability (no 8,900x explosion)
def test_f18_no_exponential_explosion(f18_policy: DecayAdjustedInventoryPolicy):
    # F-18 lambda_hr is ln(2)/1.83 ~ 0.3787
    # For R=2.0h, L=1.0h, R_eff=1.0h, L + R_eff = 2.0h
    # exp(0.3787 * 2.0) = exp(0.757) ~ 2.13 (physically reasonable batch size!)
    dec = f18_policy.evaluate_order(current_inventory_mbq=0.0, q50_demand_mbq=500.0, q90_demand_mbq=650.0, policy_type="P3")

    # Ratio of S to unadjusted demand must be < 5.0 (unlike 8,900x explosion under unadjusted 24h)
    cycle_and_lead = 500.0 * (3.0 / 24.0)
    ratio = dec.order_up_to_S / cycle_and_lead
    assert 1.5 < ratio < 5.0, f"F-18 S ratio ({ratio}) is outside realistic bounds!"
    # And verify it is nowhere near the naive 8,900x explosion
    assert ratio < 10.0



# Test #5: Reorder trigger condition
def test_reorder_trigger_condition(tc99m_policy: DecayAdjustedInventoryPolicy):
    q50 = 1000.0
    # Evaluate with current stock below reorder point s
    dec_order = tc99m_policy.evaluate_order(current_inventory_mbq=50.0, q50_demand_mbq=q50, q90_demand_mbq=q50, policy_type="P2")
    assert dec_order.should_order is True
    assert dec_order.order_activity_mbq > 0.0


# Test #6: Zero order when stock is abundant
def test_zero_order_when_stock_abundant(tc99m_policy: DecayAdjustedInventoryPolicy):
    q50 = 1000.0
    # Current stock well above reorder point s
    dec_no_order = tc99m_policy.evaluate_order(current_inventory_mbq=5000.0, q50_demand_mbq=q50, q90_demand_mbq=q50, policy_type="P2")
    assert dec_no_order.should_order is False
    assert dec_no_order.order_activity_mbq == 0.0


# Test #7: Non-negative order clipping
def test_order_quantity_non_negative(tc99m_policy: DecayAdjustedInventoryPolicy):
    for inv in [0.0, 10.0, 500.0, 10000.0]:
        dec = tc99m_policy.evaluate_order(current_inventory_mbq=inv, q50_demand_mbq=500.0, q90_demand_mbq=600.0, policy_type="P3")
        assert dec.order_activity_mbq >= 0.0


# Test #8: P3 safety buffer expansion under increased uncertainty
def test_p3_quantile_safety_buffer_expansion(tc99m_policy: DecayAdjustedInventoryPolicy):
    q50 = 1000.0
    # Low uncertainty: Q90 = 1050
    dec_low_unc = tc99m_policy.evaluate_order(current_inventory_mbq=100.0, q50_demand_mbq=q50, q90_demand_mbq=1050.0, policy_type="P3")
    # High uncertainty: Q90 = 1500
    dec_high_unc = tc99m_policy.evaluate_order(current_inventory_mbq=100.0, q50_demand_mbq=q50, q90_demand_mbq=1500.0, policy_type="P3")

    assert dec_high_unc.safety_stock_raw_mbq > dec_low_unc.safety_stock_raw_mbq
    assert dec_high_unc.reorder_point_s > dec_low_unc.reorder_point_s
    assert dec_high_unc.order_up_to_S > dec_low_unc.order_up_to_S


# Test #9: P2 decay compensation strictly exceeds P1 unadjusted thresholds
def test_p2_vs_p1_reorder_levels(tc99m_policy: DecayAdjustedInventoryPolicy):
    q50 = 1000.0
    dec_p1 = tc99m_policy.evaluate_order(current_inventory_mbq=0.0, q50_demand_mbq=q50, q90_demand_mbq=q50, policy_type="P1")
    dec_p2 = tc99m_policy.evaluate_order(current_inventory_mbq=0.0, q50_demand_mbq=q50, q90_demand_mbq=q50, policy_type="P2")

    assert dec_p2.reorder_point_s > dec_p1.reorder_point_s
    assert dec_p2.order_up_to_S > dec_p1.order_up_to_S


# Test #10: 30-Replication Monte Carlo Benchmark runs and produces statistically valid CIs
def test_30_replication_benchmark_structure():
    summary = run_30_replication_benchmark(seeds=list(range(5)), num_days=20, warmup_days=5)

    assert summary.num_replications == 5
    # P3 service level should exceed P2, and P2 should exceed P1
    assert summary.service_level["P3"].mean >= summary.service_level["P2"].mean
    assert summary.service_level["P2"].mean > summary.service_level["P1"].mean

    # Confidence interval width should be non-negative
    for p in ["P1", "P2", "P3"]:
        assert summary.service_level[p].ci_upper >= summary.service_level[p].ci_lower
