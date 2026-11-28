"""
API Routers Package
"""

from app.routers.auth import router as auth_router
from app.routers.decay import router as decay_router
from app.routers.forecast import router as forecast_router
from app.routers.inventory import router as inventory_router
from app.routers.routing import router as routing_router
from app.routers.waste import router as waste_router

__all__ = [
    "auth_router",
    "decay_router",
    "forecast_router",
    "inventory_router",
    "routing_router",
    "waste_router",
]
