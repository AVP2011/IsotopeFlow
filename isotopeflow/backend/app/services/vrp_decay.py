"""
Decay-Aware Vehicle Routing Problem with Time Windows (VRPTW-D) — Milestone 4
==============================================================================
Solves multi-stop radiopharmaceutical courier delivery routing with continuous
exponential radioactive decay loss along the transit path.

Technical Features:
1. Configurable AERB Transport Index (TI) Limit:
   - Parameter `max_vehicle_ti`: default 10.0.
   - AERB/IAEA Regulations Note: Under AERB Code SC/TR-1 and IAEA SSR-6 (Rev. 1),
     10.0 TI is the maximum limit for a single Category III-YELLOW package and typical
     courier passenger van compartments. For dedicated non-exclusive cargo road
     conveyances, the total conveyance limit is 50.0 TI.
2. Route-Coupled Vial Dispatch Calculation:
   - For every stop in the route sequence, the exact initial vial activity required
     at depot dispatch (t=0) is back-calculated: A0 = A_req * exp(+lambda * t_arrival).
   - If t_arrival exceeds the maximum physical decay deadline, the stop is explicitly
     flagged with `is_decay_deadline_violated = True` and penalized.
"""

from __future__ import annotations

import copy
import math
from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional, Tuple

from app.services.decay_engine import KNOWN_ISOTOPES, IsotopePhysics
from app.services.routing_network import HospitalLocation, LogisticsNetwork


@dataclass
class DeliveryStop:
    """Customer delivery request at a hospital."""
    hospital: HospitalLocation
    clinical_activity_required_mbq: float
    time_window_early_min: float = 0.0
    time_window_late_min: float = 240.0  # 4 hours max window
    transport_index: float = 1.5         # AERB Radiation Transport Index
    max_decay_deadline_min: Optional[float] = None  # Hard decay limit (min)


@dataclass
class RouteStopVisit:
    """Finalized metrics for a visited stop on an assigned route."""
    stop_id: str
    hospital_name: str
    arrival_time_min: float
    departure_time_min: float
    clinical_required_mbq: float
    required_dispatch_activity_mbq: float
    decay_loss_mbq: float
    is_decay_deadline_violated: bool
    is_time_window_violated: bool
    transport_index: float


@dataclass
class RouteSolution:
    """Complete multi-stop vehicle route evaluation."""
    vehicle_id: str
    algorithm_name: str
    stops: List[RouteStopVisit]
    total_distance_km: float
    total_transit_time_min: float
    total_dispatch_activity_mbq: float
    total_delivered_activity_mbq: float
    total_wasted_decay_mbq: float
    total_vehicle_ti: float
    max_vehicle_ti_limit: float
    is_feasible: bool
    violations: List[str]
    total_cost_inr: float

    def summary_row(self) -> Dict[str, Any]:
        return {
            "algorithm": self.algorithm_name,
            "feasible": "YES" if self.is_feasible else "NO",
            "distance_km": round(self.total_distance_km, 1),
            "duration_min": round(self.total_transit_time_min, 1),
            "dispatched_mbq": round(self.total_dispatch_activity_mbq, 1),
            "wasted_decay_mbq": round(self.total_wasted_decay_mbq, 1),
            "total_ti": round(self.total_vehicle_ti, 2),
            "cost_inr": round(self.total_cost_inr, 0),
            "violation_count": len(self.violations),
        }


@dataclass
class VRPSolverConfig:
    """
    Configuration for VRPTW-D solver.
    
    AERB/IAEA Note:
    - 10.0 TI is the maximum for single Category III-Yellow packages and typical
      courier-van compartments.
    - 50.0 TI is the maximum for full non-exclusive road conveyances.
    """
    max_vehicle_ti: float = 10.0
    cost_per_km: float = 25.0             # INR per km driven
    cost_per_minute: float = 8.0          # INR per vehicle operation minute
    cost_per_decayed_mbq: float = 4.0     # INR per MBq activity decayed in transit
    penalty_per_violation: float = 50000.0  # Penalty for missing clinical window or TI excess


class VRPTWDecaySolver:
    """
    Decay-Aware Vehicle Routing Solver incorporating exponential nuclide decay.
    """

    def __init__(
        self,
        network: LogisticsNetwork,
        isotope: Optional[IsotopePhysics] = None,
        config: Optional[VRPSolverConfig] = None,
    ):
        self.network = network
        self.isotope = isotope or KNOWN_ISOTOPES["Tc-99m"]
        self.config = config or VRPSolverConfig()
        # Decay constant in minutes^-1
        self.lambda_min = (self.isotope.lambda_per_second * 60.0)

    def compute_default_decay_deadline_min(self, stop: DeliveryStop) -> float:
        """
        Calculates physical decay deadline: time when required dispatch activity
        would exceed 3.0x clinical activity (standard practical vial concentration cap).
        """
        if stop.max_decay_deadline_min is not None:
            return stop.max_decay_deadline_min
        # T_deadline = ln(3.0) / lambda
        return float(math.log(3.0) / self.lambda_min)

    def evaluate_route(
        self,
        stop_sequence: List[DeliveryStop],
        algorithm_name: str = "VRPTW-D",
    ) -> RouteSolution:
        """
        Evaluates a sequence of stops starting and ending at depot, computing
        exact cumulative arrival times, back-calculated dispatch activity, and decay losses.
        """
        depot_id = self.network.depot.id
        current_loc_id = depot_id
        current_time_min = 0.0
        total_dist_km = 0.0

        visits: List[RouteStopVisit] = []
        violations: List[str] = []

        total_dispatched_mbq = 0.0
        total_delivered_mbq = 0.0
        total_wasted_decay_mbq = 0.0
        total_ti = sum(s.transport_index for s in stop_sequence)

        # 1. Check AERB Vehicle Transport Index constraint
        if total_ti > self.config.max_vehicle_ti:
            violations.append(
                f"AERB TI Violation: Total TI ({total_ti:.2f}) exceeds vehicle limit ({self.config.max_vehicle_ti:.2f})"
            )

        # 2. Simulate transit and service sequentially
        for stop in stop_sequence:
            leg_dist = self.network.get_distance_km(current_loc_id, stop.hospital.id)
            leg_time = self.network.get_transit_time_min(current_loc_id, stop.hospital.id)

            arrival_time = current_time_min + leg_time
            total_dist_km += leg_dist

            # Effective service start (may wait if arrived before window open)
            service_start = max(arrival_time, stop.time_window_early_min)
            departure_time = service_start + stop.hospital.service_time_min

            # Exact route-coupled dispatch back-calculation (Technical Refinement 2):
            # A0 = A_req * exp(+lambda * arrival_time)
            req_clinical = stop.clinical_activity_required_mbq
            decay_factor = math.exp(self.lambda_min * arrival_time)
            dispatched_mbq = req_clinical * decay_factor
            decay_loss_mbq = dispatched_mbq - req_clinical

            # Check decay deadline
            decay_deadline = self.compute_default_decay_deadline_min(stop)
            decay_violated = arrival_time > decay_deadline

            # Check clinical time window
            window_violated = arrival_time > stop.time_window_late_min

            if decay_violated:
                violations.append(
                    f"Decay Deadline Exceeded at {stop.hospital.name}: Arrived at {arrival_time:.1f}m (Deadline: {decay_deadline:.1f}m)"
                )
            if window_violated:
                violations.append(
                    f"Late Window Exceeded at {stop.hospital.name}: Arrived at {arrival_time:.1f}m (Window: {stop.time_window_late_min:.1f}m)"
                )

            total_dispatched_mbq += dispatched_mbq
            total_delivered_mbq += req_clinical
            total_wasted_decay_mbq += decay_loss_mbq

            visits.append(
                RouteStopVisit(
                    stop_id=stop.hospital.id,
                    hospital_name=stop.hospital.name,
                    arrival_time_min=round(arrival_time, 1),
                    departure_time_min=round(departure_time, 1),
                    clinical_required_mbq=round(req_clinical, 1),
                    required_dispatch_activity_mbq=round(dispatched_mbq, 1),
                    decay_loss_mbq=round(decay_loss_mbq, 1),
                    is_decay_deadline_violated=decay_violated,
                    is_time_window_violated=window_violated,
                    transport_index=stop.transport_index,
                )
            )

            current_loc_id = stop.hospital.id
            current_time_min = departure_time

        # Return to depot
        return_dist = self.network.get_distance_km(current_loc_id, depot_id)
        return_time = self.network.get_transit_time_min(current_loc_id, depot_id)
        total_dist_km += return_dist
        current_time_min += return_time

        is_feasible = len(violations) == 0

        # Joint Financial Cost Function (Distance + Time + Radioactive Decay + Penalties)
        travel_cost = (total_dist_km * self.config.cost_per_km) + (current_time_min * self.config.cost_per_minute)
        decay_cost = total_wasted_decay_mbq * self.config.cost_per_decayed_mbq
        penalty_cost = len(violations) * self.config.penalty_per_violation
        total_cost = travel_cost + decay_cost + penalty_cost

        return RouteSolution(
            vehicle_id="VAN_01",
            algorithm_name=algorithm_name,
            stops=visits,
            total_distance_km=round(total_dist_km, 1),
            total_transit_time_min=round(current_time_min, 1),
            total_dispatch_activity_mbq=round(total_dispatched_mbq, 1),
            total_delivered_activity_mbq=round(total_delivered_mbq, 1),
            total_wasted_decay_mbq=round(total_wasted_decay_mbq, 1),
            total_vehicle_ti=round(total_ti, 2),
            max_vehicle_ti_limit=self.config.max_vehicle_ti,
            is_feasible=is_feasible,
            violations=violations,
            total_cost_inr=round(total_cost, 0),
        )

    # Baseline 1: Distance-Only Nearest Neighbor
    def solve_distance_only(self, stops: List[DeliveryStop]) -> RouteSolution:
        """Greedy nearest-neighbor sequence minimizing distance only, ignoring decay."""
        unvisited = list(stops)
        sequence: List[DeliveryStop] = []
        current_loc = self.network.depot.id

        while unvisited:
            best_idx = 0
            best_dist = float("inf")
            for i, stop in enumerate(unvisited):
                dist = self.network.get_distance_km(current_loc, stop.hospital.id)
                if dist < best_dist:
                    best_dist = dist
                    best_idx = i
            next_stop = unvisited.pop(best_idx)
            sequence.append(next_stop)
            current_loc = next_stop.hospital.id

        return self.evaluate_route(sequence, algorithm_name="Baseline 1 (Distance-Only)")

    # Baseline 2: Earliest Deadline First (EDF)
    def solve_earliest_deadline_first(self, stops: List[DeliveryStop]) -> RouteSolution:
        """Sorts stops strictly by decay deadline or latest clinical window."""
        sequence = sorted(
            stops,
            key=lambda s: (self.compute_default_decay_deadline_min(s), s.time_window_late_min)
        )
        return self.evaluate_route(sequence, algorithm_name="Baseline 2 (Earliest Deadline First)")

    # Proposed Algorithm: VRPTW-D (Decay-Aware Insertion + 2-Opt)
    def solve_vrptw_decay(self, stops: List[DeliveryStop]) -> RouteSolution:
        """
        Solves multi-stop routing by jointly optimizing travel distance,
        transit time, and radioactive decay loss with 2-Opt local search.
        """
        if not stops:
            return self.evaluate_route([], algorithm_name="VRPTW-D (Proposed)")

        # 1. Cheapest Decay Insertion
        unassigned = list(stops)
        # Start with stop that has the tightest decay urgency
        unassigned.sort(key=lambda s: self.compute_default_decay_deadline_min(s))
        best_sequence = [unassigned.pop(0)]

        while unassigned:
            candidate = unassigned.pop(0)
            best_insert_pos = 0
            min_insert_cost = float("inf")

            for pos in range(len(best_sequence) + 1):
                trial = best_sequence[:pos] + [candidate] + best_sequence[pos:]
                sol = self.evaluate_route(trial)
                if sol.total_cost_inr < min_insert_cost:
                    min_insert_cost = sol.total_cost_inr
                    best_insert_pos = pos

            best_sequence.insert(best_insert_pos, candidate)

        # 2. 2-Opt Local Search (Exchange edges if joint cost improves and deadlines preserved)
        improved = True
        max_passes = 10
        passes = 0
        best_solution = self.evaluate_route(best_sequence, algorithm_name="VRPTW-D (Proposed)")

        while improved and passes < max_passes:
            improved = False
            passes += 1
            n = len(best_sequence)
            for i in range(n - 1):
                for j in range(i + 1, n):
                    # 2-opt swap (reverse subsequence i..j)
                    new_seq = best_sequence[:i] + best_sequence[i : j + 1][::-1] + best_sequence[j + 1 :]
                    trial_sol = self.evaluate_route(new_seq, algorithm_name="VRPTW-D (Proposed)")
                    if trial_sol.total_cost_inr < best_solution.total_cost_inr:
                        best_sequence = new_seq
                        best_solution = trial_sol
                        improved = True
                        break
                if improved:
                    break

        return best_solution


@dataclass
class CorridorBenchmarkComparison:
    """Benchmark table comparing the three algorithms on a logistics corridor."""
    corridor_name: str
    baseline_distance: RouteSolution
    baseline_edf: RouteSolution
    proposed_vrptw_d: RouteSolution

    def summary_table(self) -> str:
        lines = [
            "+---------------------------------------------------------------------------------------------------+",
            f"| ISOTOPEFLOW M4 ROUTING BENCHMARK: {self.corridor_name.upper():<60} |",
            "+---------------------------------------------------------------------------------------------------+",
            "| Algorithm                   | Feasible | Distance | Duration | Dispatched | Decayed Waste | Cost (INR) |",
            "+-----------------------------+----------+----------+----------+------------+---------------+------------+",
        ]

        for sol in [self.baseline_distance, self.baseline_edf, self.proposed_vrptw_d]:
            lines.append(
                f"| {sol.algorithm_name:<27} | "
                f"{'YES' if sol.is_feasible else 'NO ':<8} | "
                f"{sol.total_distance_km:6.1f}km | "
                f"{sol.total_transit_time_min:6.1f}m | "
                f"{sol.total_dispatch_activity_mbq:8.1f}MBq | "
                f"{sol.total_wasted_decay_mbq:9.1f}MBq | "
                f"Rs {sol.total_cost_inr:8.0f} |"
            )

        lines.append("+---------------------------------------------------------------------------------------------------+")
        return "\n".join(lines)


def run_corridor_benchmark(
    network: LogisticsNetwork,
    stops: List[DeliveryStop],
    isotope: IsotopePhysics,
    corridor_name: str,
    config: Optional[VRPSolverConfig] = None,
) -> CorridorBenchmarkComparison:
    """Executes all three routing algorithms and returns comparative benchmark."""
    solver = VRPTWDecaySolver(network, isotope=isotope, config=config)
    sol_dist = solver.solve_distance_only(stops)
    sol_edf = solver.solve_earliest_deadline_first(stops)
    sol_proposed = solver.solve_vrptw_decay(stops)

    return CorridorBenchmarkComparison(
        corridor_name=corridor_name,
        baseline_distance=sol_dist,
        baseline_edf=sol_edf,
        proposed_vrptw_d=sol_proposed,
    )
