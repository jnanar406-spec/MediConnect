
import pandas as pd
import numpy as np
import xgboost as xgb
import joblib
import os

# Load saved model and metadata
model = xgb.XGBRegressor(enable_categorical=True)
model.load_model("ml/models/demand_model.json")

metadata = joblib.load("ml/models/model_metadata.pkl")
features = metadata["features"]

# Load historical demand data
df = pd.read_csv(
    "ml/dataset/raw/complete_daily_demand.csv",
    parse_dates=["transaction_date"]
)

# Display available IDs
print("\nAvailable Branch IDs:")
print(sorted(df["branch_id"].astype(str).unique()))

print("\nEnter Branch ID:")
branch_id = input().strip()

print("\nEnter Medicine ID:")
medicine_id = input().strip()

# Find historical records
history = df[
    (df["branch_id"].astype(str) == branch_id) &
    (df["medicine_id"].astype(str) == medicine_id)
].sort_values("transaction_date")

if len(history) < 14:
    raise ValueError("Not enough historical data for prediction.")

values = history["quantity"].to_numpy(dtype=float)

# Predict for the next day
next_date = history["transaction_date"].max() + pd.Timedelta(days=1)

input_data = pd.DataFrame([{
    "branch_id": branch_id,
    "medicine_id": medicine_id,
    "day_of_week": next_date.dayofweek,
    "month": next_date.month,
    "day_of_month": next_date.day,
    "is_weekend": int(next_date.dayofweek >= 5),
    "lag_1": values[-1],
    "lag_7": values[-7],
    "lag_14": values[-14],
    "rolling_mean_7": values[-7:].mean(),
    "rolling_mean_14": values[-14:].mean()
}])

# Match training categorical columns
input_data["branch_id"] = pd.Categorical(
    input_data["branch_id"],
    categories=metadata["branch_categories"]
)

input_data["medicine_id"] = pd.Categorical(
    input_data["medicine_id"],
    categories=metadata["medicine_categories"]
)

# Predict
prediction = model.predict(input_data[features])[0]
prediction = max(0, prediction)

print("\n========== MEDICONNECT DEMAND PREDICTION ==========")
print("Branch ID:", branch_id)
print("Medicine ID:", medicine_id)
print("Prediction date:", next_date.date())
print("Predicted demand:", round(float(prediction), 2), "units")
print("===================================================")
