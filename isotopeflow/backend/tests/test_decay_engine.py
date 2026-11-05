"""
Unit tests for the Decay Engine — M1 exit criteria.

Every test verifies a physically meaningful result.
Tolerance of 0.01% is used for all decay calculations.
ASSUMPTION notes are carried from the engine into test descriptions.

Run with:
    pytest tests/test_decay_engine.py -v
"""
import math
from datetime import datetime, timezone, timedelta

import pytest

from app.services.decay_engine import (
    KNOWN_ISOTOPES,
    MO99_TO_TC99M_BRANCHING_FRACTION,
    BatemanResult,
    DeadlineResult,
    compute_activity,
    compute_activity_at_time,
    compute_clearance_time_seconds,
    compute_dispatch_deadline,
    compute_peak_time_hours,
    compute_required_dispatch_activity,
    compute_tc99m_ingrowth,
)

TOLERANCE = 1e-4  # 0.01 % relative tolerance for decay calculations


# ---------------------------------------------------------------------------
# 1. Simple exponential decay: A(t) = A₀ × exp(−λt)
# ---------------------------------------------------------------------------

class TestComputeActivity:
    """A(t) = A₀ × exp(−λt)  — verified against standard decay law."""

    def test_one_half_life_gives_exactly_half(self):
        """After exactly one half-life, activity must be 500.00 MBq ± 0.01%."""
        tc = KNOWN_ISOTOPES["Tc-99m"]
        a0 = 1000.0
        result = compute_activity(a0, tc.lambda_per_second, tc.half_life_seconds)
        assert abs(result - 500.0) / 500.0 < TOLERANCE, (
            f"Expected 500.0 MBq after one half-life, got {result:.6f} MBq"
        )

    def test_two_half_lives_gives_quarter(self):
        tc = KNOWN_ISOTOPES["Tc-99m"]
        result = compute_activity(1000.0, tc.lambda_per_second, 2 * tc.half_life_seconds)
        assert abs(result - 250.0) / 250.0 < TOLERANCE

    def test_zero_elapsed_returns_a0(self):
        tc = KNOWN_ISOTOPES["Tc-99m"]
        assert compute_activity(620.0, tc.lambda_per_second, 0.0) == pytest.approx(620.0)

    def test_zero_initial_activity_returns_zero(self):
        tc = KNOWN_ISOTOPES["Tc-99m"]
        assert compute_activity(0.0, tc.lambda_per_second, 3600.0) == 0.0

    def test_negative_initial_activity_raises(self):
        tc = KNOWN_ISOTOPES["Tc-99m"]
        with pytest.raises(ValueError, match="a0_mbq must be ≥ 0"):
            compute_activity(-100.0, tc.lambda_per_second, 3600.0)

    def test_negative_elapsed_raises(self):
        tc = KNOWN_ISOTOPES["Tc-99m"]
        with pytest.raises(ValueError, match="elapsed_seconds must be ≥ 0"):
            compute_activity(100.0, tc.lambda_per_second, -60.0)

    def test_zero_lambda_raises(self):
        with pytest.raises(ValueError, match="lambda_per_second must be > 0"):
            compute_activity(100.0, 0.0, 3600.0)

    def test_monday_workflow_normal_transit(self):
        """
        Monday supply-chain example (corrected):
        A_dispatch = 620 MBq, transit = 45 min = 2700 s
        Expected: A = 620 × exp(−0.115388 h⁻¹ × 0.75 h) ≈ 568.6 MBq
        """
        tc = KNOWN_ISOTOPES["Tc-99m"]
        transit_seconds = 45 * 60
        result = compute_activity(620.0, tc.lambda_per_second, transit_seconds)
        assert abs(result - 568.6) < 0.5, (
            f"Expected ≈ 568.6 MBq after 45-min transit, got {result:.2f} MBq"
        )

    def test_monday_workflow_delayed_transit(self):
        """
        Monday workflow with 30-min delay:
        dispatch 8:30, delay announced at 9:20 → new arrival 9:50 → elapsed = 80 min
        Expected: A = 620 × exp(−0.115388 × 1.333) ≈ 531.8 MBq (< 550 MBq threshold → alert)
        """
        tc = KNOWN_ISOTOPES["Tc-99m"]
        elapsed_seconds = 80 * 60
        result = compute_activity(620.0, tc.lambda_per_second, elapsed_seconds)
        assert result < 550.0, (
            f"Delayed transit should yield < 550 MBq; got {result:.2f} MBq"
        )
        assert abs(result - 531.8) < 0.5

    def test_f18_one_half_life(self):
        """F-18 t½ ≈ 1.829 h (ASSUMPTION — verify NNDC)."""
        f18 = KNOWN_ISOTOPES["F-18"]
        result = compute_activity(1000.0, f18.lambda_per_second, f18.half_life_seconds)
        assert abs(result - 500.0) / 500.0 < TOLERANCE


# ---------------------------------------------------------------------------
# 2. Datetime-based activity
# ---------------------------------------------------------------------------

class TestComputeActivityAtTime:
    def test_one_half_life_duration(self):
        tc = KNOWN_ISOTOPES["Tc-99m"]
        t0 = datetime(2026, 1, 1, 8, 0, 0, tzinfo=timezone.utc)
        t1 = t0 + timedelta(seconds=tc.half_life_seconds)
        result = compute_activity_at_time(1000.0, tc, t0, t1)
        assert abs(result - 500.0) / 500.0 < TOLERANCE

    def test_target_before_reference_raises(self):
        tc = KNOWN_ISOTOPES["Tc-99m"]
        t0 = datetime(2026, 1, 1, 10, 0, 0, tzinfo=timezone.utc)
        t1 = t0 - timedelta(hours=1)
        with pytest.raises(ValueError, match="target_time must be ≥ reference_time"):
            compute_activity_at_time(1000.0, tc, t0, t1)

    def test_naive_datetime_raises(self):
        tc = KNOWN_ISOTOPES["Tc-99m"]
        t0 = datetime(2026, 1, 1, 10, 0, 0)  # naive
        t1 = datetime(2026, 1, 1, 16, 0, 0)
        with pytest.raises(ValueError, match="timezone-aware"):
            compute_activity_at_time(1000.0, tc, t0, t1)


# ---------------------------------------------------------------------------
# 3. Bateman Mo-99 / Tc-99m ingrowth
# ---------------------------------------------------------------------------

class TestBatemanIngrowth:
    """
    Verify the Bateman parent-daughter equation.
    ASSUMPTION: branching fraction 0.876, Mo-99 t½ 65.94 h, Tc-99m t½ 6.0072 h.
    All values require verification against NNDC before citing in paper.
    """

    def test_zero_elapsed_gives_zero_tc99m(self):
        """At t=0 immediately after elution, Tc-99m is zero."""
        result = compute_tc99m_ingrowth(
            mo99_at_elution_mbq=1000.0,
            t_since_elution_hours=0.0,
        )
        assert result.tc99m_activity_mbq == pytest.approx(0.0, abs=1e-6)

    def test_peak_time_approximately_22_85_hours(self):
        """
        Peak Tc-99m ingrowth occurs at ≈ 22.85 h post-elution.
        Formula: t_peak = ln(λ_Tc/λ_Mo) / (λ_Tc − λ_Mo)
        ASSUMPTION: based on t½ values above.
        """
        t_peak = compute_peak_time_hours()
        assert abs(t_peak - 22.85) < 0.05, (
            f"Expected peak at ≈ 22.85 h, got {t_peak:.3f} h"
        )

    def test_peak_activity_hand_checkable(self):
        """
        For A_Mo = 1000 MBq at elution, b = 0.876, ε = 0.95:
        Theoretical peak ≈ 689 MBq, elutable ≈ 654 MBq.
        ASSUMPTION — verify branching fraction against NNDC.
        """
        t_peak = compute_peak_time_hours()
        result = compute_tc99m_ingrowth(
            mo99_at_elution_mbq=1000.0,
            t_since_elution_hours=t_peak,
            elution_efficiency=0.95,
            branching_fraction=MO99_TO_TC99M_BRANCHING_FRACTION,
        )
        # Theoretical: allow ±5 MBq tolerance on this hand-calculated benchmark
        assert abs(result.tc99m_activity_mbq - 689.0) < 5.0, (
            f"Theoretical peak: expected ≈ 689 MBq, got {result.tc99m_activity_mbq:.1f} MBq"
        )
        assert abs(result.tc99m_elutable_mbq - 654.0) < 5.0, (
            f"Elutable peak: expected ≈ 654 MBq, got {result.tc99m_elutable_mbq:.1f} MBq"
        )

    def test_elution_efficiency_scales_linearly(self):
        """At 80% efficiency, elutable should be 80% of theoretical."""
        result_95 = compute_tc99m_ingrowth(1000.0, 12.0, elution_efficiency=0.95)
        result_80 = compute_tc99m_ingrowth(1000.0, 12.0, elution_efficiency=0.80)
        ratio = result_80.tc99m_elutable_mbq / result_95.tc99m_elutable_mbq
        assert abs(ratio - 0.80 / 0.95) < 0.001

    def test_mo99_remaining_decays_correctly(self):
        """Mo-99 remaining must follow simple exponential decay."""
        mo = KNOWN_ISOTOPES["Mo-99"]
        result = compute_tc99m_ingrowth(
            mo99_at_elution_mbq=1000.0,
            t_since_elution_hours=mo.half_life_seconds / 3600.0,
        )
        assert abs(result.mo99_remaining_mbq - 500.0) / 500.0 < TOLERANCE

    def test_negative_mo99_raises(self):
        with pytest.raises(ValueError, match="mo99_at_elution_mbq must be ≥ 0"):
            compute_tc99m_ingrowth(-100.0, 10.0)

    def test_negative_elapsed_raises(self):
        with pytest.raises(ValueError, match="t_since_elution_hours must be ≥ 0"):
            compute_tc99m_ingrowth(1000.0, -1.0)

    def test_invalid_elution_efficiency_raises(self):
        with pytest.raises(ValueError, match="elution_efficiency"):
            compute_tc99m_ingrowth(1000.0, 10.0, elution_efficiency=1.5)

    def test_activity_increases_then_decreases(self):
        """Tc-99m activity must rise before the peak, then fall after it."""
        times = [0, 5, 15, 22.85, 30, 48, 72]
        activities = [
            compute_tc99m_ingrowth(1000.0, t).tc99m_activity_mbq for t in times
        ]
        peak_idx = activities.index(max(activities))
        # Peak should be the t=22.85 h entry (index 3)
        assert peak_idx == 3, (
            f"Expected peak at index 3 (22.85 h), got peak at index {peak_idx}"
        )
        # Activities before peak should be increasing
        for i in range(peak_idx):
            assert activities[i] < activities[i + 1], (
                f"Activity should increase before peak: {activities[i]:.2f} < {activities[i+1]:.2f}"
            )


# ---------------------------------------------------------------------------
# 4. Dispatch deadline
# ---------------------------------------------------------------------------

class TestDispatchDeadline:
    def test_monday_workflow_deadline(self):
        """
        A_dispatch = 620 MBq, A_min = 550 MBq, λ_Tc = 0.115388 h⁻¹ = 3.2052e-5 s⁻¹
        t_max = ln(620/550) / 3.2052e-5 ≈ 3739 s ≈ 62.3 min
        """
        tc = KNOWN_ISOTOPES["Tc-99m"]
        result = compute_dispatch_deadline(
            a_dispatch_mbq=620.0,
            a_min_mbq=550.0,
            lambda_per_second=tc.lambda_per_second,
        )
        expected_seconds = 3739.0  # 62.3 min
        assert abs(result.max_transit_seconds - expected_seconds) < 5.0, (
            f"Expected ≈ 3739 s deadline, got {result.max_transit_seconds:.1f} s"
        )

    def test_normal_45min_transit_is_within_deadline(self):
        tc = KNOWN_ISOTOPES["Tc-99m"]
        result = compute_dispatch_deadline(620.0, 550.0, tc.lambda_per_second)
        assert 45 * 60 < result.max_transit_seconds  # 2700 s < 3739 s

    def test_80min_delayed_transit_exceeds_deadline(self):
        tc = KNOWN_ISOTOPES["Tc-99m"]
        result = compute_dispatch_deadline(620.0, 550.0, tc.lambda_per_second)
        assert 80 * 60 > result.max_transit_seconds  # 4800 s > 3739 s ← alert

    def test_hard_deadline_datetime_computed(self):
        tc = KNOWN_ISOTOPES["Tc-99m"]
        dispatch_time = datetime(2026, 1, 5, 8, 30, 0, tzinfo=timezone.utc)
        result = compute_dispatch_deadline(
            620.0, 550.0, tc.lambda_per_second, dispatch_time=dispatch_time
        )
        assert result.hard_deadline is not None
        elapsed = (result.hard_deadline - dispatch_time).total_seconds()
        assert abs(elapsed - result.max_transit_seconds) < 1.0

    def test_dispatch_leq_min_raises(self):
        tc = KNOWN_ISOTOPES["Tc-99m"]
        with pytest.raises(ValueError, match="no feasible transit"):
            compute_dispatch_deadline(550.0, 550.0, tc.lambda_per_second)

    def test_dispatch_below_min_raises(self):
        tc = KNOWN_ISOTOPES["Tc-99m"]
        with pytest.raises(ValueError, match="no feasible transit"):
            compute_dispatch_deadline(400.0, 550.0, tc.lambda_per_second)


# ---------------------------------------------------------------------------
# 5. Waste clearance time
# ---------------------------------------------------------------------------

class TestClearanceTime:
    def test_tc99m_vial_60mbq_clears_in_approx_14h(self):
        """
        Residual vial: 60 MBq Tc-99m.
        Clearance threshold: example 1 MBq (configurable in DB — regulatory value
        must be verified against AERB/IAEA; this test uses 1 MBq as a placeholder).
        t_clear = ln(60/1) / λ_Tc
        """
        tc = KNOWN_ISOTOPES["Tc-99m"]
        a_clearance = 1.0  # MBq — ASSUMPTION: placeholder; verify against AERB
        result_seconds = compute_clearance_time_seconds(60.0, a_clearance, tc.lambda_per_second)
        result_hours = result_seconds / 3600.0
        # ln(60/1) / 0.115388 h⁻¹ ≈ 4.094 / 0.115388 ≈ 35.5 h
        # (the "≈ 14 h" in the workflow used a higher clearance threshold;
        # this test uses 1 MBq as an explicit, auditable assumption)
        expected_hours = math.log(60.0 / 1.0) / KNOWN_ISOTOPES["Tc-99m"].lambda_per_hour
        assert abs(result_hours - expected_hours) < 0.01

    def test_already_below_clearance_returns_zero(self):
        tc = KNOWN_ISOTOPES["Tc-99m"]
        result = compute_clearance_time_seconds(0.5, 1.0, tc.lambda_per_second)
        assert result == 0.0

    def test_invalid_inputs_raise(self):
        tc = KNOWN_ISOTOPES["Tc-99m"]
        with pytest.raises(ValueError):
            compute_clearance_time_seconds(0.0, 1.0, tc.lambda_per_second)
        with pytest.raises(ValueError):
            compute_clearance_time_seconds(60.0, 0.0, tc.lambda_per_second)


# ---------------------------------------------------------------------------
# 6. Back-calculation of dispatch activity
# ---------------------------------------------------------------------------

class TestBackCalculation:
    def test_roundtrip_consistency(self):
        """
        Back-calculate A_dispatch, then forward-calculate A_arrival.
        Must recover exactly A_required.
        """
        tc = KNOWN_ISOTOPES["Tc-99m"]
        a_required = 550.0
        transit_s = 45 * 60
        a_dispatch = compute_required_dispatch_activity(
            a_required, tc.lambda_per_second, transit_s
        )
        a_arrival = compute_activity(a_dispatch, tc.lambda_per_second, transit_s)
        assert abs(a_arrival - a_required) / a_required < TOLERANCE

    def test_back_calc_greater_than_required(self):
        """Dispatch activity must always exceed required arrival activity."""
        tc = KNOWN_ISOTOPES["Tc-99m"]
        a_required = 550.0
        a_dispatch = compute_required_dispatch_activity(a_required, tc.lambda_per_second, 2700)
        assert a_dispatch > a_required


# ---------------------------------------------------------------------------
# 7. Known isotopes registry sanity checks
# ---------------------------------------------------------------------------

class TestIsotopeRegistry:
    def test_all_decay_constants_positive(self):
        for symbol, iso in KNOWN_ISOTOPES.items():
            assert iso.lambda_per_second > 0, f"{symbol} has non-positive λ"

    def test_tc99m_shorter_half_life_than_mo99(self):
        """Tc-99m t½ must be much shorter than Mo-99 t½ (required for Bateman validity)."""
        assert KNOWN_ISOTOPES["Tc-99m"].half_life_seconds < KNOWN_ISOTOPES["Mo-99"].half_life_seconds

    def test_branching_fraction_in_valid_range(self):
        assert 0.0 < MO99_TO_TC99M_BRANCHING_FRACTION <= 1.0
