

import sys
import json
from pathlib import Path

import pandas as pd
import numpy as np
import xgboost as xgb

ROOT = Path(__file__).resolve().parent
DATA = ROOT / "dataset" / "raw" / "complete_daily_demand.csv"
MODEL_DIR = ROOT / "models" / "v2"

def predict(branch_id, medicine_id):
    df = pd.read_csv(DATA, parse_dates=["transaction_date"])

    branches = sorted(df["branch_id"].astype(str).unique())
    medicines = sorted(df["medicine_id"].astype(str).unique())

    if branch_id not in branches:
        raise ValueError("Unknown branch ID")

    if medicine_id not in medicines:
        raise ValueError("Unknown medicine ID")

    history = df[
        (df["branch_id"].astype(str) == branch_id) &
        (df["medicine_id"].astype(str) == medicine_id)
    ].sort_values("transaction_date")

    if history.empty:
        raise ValueError("No historical demand found")

    values = history["quantity"].to_numpy(dtype=float)
    next_date = history["transaction_date"].max() + pd.Timedelta(days=1)

    features = [
        "branch_id", "medicine_id", "day_of_week", "month",
        "day_of_month", "is_weekend", "lag_1", "lag_7",
        "lag_14", "rolling_mean_7", "rolling_mean_14"
    ]

    row = pd.DataFrame([{
        "branch_id": branch_id,
        "medicine_id": medicine_id,
        "day_of_week": next_date.dayofweek,
        "month": next_date.month,
        "day_of_month": next_date.day,
        "is_weekend": int(next_date.dayofweek >= 5),
        "lag_1": values[-1],
        "lag_7": values[-7] if len(values) >= 7 else 0,
        "lag_14": values[-14] if len(values) >= 14 else 0,
        "rolling_mean_7": values[-7:].mean(),
        "rolling_mean_14": values[-14:].mean()
    }])

    row["branch_id"] = pd.Categorical(
        row["branch_id"], categories=branches
    )
    row["medicine_id"] = pd.Categorical(
        row["medicine_id"], categories=medicines
    )

    classifier = xgb.XGBClassifier(enable_categorical=True)
    classifier.load_model(str(MODEL_DIR / "demand_classifier.json"))

    quantity_model = xgb.XGBRegressor(enable_categorical=True)
    quantity_model.load_model(str(MODEL_DIR / "quantity_model.json"))

    probability = float(
        classifier.predict_proba(row[features])[0][1]
    )

    has_demand = probability >= 0.5
    quantity = 0

    if has_demand:
        quantity = max(
            0,
            int(np.rint(quantity_model.predict(row[features])[0]))
        )

    return {
        "branch_id": branch_id,
        "medicine_id": medicine_id,
        "prediction_date": str(next_date.date()),
        "demand_probability": round(probability, 4),
        "has_demand": bool(has_demand),
        "predicted_quantity": quantity
    }

if __name__ == "__main__":
    try:
        result = predict(sys.argv[1], sys.argv[2])
        print(json.dumps(result))
    except Exception as error:
        print(str(error), file=sys.stderr)
        sys.exit(1)
