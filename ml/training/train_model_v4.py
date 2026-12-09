

import os
import json
import numpy as np
import pandas as pd
import xgboost as xgb

from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score

DATA = "ml/dataset/new_data/salesdaily.csv"
OUT = "ml/models/v4"
os.makedirs(OUT, exist_ok=True)

print("Loading new pharmacy dataset...")
df = pd.read_csv(DATA, parse_dates=["datum"])
df = df.sort_values("datum").reset_index(drop=True)

medicine_columns = [
    "M01AB", "M01AE", "N02BA", "N02BE",
    "N05B", "N05C", "R03", "R06"
]

# Convert daily wide-format data into medicine-wise records
long_df = df.melt(
    id_vars=["datum", "Year", "Month", "Hour", "Weekday Name"],
    value_vars=medicine_columns,
    var_name="medicine",
    value_name="quantity"
)

long_df = long_df.sort_values(
    ["medicine", "datum"]
).reset_index(drop=True)

groups = long_df.groupby("medicine")["quantity"]

for lag in [1, 7, 14, 28]:
    long_df[f"lag_{lag}"] = groups.shift(lag)

for window in [7, 14, 28]:
    long_df[f"rolling_{window}"] = groups.transform(
        lambda s: s.shift(1).rolling(window, min_periods=1).mean()
    )

long_df["day_of_week"] = long_df["datum"].dt.day_of_week
long_df["day_of_month"] = long_df["datum"].dt.day
long_df["quarter"] = long_df["datum"].dt.quarter

long_df["medicine"] = long_df["medicine"].astype("category")

features = [
    "medicine", "Year", "Month", "Hour",
    "day_of_week", "day_of_month", "quarter",
    "lag_1", "lag_7", "lag_14", "lag_28",
    "rolling_7", "rolling_14", "rolling_28"
]

lag_features = [
    "lag_1", "lag_7", "lag_14", "lag_28",
    "rolling_7", "rolling_14", "rolling_28"
]
long_df[lag_features] = long_df[lag_features].fillna(0)

# Chronological split: last 20% of dates for testing
dates = sorted(long_df["datum"].unique())
cutoff_index = int(len(dates) * 0.8)
cutoff = dates[cutoff_index]

train = long_df[long_df["datum"] < cutoff]
test = long_df[long_df["datum"] >= cutoff]

X_train = train[features]
X_test = test[features]
y_train = train["quantity"]
y_test = test["quantity"]

print("Training records:", len(train))
print("Testing records:", len(test))
print("Test starts:", cutoff)

print("\nTraining V4 model...")

model = xgb.XGBRegressor(
    n_estimators=500,
    max_depth=4,
    learning_rate=0.03,
    subsample=0.8,
    colsample_bytree=0.8,
    objective="reg:squarederror",
    eval_metric="rmse",
    tree_method="hist",
    enable_categorical=True,
    n_jobs=-1,
    random_state=42
)

model.fit(X_train, y_train)

predictions = np.maximum(model.predict(X_test), 0)
actual = y_test.to_numpy()

mae = mean_absolute_error(actual, predictions)
rmse = np.sqrt(mean_squared_error(actual, predictions))
r2 = r2_score(actual, predictions)

# Explicit operational measure: prediction within 1 unit
accuracy_1 = (
    np.abs(actual - predictions) <= 1
).mean() * 100

print("\n========== V4 RESULTS ==========")
print("Accuracy within +/- 1 unit:", round(accuracy_1, 2), "%")
print("MAE:", round(mae, 4))
print("RMSE:", round(rmse, 4))
print("R2:", round(r2, 4))

results = test[["datum", "medicine", "quantity"]].copy()
results["predicted_quantity"] = predictions

results.to_csv(
    os.path.join(OUT, "test_predictions_v4.csv"),
    index=False
)

model.save_model(os.path.join(OUT, "pharmacy_model.json"))

metrics = {
    "accuracy_within_1_unit": float(accuracy_1),
    "MAE": float(mae),
    "RMSE": float(rmse),
    "R2": float(r2),
    "training_records": int(len(train)),
    "testing_records": int(len(test))
}

with open(os.path.join(OUT, "metrics.json"), "w") as f:
    json.dump(metrics, f, indent=4)

print("\nV4 TRAINING COMPLETED!")
print("Saved in:", OUT)
