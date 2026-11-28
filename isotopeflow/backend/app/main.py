"""
FastAPI Main Application Entrypoint — IsotopeFlow Platform v2.0
================================================================
Wires all domain services, routers, and CORS middleware for Next.js 14 frontend.
"""

from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import check_db_connection
from app.routers import (
    auth_router,
    decay_router,
    forecast_router,
    inventory_router,
    routing_router,
    waste_router,
)

app = FastAPI(
    title=settings.project_name,
    version=settings.version,
    description="IsotopeFlow v2.0 — India-Adapted AI-Enabled Medical Radioisotope Lifecycle Intelligence Platform",
    docs_url="/docs",
    redoc_url="/redoc",
)

# CORS Configuration for Next.js 14 frontend (http://localhost:3000)
origins = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:8000",
    "*"
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Wire all 6 core domain routers under /api/v1
app.include_router(auth_router, prefix="/api/v1")
app.include_router(decay_router, prefix="/api/v1")
app.include_router(forecast_router, prefix="/api/v1")
app.include_router(inventory_router, prefix="/api/v1")
app.include_router(routing_router, prefix="/api/v1")
app.include_router(waste_router, prefix="/api/v1")


@app.get("/health", tags=["System Health"])
@app.get("/api/v1/health", tags=["System Health"])
def health_check():
    """Health status and database connectivity check."""
    db_ok = check_db_connection()
    return {
        "status": "ok" if db_ok else "degraded",
        "database": "connected" if db_ok else "disconnected",
        "environment": settings.env,
        "version": settings.version,
    }

