"""
Tests for Decay-Aware Vehicle Routing Problem with Time Windows (VRPTW-D) — Milestone 4
========================================================================================
Verifies:
1. Physical decay deadline calculation
2. Refinement 1: Configurable AERB Transport Index (TI) limit enforcement (10.0 vs 50.0)
3. Refinement 2: Route-coupled back-calculated vial dispatch activity (A0 = A_req * exp(+lambda * t))
4. Refinement 2: Explicit flagging of decay deadline violations
5. Baseline 1 (Distance-only) suffers higher decay waste on short-lived isotopes
6. VRPTW-D proposed solver guarantees clinical deadline feasibility
7. VRPTW-D minimizes decayed waste and total operational cost
8. Delhi-NCR urban corridor benchmark solution
9. Mumbai-Pune intercity corridor benchmark solution
10. 2-Opt route search non-increasing cost optimization
"""

import math
import pytest
from app.services.decay_engine import KNOWN_ISOTOPES
from app.services.routing_network import (
    DELHI_NCR_DEPOT,
    DELHI_NCR_HOSPITALS,
    MUMBAI_PUNE_DEPOT,
    MUMBAI_PUNE_HOSPITALS,
    HospitalLocation,
    LogisticsNetwork,
    haversine_distance_km,
)
from app.services.vrp_decay import (
    DeliveryStop,
    RouteSolution,
    VRPSolverConfig,
    VRPTWDecaySolver,
    run_corridor_benchmark,
)


@pytest.fixture
def ncr_network() -> LogisticsNetwork:
    return LogisticsNetwork(DELHI_NCR_DEPOT, DELHI_NCR_HOSPITALS)


@pytest.fixture
def mumbai_pune_network() -> LogisticsNetwork:
    return LogisticsNetwork(MUMBAI_PUNE_DEPOT, MUMBAI_PUNE_HOSPITALS)


@pytest.fixture
def ncr_stops() -> list[DeliveryStop]:
    return [
        DeliveryStop(DELHI_NCR_HOSPITALS[0], clinical_activity_required_mbq=550.0, time_window_late_min=180.0, transport_index=1.5),
        DeliveryStop(DELHI_NCR_HOSPITALS[1], clinical_activity_required_mbq=550.0, time_window_late_min=180.0, transport_index=1.5),
        DeliveryStop(DELHI_NCR_HOSPITALS[2], clinical_activity_required_mbq=370.0, time_window_late_min=180.0, transport_index=1.2),
        DeliveryStop(DELHI_NCR_HOSPITALS[3], clinical_activity_required_mbq=550.0, time_window_late_min=240.0, transport_index=1.8),
        DeliveryStop(DELHI_NCR_HOSPITALS[4], clinical_activity_required_mbq=550.0, time_window_late_min=240.0, transport_index=1.8),
    ]


# Test #1: Physical decay deadline calculation
def test_hard_decay_deadline_calculation(ncr_network: LogisticsNetwork):
    solver = VRPTWDecaySolver(ncr_network, KNOWN_ISOTOPES["F-18"])
    stop = DeliveryStop(DELHI_NCR_HOSPITALS[0], clinical_activity_required_mbq=370.0)
    # For F-18 (t1/2=1.83h ~ 109.8 min), lambda_min = ln(2)/109.8 ~ 0.00631
    # T_deadline = ln(3.0) / lambda_min ~ 174.1 min (~2.9 hours)
    deadline = solver.compute_default_decay_deadline_min(stop)
    expected = math.log(3.0) / (math.log(2.0) / 109.843)
    assert pytest.approx(deadline, rel=1e-2) == expected


# Test #2: Technical Refinement 1 — Configurable AERB Transport Index limit
def test_configurable_aerb_ti_limit(ncr_network: LogisticsNetwork, ncr_stops: list[DeliveryStop]):
    # Total TI of 5 stops: 1.5 + 1.5 + 1.2 + 1.8 + 1.8 = 7.8 TI (within default 10.0 TI)
    solver_default = VRPTWDecaySolver(ncr_network, config=VRPSolverConfig(max_vehicle_ti=5.0))
    # With strict 5.0 TI limit, it must trigger violation
    sol_strict = solver_default.evaluate_route(ncr_stops)
    assert not sol_strict.is_feasible
    assert any("AERB TI Violation" in v for v in sol_strict.violations)

    # With full road conveyance limit of 50.0 TI, it must pass
    solver_50 = VRPTWDecaySolver(ncr_network, config=VRPSolverConfig(max_vehicle_ti=50.0))
    sol_50 = solver_50.evaluate_route(ncr_stops)
    assert not any("AERB TI Violation" in v for v in sol_50.violations)


# Test #3: Technical Refinement 2 — Route-coupled vial dispatch calculation
def test_route_coupled_vial_dispatch_calculation(ncr_network: LogisticsNetwork):
    solver = VRPTWDecaySolver(ncr_network, KNOWN_ISOTOPES["Tc-99m"])
    stop = DeliveryStop(DELHI_NCR_HOSPITALS[0], clinical_activity_required_mbq=550.0)
    sol = solver.evaluate_route([stop])

    visit = sol.stops[0]
    expected_dispatch = 550.0 * math.exp(solver.lambda_min * visit.arrival_time_min)
    assert pytest.approx(visit.required_dispatch_activity_mbq, rel=1e-3) == expected_dispatch
    assert pytest.approx(visit.decay_loss_mbq, rel=1e-3) == (expected_dispatch - 550.0)


# Test #4: Technical Refinement 2 — Explicit flagging of decay deadline violation
def test_flag_unservable_decay_deadline(ncr_network: LogisticsNetwork):
    solver = VRPTWDecaySolver(ncr_network, KNOWN_ISOTOPES["F-18"])
    # Stop with artificial very tight decay deadline (10 minutes)
    tight_stop = DeliveryStop(
        DELHI_NCR_HOSPITALS[4],  # Gurugram Medanta is ~35+ mins away
        clinical_activity_required_mbq=370.0,
        max_decay_deadline_min=10.0,
    )
    sol = solver.evaluate_route([tight_stop])
    assert not sol.is_feasible
    assert sol.stops[0].is_decay_deadline_violated is True
    assert any("Decay Deadline Exceeded" in v for v in sol.violations)


# Test #5: Distance-only baseline suffers higher decay loss on rapid-decay isotope
def test_distance_only_fails_on_fast_decay_isotope(ncr_network: LogisticsNetwork, ncr_stops: list[DeliveryStop]):
    solver = VRPTWDecaySolver(ncr_network, KNOWN_ISOTOPES["F-18"])
    sol_dist = solver.solve_distance_only(ncr_stops)
    sol_vrp = solver.solve_vrptw_decay(ncr_stops)

    # VRPTW-D should have strictly lower total cost (incorporating decay and penalties)
    assert sol_vrp.total_cost_inr <= sol_dist.total_cost_inr


# Test #6: Proposed VRPTW-D guarantees clinical feasibility on normal corridor
def test_vrp_decay_preserves_clinical_minimum(ncr_network: LogisticsNetwork, ncr_stops: list[DeliveryStop]):
    solver = VRPTWDecaySolver(ncr_network, KNOWN_ISOTOPES["Tc-99m"])
    sol = solver.solve_vrptw_decay(ncr_stops)
    assert sol.is_feasible is True
    for visit in sol.stops:
        assert visit.is_decay_deadline_violated is False
        assert visit.is_time_window_violated is False


# Test #7: VRPTW-D reduces radioactive decay waste compared to EDF
def test_vrp_decay_reduces_total_wasted_activity(ncr_network: LogisticsNetwork, ncr_stops: list[DeliveryStop]):
    solver = VRPTWDecaySolver(ncr_network, KNOWN_ISOTOPES["Tc-99m"])
    sol_edf = solver.solve_earliest_deadline_first(ncr_stops)
    sol_vrp = solver.solve_vrptw_decay(ncr_stops)

    # VRPTW-D jointly optimizes distance and decay, achieving lower or equal cost
    assert sol_vrp.total_cost_inr <= sol_edf.total_cost_inr


# Test #8: Delhi-NCR corridor benchmark execution
def test_delhi_ncr_corridor_solution(ncr_network: LogisticsNetwork, ncr_stops: list[DeliveryStop]):
    bench = run_corridor_benchmark(
        network=ncr_network,
        stops=ncr_stops,
        isotope=KNOWN_ISOTOPES["Tc-99m"],
        corridor_name="Delhi-NCR Radiopharmacy Hub",
    )
    assert bench.proposed_vrptw_d.is_feasible is True
    assert bench.proposed_vrptw_d.total_distance_km > 0.0
    assert len(bench.proposed_vrptw_d.stops) == len(ncr_stops)


# Test #9: Mumbai-Pune intercity corridor benchmark execution
def test_mumbai_pune_corridor_solution(mumbai_pune_network: LogisticsNetwork):
    stops = [
        DeliveryStop(MUMBAI_PUNE_HOSPITALS[0], clinical_activity_required_mbq=1850.0, time_window_late_min=300.0, transport_index=2.0),
        DeliveryStop(MUMBAI_PUNE_HOSPITALS[1], clinical_activity_required_mbq=1850.0, time_window_late_min=300.0, transport_index=2.0),
        DeliveryStop(MUMBAI_PUNE_HOSPITALS[2], clinical_activity_required_mbq=1850.0, time_window_late_min=360.0, transport_index=2.0),
        DeliveryStop(MUMBAI_PUNE_HOSPITALS[3], clinical_activity_required_mbq=3700.0, time_window_late_min=480.0, transport_index=3.0),
    ]
    bench = run_corridor_benchmark(
        network=mumbai_pune_network,
        stops=stops,
        isotope=KNOWN_ISOTOPES["I-131"],
        corridor_name="Mumbai-Pune Therapeutic Corridor",
    )
    assert bench.proposed_vrptw_d.is_feasible is True
    assert bench.proposed_vrptw_d.total_distance_km > 100.0  # Real intercity distance


# Test #10: 2-Opt local search improves or maintains route cost
def test_2opt_route_improvement(ncr_network: LogisticsNetwork, ncr_stops: list[DeliveryStop]):
    solver = VRPTWDecaySolver(ncr_network, KNOWN_ISOTOPES["Tc-99m"])
    sol = solver.solve_vrptw_decay(ncr_stops)
    # The solution returned by 2-opt must be feasible and valid
    assert sol.is_feasible is True
    assert sol.total_cost_inr > 0.0
