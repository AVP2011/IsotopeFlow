"""
IsotopeFlow Decay Engine — M1 Core
====================================
Implements radioactive decay physics for the supply-chain simulator.

All calculations use SI base unit seconds internally.
Caller is responsible for unit conversion before passing arguments.

ASSUMPTIONS (verify against primary sources before citing in paper):
  - Mo-99 half-life: 65.94 h  → Source to verify: NNDC (nndc.bnl.gov)
  - Tc-99m half-life: 6.0072 h → Source to verify: NNDC
  - Mo-99 → Tc-99m branching fraction b: 0.876 → Source to verify: NNDC / IAEA NDS
  - Elution efficiency: 0.95 (typical range 0.90–0.95) → verify per manufacturer spec
  - Mo-99 breakthrough limit: configurable (does not hardcode a regulatory value;
    the regulatory limit must be supplied from the isotope configuration table,
    verified against current AERB / IAEA guidance)
"""

from __future__ import annotations

import math
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import NamedTuple


# ---------------------------------------------------------------------------
# Physical constants
# These are marked ASSUMPTION where the primary source has not been verified.
# ---------------------------------------------------------------------------

SECONDS_PER_HOUR: float = 3600.0
LN2: float = math.log(2)


# ---------------------------------------------------------------------------
# Data containers
# ---------------------------------------------------------------------------

@dataclass(frozen=True)
class IsotopePhysics:
    """
    Immutable physical parameters for one nuclide.
    All half-lives stored in SECONDS for internal consistency.
    """
    symbol: str
    half_life_seconds: float
    decay_mode: str
    # ASSUMPTION fields — caller must populate from a verified source
    source_reference: str = "UNVERIFIED — populate from NNDC/IAEA NDS"

    @property
    def lambda_per_second(self) -> float:
        """Decay constant λ = ln(2) / t½  (s⁻¹)."""
        if self.half_life_seconds <= 0:
            raise ValueError(f"half_life_seconds must be > 0, got {self.half_life_seconds}")
        return LN2 / self.half_life_seconds

    @property
    def lambda_per_hour(self) -> float:
        return self.lambda_per_second * SECONDS_PER_HOUR


# ASSUMPTION: half-life values below — verify against NNDC before citing in paper.
# Source placeholder: https://www.nndc.bnl.gov/
KNOWN_ISOTOPES: dict[str, IsotopePhysics] = {
    "Mo-99": IsotopePhysics(
        symbol="Mo-99",
        half_life_seconds=65.94 * SECONDS_PER_HOUR,  # ASSUMPTION: verify NNDC
        decay_mode="beta-/gamma",
        source_reference="ASSUMPTION: 65.94 h — verify against NNDC",
    ),
    "Tc-99m": IsotopePhysics(
        symbol="Tc-99m",
        half_life_seconds=6.0072 * SECONDS_PER_HOUR,  # ASSUMPTION: verify NNDC
        decay_mode="gamma",
        source_reference="ASSUMPTION: 6.0072 h — verify against NNDC",
    ),
    "F-18": IsotopePhysics(
        symbol="F-18",
        half_life_seconds=1.8290 * SECONDS_PER_HOUR,  # ASSUMPTION: verify NNDC
        decay_mode="beta+",
        source_reference="ASSUMPTION: 1.8290 h — verify against NNDC",
    ),
    "I-131": IsotopePhysics(
        symbol="I-131",
        half_life_seconds=192.50 * SECONDS_PER_HOUR,  # ASSUMPTION: verify NNDC
        decay_mode="beta-/gamma",
        source_reference="ASSUMPTION: 192.50 h — verify against NNDC",
    ),
    "Lu-177": IsotopePhysics(
        symbol="Lu-177",
        half_life_seconds=159.48 * SECONDS_PER_HOUR,  # ASSUMPTION: verify NNDC
        decay_mode="beta-/gamma",
        source_reference="ASSUMPTION: 159.48 h — verify against NNDC",
    ),
    "Ga-68": IsotopePhysics(
        symbol="Ga-68",
        half_life_seconds=1.1277 * SECONDS_PER_HOUR,  # ASSUMPTION: verify NNDC
        decay_mode="beta+",
        source_reference="ASSUMPTION: 1.1277 h — verify against NNDC",
    ),
}

# Mo-99 → Tc-99m branching fraction
# ASSUMPTION: 0.876 — verify against NNDC / IAEA Nuclear Data Services
MO99_TO_TC99M_BRANCHING_FRACTION: float = 0.876  # ASSUMPTION — must verify


# ---------------------------------------------------------------------------
# Core decay functions
# ---------------------------------------------------------------------------

def compute_activity(
    a0_mbq: float,
    lambda_per_second: float,
    elapsed_seconds: float,
) -> float:
    """
    Compute activity after elapsed time using A(t) = A₀ × exp(−λt).

    Args:
        a0_mbq: Initial activity in MBq (must be ≥ 0).
        lambda_per_second: Decay constant λ (s⁻¹, must be > 0).
        elapsed_seconds: Time elapsed since reference (must be ≥ 0).

    Returns:
        Activity in MBq at time t.

    Raises:
        ValueError: If any input is physically invalid.

    Example (hand-checkable):
        Tc-99m, A₀ = 1000 MBq, t = one half-life (6.0072 h = 21625.9 s):
        λ = ln(2) / 21625.9 = 3.205e-5 s⁻¹
        A = 1000 × exp(−3.205e-5 × 21625.9) = 1000 × 0.5000 = 500.0 MBq
    """
    if a0_mbq < 0:
        raise ValueError(f"a0_mbq must be ≥ 0, got {a0_mbq}")
    if lambda_per_second <= 0:
        raise ValueError(f"lambda_per_second must be > 0, got {lambda_per_second}")
    if elapsed_seconds < 0:
        raise ValueError(f"elapsed_seconds must be ≥ 0, got {elapsed_seconds}")
    if a0_mbq == 0.0:
        return 0.0

    return a0_mbq * math.exp(-lambda_per_second * elapsed_seconds)


def compute_activity_at_time(
    a0_mbq: float,
    isotope: IsotopePhysics,
    reference_time: datetime,
    target_time: datetime,
) -> float:
    """
    Compute activity at a specific datetime given a reference calibration point.
    Both datetimes must be timezone-aware.

    Args:
        a0_mbq: Activity at reference_time (MBq).
        isotope: IsotopePhysics instance.
        reference_time: Calibration/measurement time (timezone-aware).
        target_time: Time at which to compute activity (timezone-aware).

    Returns:
        Activity in MBq at target_time.
    """
    if reference_time.tzinfo is None or target_time.tzinfo is None:
        raise ValueError("Both reference_time and target_time must be timezone-aware.")
    if target_time < reference_time:
        raise ValueError("target_time must be ≥ reference_time.")

    elapsed_seconds = (target_time - reference_time).total_seconds()
    return compute_activity(a0_mbq, isotope.lambda_per_second, elapsed_seconds)


# ---------------------------------------------------------------------------
# Bateman equation: Mo-99 / Tc-99m parent-daughter ingrowth
# ---------------------------------------------------------------------------

class BatemanResult(NamedTuple):
    tc99m_activity_mbq: float      # Tc-99m elutable activity (before efficiency)
    tc99m_elutable_mbq: float      # After applying elution_efficiency
    mo99_remaining_mbq: float      # Mo-99 remaining at time t


def compute_tc99m_ingrowth(
    mo99_at_elution_mbq: float,
    t_since_elution_hours: float,
    elution_efficiency: float = 0.95,
    branching_fraction: float = MO99_TO_TC99M_BRANCHING_FRACTION,
) -> BatemanResult:
    """
    Compute Tc-99m activity in a Mo-99/Tc-99m generator after elution using
    the Bateman parent-daughter ingrowth equation.

    After an elution at t=0, the Tc-99m is set to zero and regrows from the
    remaining Mo-99 parent.  This does NOT use simple first-order Tc-99m decay —
    that approach is physically incorrect for the generator model.

    Equation:
        A_Tc(t) = b × A_Mo0 × [λ_Tc / (λ_Tc − λ_Mo)] × [exp(−λ_Mo×t) − exp(−λ_Tc×t)]

    where:
        b           = Mo-99 → Tc-99m branching fraction (≈ 0.876, ASSUMPTION)
        A_Mo0       = Mo-99 activity at time of last elution (MBq)
        λ_Mo, λ_Tc = decay constants (h⁻¹)
        t           = hours since last elution

    Args:
        mo99_at_elution_mbq: Mo-99 activity at the moment of last elution (MBq).
        t_since_elution_hours: Hours since the last elution (≥ 0).
        elution_efficiency: Fraction of available Tc-99m recovered (ASSUMPTION: 0.95).
        branching_fraction: Mo-99 → Tc-99m branching fraction (ASSUMPTION: 0.876).

    Returns:
        BatemanResult with theoretical and elutable Tc-99m activity, plus Mo-99 remaining.

    Raises:
        ValueError: On invalid inputs.

    Hand-checkable example:
        mo99_at_elution_mbq = 1000 MBq, t = 22.85 h (peak time), b = 0.876, ε = 0.95
        λ_Mo = 0.010511 h⁻¹, λ_Tc = 0.115388 h⁻¹
        factor = 0.115388 / (0.115388 - 0.010511) = 0.115388 / 0.104877 = 1.10022
        A_Tc = 0.876 × 1000 × 1.10022 × (exp(-0.010511×22.85) - exp(-0.115388×22.85))
             = 876 × 1.10022 × (exp(-0.24018) - exp(-2.63611))
             = 876 × 1.10022 × (0.78658 - 0.07163)
             = 876 × 1.10022 × 0.71495
             ≈ 689 MBq (theoretical)
             ≈ 654 MBq (at 95% efficiency)
    """
    if mo99_at_elution_mbq < 0:
        raise ValueError(f"mo99_at_elution_mbq must be ≥ 0, got {mo99_at_elution_mbq}")
    if t_since_elution_hours < 0:
        raise ValueError(f"t_since_elution_hours must be ≥ 0, got {t_since_elution_hours}")
    if not (0 < elution_efficiency <= 1.0):
        raise ValueError(f"elution_efficiency must be in (0, 1], got {elution_efficiency}")
    if not (0 < branching_fraction <= 1.0):
        raise ValueError(f"branching_fraction must be in (0, 1], got {branching_fraction}")

    mo99 = KNOWN_ISOTOPES["Mo-99"]
    tc99m = KNOWN_ISOTOPES["Tc-99m"]

    lam_mo = mo99.lambda_per_hour   # h⁻¹
    lam_tc = tc99m.lambda_per_hour  # h⁻¹
    t = t_since_elution_hours

    # Mo-99 remaining at time t
    mo99_remaining = mo99_at_elution_mbq * math.exp(-lam_mo * t)

    # Bateman ingrowth term
    # Guard: if λ_Tc ≈ λ_Mo (not the case here, but defensive)
    if abs(lam_tc - lam_mo) < 1e-12:
        raise ValueError("λ_Tc and λ_Mo are too close; Bateman formula is degenerate.")

    factor = lam_tc / (lam_tc - lam_mo)
    ingrowth = math.exp(-lam_mo * t) - math.exp(-lam_tc * t)

    tc99m_theoretical = branching_fraction * mo99_at_elution_mbq * factor * ingrowth
    tc99m_theoretical = max(0.0, tc99m_theoretical)  # clamp numerical noise
    tc99m_elutable = tc99m_theoretical * elution_efficiency

    return BatemanResult(
        tc99m_activity_mbq=tc99m_theoretical,
        tc99m_elutable_mbq=tc99m_elutable,
        mo99_remaining_mbq=mo99_remaining,
    )


def compute_peak_time_hours(
    lambda_mo_per_hour: float | None = None,
    lambda_tc_per_hour: float | None = None,
) -> float:
    """
    Compute the time after elution at which Tc-99m activity peaks:
        t_peak = ln(λ_Tc / λ_Mo) / (λ_Tc − λ_Mo)

    Using default KNOWN_ISOTOPES values if not supplied.

    Hand-checkable:
        λ_Mo = 0.010511 h⁻¹, λ_Tc = 0.115388 h⁻¹
        t_peak = ln(0.115388 / 0.010511) / (0.115388 - 0.010511)
               = ln(10.978) / 0.104877
               = 2.3959 / 0.104877
               ≈ 22.85 h
    """
    lam_mo = lambda_mo_per_hour or KNOWN_ISOTOPES["Mo-99"].lambda_per_hour
    lam_tc = lambda_tc_per_hour or KNOWN_ISOTOPES["Tc-99m"].lambda_per_hour

    if lam_tc <= lam_mo:
        raise ValueError("λ_Tc must be > λ_Mo for transient equilibrium.")

    return math.log(lam_tc / lam_mo) / (lam_tc - lam_mo)


# ---------------------------------------------------------------------------
# Dispatch deadline
# ---------------------------------------------------------------------------

class DeadlineResult(NamedTuple):
    max_transit_seconds: float   # seconds of transit before A drops below A_min
    hard_deadline: datetime | None  # absolute datetime (if dispatch_time supplied)
    activity_at_deadline: float  # = A_min (confirmation)


def compute_dispatch_deadline(
    a_dispatch_mbq: float,
    a_min_mbq: float,
    lambda_per_second: float,
    dispatch_time: datetime | None = None,
) -> DeadlineResult:
    """
    Compute the maximum allowable transit time before activity drops below clinical minimum.

        t_max = ln(A_dispatch / A_min) / λ

    Args:
        a_dispatch_mbq: Activity at dispatch (MBq).
        a_min_mbq: Minimum acceptable activity at arrival (MBq).
        lambda_per_second: Decay constant (s⁻¹).
        dispatch_time: Optional timezone-aware dispatch datetime; if supplied,
                       hard_deadline = dispatch_time + t_max seconds.

    Returns:
        DeadlineResult with max transit in seconds, optional hard datetime, and A_min confirmation.

    Raises:
        ValueError: If A_dispatch ≤ A_min (no feasible transit) or inputs invalid.

    Hand-checkable example (from Monday workflow):
        A_dispatch = 620 MBq, A_min = 550 MBq, λ_Tc = 0.115388 h⁻¹ = 3.2052e-5 s⁻¹
        t_max = ln(620/550) / 3.2052e-5
              = ln(1.12727) / 3.2052e-5
              = 0.11985 / 3.2052e-5
              = 3739 s ≈ 62.3 min
    """
    if a_dispatch_mbq <= 0:
        raise ValueError(f"a_dispatch_mbq must be > 0, got {a_dispatch_mbq}")
    if a_min_mbq <= 0:
        raise ValueError(f"a_min_mbq must be > 0, got {a_min_mbq}")
    if lambda_per_second <= 0:
        raise ValueError(f"lambda_per_second must be > 0, got {lambda_per_second}")
    if a_dispatch_mbq <= a_min_mbq:
        raise ValueError(
            f"a_dispatch_mbq ({a_dispatch_mbq}) must be > a_min_mbq ({a_min_mbq}); "
            "no feasible transit exists."
        )

    max_transit_seconds = math.log(a_dispatch_mbq / a_min_mbq) / lambda_per_second

    hard_deadline = None
    if dispatch_time is not None:
        if dispatch_time.tzinfo is None:
            raise ValueError("dispatch_time must be timezone-aware.")
        from datetime import timedelta
        hard_deadline = dispatch_time + timedelta(seconds=max_transit_seconds)

    return DeadlineResult(
        max_transit_seconds=max_transit_seconds,
        hard_deadline=hard_deadline,
        activity_at_deadline=a_min_mbq,
    )


# ---------------------------------------------------------------------------
# Waste clearance
# ---------------------------------------------------------------------------

def compute_clearance_time_seconds(
    a_now_mbq: float,
    a_clearance_mbq: float,
    lambda_per_second: float,
) -> float:
    """
    Compute time until activity drops below the regulatory clearance threshold.

        t_clear = ln(A_now / A_clearance) / λ

    This is DECISION SUPPORT only.
    Regulatory clearance must be authorized by qualified personnel.

    Args:
        a_now_mbq: Current activity (MBq).
        a_clearance_mbq: Regulatory clearance threshold (MBq).
        lambda_per_second: Decay constant (s⁻¹).

    Returns:
        Seconds until A < A_clearance.

    Raises:
        ValueError: If A_now ≤ A_clearance (already below threshold, clearance time = 0 context).
    """
    if a_now_mbq <= 0:
        raise ValueError(f"a_now_mbq must be > 0, got {a_now_mbq}")
    if a_clearance_mbq <= 0:
        raise ValueError(f"a_clearance_mbq must be > 0, got {a_clearance_mbq}")
    if lambda_per_second <= 0:
        raise ValueError(f"lambda_per_second must be > 0, got {lambda_per_second}")
    if a_now_mbq <= a_clearance_mbq:
        return 0.0  # already at or below clearance level

    return math.log(a_now_mbq / a_clearance_mbq) / lambda_per_second


# ---------------------------------------------------------------------------
# Dispatch back-calculation
# ---------------------------------------------------------------------------

def compute_required_dispatch_activity(
    a_required_at_admin_mbq: float,
    lambda_per_second: float,
    transit_seconds: float,
) -> float:
    """
    Back-calculate the activity that must be dispatched so that A_required arrives
    at the hospital after transit decay:
        A_dispatch = A_required × exp(+λ × t_transit)

    Args:
        a_required_at_admin_mbq: Minimum activity needed at administration.
        lambda_per_second: Decay constant (s⁻¹).
        transit_seconds: Planned transit duration (s).

    Returns:
        Required dispatch activity in MBq.
    """
    if a_required_at_admin_mbq <= 0:
        raise ValueError(f"a_required_at_admin_mbq must be > 0, got {a_required_at_admin_mbq}")
    if lambda_per_second <= 0:
        raise ValueError(f"lambda_per_second must be > 0, got {lambda_per_second}")
    if transit_seconds < 0:
        raise ValueError(f"transit_seconds must be ≥ 0, got {transit_seconds}")

    return a_required_at_admin_mbq * math.exp(lambda_per_second * transit_seconds)
