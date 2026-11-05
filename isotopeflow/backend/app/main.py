"""
FastAPI Main Application Entrypoint
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import check_db_connection
from app.services.decay_engine import KNOWN_ISOTOPES, compute_tc99m_ingrowth, compute_required_dispatch_activity

app = FastAPI(
    title=settings.project_name,
    version=settings.version,
    description="AI-Enabled Closed-Loop Medical Radioisotope Lifecycle Intelligence Platform API",
)

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", tags=["System"])
def health_check():
    db_ok = check_db_connection()
    return {
        "status": "ok" if db_ok else "degraded",
        "database": "connected" if db_ok else "disconnected",
        "environment": settings.env,
        "version": settings.version,
    }


@app.get("/api/v1/physics/decay", tags=["Physics Engine"])
def calculate_decay(a0_mbq: float, isotope_symbol: str, elapsed_hours: float):
    if isotope_symbol not in KNOWN_ISOTOPES:
        return {"error": f"Isotope '{isotope_symbol}' not found in registry."}
    
    iso = KNOWN_ISOTOPES[isotope_symbol]
    activity = compute_activity(a0_mbq, iso.lambda_per_second, elapsed_hours * 3600)
    return {
        "isotope": symbol := iso.symbol,
        "initial_activity_mbq": a0_mbq,
        "elapsed_hours": elapsed_hours,
        "remaining_activity_mbq": round(activity, 4),
        "source_reference": iso.source_reference
    }


@app.get("/api/v1/physics/generator/ingrowth", tags=["Physics Engine"])
def generator_ingrowth(mo99_initial_mbq: float, hours_since_elution: float, efficiency: float = 0.95):
    res = compute_tc99m_ingrowth(mo99_initial_mbq, hours_since_elution, elution_efficiency=efficiency)
    return {
        "mo99_initial_mbq": mo99_initial_mbq,
        "hours_since_elution": hours_since_elution,
        "tc99m_theoretical_mbq": round(res.tc99m_activity_mbq, 2),
        "tc99m_elutable_mbq": round(res.tc99m_elutable_mbq, 2),
        "mo99_remaining_mbq": round(res.mo99_remaining_mbq, 2),
    }
