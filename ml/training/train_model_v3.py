
import os
import json
import numpy as np
import pandas as pd
import xgboost as xgb

from sklearn.metrics import (
    accuracy_score,
    mean_absolute_error,
    mean_squared_error,
    r2_score
)

DATA_PATH = "ml/dataset/raw/complete_daily_demand.csv"
MODEL_DIR = "ml/models/v3"
os.makedirs(MODEL_DIR, exist_ok=True)

print("Loading dataset...")
df = pd.read_csv(DATA_PATH, parse_dates=["transaction_date"])

df = df.sort_values(
    ["branch_id", "medicine_id", "transaction_date"]
).reset_index(drop=True)

groups = df.groupby(["branch_id", "medicine_id"])["quantity"]

# Historical features
for lag in [1, 7, 14, 21, 28]:
    df[f"lag_{lag}"] = groups.shift(lag)

for window in [7, 14, 28]:
    df[f"rolling_mean_{window}"] = groups.transform(
        lambda s: s.shift(1).rolling(window, min_periods=1).mean()
    )

df["rolling_max_7"] = groups.transform(
    lambda s: s.shift(1).rolling(7, min_periods=1).max()
)

df["demand_days_28"] = groups.transform(
    lambda s: (s.shift(1) > 0).rolling(28, min_periods=1).sum()
)

df["demand_rate_28"] = df["demand_days_28"] / 28

lag_columns = [
    "lag_1", "lag_7", "lag_14", "lag_21", "lag_28",
    "rolling_mean_7", "rolling_mean_14", "rolling_mean_28",
    "rolling_max_7", "demand_days_28", "demand_rate_28"
]
df[lag_columns] = df[lag_columns].fillna(0)

# Date features
df["day_of_week"] = df["transaction_date"].dt.day_of_week
df["month"] = df["transaction_date"].dt.month
df["day_of_month"] = df["transaction_date"].dt.day
df["is_weekend"] = (df["day_of_week"] >= 5).astype(int)

df["branch_id"] = df["branch_id"].astype("category")
df["medicine_id"] = df["medicine_id"].astype("category")

features = [
    "branch_id", "medicine_id",
    "day_of_week", "month", "day_of_month", "is_weekend"
] + lag_columns

df["has_demand"] = (df["quantity"] > 0).astype(int)

# Chronological split
cutoff = df["transaction_date"].max() - pd.Timedelta(days=90)
train = df[df["transaction_date"] < cutoff]
test = df[df["transaction_date"] >= cutoff]

X_train = train[features]
X_test = test[features]

print("Training records:", len(train))
print("Testing records:", len(test))

# Demand classifier
print("\nTraining V3 classifier...")

classifier = xgb.XGBClassifier(
    n_estimators=500,
    max_depth=5,
    learning_rate=0.03,
    min_child_weight=3,
    subsample=0.8,
    colsample_bytree=0.8,
    objective="binary:logistic",
    eval_metric="logloss",
    tree_method="hist",
    enable_categorical=True,
    n_jobs=-1,
    random_state=42
)

classifier.fit(X_train, train["has_demand"])

# Positive quantity regressor
print("\nTraining V3 quantity model...")

positive_train = train[train["quantity"] > 0]

quantity_model = xgb.XGBRegressor(
    n_estimators=600,
    max_depth=5,
    learning_rate=0.03,
    min_child_weight=3,
    subsample=0.8,
    colsample_bytree=0.8,
    objective="reg:squarederror",
    tree_method="hist",
    enable_categorical=True,
    n_jobs=-1,
    random_state=42
)

quantity_model.fit(
    positive_train[features],
    positive_train["quantity"]
)

# Evaluate
print("\nEvaluating V3...")

probabilities = classifier.predict_proba(X_test)[:, 1]
threshold = 0.50

predicted_class = (probabilities >= threshold).astype(int)
predictions = np.zeros(len(test))

indices = np.where(predicted_class == 1)[0]

if len(indices) > 0:
    predictions[indices] = quantity_model.predict(X_test.iloc[indices])

predictions = np.maximum(np.rint(predictions), 0)
actual = test["quantity"].to_numpy()

classification_accuracy = accuracy_score(
    test["has_demand"], predicted_class
) * 100

overall_accuracy = (
    np.abs(actual - predictions) <= 1
).mean() * 100

positive_mask = actual > 0

positive_accuracy = (
    np.abs(actual[positive_mask] - predictions[positive_mask]) <= 1
).mean() * 100

mae = mean_absolute_error(actual, predictions)
rmse = np.sqrt(mean_squared_error(actual, predictions))
r2 = r2_score(actual, predictions)

print("\n========== V3 RESULTS ==========")
print("Classification accuracy:", round(classification_accuracy, 2), "%")
print("Overall +/- 1 accuracy:", round(overall_accuracy, 2), "%")
print("Positive-demand +/- 1 accuracy:", round(positive_accuracy, 2), "%")
print("MAE:", round(mae, 4))
print("RMSE:", round(rmse, 4))
print("R2:", round(r2, 4))

classifier.save_model(os.path.join(MODEL_DIR, "demand_classifier.json"))
quantity_model.save_model(os.path.join(MODEL_DIR, "quantity_model.json"))

pd.DataFrame({
    "actual_demand": actual,
    "predicted_demand": predictions
}).to_csv(os.path.join(MODEL_DIR, "test_predictions_v3.csv"), index=False)

metrics = {
    "classification_accuracy": float(classification_accuracy),
    "overall_accuracy_within_1_unit": float(overall_accuracy),
    "positive_demand_accuracy_within_1_unit": float(positive_accuracy),
    "MAE": float(mae),
    "RMSE": float(rmse),
    "R2": float(r2),
    "threshold": threshold
}

with open(os.path.join(MODEL_DIR, "metrics.json"), "w") as f:
    json.dump(metrics, f, indent=4)

print("\nV3 TRAINING COMPLETED!")
