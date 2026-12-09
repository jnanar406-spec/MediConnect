
import os
import json
import numpy as np
import pandas as pd
import xgboost as xgb

from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score

DATA = "ml/dataset/new_data/salesdaily.csv"
OUT = "ml/models/v6"
os.makedirs(OUT, exist_ok=True)

df = pd.read_csv(DATA, parse_dates=["datum"])

medicines = ["M01AB", "M01AE", "N02BA", "N02BE",
             "N05B", "N05C", "R03", "R06"]

d = df.melt(
    id_vars=["datum", "Year", "Month", "Hour"],
    value_vars=medicines,
    var_name="medicine",
    value_name="quantity"
)

d = d.sort_values(["medicine", "datum"]).reset_index(drop=True)
g = d.groupby("medicine")["quantity"]

for lag in [1, 7, 14, 28]:
    d[f"lag_{lag}"] = g.shift(lag)

for w in [7, 14, 28]:
    d[f"rolling_{w}"] = g.transform(
        lambda s: s.shift(1).rolling(w, min_periods=1).mean()
    )

d["day_of_week"] = d.datum.dt.day_of_week
d["day_of_month"] = d.datum.dt.day
d["quarter"] = d.datum.dt.quarter
d["medicine"] = d.medicine.astype("category")

features = [
    "medicine", "Year", "Month", "Hour",
    "day_of_week", "day_of_month", "quarter",
    "lag_1", "lag_7", "lag_14", "lag_28",
    "rolling_7", "rolling_14", "rolling_28"
]

lag_cols = [
    "lag_1", "lag_7", "lag_14", "lag_28",
    "rolling_7", "rolling_14", "rolling_28"
]
d[lag_cols] = d[lag_cols].fillna(0)

dates = sorted(d.datum.unique())
cutoff = dates[int(len(dates) * 0.8)]

train = d[d.datum < cutoff].copy()
test = d[d.datum >= cutoff].copy()

# Give extra importance to high-demand training records
thresholds = train.groupby("medicine").quantity.quantile(0.75)
train["threshold"] = train.medicine.map(thresholds)

weights = np.where(
    train.quantity >= train.threshold,
    3.0,
    1.0
)

print("Training:", len(train))
print("Testing:", len(test))
print("Test starts:", cutoff)
print("Training V6...")

model = xgb.XGBRegressor(
    n_estimators=700,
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

model.fit(
    train[features],
    train.quantity,
    sample_weight=weights
)

pred = np.maximum(model.predict(test[features]), 0)
actual = test.quantity.to_numpy()

mae = mean_absolute_error(actual, pred)
rmse = np.sqrt(mean_squared_error(actual, pred))
r2 = r2_score(actual, pred)
accuracy = (np.abs(actual - pred) <= 1).mean() * 100

print("\n========== V6 RESULTS ==========")
print("Within +/- 1 unit:", round(accuracy, 2), "%")
print("MAE:", round(mae, 4))
print("RMSE:", round(rmse, 4))
print("R2:", round(r2, 4))

results = test[["datum", "medicine", "quantity"]].copy()
results["predicted_quantity"] = pred
results.to_csv(
    os.path.join(OUT, "test_predictions_v6.csv"),
    index=False
)

model.save_model(os.path.join(OUT, "pharmacy_model.json"))

with open(os.path.join(OUT, "metrics.json"), "w") as f:
    json.dump({
        "accuracy_within_1_unit": float(accuracy),
        "MAE": float(mae),
        "RMSE": float(rmse),
        "R2": float(r2)
    }, f, indent=4)

print("\nV6 TRAINING COMPLETED!")
