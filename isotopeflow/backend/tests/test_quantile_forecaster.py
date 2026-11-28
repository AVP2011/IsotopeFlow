"""
Tests for Quantile Demand Forecasting Pipeline — Milestone 3 (Step 3.2)
========================================================================
Verifies:
1. Leakage-free temporal feature construction
2. Cyclical and calendar signal validity
3. Chronological train/test split integrity
4. Mandatory Adjustment 1: Censored demand (supply shocks) filtered from target
5. Multi-quantile training and inference execution
6. Mandatory Adjustment 2: Non-negativity and monotonic ordering (0 <= Q10 <= Q50 <= Q90)
7. Pinball loss mathematical correctness
8. Prediction interval coverage calibration
9. GBDT outperforming Seasonal Naive and Moving Average baselines
10. Joblib serialization and deserialization roundtrip
"""

import datetime
from pathlib import Path
from typing import List

import numpy as np
import pytest
from app.services.demand_generator import (
    DailyDemandRecord,
    DemandGeneratorConfig,
    IndiaDemandGenerator,
    SupplyShockWindow,
)
from app.services.feature_pipeline import (
    DatasetSplit,
    build_temporal_features,
    prepare_forecast_datasets,
    records_to_dataframe,
)
from app.services.quantile_forecaster import (
    QuantileDemandForecaster,
    QuantilePredictions,
    compute_mae,
    compute_picp,
    compute_pinball_loss,
)


@pytest.fixture(scope="module")
def demand_records() -> List[DailyDemandRecord]:
    # 180 days with a supply shock in the test set
    shock = SupplyShockWindow(
        start_date=datetime.date(2025, 5, 10),
        end_date=datetime.date(2025, 5, 15),
        affected_isotopes={"Tc-99m"},
        reason="Reactor maintenance",
    )
    cfg = DemandGeneratorConfig(
        start_date=datetime.date(2025, 1, 1),
        num_days=180,
        seed=42,
        supply_shocks=[shock],
    )
    generator = IndiaDemandGenerator(cfg)
    return generator.generate()


@pytest.fixture(scope="module")
def dataset_split(demand_records: List[DailyDemandRecord]) -> DatasetSplit:
    return prepare_forecast_datasets(
        demand_records,
        train_ratio=0.70,
        filter_supply_shocks=True,
    )


@pytest.fixture(scope="module")
def trained_forecaster(dataset_split: DatasetSplit) -> QuantileDemandForecaster:
    forecaster = QuantileDemandForecaster(
        quantiles=(0.10, 0.50, 0.90),
        max_iter=100,
        learning_rate=0.1,
        random_state=42,
    )
    forecaster.fit(dataset_split.X_train, dataset_split.y_train)
    return forecaster


# Test #1: Zero lookahead leakage in rolling stats
def test_feature_pipeline_no_lookahead_leakage(demand_records: List[DailyDemandRecord]):
    raw_df = records_to_dataframe(demand_records)
    feat_df = build_temporal_features(raw_df, warmup_days_drop=0)

    # For any row t, rolling_mean_7 must depend strictly on target at t-1 .. t-7
    # Test on a specific series
    series = feat_df[(feat_df["hospital_id"] == "HOSP_AIIMS_DELHI") & (feat_df["isotope_code"] == "Tc-99m")].reset_index()
    for idx in range(14, 25):
        expected_mean = series.loc[idx - 7 : idx - 1, "administered_activity_mbq"].mean()
        actual_val = series.loc[idx, "rolling_mean_7"]
        assert pytest.approx(actual_val, rel=1e-4) == expected_mean


# Test #2: Cyclical calendar features bounded in [-1, 1] and no NaNs
def test_feature_pipeline_cyclical_and_shapes(dataset_split: DatasetSplit):
    for col in ["dow_sin", "dow_cos", "month_sin", "month_cos"]:
        assert (dataset_split.X_train[col] >= -1.0001).all()
        assert (dataset_split.X_train[col] <= 1.0001).all()

    # No NaN values in feature matrix
    assert not dataset_split.X_train.isna().any().any()
    assert not dataset_split.X_test.isna().any().any()


# Test #3: Chronological partition integrity
def test_chronological_split_integrity(dataset_split: DatasetSplit):
    train_dates = dataset_split.train_df["date"]
    test_dates = dataset_split.test_df["date"]
    max_train_date = train_dates.max()
    min_test_date = test_dates.min()
    assert max_train_date < min_test_date


# Test #4: Mandatory Adjustment 1 — Censored demand (supply shocks) filtered out
def test_censored_demand_filtered(dataset_split: DatasetSplit):
    # Both train and test sets should have zero records where supply_shock_active == True
    assert (dataset_split.train_df["supply_shock_active"] == False).all()
    assert (dataset_split.test_df["supply_shock_active"] == False).all()


# Test #5: Multi-quantile training and inference execution
def test_quantile_model_training_and_shapes(
    trained_forecaster: QuantileDemandForecaster,
    dataset_split: DatasetSplit,
):
    preds = trained_forecaster.predict(dataset_split.X_test)
    n_samples = len(dataset_split.X_test)
    assert len(preds.q10) == n_samples
    assert len(preds.q50) == n_samples
    assert len(preds.q90) == n_samples


# Test #6: Mandatory Adjustment 2 — Non-negativity clipping & Monotonicity (0 <= Q10 <= Q50 <= Q90)
def test_non_negativity_and_monotonicity(
    trained_forecaster: QuantileDemandForecaster,
    dataset_split: DatasetSplit,
):
    preds = trained_forecaster.predict(dataset_split.X_test)

    # 1. Non-negativity
    assert (preds.q10 >= 0.0).all()
    assert (preds.q50 >= 0.0).all()
    assert (preds.q90 >= 0.0).all()

    # 2. Strict monotonicity
    assert (preds.q10 <= preds.q50).all()
    assert (preds.q50 <= preds.q90).all()


# Test #7: Pinball loss closed-form correctness
def test_pinball_loss_formula():
    y_true = np.array([100.0, 100.0])
    # Under-prediction: y_hat = 80, err = 20 -> loss = q * 20
    q = 0.90
    under_pred = np.array([80.0, 80.0])
    loss_under = compute_pinball_loss(y_true, under_pred, q)
    assert pytest.approx(loss_under) == 0.90 * 20.0

    # Over-prediction: y_hat = 120, err = -20 -> loss = (1 - q) * 20
    over_pred = np.array([120.0, 120.0])
    loss_over = compute_pinball_loss(y_true, over_pred, q)
    assert pytest.approx(loss_over) == 0.10 * 20.0


# Test #8: Prediction interval coverage probability (PICP)
def test_prediction_interval_coverage(
    trained_forecaster: QuantileDemandForecaster,
    dataset_split: DatasetSplit,
):
    preds = trained_forecaster.predict(dataset_split.X_test)
    picp = compute_picp(dataset_split.y_test.values, preds.q10, preds.q90)
    # Target is ~80% for [Q10, Q90]. On stochastic holdout with 180 days, allow reasonable band
    assert 0.65 <= picp <= 0.95


# Test #9: Forecaster strictly outperforms Seasonal Naive & Moving Average baselines
def test_model_beats_classical_baselines(
    trained_forecaster: QuantileDemandForecaster,
    dataset_split: DatasetSplit,
):
    report = trained_forecaster.evaluate(
        dataset_split.X_test,
        dataset_split.y_test,
        test_df=dataset_split.test_df,
    )
    # Model Q50 MAE should be strictly lower than Seasonal Naive and Moving Average
    assert report.mae_q50 < report.mae_seasonal_naive
    assert report.mae_q50 < report.mae_moving_average
    assert report.improvement_vs_seasonal_naive_pct > 0.0


# Test #10: Model serialization and deserialization via joblib
def test_model_serialization_roundtrip(
    trained_forecaster: QuantileDemandForecaster,
    dataset_split: DatasetSplit,
):
    import tempfile
    with tempfile.TemporaryDirectory() as tmp_dir:
        model_path = Path(tmp_dir) / "quantile_model.joblib"
        trained_forecaster.save(model_path)
        assert model_path.exists()

        loaded = QuantileDemandForecaster.load(model_path)
        orig_preds = trained_forecaster.predict(dataset_split.X_test[:10])
        loaded_preds = loaded.predict(dataset_split.X_test[:10])

        np.testing.assert_allclose(orig_preds.q10, loaded_preds.q10)
        np.testing.assert_allclose(orig_preds.q50, loaded_preds.q50)
        np.testing.assert_allclose(orig_preds.q90, loaded_preds.q90)

