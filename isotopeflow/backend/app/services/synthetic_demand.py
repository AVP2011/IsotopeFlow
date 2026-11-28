"""
Alias module for demand_generator.py to support synthetic_demand imports.
"""

from app.services.demand_generator import (
    DEFAULT_HOSPITALS,
    DEFAULT_ISOTOPES,
    DOW_MULTIPLIERS,
    INDIAN_HOLIDAYS,
    DailyDemandRecord,
    DemandGeneratorConfig,
    HospitalProfile,
    IndiaDemandGenerator,
    IsotopeProfile,
    SupplyShockWindow,
    generate_synthetic_demand,
)

__all__ = [
    "DailyDemandRecord",
    "DemandGeneratorConfig",
    "HospitalProfile",
    "IndiaDemandGenerator",
    "IsotopeProfile",
    "SupplyShockWindow",
    "generate_synthetic_demand",
    "DEFAULT_HOSPITALS",
    "DEFAULT_ISOTOPES",
    "DOW_MULTIPLIERS",
    "INDIAN_HOLIDAYS",
]
