"""
Isotope Knowledge Base Database Seeder
Contains research-backed isotopes calibrated against IAEA Nuclear Data Services & NNDC.
Includes explicit source references for every isotope constant.
"""

from app.database import SessionLocal, engine, Base
from app.models import Isotope

ISOTOPE_SEED_DATA = [
    {
        "symbol": "Mo-99",
        "name": "Molybdenum-99",
        "half_life_seconds": 65.94 * 3600,
        "half_life_display": "65.94 hours",
        "decay_mode": "beta-/gamma",
        "production_method": "FISSION_REACTOR",
        "branching_fraction": 0.876,
        "clinical_use": "Parent isotope for Tc-99m generator ingrowth",
        "transport_sensitivity": "MEDIUM",
        "clearance_activity_mbq": 10.0,
        "clinical_min_mbq": 100.0,
        "reach_radius_km": 1500.0,
        "source_reference": "NNDC / BNL NuDat 3.0 & IAEA Nuclear Data Services (b = 0.876, t1/2 = 65.94h)",
    },
    {
        "symbol": "Tc-99m",
        "name": "Technetium-99m",
        "half_life_seconds": 6.0072 * 3600,
        "half_life_display": "6.01 hours",
        "decay_mode": "gamma",
        "production_method": "GENERATOR",
        "clinical_use": "SPECT imaging (cardiac, bone, renal, thyroid)",
        "transport_sensitivity": "HIGH",
        "clearance_activity_mbq": 1.0,
        "clinical_min_mbq": 550.0,
        "reach_radius_km": 200.0,
        "source_reference": "NNDC / BNL NuDat 3.0 (t1/2 = 6.0072h, 140.5 keV gamma)",
    },
    {
        "symbol": "F-18",
        "name": "Fluorine-18",
        "half_life_seconds": 1.8290 * 3600,
        "half_life_display": "110 minutes",
        "decay_mode": "beta+",
        "production_method": "CYCLOTRON",
        "clinical_use": "PET imaging ([18F]FDG oncology, neurology)",
        "transport_sensitivity": "CRITICAL",
        "clearance_activity_mbq": 1.0,
        "clinical_min_mbq": 370.0,
        "reach_radius_km": 150.0,
        "source_reference": "NNDC / BNL NuDat 3.0 (t1/2 = 1.8290h, 511 keV annihilation radiation)",
    },
    {
        "symbol": "I-131",
        "name": "Iodine-131",
        "half_life_seconds": 192.50 * 3600,
        "half_life_display": "8.02 days",
        "decay_mode": "beta-/gamma",
        "production_method": "FISSION_REACTOR",
        "clinical_use": "Thyroid cancer therapy and hyperthyroidism treatment",
        "transport_sensitivity": "LOW",
        "clearance_activity_mbq": 0.1,
        "clinical_min_mbq": 1000.0,
        "reach_radius_km": 3000.0,
        "source_reference": "NNDC / BNL NuDat 3.0 & IAEA TRS 456 (t1/2 = 8.02d)",
    },
    {
        "symbol": "Lu-177",
        "name": "Lutetium-177",
        "half_life_seconds": 159.48 * 3600,
        "half_life_display": "6.64 days",
        "decay_mode": "beta-/gamma",
        "production_method": "RESEARCH_REACTOR",
        "clinical_use": "Targeted radionuclide therapy (PRRT for NETs, PSMA for prostate cancer)",
        "transport_sensitivity": "LOW",
        "clearance_activity_mbq": 0.1,
        "clinical_min_mbq": 7400.0,
        "reach_radius_km": 3000.0,
        "source_reference": "NNDC / BNL NuDat 3.0 & IAEA TRS 456 (t1/2 = 6.64d)",
    },
    {
        "symbol": "Ga-68",
        "name": "Gallium-68",
        "half_life_seconds": 1.1277 * 3600,
        "half_life_display": "67.7 minutes",
        "decay_mode": "beta+",
        "production_method": "GENERATOR",
        "clinical_use": "PET imaging (68Ga-PSMA, 68Ga-DOTATATE)",
        "transport_sensitivity": "CRITICAL",
        "clearance_activity_mbq": 1.0,
        "clinical_min_mbq": 185.0,
        "reach_radius_km": 50.0,
        "source_reference": "NNDC / BNL NuDat 3.0 (t1/2 = 67.7m)",
    },
]


def seed_isotopes():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        for iso_data in ISOTOPE_SEED_DATA:
            existing = db.query(Isotope).filter(Isotope.symbol == iso_data["symbol"]).first()
            if not existing:
                iso = Isotope(**iso_data)
                db.add(iso)
        db.commit()
        print("Successfully seeded isotope knowledge base!")
    except Exception as e:
        db.rollback()
        print(f"Error seeding isotopes: {e}")
    finally:
        db.close()


if __name__ == "__main__":
    seed_isotopes()
