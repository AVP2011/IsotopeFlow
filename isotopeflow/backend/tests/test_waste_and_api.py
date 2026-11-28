"""
Tests for Waste Intelligence Engine & FastAPI Endpoints — Milestone 5 (Step 5.1)
================================================================================
Verifies:
1. Pathway A (Decay-in-Storage Clearance) classification for short-lived medical isotopes
2. Mandatory Rule 1: human_review_required is ALWAYS True on every single output
3. Mandatory Rule 1: escalation_level == URGENT_ANOMALY_ESCALATION on Mo-99 breakthrough failure
4. Pathway B (Regulated Disposal) for foreign/long-lived isotopic impurities
5. Pathway C (Target Material Recovery) for high-value targets (e.g. Yb-176)
6. REST API /health endpoint
7. REST API /api/v1/decay endpoints
8. REST API /api/v1/forecast endpoints
9. REST API /api/v1/inventory endpoints
10. REST API /api/v1/routing and /api/v1/waste endpoints
"""

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.services.waste_classifier import (
    EscalationLevel,
    WasteClassifier,
    WastePathway,
    classify_radioactive_waste,
)


@pytest.fixture(scope="module")
def api_client() -> TestClient:
    return TestClient(app)


@pytest.fixture
def classifier() -> WasteClassifier:
    return WasteClassifier()


# Test #1: Pathway A (Decay-in-Storage Clearance)
def test_pathway_a_decay_in_storage_clearance(classifier: WasteClassifier):
    # 50 MBq of Tc-99m in 5000g of waste held for 48 hours (~8 half-lives)
    res = classifier.classify(
        isotope_code="Tc-99m",
        initial_activity_mbq=50.0,
        mass_grams=5000.0,
        elapsed_storage_hours=48.0,
    )
    assert res.pathway == WastePathway.PATHWAY_A
    assert res.current_activity_mbq < 1.0
    assert "AERB" in res.regulatory_citations[0]


# Test #2: Mandatory Requirement 1 — human_review_required is ALWAYS True
def test_unconditional_human_review_required_always_true(classifier: WasteClassifier):
    # Test across multiple distinct scenarios (already cleared, not yet cleared, breakthrough fail, target recovery)
    cases = [
        # Normal cleared Tc-99m
        dict(isotope_code="Tc-99m", initial_activity_mbq=0.001, mass_grams=1000.0, elapsed_storage_hours=50.0),
        # Uncleared high-activity F-18
        dict(isotope_code="F-18", initial_activity_mbq=1000.0, mass_grams=100.0, elapsed_storage_hours=0.0),
        # Mo-99 breakthrough failure
        dict(isotope_code="Tc-99m", initial_activity_mbq=100.0, mass_grams=100.0, elapsed_storage_hours=0.0, mo99_breakthrough_ratio=0.0005),
        # Target recovery
        dict(isotope_code="Lu-177", initial_activity_mbq=50.0, mass_grams=50.0, elapsed_storage_hours=0.0, contains_recoverable_target=True),
    ]

    for kw in cases:
        res = classifier.classify(**kw)
        assert res.human_review_required is True, "human_review_required must ALWAYS be True"


# Test #3: Mandatory Requirement 1 — URGENT_ANOMALY_ESCALATION on Mo-99 breakthrough failure
def test_urgent_anomaly_escalation_on_breakthrough_failure(classifier: WasteClassifier):
    # Breakthrough ratio 0.00025 > limit 0.00015 (0.015%)
    res = classifier.classify(
        isotope_code="Tc-99m",
        initial_activity_mbq=100.0,
        mass_grams=100.0,
        elapsed_storage_hours=0.0,
        mo99_breakthrough_ratio=0.00025,
    )
    assert res.pathway == WastePathway.PATHWAY_B
    assert res.escalation_level == EscalationLevel.URGENT_ANOMALY_ESCALATION
    assert res.human_review_required is True
    assert any("breakthrough" in w.lower() for w in res.warnings)


# Test #4: Foreign/long-lived impurities trigger Pathway B and URGENT_ANOMALY_ESCALATION
def test_pathway_b_foreign_impurities(classifier: WasteClassifier):
    res = classifier.classify(
        isotope_code="Tc-99m",
        initial_activity_mbq=10.0,
        mass_grams=500.0,
        elapsed_storage_hours=24.0,
        impurities_detected=["Co-60", "Cs-137"],
    )
    assert res.pathway == WastePathway.PATHWAY_B
    assert res.escalation_level == EscalationLevel.URGENT_ANOMALY_ESCALATION
    assert res.human_review_required is True


# Test #5: Pathway C (Target Material Recovery)
def test_pathway_c_valuable_target_recovery(classifier: WasteClassifier):
    res = classifier.classify(
        isotope_code="Lu-177",
        initial_activity_mbq=500.0,
        mass_grams=25.0,
        elapsed_storage_hours=12.0,
        contains_recoverable_target=True,
        target_material_name="Enriched Ytterbium-176 Target",
    )
    assert res.pathway == WastePathway.PATHWAY_C
    assert res.escalation_level == EscalationLevel.STANDARD_RSO_REVIEW
    assert res.human_review_required is True
    assert "Ytterbium-176" in res.reasoning


# Test #6: REST API /health endpoint
def test_api_health_endpoint(api_client: TestClient):
    resp = api_client.get("/health")
    assert resp.status_code == 200
    data = resp.json()
    assert "status" in data
    assert "version" in data


# Test #7: REST API /api/v1/decay endpoints
def test_api_decay_endpoints(api_client: TestClient):
    # Test calculate
    resp = api_client.get("/api/v1/decay/calculate?a0_mbq=1000&isotope_symbol=Tc-99m&elapsed_hours=6.007")
    assert resp.status_code == 200
    assert pytest.approx(resp.json()["remaining_activity_mbq"], rel=1e-2) == 500.0

    # Test generator ingrowth
    resp_ingrowth = api_client.get("/api/v1/decay/generator-ingrowth?mo99_initial_mbq=10000&hours_since_elution=24")
    assert resp_ingrowth.status_code == 200
    assert resp_ingrowth.json()["tc99m_elutable_mbq"] > 5000.0

    # Test isotopes registry
    resp_iso = api_client.get("/api/v1/decay/isotopes")
    assert resp_iso.status_code == 200
    assert len(resp_iso.json()) >= 6


# Test #8: REST API /api/v1/forecast endpoints
def test_api_forecast_endpoints(api_client: TestClient):
    resp = api_client.get("/api/v1/forecast/predict?hospital_id=HOSP_AIIMS_DELHI&isotope_code=Tc-99m&horizon_days=5")
    assert resp.status_code == 200
    data = resp.json()
    assert data["hospital_id"] == "HOSP_AIIMS_DELHI"
    assert len(data["predictions"]) == 5
    for p in data["predictions"]:
        assert 0.0 <= p["q10_pessimistic_mbq"] <= p["q50_median_expected_mbq"] <= p["q90_safety_upper_mbq"]


# Test #9: REST API /api/v1/inventory endpoints
def test_api_inventory_endpoints(api_client: TestClient):
    # Test logistics configs
    resp_cfg = api_client.get("/api/v1/inventory/logistics-configs")
    assert resp_cfg.status_code == 200
    assert "Tc-99m" in resp_cfg.json()
    assert "F-18" in resp_cfg.json()

    # Test evaluate
    resp_eval = api_client.post(
        "/api/v1/inventory/evaluate",
        json={
            "isotope_code": "Tc-99m",
            "current_inventory_mbq": 50.0,
            "q50_demand_mbq": 1000.0,
            "q90_demand_mbq": 1300.0,
            "policy_type": "P3",
        },
    )
    assert resp_eval.status_code == 200
    data = resp_eval.json()
    assert data["should_order"] is True
    assert data["recommended_order_activity_mbq"] > 0.0


# Test #10: REST API /api/v1/routing and /api/v1/waste endpoints
def test_api_routing_and_waste_endpoints(api_client: TestClient):
    # Test routing hospitals
    resp_hosp = api_client.get("/api/v1/routing/hospitals?corridor=DELHI_NCR")
    assert resp_hosp.status_code == 200
    assert len(resp_hosp.json()["hospitals"]) == 5

    # Test waste classification endpoint
    resp_waste = api_client.post(
        "/api/v1/waste/classify",
        json={
            "isotope_code": "Tc-99m",
            "initial_activity_mbq": 100.0,
            "mass_grams": 1000.0,
            "elapsed_storage_hours": 10.0,
        },
    )
    assert resp_waste.status_code == 200
    data = resp_waste.json()
    assert data["human_review_required"] is True
    assert data["pathway"] in ["PATHWAY_A", "PATHWAY_B", "PATHWAY_C"]
