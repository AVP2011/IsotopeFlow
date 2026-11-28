"""
0001_initial_india_schema.py — IsotopeFlow baseline migration.

Creates ALL tables from scratch so that a fresh PostgreSQL instance
running `alembic upgrade head` works cleanly with no prior state.

Tables created (in FK-dependency order):
  1. organizations
  2. users              (FK → organizations)
  3. isotopes           (self-referential FKs for parent/daughter)
  4. generators         (FK → organizations, isotopes)
  5. inventory_lots     (FK → isotopes, organizations)   [Phase B NEW]
  6. orders             (FK → organizations, isotopes)
  7. shipment_milestones (FK → orders)                   [Phase B NEW]
  8. audit_events

New enum types added in Phase B (India-adaptation):
  datasource      — REAL | SYNTHETIC
  supplysource    — DOMESTIC_BRIT | DOMESTIC_CYCLOTRON | IMPORT
  packagecategory — EXCEPTED | TYPE_A | TYPE_B

Existing M2 enum types:
  orgtype, userrole, orderpriority, orderstatus,
  inventorystatus, shipmentstatus, wastestatus, wastepathway

Revision: 0001
Revises:  (none — this is the first migration)
"""

from __future__ import annotations

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql
from alembic import op

# revision identifiers
revision: str = "0001"
down_revision = None
branch_labels = None
depends_on = None


# ---------------------------------------------------------------------------
# Helper: PostgreSQL enum creation/drop (Alembic does not auto-manage PG enums)
# ---------------------------------------------------------------------------
_PG_ENUMS = [
    ("orgtype",          ["HOSPITAL", "RADIOPHARMACY", "PRODUCTION", "LOGISTICS",
                          "WASTE_MANAGEMENT", "ADMIN"]),
    ("userrole",         ["ADMIN", "PRODUCTION_MANAGER", "RADIOPHARMACY", "HOSPITAL",
                          "LOGISTICS", "WASTE_MANAGER", "ANALYST"]),
    ("orderpriority",    ["ROUTINE", "URGENT", "EMERGENCY"]),
    ("orderstatus",      ["PENDING", "ACCEPTED", "ALLOCATED", "DISPATCHED", "DELIVERED",
                          "ADMINISTERED", "CANCELLED", "EXPIRED"]),
    ("inventorystatus",  ["AVAILABLE", "ALLOCATED", "IN_TRANSIT", "ADMINISTERED",
                          "EXPIRED", "WASTE"]),
    ("shipmentstatus",   ["PREPARING", "IN_TRANSIT", "DELIVERED", "FAILED"]),
    ("wastestatus",      ["PENDING_CLASSIFICATION", "PATHWAY_A", "PATHWAY_B",
                          "PATHWAY_C", "CLEARED", "ARCHIVED"]),
    ("wastepathway",     ["PATHWAY_A", "PATHWAY_B", "PATHWAY_C"]),
    # Phase B: India-adaptation enums
    ("datasource",       ["REAL", "SYNTHETIC"]),
    ("supplysource",     ["DOMESTIC_BRIT", "DOMESTIC_CYCLOTRON", "IMPORT"]),
    ("packagecategory",  ["EXCEPTED", "TYPE_A", "TYPE_B"]),
]


def _create_enums() -> None:
    """Create all PostgreSQL ENUM types (safe to run on fresh DB)."""
    for name, values in _PG_ENUMS:
        sa.Enum(*values, name=name).create(op.get_bind(), checkfirst=True)


def _drop_enums() -> None:
    """Drop all PostgreSQL ENUM types (downgrade cleanup)."""
    for name, values in reversed(_PG_ENUMS):
        sa.Enum(*values, name=name).drop(op.get_bind(), checkfirst=True)


# ---------------------------------------------------------------------------
# upgrade — create all tables
# ---------------------------------------------------------------------------

def upgrade() -> None:
    # 1. Enum types (must exist before tables reference them)
    _create_enums()

    # 2. organizations
    op.create_table(
        "organizations",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("name", sa.String(200), nullable=False),
        sa.Column("org_type", sa.Enum(name="orgtype"), nullable=False),
        sa.Column("address", sa.Text, nullable=True),
        sa.Column("latitude", sa.Float, nullable=True),
        sa.Column("longitude", sa.Float, nullable=True),
        sa.Column("is_active", sa.Boolean, nullable=False, server_default=sa.text("true")),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
    )

    # 3. users
    op.create_table(
        "users",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "organization_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("organizations.id", ondelete="RESTRICT"),
            nullable=False,
        ),
        sa.Column("email", sa.String(200), nullable=False, unique=True),
        sa.Column("hashed_password", sa.String(255), nullable=False),
        sa.Column("full_name", sa.String(200), nullable=False),
        sa.Column("role", sa.Enum(name="userrole"), nullable=False),
        sa.Column("is_active", sa.Boolean, nullable=False, server_default=sa.text("true")),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
    )
    op.create_index("ix_users_email", "users", ["email"])

    # 4. isotopes (self-referential FKs added after table creation)
    op.create_table(
        "isotopes",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("symbol", sa.String(20), nullable=False, unique=True),
        sa.Column("name", sa.String(100), nullable=False),
        sa.Column("half_life_seconds", sa.Float, nullable=False),
        sa.Column("half_life_display", sa.String(30), nullable=False),
        sa.Column("decay_mode", sa.String(20), nullable=False),
        sa.Column("production_method", sa.String(50), nullable=False),
        sa.Column("parent_isotope_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("daughter_isotope_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("branching_fraction", sa.Float, nullable=True),
        sa.Column("clinical_use", sa.Text, nullable=True),
        sa.Column("transport_sensitivity", sa.String(20), nullable=False, server_default="MEDIUM"),
        sa.Column("clearance_activity_mbq", sa.Float, nullable=False),
        sa.Column("clinical_min_mbq", sa.Float, nullable=False),
        sa.Column("reach_radius_km", sa.Float, nullable=True),
        sa.Column("source_reference", sa.Text, nullable=False),
        sa.Column("is_active", sa.Boolean, nullable=False, server_default=sa.text("true")),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
    )
    op.create_index("ix_isotopes_symbol", "isotopes", ["symbol"])
    # Self-referential FKs (deferred so table exists first)
    op.create_foreign_key(
        "fk_isotopes_parent", "isotopes", "isotopes", ["parent_isotope_id"], ["id"]
    )
    op.create_foreign_key(
        "fk_isotopes_daughter", "isotopes", "isotopes", ["daughter_isotope_id"], ["id"]
    )

    # 5. generators
    op.create_table(
        "generators",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "organization_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("organizations.id"),
            nullable=False,
        ),
        sa.Column(
            "isotope_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("isotopes.id"),
            nullable=False,
        ),
        sa.Column("serial_number", sa.String(100), nullable=False),
        sa.Column("mo99_calibration_mbq", sa.Float, nullable=False),
        sa.Column("calibration_time", sa.DateTime(timezone=True), nullable=False),
        sa.Column("last_elution_time", sa.DateTime(timezone=True), nullable=True),
        sa.Column("elution_efficiency", sa.Float, nullable=False, server_default="0.95"),
        sa.Column("mo99_breakthrough_mbq", sa.Float, nullable=True),
        sa.Column("qc_passed", sa.Boolean, nullable=False, server_default=sa.text("true")),
        sa.Column("status", sa.String(20), nullable=False, server_default="ACTIVE"),
        sa.Column(
            "data_source",
            sa.Enum(name="datasource"),
            nullable=False,
            server_default="SYNTHETIC",
        ),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
    )

    # 6. inventory_lots  [Phase B NEW]
    op.create_table(
        "inventory_lots",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "isotope_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("isotopes.id"),
            nullable=False,
        ),
        sa.Column(
            "organization_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("organizations.id"),
            nullable=False,
        ),
        sa.Column("batch_number", sa.String(100), nullable=False, unique=True),
        sa.Column("initial_activity_mbq", sa.Float, nullable=False),
        sa.Column("calibration_time", sa.DateTime(timezone=True), nullable=False),
        # Nullable: computed dynamically by decay_engine.py against clinical_min_mbq
        sa.Column("expiry_time", sa.DateTime(timezone=True), nullable=True),
        sa.Column(
            "supply_source",
            sa.Enum(name="supplysource"),
            nullable=False,
            server_default="DOMESTIC_BRIT",
        ),
        sa.Column("qc_breakthrough_pass", sa.Boolean, nullable=False, server_default=sa.text("true")),
        sa.Column(
            "status",
            sa.Enum(name="inventorystatus"),
            nullable=False,
            server_default="AVAILABLE",
        ),
        sa.Column(
            "data_source",
            sa.Enum(name="datasource"),
            nullable=False,
            server_default="SYNTHETIC",
        ),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
    )
    op.create_index("ix_inventory_lots_batch_number", "inventory_lots", ["batch_number"])

    # 7. orders  (Phase B: adds ordered_activity_mbq + administered_activity_mbq)
    op.create_table(
        "orders",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "ordering_organization_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("organizations.id"),
            nullable=False,
        ),
        sa.Column(
            "fulfilling_organization_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("organizations.id"),
            nullable=True,
        ),
        sa.Column(
            "isotope_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("isotopes.id"),
            nullable=False,
        ),
        # Legacy column (backward-compat with existing tests)
        sa.Column("required_activity_mbq", sa.Float, nullable=False),
        # Phase B: separated ordering vs. administration signal
        sa.Column("ordered_activity_mbq", sa.Float, nullable=False),
        sa.Column("administered_activity_mbq", sa.Float, nullable=True),
        sa.Column("required_by", sa.DateTime(timezone=True), nullable=False),
        sa.Column(
            "priority",
            sa.Enum(name="orderpriority"),
            nullable=False,
            server_default="ROUTINE",
        ),
        sa.Column(
            "status",
            sa.Enum(name="orderstatus"),
            nullable=False,
            server_default="PENDING",
        ),
        sa.Column(
            "data_source",
            sa.Enum(name="datasource"),
            nullable=False,
            server_default="SYNTHETIC",
        ),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
    )

    # 8. shipment_milestones  [Phase B NEW]
    op.create_table(
        "shipment_milestones",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "order_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("orders.id"),
            nullable=False,
        ),
        sa.Column("event_type", sa.String(50), nullable=False),
        sa.Column("occurred_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("location_lat", sa.Float, nullable=True),
        sa.Column("location_lng", sa.Float, nullable=True),
        # Nullable: intermediate transit checkpoints need not repeat the category
        sa.Column("package_category", sa.Enum(name="packagecategory"), nullable=True),
        # Nullable: road cargo shipments do not use TI under IAEA SS-6
        sa.Column("transport_index", sa.Float, nullable=True),
        sa.Column("notes", sa.Text, nullable=True),
        sa.Column(
            "data_source",
            sa.Enum(name="datasource"),
            nullable=False,
            server_default="SYNTHETIC",
        ),
    )

    # 9. audit_events
    op.create_table(
        "audit_events",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("event_type", sa.String(100), nullable=False),
        sa.Column("actor_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("organization_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("resource_type", sa.String(50), nullable=True),
        sa.Column("resource_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("previous_state", postgresql.JSONB, nullable=True),
        sa.Column("new_state", postgresql.JSONB, nullable=True),
        sa.Column("reason_code", sa.String(50), nullable=True),
        sa.Column("ip_address", sa.String(45), nullable=True),
        sa.Column(
            "occurred_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
    )


# ---------------------------------------------------------------------------
# downgrade — drop tables in reverse FK order, then drop enum types
# ---------------------------------------------------------------------------

def downgrade() -> None:
    op.drop_table("audit_events")
    op.drop_table("shipment_milestones")
    op.drop_table("orders")
    op.drop_table("inventory_lots")
    op.drop_table("generators")
    op.drop_index("ix_isotopes_symbol", table_name="isotopes")
    op.drop_table("isotopes")
    op.drop_index("ix_users_email", table_name="users")
    op.drop_table("users")
    op.drop_table("organizations")
    _drop_enums()
