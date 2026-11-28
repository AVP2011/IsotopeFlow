"""
tests/test_models_india.py

Phase B — India-adaptation schema tests.
Tests verify:
  1. All new Phase B enum classes exist and have correct members.
  2. InventoryLot has the required columns with correct types/nullability.
  3. ShipmentMilestone has transport_index and nullable package_category.
  4. Order has the new administered_activity_mbq column (nullable) and
     ordered_activity_mbq column (non-nullable).
  5. DataSource enum is present on Generator, InventoryLot, ShipmentMilestone, Order.

These are pure ORM-layer / Python-import tests — no live database required.
They run in the same environment as the existing 42 tests.
"""

import inspect
import sqlalchemy as sa
import pytest

from app.models import (
    # Enums
    DataSource,
    SupplySource,
    PackageCategory,
    OrgType,
    UserRole,
    # Models
    InventoryLot,
    ShipmentMilestone,
    Order,
    Generator,
)


# ---------------------------------------------------------------------------
# Helper: get the SQLAlchemy Column object for a mapped attribute name
# ---------------------------------------------------------------------------

def _col(model, attr_name: str) -> sa.Column:
    """Return the SA Column object for a given ORM model attribute."""
    mapper = sa.inspect(model)
    return mapper.columns[attr_name]


# ---------------------------------------------------------------------------
# 1. Enum values
# ---------------------------------------------------------------------------

class TestDataSourceEnum:
    def test_has_real_and_synthetic(self):
        assert DataSource.REAL == "REAL"
        assert DataSource.SYNTHETIC == "SYNTHETIC"

    def test_only_two_members(self):
        assert len(DataSource) == 2


class TestSupplySourceEnum:
    def test_domestic_brit(self):
        assert SupplySource.DOMESTIC_BRIT == "DOMESTIC_BRIT"

    def test_domestic_cyclotron(self):
        assert SupplySource.DOMESTIC_CYCLOTRON == "DOMESTIC_CYCLOTRON"

    def test_import(self):
        assert SupplySource.IMPORT == "IMPORT"

    def test_exactly_three_members(self):
        assert len(SupplySource) == 3


class TestPackageCategoryEnum:
    def test_excepted(self):
        assert PackageCategory.EXCEPTED == "EXCEPTED"

    def test_type_a(self):
        assert PackageCategory.TYPE_A == "TYPE_A"

    def test_type_b(self):
        assert PackageCategory.TYPE_B == "TYPE_B"

    def test_exactly_three_members(self):
        assert len(PackageCategory) == 3


# ---------------------------------------------------------------------------
# 2. InventoryLot columns
# ---------------------------------------------------------------------------

class TestInventoryLotColumns:
    def test_has_batch_number_column(self):
        col = _col(InventoryLot, "batch_number")
        assert isinstance(col.type, sa.String)

    def test_has_initial_activity_mbq_column(self):
        col = _col(InventoryLot, "initial_activity_mbq")
        assert isinstance(col.type, sa.Float)
        assert col.nullable is False

    def test_expiry_time_is_nullable(self):
        """
        Design rule: expiry_time must be nullable — it is computed dynamically
        by decay_engine.py, not hardcoded at record creation time.
        """
        col = _col(InventoryLot, "expiry_time")
        assert col.nullable is True, (
            "expiry_time MUST be nullable; clinical expiry is computed by "
            "decay_engine.py against isotope.clinical_min_mbq."
        )

    def test_supply_source_column_exists(self):
        col = _col(InventoryLot, "supply_source")
        # SA Enum type
        assert hasattr(col.type, "enums")

    def test_qc_breakthrough_pass_is_boolean(self):
        col = _col(InventoryLot, "qc_breakthrough_pass")
        assert isinstance(col.type, sa.Boolean)

    def test_data_source_column_exists(self):
        col = _col(InventoryLot, "data_source")
        assert hasattr(col.type, "enums")


# ---------------------------------------------------------------------------
# 3. ShipmentMilestone columns
# ---------------------------------------------------------------------------

class TestShipmentMilestoneColumns:
    def test_has_transport_index_column(self):
        col = _col(ShipmentMilestone, "transport_index")
        assert isinstance(col.type, sa.Float)

    def test_transport_index_is_nullable(self):
        """Road-cargo shipments do not carry TI under IAEA SS-6."""
        col = _col(ShipmentMilestone, "transport_index")
        assert col.nullable is True

    def test_package_category_is_nullable(self):
        """
        Intermediate GPS checkpoints must not require repeating category.
        Only PICKUP and DELIVERED events need it.
        """
        col = _col(ShipmentMilestone, "package_category")
        assert col.nullable is True, (
            "package_category MUST be nullable for intermediate transit events."
        )

    def test_has_event_type_column(self):
        col = _col(ShipmentMilestone, "event_type")
        assert isinstance(col.type, sa.String)

    def test_data_source_on_shipment_milestone(self):
        col = _col(ShipmentMilestone, "data_source")
        assert hasattr(col.type, "enums")


# ---------------------------------------------------------------------------
# 4. Order Phase B columns
# ---------------------------------------------------------------------------

class TestOrderPhaseB:
    def test_ordered_activity_mbq_is_non_nullable(self):
        """Hospital's requested (possibly padded) activity — always required."""
        col = _col(Order, "ordered_activity_mbq")
        assert isinstance(col.type, sa.Float)
        assert col.nullable is False

    def test_administered_activity_mbq_is_nullable(self):
        """
        Actual dose administered — unknown at order creation; filled by
        nuclear medicine dept post-procedure. Must be nullable.
        """
        col = _col(Order, "administered_activity_mbq")
        assert isinstance(col.type, sa.Float)
        assert col.nullable is True, (
            "administered_activity_mbq MUST be nullable — it is logged after "
            "the clinical procedure, not at order placement."
        )

    def test_required_activity_mbq_still_present(self):
        """Backward-compat: existing 42 tests rely on required_activity_mbq."""
        col = _col(Order, "required_activity_mbq")
        assert isinstance(col.type, sa.Float)

    def test_data_source_on_order(self):
        col = _col(Order, "data_source")
        assert hasattr(col.type, "enums")


# ---------------------------------------------------------------------------
# 5. DataSource presence on Generator
# ---------------------------------------------------------------------------

class TestGeneratorDataSource:
    def test_generator_has_data_source(self):
        col = _col(Generator, "data_source")
        assert hasattr(col.type, "enums")
