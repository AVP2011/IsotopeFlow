"""
SQLAlchemy ORM Models for IsotopeFlow Platform (Milestone 2)
Includes Core References, Organizations, Users, Generator State Machine,
Operational Batches/Inventory/Orders/Shipments, Waste Records, and Append-Only Audit Events.
"""

from __future__ import annotations

import enum
import uuid
from datetime import datetime, timezone
from typing import Optional, List

from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Enum,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    func,
)
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


# ---------------------------------------------------------------------------
# Enums
# ---------------------------------------------------------------------------

class OrgType(str, enum.Enum):
    HOSPITAL = "HOSPITAL"
    RADIOPHARMACY = "RADIOPHARMACY"
    PRODUCTION = "PRODUCTION"
    LOGISTICS = "LOGISTICS"
    WASTE_MANAGEMENT = "WASTE_MANAGEMENT"
    ADMIN = "ADMIN"


class UserRole(str, enum.Enum):
    ADMIN = "ADMIN"
    PRODUCTION_MANAGER = "PRODUCTION_MANAGER"
    RADIOPHARMACY = "RADIOPHARMACY"
    HOSPITAL = "HOSPITAL"
    LOGISTICS = "LOGISTICS"
    WASTE_MANAGER = "WASTE_MANAGER"
    ANALYST = "ANALYST"


class OrderPriority(str, enum.Enum):
    ROUTINE = "ROUTINE"
    URGENT = "URGENT"
    EMERGENCY = "EMERGENCY"


class OrderStatus(str, enum.Enum):
    PENDING = "PENDING"
    ACCEPTED = "ACCEPTED"
    ALLOCATED = "ALLOCATED"
    DISPATCHED = "DISPATCHED"
    DELIVERED = "DELIVERED"
    ADMINISTERED = "ADMINISTERED"
    CANCELLED = "CANCELLED"
    EXPIRED = "EXPIRED"


class InventoryStatus(str, enum.Enum):
    AVAILABLE = "AVAILABLE"
    ALLOCATED = "ALLOCATED"
    IN_TRANSIT = "IN_TRANSIT"
    ADMINISTERED = "ADMINISTERED"
    EXPIRED = "EXPIRED"
    WASTE = "WASTE"


class ShipmentStatus(str, enum.Enum):
    PREPARING = "PREPARING"
    IN_TRANSIT = "IN_TRANSIT"
    DELIVERED = "DELIVERED"
    FAILED = "FAILED"


class WasteStatus(str, enum.Enum):
    PENDING_CLASSIFICATION = "PENDING_CLASSIFICATION"
    PATHWAY_A = "PATHWAY_A"
    PATHWAY_B = "PATHWAY_B"
    PATHWAY_C = "PATHWAY_C"
    CLEARED = "CLEARED"
    ARCHIVED = "ARCHIVED"


class WastePathway(str, enum.Enum):
    PATHWAY_A = "PATHWAY_A"  # Decay in storage -> municipal disposal
    PATHWAY_B = "PATHWAY_B"  # Material / Shielding recycling
    PATHWAY_C = "PATHWAY_C"  # Radionuclide recovery (e.g. BARC)


# ---------------------------------------------------------------------------
# Models
# ---------------------------------------------------------------------------

class Organization(Base):
    __tablename__ = "organizations"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    org_type: Mapped[OrgType] = mapped_column(Enum(OrgType), nullable=False)
    address: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    latitude: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    longitude: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    users: Mapped[List["User"]] = relationship("User", back_populates="organization")


class User(Base):
    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    organization_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("organizations.id"), nullable=False)
    email: Mapped[str] = mapped_column(String(200), unique=True, nullable=False, index=True)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    full_name: Mapped[str] = mapped_column(String(200), nullable=False)
    role: Mapped[UserRole] = mapped_column(Enum(UserRole), nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    organization: Mapped["Organization"] = relationship("Organization", back_populates="users")


class Isotope(Base):
    __tablename__ = "isotopes"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    symbol: Mapped[str] = mapped_column(String(20), unique=True, nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    half_life_seconds: Mapped[float] = mapped_column(Float, nullable=False)
    half_life_display: Mapped[str] = mapped_column(String(30), nullable=False)
    decay_mode: Mapped[str] = mapped_column(String(20), nullable=False)
    production_method: Mapped[str] = mapped_column(String(50), nullable=False)
    
    parent_isotope_id: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), ForeignKey("isotopes.id"), nullable=True)
    daughter_isotope_id: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), ForeignKey("isotopes.id"), nullable=True)
    branching_fraction: Mapped[Optional[float]] = mapped_column(Float, nullable=True)

    clinical_use: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    transport_sensitivity: Mapped[str] = mapped_column(String(20), default="MEDIUM")
    clearance_activity_mbq: Mapped[float] = mapped_column(Float, nullable=False)
    clinical_min_mbq: Mapped[float] = mapped_column(Float, nullable=False)
    reach_radius_km: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    source_reference: Mapped[str] = mapped_column(Text, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))


class Generator(Base):
    __tablename__ = "generators"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    organization_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("organizations.id"), nullable=False)
    isotope_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("isotopes.id"), nullable=False)
    serial_number: Mapped[str] = mapped_column(String(100), nullable=False)
    
    mo99_calibration_mbq: Mapped[float] = mapped_column(Float, nullable=False)
    calibration_time: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    last_elution_time: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    elution_efficiency: Mapped[float] = mapped_column(Float, default=0.95)
    
    mo99_breakthrough_mbq: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    qc_passed: Mapped[bool] = mapped_column(Boolean, default=True)
    status: Mapped[str] = mapped_column(String(20), default="ACTIVE")
    data_source: Mapped[str] = mapped_column(String(20), default="SYNTHETIC")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))


class Order(Base):
    __tablename__ = "orders"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    ordering_organization_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("organizations.id"), nullable=False)
    fulfilling_organization_id: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), ForeignKey("organizations.id"), nullable=True)
    isotope_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("isotopes.id"), nullable=False)
    
    required_activity_mbq: Mapped[float] = mapped_column(Float, nullable=False)
    required_by: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    priority: Mapped[OrderPriority] = mapped_column(Enum(OrderPriority), default=OrderPriority.ROUTINE)
    status: Mapped[OrderStatus] = mapped_column(Enum(OrderStatus), default=OrderStatus.PENDING)
    data_source: Mapped[str] = mapped_column(String(20), default="SYNTHETIC")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))


class AuditEvent(Base):
    """
    Append-Only Audit Log Table.
    No UPDATE or DELETE is allowed on this table.
    """
    __tablename__ = "audit_events"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    event_type: Mapped[str] = mapped_column(String(100), nullable=False)
    actor_id: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), nullable=True)
    organization_id: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), nullable=True)
    resource_type: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    resource_id: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), nullable=True)
    previous_state: Mapped[Optional[dict]] = mapped_column(JSONB, nullable=True)
    new_state: Mapped[Optional[dict]] = mapped_column(JSONB, nullable=True)
    reason_code: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    ip_address: Mapped[Optional[str]] = mapped_column(String(45), nullable=True)
    occurred_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
