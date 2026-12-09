
import os
import json
import joblib
import numpy as np
import pandas as pd
import xgboost as xgb

from sklearn.metrics import (
    mean_absolute_error,
    mean_squared_error,
    r2_score,
    accuracy_score
)

DATA_PATH = "ml/dataset/raw/complete_daily_demand.csv"
MODEL_DIR = "ml/models/v2"

os.makedirs(MODEL_DIR, exist_ok=True)

print("Loading MediConnect dataset...")

df = pd.read_csv(DATA_PATH, parse_dates=["transaction_date"])

df = df.sort_values(
    ["branch_id", "medicine_id", "transaction_date"]
).reset_index(drop=True)

# 1. Create historical features
groups = df.groupby(["branch_id", "medicine_id"])["quantity"]

df["lag_1"] = groups.shift(1)
df["lag_7"] = groups.shift(7)
df["lag_14"] = groups.shift(14)

df["rolling_mean_7"] = groups.transform(
    lambda s: s.shift(1).rolling(7, min_periods=1).mean()
)

df["rolling_mean_14"] = groups.transform(
    lambda s: s.shift(1).rolling(14, min_periods=1).mean()
)

lag_columns = [
    "lag_1", "lag_7", "lag_14",
    "rolling_mean_7", "rolling_mean_14"
]

df[lag_columns] = df[lag_columns].fillna(0)

# 2. Date features
df["day_of_week"] = df["transaction_date"].dt.dayofweek
df["month"] = df["transaction_date"].dt.month
df["day_of_month"] = df["transaction_date"].dt.day
df["is_weekend"] = (df["day_of_week"] >= 5).astype(int)

df["branch_id"] = df["branch_id"].astype("category")
df["medicine_id"] = df["medicine_id"].astype("category")

features = [
    "branch_id",
    "medicine_id",
    "day_of_week",
    "month",
    "day_of_month",
    "is_weekend",
    "lag_1",
    "lag_7",
    "lag_14",
    "rolling_mean_7",
    "rolling_mean_14"
]

# 3. Create two targets
df["has_demand"] = (df["quantity"] > 0).astype(int)

# 4. Chronological train/test split
cutoff = df["transaction_date"].max() - pd.Timedelta(days=90)

train = df[df["transaction_date"] < cutoff].copy()
test = df[df["transaction_date"] >= cutoff].copy()

X_train = train[features]
X_test = test[features]

y_class_train = train["has_demand"]
y_class_test = test["has_demand"]

print("Training records:", len(train))
print("Testing records:", len(test))
print("Test starts:", cutoff.date())

# 5. Stage 1: Demand classification
print("\nTraining demand classifier...")

classifier = xgb.XGBClassifier(
    n_estimators=400,
    max_depth=6,
    learning_rate=0.04,
    subsample=0.8,
    colsample_bytree=0.8,
    objective="binary:logistic",
    eval_metric="logloss",
    tree_method="hist",
    enable_categorical=True,
    n_jobs=-1,
    random_state=42
)

classifier.fit(X_train, y_class_train)

# 6. Stage 2: Positive demand quantity regression
print("\nTraining quantity regressor...")

positive_train = train[train["quantity"] > 0]

quantity_model = xgb.XGBRegressor(
    n_estimators=500,
    max_depth=6,
    learning_rate=0.03,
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

# 7. Test on unseen records
print("\nEvaluating on unseen test data...")

demand_probability = classifier.predict_proba(X_test)[:, 1]

# Initial decision threshold
threshold = 0.50

predicted_class = (
    demand_probability >= threshold
).astype(int)

positive_mask = predicted_class == 1

predictions = np.zeros(len(test))

if positive_mask.any():
    predictions[positive_mask] = quantity_model.predict(
        X_test.iloc[np.where(positive_mask)[0]]
    )

# Convert predictions into non-negative whole units
predictions = np.maximum(np.rint(predictions), 0)

actual = test["quantity"].to_numpy()

# 8. Evaluation
classification_accuracy = accuracy_score(
    y_class_test, predicted_class
) * 100

tolerance_accuracy = (
    np.abs(actual - predictions) <= 1
).mean() * 100

positive_actual = actual > 0

positive_tolerance_accuracy = (
    np.abs(actual[positive_actual] - predictions[positive_actual]) <= 1
).mean() * 100

mae = mean_absolute_error(actual, predictions)

rmse = np.sqrt(mean_squared_error(actual, predictions))

r2 = r2_score(actual, predictions)

print("\n========== V2 MODEL RESULTS ==========")
print("Classification accuracy:", round(classification_accuracy, 2), "%")
print("Overall accuracy within +/- 1 unit:",
      round(tolerance_accuracy, 2), "%")
print("Positive-demand accuracy within +/- 1 unit:",
      round(positive_tolerance_accuracy, 2), "%")
print("MAE:", round(mae, 4))
print("RMSE:", round(rmse, 4))
print("R2:", round(r2, 4))

# 9. Save test predictions
results = pd.DataFrame({
    "actual_demand": actual,
    "predicted_demand": predictions,
    "demand_probability": demand_probability
})

results.to_csv(
    os.path.join(MODEL_DIR, "test_predictions_v2.csv"),
    index=False
)

# 10. Save models
classifier.save_model(
    os.path.join(MODEL_DIR, "demand_classifier.json")
)

quantity_model.save_model(
    os.path.join(MODEL_DIR, "quantity_model.json")
)

metrics = {
    "classification_accuracy": float(classification_accuracy),
    "accuracy_within_1_unit": float(tolerance_accuracy),
    "positive_demand_accuracy_within_1_unit": float(
        positive_tolerance_accuracy
    ),
    "MAE": float(mae),
    "RMSE": float(rmse),
    "R2": float(r2),
    "threshold": threshold,
    "test_records": int(len(test))
}

with open(os.path.join(MODEL_DIR, "metrics.json"), "w") as f:
    json.dump(metrics, f, indent=4)

print("\nV2 TRAINING COMPLETED!")
print("Saved models and test results in:", MODEL_DIR)
