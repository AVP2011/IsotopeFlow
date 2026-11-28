"""
India Healthcare Logistics Corridors — Milestone 4 (VRPTW-D)
=============================================================
Defines geographic nodes, coordinates, service times, and calibrated
travel time / distance matrices for critical Indian radioisotope corridors:
1. Delhi-NCR Radiopharmacy Hub (AIIMS / Okhla Cyclotron to NCR tertiary hospitals)
2. Mumbai-Pune Healthcare Corridor (BRIT / BARC to Mumbai & Pune oncology centers)
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Dict, List, Tuple


@dataclass(frozen=True)
class HospitalLocation:
    """Geographic point representing a radiopharmacy depot or hospital customer stop."""
    id: str
    name: str
    city: str
    latitude: float
    longitude: float
    service_time_min: float = 12.0  # Reception survey & handover time in minutes


# 1. Delhi-NCR Medical Radiopharmacy Corridor
DELHI_NCR_DEPOT = HospitalLocation(
    id="DEPOT_NCR_CYCLOTRON",
    name="Central Medical Cyclotron Hub (Okhla)",
    city="New Delhi",
    latitude=28.5283,
    longitude=77.2750,
    service_time_min=0.0,
)

DELHI_NCR_HOSPITALS: List[HospitalLocation] = [
    HospitalLocation(
        id="HOSP_AIIMS_DELHI",
        name="AIIMS New Delhi (Ansari Nagar)",
        city="New Delhi",
        latitude=28.5672,
        longitude=77.2100,
        service_time_min=15.0,
    ),
    HospitalLocation(
        id="HOSP_SAFDARJUNG",
        name="Safdarjung Hospital (Ring Road)",
        city="New Delhi",
        latitude=28.5701,
        longitude=77.2065,
        service_time_min=12.0,
    ),
    HospitalLocation(
        id="HOSP_MAX_SAKET",
        name="Max Super Speciality Hospital (Saket)",
        city="New Delhi",
        latitude=28.5276,
        longitude=77.2132,
        service_time_min=10.0,
    ),
    HospitalLocation(
        id="HOSP_FORTIS_GURUGRAM",
        name="Fortis Memorial Research Institute (Gurugram)",
        city="Gurugram",
        latitude=28.4595,
        longitude=77.0725,
        service_time_min=12.0,
    ),
    HospitalLocation(
        id="HOSP_MEDANTA_GURUGRAM",
        name="Medanta - The Medicity (Sector 38)",
        city="Gurugram",
        latitude=28.4385,
        longitude=77.0425,
        service_time_min=15.0,
    ),
]

# 2. Mumbai-Pune Healthcare Corridor (BRIT / Parel to Mumbai & Pune)
MUMBAI_PUNE_DEPOT = HospitalLocation(
    id="DEPOT_MUMBAI_BRIT",
    name="BRIT Radiopharmacy Regional Hub (Parel)",
    city="Mumbai",
    latitude=18.9986,
    longitude=72.8436,
    service_time_min=0.0,
)

MUMBAI_PUNE_HOSPITALS: List[HospitalLocation] = [
    HospitalLocation(
        id="HOSP_TMH_PAREL",
        name="Tata Memorial Hospital (Parel)",
        city="Mumbai",
        latitude=19.0041,
        longitude=72.8430,
        service_time_min=15.0,
    ),
    HospitalLocation(
        id="HOSP_KEM_MUMBAI",
        name="KEM Hospital (Parel)",
        city="Mumbai",
        latitude=19.0033,
        longitude=72.8421,
        service_time_min=12.0,
    ),
    HospitalLocation(
        id="HOSP_ACTREC_KHARGHAR",
        name="ACTREC Cancer Center (Kharghar)",
        city="Navi Mumbai",
        latitude=19.0435,
        longitude=73.0722,
        service_time_min=15.0,
    ),
    HospitalLocation(
        id="HOSP_RUBY_HALL_PUNE",
        name="Ruby Hall Clinic (Sassoon Road)",
        city="Pune",
        latitude=18.5312,
        longitude=73.8767,
        service_time_min=15.0,
    ),
    HospitalLocation(
        id="HOSP_JEHANGIR_PUNE",
        name="Jehangir Hospital (Pune Station)",
        city="Pune",
        latitude=18.5290,
        longitude=73.8745,
        service_time_min=12.0,
    ),
]


def haversine_distance_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculates great-circle distance between two GPS coordinates in kilometers."""
    R = 6371.0  # Earth's radius in km
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    delta_phi = math.radians(lat2 - lat1)
    delta_lambda = math.radians(lon2 - lon1)

    a = (
        math.sin(delta_phi / 2.0) ** 2
        + math.cos(phi1) * math.cos(phi2) * math.sin(delta_lambda / 2.0) ** 2
    )
    c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))
    return float(R * c)


class LogisticsNetwork:
    """
    Manages distance and travel time matrices calibrated to Indian traffic conditions.
    """

    def __init__(
        self,
        depot: HospitalLocation,
        hospitals: List[HospitalLocation],
        urban_speed_kmh: float = 32.0,
        highway_speed_kmh: float = 65.0,
        road_tortuosity_factor: float = 1.35,  # Real road distance vs straight-line
    ):
        self.depot = depot
        self.hospitals = hospitals
        self.all_locations = [depot] + hospitals
        self.urban_speed_kmh = urban_speed_kmh
        self.highway_speed_kmh = highway_speed_kmh
        self.road_tortuosity_factor = road_tortuosity_factor

        self.distance_matrix_km: Dict[Tuple[str, str], float] = {}
        self.time_matrix_min: Dict[Tuple[str, str], float] = {}
        self._build_matrices()

    def _build_matrices(self) -> None:
        for loc_a in self.all_locations:
            for loc_b in self.all_locations:
                key = (loc_a.id, loc_b.id)
                if loc_a.id == loc_b.id:
                    self.distance_matrix_km[key] = 0.0
                    self.time_matrix_min[key] = 0.0
                else:
                    crow_km = haversine_distance_km(
                        loc_a.latitude, loc_a.longitude, loc_b.latitude, loc_b.longitude
                    )
                    road_km = crow_km * self.road_tortuosity_factor

                    # Distinguish intercity highway legs (> 40 km, e.g. Mumbai to Pune) from urban
                    speed = self.highway_speed_kmh if road_km > 40.0 else self.urban_speed_kmh
                    time_hours = road_km / speed
                    time_min = time_hours * 60.0

                    self.distance_matrix_km[key] = round(road_km, 2)
                    self.time_matrix_min[key] = round(time_min, 1)

    def get_distance_km(self, from_id: str, to_id: str) -> float:
        return self.distance_matrix_km.get((from_id, to_id), 0.0)

    def get_transit_time_min(self, from_id: str, to_id: str) -> float:
        return self.time_matrix_min.get((from_id, to_id), 0.0)
