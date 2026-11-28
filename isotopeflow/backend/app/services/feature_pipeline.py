"""
Temporal Feature Engineering Pipeline for Radioisotope Demand Forecasting
==========================================================================
Constructs leakage-free temporal, calendar, cyclical, lag, and rolling
features from daily demand records, and performs strict chronological train/test splitting.
"""

from __future__ import annotations

import datetime
from dataclasses import dataclass
from typing import Any, Dict, List, Optional, Tuple

import numpy as np
import pandas as pd

from app.services.demand_generator import DailyDemandRecord


FEATURE_COLUMNS = [
    # Cyclical Calendar features
    "dow_sin",
    "dow_cos",
    "month_sin",
    "month_cos",
    "is_weekend",
    "is_holiday",
    "day_of_week",
    # Auto-regressive Lags (per series)
    "lag_1",
    "lag_2",
    "lag_7",
    "lag_14",
    # Rolling window summary statistics
    "rolling_mean_7",
    "rolling_std_7",
    "rolling_mean_14",
    "rolling_mean_28",
    # Operational & Ratio features
    "utilization_ratio_lag_7",
    # Categorical encodings
    "is_tier_1",
    "dose_mbq",
]


@dataclass
class DatasetSplit:
    """Chronologically partitioned training and holdout datasets."""
    X_train: pd.DataFrame
    y_train: pd.Series
    X_test: pd.DataFrame
    y_test: pd.Series
    train_df: pd.DataFrame
    test_df: pd.DataFrame
    feature_names: List[str]
    split_date: str


def records_to_dataframe(records: List[DailyDemandRecord]) -> pd.DataFrame:
    """Converts a list of DailyDemandRecord instances into a structured DataFrame."""
    data = [r.to_dict() for r in records]
    df = pd.DataFrame(data)
    df["date"] = pd.to_datetime(df["date"])
    return df.sort_values(["hospital_id", "isotope_code", "date"]).reset_index(drop=True)


def build_temporal_features(
    df: pd.DataFrame,
    target_col: str = "administered_activity_mbq",
    warmup_days_drop: int = 14,
) -> pd.DataFrame:
    """
    Extracts time-series features with strict leak-prevention (all rolling stats shifted by 1).
    """
    df = df.copy()

    # 1. Calendar & Cyclical features
    dow = df["date"].dt.dayofweek
    df["day_of_week"] = dow
    df["dow_sin"] = np.sin(2.0 * np.pi * dow / 7.0)
    df["dow_cos"] = np.cos(2.0 * np.pi * dow / 7.0)

    month = df["date"].dt.month
    df["month_sin"] = np.sin(2.0 * np.pi * month / 12.0)
    df["month_cos"] = np.cos(2.0 * np.pi * month / 12.0)

    df["is_weekend"] = df["day_of_week"].isin([5, 6]).astype(float)
    df["is_holiday"] = df["is_holiday"].astype(float)
    df["is_tier_1"] = (df["hospital_tier"] == "TIER_1").astype(float)

    # 2. Add isotope one-hot indicators
    for iso in ["Tc-99m", "F-18", "I-131", "Lu-177"]:
        df[f"is_iso_{iso.replace('-', '_')}"] = (df["isotope_code"] == iso).astype(float)

    # 3. Series-specific Lags and Rolling Windows
    grouped = df.groupby(["hospital_id", "isotope_code"], group_keys=False)

    df["lag_1"] = grouped[target_col].shift(1)
    df["lag_2"] = grouped[target_col].shift(2)
    df["lag_7"] = grouped[target_col].shift(7)
    df["lag_14"] = grouped[target_col].shift(14)

    # Rolling statistics: shifted by 1 day so day t never observes day t's target
    shifted_target = grouped[target_col].shift(1)
    # Using transform with rolling on the shifted series
    df["rolling_mean_7"] = (
        grouped[target_col]
        .apply(lambda s: s.shift(1).rolling(7, min_periods=1).mean())
        .reset_index(drop=True)
    )
    df["rolling_std_7"] = (
        grouped[target_col]
        .apply(lambda s: s.shift(1).rolling(7, min_periods=1).std().fillna(0.0))
        .reset_index(drop=True)
    )
    df["rolling_mean_14"] = (
        grouped[target_col]
        .apply(lambda s: s.shift(1).rolling(14, min_periods=1).mean())
        .reset_index(drop=True)
    )
    df["rolling_mean_28"] = (
        grouped[target_col]
        .apply(lambda s: s.shift(1).rolling(28, min_periods=1).mean())
        .reset_index(drop=True)
    )

    # Utilization ratio lag 7 (administered lag 7 / ordered lag 7)
    order_lag_7 = grouped["ordered_activity_mbq"].shift(7)
    df["utilization_ratio_lag_7"] = (df["lag_7"] / (order_lag_7 + 1e-5)).clip(0.0, 1.5).fillna(0.0)

    # Drop warm-up rows where lag_14 is NaN
    if warmup_days_drop > 0:
        valid_mask = ~df["lag_14"].isna()
        df = df[valid_mask].copy()

    return df.reset_index(drop=True)


def prepare_forecast_datasets(
    records: List[DailyDemandRecord],
    train_ratio: float = 0.70,
    target_col: str = "administered_activity_mbq",
    filter_supply_shocks: bool = True,
    warmup_days_drop: int = 14,
) -> DatasetSplit:
    """
    Full pipeline to turn raw DailyDemandRecords into leak-free chronological train/test sets.
    
    Mandatory Adjustment #1:
    When filter_supply_shocks=True, rows where supply_shock_active==True are excluded
    from train and evaluation targets so stockouts do not distort quantile models downward.
    """
    raw_df = records_to_dataframe(records)
    feat_df = build_temporal_features(raw_df, target_col=target_col, warmup_days_drop=warmup_days_drop)

    # Determine unique chronological dates
    unique_dates = np.sort(feat_df["date"].unique())
    n_dates = len(unique_dates)
    n_train_dates = int(np.floor(n_dates * train_ratio))
    split_date = unique_dates[n_train_dates - 1]

    # Chronological partition
    train_mask = feat_df["date"] <= split_date
    test_mask = feat_df["date"] > split_date

    train_df = feat_df[train_mask].copy()
    test_df = feat_df[test_mask].copy()

    # Mandatory ML Adjustment 1: Filter censored demand (supply shock stockouts)
    if filter_supply_shocks:
        train_df = train_df[~train_df["supply_shock_active"]].copy()
        test_df = test_df[~test_df["supply_shock_active"]].copy()

    # Determine all candidate feature names
    feature_cols = list(FEATURE_COLUMNS)
    iso_cols = [c for c in feat_df.columns if c.startswith("is_iso_")]
    feature_cols.extend(iso_cols)

    X_train = train_df[feature_cols].copy()
    y_train = train_df[target_col].copy()
    X_test = test_df[feature_cols].copy()
    y_test = test_df[target_col].copy()

    split_date_str = pd.to_datetime(split_date).strftime("%Y-%m-%d")

    return DatasetSplit(
        X_train=X_train,
        y_train=y_train,
        X_test=X_test,
        y_test=y_test,
        train_df=train_df,
        test_df=test_df,
        feature_names=feature_cols,
        split_date=split_date_str,
    )
