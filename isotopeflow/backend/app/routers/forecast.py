"""
Quantile Demand Forecasting Router — /api/v1/forecast
"""

from __future__ import annotations

import datetime
from pathlib import Path
from typing import Any, Dict, List, Optional

import numpy as np
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel

from app.services.demand_generator import (
    DEFAULT_HOSPITALS,
    DEFAULT_ISOTOPES,
    DemandGeneratorConfig,
    IndiaDemandGenerator,
)
from app.services.feature_pipeline import prepare_forecast_datasets
from app.services.quantile_forecaster import QuantileDemandForecaster

router = APIRouter(prefix="/forecast", tags=["Quantile Demand Forecasting"])

MODEL_PATH = Path("app/ml_models/quantile_demand_model.joblib")


def get_or_train_model() -> Tuple[QuantileDemandForecaster, Any]:
    """Retrieves cached model or fits on synthetic calibrated baseline."""
    cfg = DemandGeneratorConfig(
        start_date=datetime.date(2025, 1, 1),
        num_days=180,
        seed=42,
    )
    records = IndiaDemandGenerator(cfg).generate()
    ds = prepare_forecast_datasets(records, train_ratio=0.70, filter_supply_shocks=True)

    if MODEL_PATH.exists():
        try:
            model = QuantileDemandForecaster.load(MODEL_PATH)
            return model, ds
        except Exception:
            pass

    model = QuantileDemandForecaster(quantiles=(0.10, 0.50, 0.90), random_state=42)
    model.fit(ds.X_train, ds.y_train)
    model.save(MODEL_PATH)
    return model, ds


@router.get("/benchmark")
def get_holdout_benchmark() -> Dict[str, Any]:
    """
    Returns empirical evaluation metrics on the 30% holdout test set,
    demonstrating multi-quantile calibration (Q10, Q50, Q90) and baseline comparison.
    """
    model, ds = get_or_train_model()
    report = model.evaluate(ds.X_test, ds.y_test, test_df=ds.test_df)
    return {
        "status": "success",
        "split_date": ds.split_date,
        "test_samples": len(ds.X_test),
        "metrics": report.to_dict(),
        "summary_table": report.summary_table(),
    }


@router.get("/predict")
def predict_demand(
    hospital_id: str = "HOSP_AIIMS_DELHI",
    isotope_code: str = "Tc-99m",
    horizon_days: int = Query(7, ge=1, le=30),
) -> Dict[str, Any]:
    """
    Returns calibrated multi-quantile demand forecast (Q10, Q50, Q90)
    for a specified hospital and radioisotope.
    """
    model, ds = get_or_train_model()
    # Filter test dataset for the requested hospital and isotope
    mask = (ds.test_df["hospital_id"] == hospital_id) & (ds.test_df["isotope_code"] == isotope_code)
    filtered = ds.test_df[mask].reset_index(drop=True)

    if filtered.empty:
        # Fallback to any matching isotope if specific combination is scarce
        filtered = ds.test_df[ds.test_df["isotope_code"] == isotope_code].reset_index(drop=True)

    sample_count = min(horizon_days, len(filtered))
    subset_df = filtered.iloc[:sample_count]
    X_sub = subset_df[model.feature_names_]

    preds = model.predict(X_sub)

    predictions = []
    for idx, row in subset_df.iterrows():
        predictions.append({
            "date": str(row["date"])[:10],
            "day_of_week": int(row["day_of_week"]),
            "is_weekend": bool(row["is_weekend"]),
            "is_holiday": bool(row["is_holiday"]),
            "q10_pessimistic_mbq": round(float(preds.q10[idx]), 1),
            "q50_median_expected_mbq": round(float(preds.q50[idx]), 1),
            "q90_safety_upper_mbq": round(float(preds.q90[idx]), 1),
            "actual_administered_mbq": round(float(row["administered_activity_mbq"]), 1),
        })

    return {
        "hospital_id": hospital_id,
        "isotope_code": isotope_code,
        "horizon_days": sample_count,
        "predictions": predictions,
    }


@router.get("/synthetic-demand")
def get_synthetic_demand_series(
    num_days: int = Query(30, ge=7, le=180),
    hospital_id: Optional[str] = None,
    isotope_code: Optional[str] = None,
) -> List[Dict[str, Any]]:
    """Returns historical synthetic clinical demand records for dashboard exploration."""
    cfg = DemandGeneratorConfig(start_date=datetime.date(2025, 1, 1), num_days=num_days, seed=42)
    records = IndiaDemandGenerator(cfg).generate()

    if hospital_id:
        records = [r for r in records if r.hospital_id == hospital_id]
    if isotope_code:
        records = [r for r in records if r.isotope_code == isotope_code]

    return [r.to_dict() for r in records]
