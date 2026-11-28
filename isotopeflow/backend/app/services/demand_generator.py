"""
India-Calibrated Synthetic Demand Generator — Milestone 3 (Step 3.1)
=====================================================================
Generates realistic, research-grade synthetic radioisotope clinical demand,
calibrated to Indian healthcare tiers (AIIMS, Tata Memorial, Tier-2 medical
colleges), day-of-week clinical schedules, national/festive holidays,
clinical deferrals (Binomial), hospital over-ordering buffers, and supply
shocks (reactor outages / airport customs delays).
"""

from __future__ import annotations

import datetime
from dataclasses import asdict, dataclass, field
from typing import Any, Dict, List, Optional, Set, Tuple

import numpy as np


@dataclass(frozen=True)
class HospitalProfile:
    """Represents a healthcare facility in the Indian supply network."""
    id: str
    name: str
    tier: str  # "TIER_1" (Apex / Comprehensive Cancer Centre) or "TIER_2" (Regional / State Medical College)
    city: str
    base_volume_multiplier: float = 1.0


@dataclass(frozen=True)
class IsotopeProfile:
    """Clinical characteristics for standard radioisotope procedures."""
    code: str
    name: str
    dose_mbq: float
    base_scans_tier_1: float
    base_scans_tier_2: float


# Default India Reference Hospitals
DEFAULT_HOSPITALS: List[HospitalProfile] = [
    HospitalProfile(
        id="HOSP_AIIMS_DELHI",
        name="AIIMS New Delhi",
        tier="TIER_1",
        city="New Delhi",
        base_volume_multiplier=1.2,
    ),
    HospitalProfile(
        id="HOSP_TMH_MUMBAI",
        name="Tata Memorial Hospital",
        tier="TIER_1",
        city="Mumbai",
        base_volume_multiplier=1.1,
    ),
    HospitalProfile(
        id="HOSP_PGIMER_CHD",
        name="PGIMER Chandigarh",
        tier="TIER_1",
        city="Chandigarh",
        base_volume_multiplier=1.0,
    ),
    HospitalProfile(
        id="HOSP_CMC_VELLORE",
        name="CMC Vellore",
        tier="TIER_2",
        city="Vellore",
        base_volume_multiplier=0.6,
    ),
    HospitalProfile(
        id="HOSP_KGMU_LKO",
        name="KGMU Lucknow",
        tier="TIER_2",
        city="Lucknow",
        base_volume_multiplier=0.5,
    ),
    HospitalProfile(
        id="HOSP_IGIMS_PATNA",
        name="IGIMS Patna",
        tier="TIER_2",
        city="Patna",
        base_volume_multiplier=0.4,
    ),
]

# Standard Radioisotope Reference Profiles (IAEA TRS 456 & Indian Nuclear Medicine practice)
DEFAULT_ISOTOPES: List[IsotopeProfile] = [
    IsotopeProfile(
        code="Tc-99m",
        name="Technetium-99m",
        dose_mbq=550.0,  # Standard SPECT bone/cardiac scan dose (MBq)
        base_scans_tier_1=25.0,
        base_scans_tier_2=8.0,
    ),
    IsotopeProfile(
        code="F-18",
        name="Fluorine-18 (FDG)",
        dose_mbq=370.0,  # 10 mCi PET/CT oncology scan
        base_scans_tier_1=14.0,
        base_scans_tier_2=4.0,
    ),
    IsotopeProfile(
        code="I-131",
        name="Iodine-131",
        dose_mbq=1850.0,  # ~50 mCi thyroid ablation/therapy
        base_scans_tier_1=4.0,
        base_scans_tier_2=1.2,
    ),
    IsotopeProfile(
        code="Lu-177",
        name="Lutetium-177",
        dose_mbq=7400.0,  # ~200 mCi PRRT / PSMA peptide therapy
        base_scans_tier_1=2.0,
        base_scans_tier_2=0.6,
    ),
]

# Day-of-week multipliers (0 = Monday, 6 = Sunday)
# Indian nuclear medicine depts observe peak mid-week workflows, reduced Saturdays, closed Sundays
DOW_MULTIPLIERS: Dict[int, float] = {
    0: 1.10,  # Monday backlog surge
    1: 1.15,  # Tuesday peak
    2: 1.15,  # Wednesday peak
    3: 1.10,  # Thursday
    4: 0.95,  # Friday pre-weekend taper
    5: 0.40,  # Saturday elective half-day
    6: 0.00,  # Sunday elective closed
}

# Major Indian National Holidays & Festivals (Calendar 2025-2026)
INDIAN_HOLIDAYS: Dict[str, Tuple[str, float]] = {
    # 2025
    "2025-01-26": ("Republic Day", 0.10),
    "2025-03-14": ("Holi", 0.10),
    "2025-03-31": ("Eid-ul-Fitr", 0.20),
    "2025-08-15": ("Independence Day", 0.10),
    "2025-10-02": ("Gandhi Jayanti & Dussehra", 0.10),
    "2025-10-20": ("Diwali Eve", 0.30),
    "2025-10-21": ("Diwali", 0.15),
    "2025-10-22": ("Govardhan Puja", 0.25),
    "2025-10-23": ("Bhai Dooj", 0.35),
    "2025-12-25": ("Christmas", 0.20),
    # 2026
    "2026-01-26": ("Republic Day", 0.10),
    "2026-03-04": ("Holi", 0.10),
    "2026-03-20": ("Eid-ul-Fitr", 0.20),
    "2026-08-15": ("Independence Day", 0.10),
    "2026-10-02": ("Gandhi Jayanti", 0.10),
    "2026-10-19": ("Dussehra", 0.20),
    "2026-11-08": ("Diwali Eve", 0.30),
    "2026-11-09": ("Diwali", 0.15),
    "2026-11-10": ("Govardhan Puja", 0.25),
    "2026-12-25": ("Christmas", 0.20),
}


@dataclass
class SupplyShockWindow:
    """Defines an unplanned supply disruption (reactor outage or customs hold)."""
    start_date: datetime.date
    end_date: datetime.date
    affected_isotopes: Optional[Set[str]] = None  # None means all
    affected_hospitals: Optional[Set[str]] = None  # None means all
    reason: str = "Reactor Outage / Customs Clearance Hold"


@dataclass
class DemandGeneratorConfig:
    """Configuration parameters for synthetic demand generation."""
    start_date: datetime.date = field(default_factory=lambda: datetime.date(2025, 1, 1))
    num_days: int = 180  # ~6 months
    seed: int = 42
    hospitals: List[HospitalProfile] = field(default_factory=lambda: list(DEFAULT_HOSPITALS))
    isotopes: List[IsotopeProfile] = field(default_factory=lambda: list(DEFAULT_ISOTOPES))
    over_order_buffer: float = 0.15  # 15% safety buffer padded by hospital
    deferral_rate: float = 0.08  # 8% baseline clinical patient deferral / no-show rate
    supply_shocks: List[SupplyShockWindow] = field(default_factory=list)


@dataclass
class DailyDemandRecord:
    """
    Synthesized daily hospital radioisotope demand and administration record.
    
    Contains both scheduled clinical scans and actual completed scans, explicit
    differentiation of hospital over-ordering from clinical deferrals, and
    clear separation of unfulfilled demand under supply shock events.
    """
    date: str  # YYYY-MM-DD
    hospital_id: str
    hospital_name: str
    hospital_tier: str
    isotope_code: str
    scheduled_scans: int
    deferred_scans: int
    completed_scans: int
    dose_mbq: float
    ordered_activity_mbq: float
    administered_activity_mbq: float
    supply_shock_active: bool
    is_weekend: bool
    is_holiday: bool
    day_of_week: int  # 0=Monday, 6=Sunday
    holiday_name: Optional[str] = None
    over_order_buffer: float = 0.15
    deferral_rate: float = 0.08

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


class IndiaDemandGenerator:
    """
    Generates synthetic daily demand records across hospitals and isotopes
    using non-homogeneous Poisson processes and Binomial clinical deferral sampling.
    """

    def __init__(self, config: Optional[DemandGeneratorConfig] = None):
        self.config = config or DemandGeneratorConfig()
        self.rng = np.random.default_rng(self.config.seed)

    def _is_supply_shock_active(
        self,
        current_date: datetime.date,
        isotope_code: str,
        hospital_id: str,
    ) -> bool:
        for shock in self.config.supply_shocks:
            if shock.start_date <= current_date <= shock.end_date:
                if shock.affected_isotopes is not None and isotope_code not in shock.affected_isotopes:
                    continue
                if shock.affected_hospitals is not None and hospital_id not in shock.affected_hospitals:
                    continue
                return True
        return False

    def generate(self) -> List[DailyDemandRecord]:
        """
        Executes the generation loop across the configured time horizon.
        
        Returns a list of DailyDemandRecord entries sorted by date, hospital, and isotope.
        """
        records: List[DailyDemandRecord] = []

        for day_offset in range(self.config.num_days):
            current_date = self.config.start_date + datetime.timedelta(days=day_offset)
            date_str = current_date.isoformat()
            dow = current_date.weekday()
            is_weekend = dow in (5, 6)

            # Check holiday multiplier
            holiday_info = INDIAN_HOLIDAYS.get(date_str)
            if holiday_info is not None:
                is_holiday = True
                holiday_name, holiday_mult = holiday_info
            else:
                is_holiday = False
                holiday_name, holiday_mult = None, 1.0

            dow_mult = DOW_MULTIPLIERS[dow]

            for hospital in self.config.hospitals:
                for isotope in self.config.isotopes:
                    # Select base scan rate based on tier
                    if hospital.tier == "TIER_1":
                        base_scans = isotope.base_scans_tier_1
                    else:
                        base_scans = isotope.base_scans_tier_2

                    # Non-homogeneous Poisson rate lambda(t)
                    lam = (
                        base_scans
                        * hospital.base_volume_multiplier
                        * dow_mult
                        * holiday_mult
                    )

                    # 1. Sample scheduled scans via non-homogeneous Poisson
                    if lam <= 0.0:
                        scheduled_scans = 0
                    else:
                        scheduled_scans = int(self.rng.poisson(lam))

                    # 2. Sample clinical deferrals via Binomial(scheduled_scans, deferral_rate)
                    if scheduled_scans > 0:
                        deferred_scans = int(
                            self.rng.binomial(scheduled_scans, self.config.deferral_rate)
                        )
                    else:
                        deferred_scans = 0

                    # 3. Hospital over-ordering calculation:
                    # Hospital orders activity for ALL scheduled scans plus a safety over-order buffer
                    # (Note: Over-ordering buffer accounts for transit decay and clinical buffer)
                    ordered_activity_mbq = float(
                        scheduled_scans * isotope.dose_mbq * (1.0 + self.config.over_order_buffer)
                    )

                    # 4. Supply shock determination:
                    # Supply shock (reactor shutdown / customs delay) does NOT erase patient demand.
                    # Hospital ordered normally, but stockout prevents radiopharmacy delivery.
                    shock_active = self._is_supply_shock_active(
                        current_date, isotope.code, hospital.id
                    )

                    if shock_active:
                        # Stockout / unfulfilled clinical demand
                        completed_scans = 0
                        administered_activity_mbq = 0.0
                    else:
                        completed_scans = max(0, scheduled_scans - deferred_scans)
                        administered_activity_mbq = float(
                            completed_scans * isotope.dose_mbq
                        )

                    record = DailyDemandRecord(
                        date=date_str,
                        hospital_id=hospital.id,
                        hospital_name=hospital.name,
                        hospital_tier=hospital.tier,
                        isotope_code=isotope.code,
                        scheduled_scans=scheduled_scans,
                        deferred_scans=deferred_scans,
                        completed_scans=completed_scans,
                        dose_mbq=isotope.dose_mbq,
                        ordered_activity_mbq=ordered_activity_mbq,
                        administered_activity_mbq=administered_activity_mbq,
                        supply_shock_active=shock_active,
                        is_weekend=is_weekend,
                        is_holiday=is_holiday,
                        day_of_week=dow,
                        holiday_name=holiday_name,
                        over_order_buffer=self.config.over_order_buffer,
                        deferral_rate=self.config.deferral_rate,
                    )
                    records.append(record)

        return records


def generate_synthetic_demand(
    start_date: Optional[datetime.date] = None,
    num_days: int = 180,
    seed: int = 42,
    hospitals: Optional[List[HospitalProfile]] = None,
    isotopes: Optional[List[IsotopeProfile]] = None,
    over_order_buffer: float = 0.15,
    deferral_rate: float = 0.08,
    supply_shocks: Optional[List[SupplyShockWindow]] = None,
) -> List[DailyDemandRecord]:
    """Convenience functional interface for generating synthetic demand records."""
    cfg = DemandGeneratorConfig(
        start_date=start_date or datetime.date(2025, 1, 1),
        num_days=num_days,
        seed=seed,
        hospitals=hospitals if hospitals is not None else list(DEFAULT_HOSPITALS),
        isotopes=isotopes if isotopes is not None else list(DEFAULT_ISOTOPES),
        over_order_buffer=over_order_buffer,
        deferral_rate=deferral_rate,
        supply_shocks=supply_shocks or [],
    )
    generator = IndiaDemandGenerator(cfg)
    return generator.generate()
