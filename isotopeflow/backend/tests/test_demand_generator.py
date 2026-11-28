"""
Tests for India-Calibrated Synthetic Demand Generator — Milestone 3 (Step 3.1)
=============================================================================
Verifies 10 critical demand generation invariants:
1. Record count and date continuity
2. Explicit scheduled_scans tracking in DailyDemandRecord
3. Day-of-week seasonality (Sunday zero elective, weekday peak)
4. Tier hierarchy (Tier-1 Apex Cancer Centres > Tier-2 Medical Colleges)
5. Indian festive & national holiday volume dampening
6. Clinical deferrals bounded by scheduled scans via Binomial distribution
7. Explicit hospital over-ordering buffer padding
8. Supply shock zeroing administered activity (stockout / unfulfilled demand)
9. Ordered activity non-negative across all records, and strictly positive on Tier-1 weekdays
10. Seed-based exact pseudo-random reproducibility
"""

import datetime
from typing import List

import pytest
from app.services.demand_generator import (
    DEFAULT_HOSPITALS,
    DEFAULT_ISOTOPES,
    DailyDemandRecord,
    DemandGeneratorConfig,
    HospitalProfile,
    IndiaDemandGenerator,
    IsotopeProfile,
    SupplyShockWindow,
    generate_synthetic_demand,
)


@pytest.fixture
def base_config() -> DemandGeneratorConfig:
    return DemandGeneratorConfig(
        start_date=datetime.date(2025, 1, 1),
        num_days=90,
        seed=101,
        over_order_buffer=0.15,
        deferral_rate=0.08,
    )


@pytest.fixture
def generated_records(base_config: DemandGeneratorConfig) -> List[DailyDemandRecord]:
    generator = IndiaDemandGenerator(base_config)
    return generator.generate()


# Test #1: Record count and temporal continuity
def test_record_generation_count_and_continuity(base_config: DemandGeneratorConfig, generated_records: List[DailyDemandRecord]):
    expected_count = base_config.num_days * len(base_config.hospitals) * len(base_config.isotopes)
    assert len(generated_records) == expected_count

    # Check distinct dates count
    dates = {r.date for r in generated_records}
    assert len(dates) == base_config.num_days


# Test #2: Explicit scheduled_scans attribute in DailyDemandRecord
def test_scheduled_scans_attribute(generated_records: List[DailyDemandRecord]):
    for record in generated_records:
        assert hasattr(record, "scheduled_scans")
        assert isinstance(record.scheduled_scans, int)
        assert record.scheduled_scans >= 0


# Test #3: Day-of-week seasonality
def test_day_of_week_seasonality(generated_records: List[DailyDemandRecord]):
    sunday_records = [r for r in generated_records if r.day_of_week == 6]
    assert len(sunday_records) > 0
    # In Indian nuclear medicine departments, elective scans are closed on Sundays
    for r in sunday_records:
        assert r.scheduled_scans == 0
        assert r.ordered_activity_mbq == 0.0

    # Weekdays (Tue/Wed) should have significantly higher volume than Saturday half-days
    weekday_scans = [r.scheduled_scans for r in generated_records if r.day_of_week in (1, 2)]
    saturday_scans = [r.scheduled_scans for r in generated_records if r.day_of_week == 5]
    assert (sum(weekday_scans) / len(weekday_scans)) > (sum(saturday_scans) / len(saturday_scans))


# Test #4: Tier-1 vs Tier-2 volume hierarchy
def test_tier_volume_hierarchy(generated_records: List[DailyDemandRecord]):
    tier1_weekday = [
        r.scheduled_scans
        for r in generated_records
        if r.hospital_tier == "TIER_1" and r.day_of_week < 5 and r.isotope_code == "Tc-99m"
    ]
    tier2_weekday = [
        r.scheduled_scans
        for r in generated_records
        if r.hospital_tier == "TIER_2" and r.day_of_week < 5 and r.isotope_code == "Tc-99m"
    ]
    mean_tier1 = sum(tier1_weekday) / len(tier1_weekday)
    mean_tier2 = sum(tier2_weekday) / len(tier2_weekday)
    assert mean_tier1 > 2.0 * mean_tier2


# Test #5: Indian national & festive holiday dampening
def test_holiday_dampening():
    # Republic day is Jan 26, 2025 (Sunday) and Holi is March 14, 2025 (Friday)
    config = DemandGeneratorConfig(
        start_date=datetime.date(2025, 3, 10),
        num_days=7,  # Mon Mar 10 to Sun Mar 16
        seed=42,
    )
    generator = IndiaDemandGenerator(config)
    records = generator.generate()

    # Holi is on Friday 2025-03-14
    holi_records = [r for r in records if r.date == "2025-03-14"]
    normal_fri_records = [r for r in records if r.date == "2025-03-14"]  # Holi holiday flagged
    for r in holi_records:
        assert r.is_holiday is True
        assert r.holiday_name == "Holi"

    # Compare Thursday Mar 13 (normal weekday) to Friday Mar 14 (Holi)
    thursday_tc99m = [r.scheduled_scans for r in records if r.date == "2025-03-13" and r.isotope_code == "Tc-99m"]
    holi_tc99m = [r.scheduled_scans for r in records if r.date == "2025-03-14" and r.isotope_code == "Tc-99m"]
    assert sum(thursday_tc99m) > sum(holi_tc99m)


# Test #6: Clinical deferrals bounded by scheduled scans
def test_clinical_deferrals_bounded(generated_records: List[DailyDemandRecord]):
    total_scheduled = 0
    total_deferred = 0
    for r in generated_records:
        assert 0 <= r.deferred_scans <= r.scheduled_scans
        total_scheduled += r.scheduled_scans
        total_deferred += r.deferred_scans

    # Across 90 days, empirical deferral rate should be close to configured 8% (+/- 3%)
    empirical_rate = total_deferred / total_scheduled
    assert 0.05 <= empirical_rate <= 0.12


# Test #7: Hospital over-ordering buffer
def test_over_order_buffer_applied(generated_records: List[DailyDemandRecord]):
    non_shock_records = [
        r for r in generated_records
        if not r.supply_shock_active and r.scheduled_scans > 0
    ]
    for r in non_shock_records:
        # Hospital orders scheduled_scans * dose * (1 + buffer)
        expected_ordered = float(r.scheduled_scans * r.dose_mbq * (1.0 + r.over_order_buffer))
        assert pytest.approx(r.ordered_activity_mbq, rel=1e-5) == expected_ordered
        # Due to buffer (15%) and clinical deferrals (8%), ordered activity is >= administered activity
        assert r.ordered_activity_mbq >= r.administered_activity_mbq


# Test #8: Supply shock causes stockout (administered = 0, unfulfilled demand)
def test_supply_shock_administered_zero():
    shock_start = datetime.date(2025, 2, 10)
    shock_end = datetime.date(2025, 2, 14)
    shock = SupplyShockWindow(
        start_date=shock_start,
        end_date=shock_end,
        affected_isotopes={"Tc-99m"},
        reason="Molybdenum-99 Global Reactor Outage",
    )
    config = DemandGeneratorConfig(
        start_date=datetime.date(2025, 2, 1),
        num_days=20,
        seed=42,
        supply_shocks=[shock],
    )
    generator = IndiaDemandGenerator(config)
    records = generator.generate()

    shock_records = [
        r for r in records
        if shock_start.isoformat() <= r.date <= shock_end.isoformat() and r.isotope_code == "Tc-99m"
    ]
    assert len(shock_records) > 0
    for r in shock_records:
        assert r.supply_shock_active is True
        assert r.administered_activity_mbq == 0.0
        assert r.completed_scans == 0
        # Demand was not erased: hospital still generated orders on weekdays!
        if r.day_of_week < 5:
            assert r.scheduled_scans > 0
            assert r.ordered_activity_mbq > 0.0


# Test #9: Ordered activity non-negative across all records, and strictly positive on Tier-1 weekdays
def test_ordered_activity_positive(generated_records: List[DailyDemandRecord]):
    # 1. Assert ordered_activity_mbq >= 0 across ALL records
    for r in generated_records:
        assert r.ordered_activity_mbq >= 0.0, f"Negative ordered activity found on {r.date} for {r.hospital_id}"

    # 2. Assert Tier-1 weekday mean ordered activity is strictly > 0
    tier1_weekday_orders = [
        r.ordered_activity_mbq
        for r in generated_records
        if r.hospital_tier == "TIER_1" and r.day_of_week < 5
    ]
    assert len(tier1_weekday_orders) > 0
    mean_tier1_ordered = sum(tier1_weekday_orders) / len(tier1_weekday_orders)
    assert mean_tier1_ordered > 0.0


# Test #10: Seed-based pseudo-random reproducibility
def test_seed_reproducibility(base_config: DemandGeneratorConfig):
    gen1 = IndiaDemandGenerator(base_config)
    records1 = gen1.generate()

    gen2 = IndiaDemandGenerator(base_config)
    records2 = gen2.generate()

    assert len(records1) == len(records2)
    for r1, r2 in zip(records1, records2):
        assert r1.date == r2.date
        assert r1.hospital_id == r2.hospital_id
        assert r1.isotope_code == r2.isotope_code
        assert r1.scheduled_scans == r2.scheduled_scans
        assert r1.deferred_scans == r2.deferred_scans
        assert r1.ordered_activity_mbq == r2.ordered_activity_mbq
        assert r1.administered_activity_mbq == r2.administered_activity_mbq
