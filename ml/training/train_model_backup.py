
import os
import json
import joblib
import numpy as np
import pandas as pd
import xgboost as xgb

from sklearn.metrics import mean_absolute_error
from sklearn.metrics import mean_squared_error
from sklearn.metrics import r2_score


# 1. File paths
DATA_PATH = "ml/dataset/raw/complete_daily_demand.csv"
MODEL_DIR = "ml/models"

os.makedirs(MODEL_DIR, exist_ok=True)

print("Loading daily demand dataset...")

# 2. Load dataset
df = pd.read_csv(DATA_PATH, parse_dates=["transaction_date"])

df = df.sort_values(
    ["branch_id", "medicine_id", "transaction_date"]
).reset_index(drop=True)

print("Dataset loaded:", len(df), "rows")


# 3. Create historical demand features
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

# Initial historical values
lag_columns = [
    "lag_1", "lag_7", "lag_14",
    "rolling_mean_7", "rolling_mean_14"
]

df[lag_columns] = df[lag_columns].fillna(0)


# 4. Create date features
df["day_of_week"] = df["transaction_date"].dt.dayofweek
df["month"] = df["transaction_date"].dt.month
df["day_of_month"] = df["transaction_date"].dt.day
df["is_weekend"] = (
    df["day_of_week"] >= 5
).astype(int)

# Treat IDs as categorical features
df["branch_id"] = df["branch_id"].astype("category")
df["medicine_id"] = df["medicine_id"].astype("category")


# 5. Select model features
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

target = "quantity"


# 6. Time-based train/test split
cutoff_date = (
    df["transaction_date"].max()
    - pd.Timedelta(days=90)
)

train = df[df["transaction_date"] < cutoff_date]
test = df[df["transaction_date"] >= cutoff_date]

X_train = train[features]
y_train = train[target]

X_test = test[features]
y_test = test[target]

print("\nTraining rows:", len(train))
print("Testing rows:", len(test))
print("Test period starts:", cutoff_date.date())


# 7. Create XGBoost model
print("\nStarting XGBoost training...")

model = xgb.XGBRegressor(
    n_estimators=300,
    max_depth=8,
    learning_rate=0.05,
    subsample=0.8,
    colsample_bytree=0.8,
    objective="reg:squarederror",
    tree_method="hist",
    enable_categorical=True,
    n_jobs=-1,
    random_state=42
)

model.fit(
    X_train,
    y_train,
    eval_set=[(X_test, y_test)],
    verbose=50
)


# 8. Evaluate model
predictions = model.predict(X_test)
predictions = np.maximum(predictions, 0)
# Save actual and predicted demand for analysis
test_results = X_test.copy()

test_results["actual_demand"] = y_test.values
test_results["predicted_demand"] = predictions

test_results.to_csv(
    "ml/models/test_predictions.csv",
    index=False
)

print("Test predictions saved successfully!")

mae = mean_absolute_error(y_test, predictions)
rmse = np.sqrt(mean_squared_error(y_test, predictions))
r2 = r2_score(y_test, predictions)

print("\n===== MODEL EVALUATION =====")
print("MAE:", round(mae, 4))
print("RMSE:", round(rmse, 4))
print("R2 Score:", round(r2, 4))


# 9. Save trained model
model.save_model(
    os.path.join(MODEL_DIR, "demand_model.json")
)

# Save metadata for future predictions
metadata = {
    "features": features,
    "categorical_features": ["branch_id", "medicine_id"],
    "branch_categories": [
        str(x) for x in df["branch_id"].cat.categories
    ],
    "medicine_categories": [
        str(x) for x in df["medicine_id"].cat.categories
    ],
    "cutoff_date": str(cutoff_date.date()),
    "prediction_target": "next_day_quantity"
}

joblib.dump(
    metadata,
    os.path.join(MODEL_DIR, "model_metadata.pkl")
)

# Save evaluation metrics
metrics = {
    "MAE": float(mae),
    "RMSE": float(rmse),
    "R2": float(r2)
}

with open(
    os.path.join(MODEL_DIR, "metrics.json"),
    "w"
) as file:
    json.dump(metrics, file, indent=4)

# Save feature importance
importance = pd.DataFrame({
    "feature": features,
    "importance": model.feature_importances_
}).sort_values("importance", ascending=False)

importance.to_csv(
    os.path.join(MODEL_DIR, "feature_importance.csv"),
    index=False
)

print("\nModel training completed!")
print("Saved files:")
print("1. ml/models/demand_model.json")
print("2. ml/models/model_metadata.pkl")
print("3. ml/models/metrics.json")
print("4. ml/models/feature_importance.csv")
