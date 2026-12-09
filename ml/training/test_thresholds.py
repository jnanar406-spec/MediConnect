
import os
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
MODEL_DIR = "ml/models/v2"

print("Loading dataset...")

df = pd.read_csv(DATA_PATH, parse_dates=["transaction_date"])

df = df.sort_values(
    ["branch_id", "medicine_id", "transaction_date"]
).reset_index(drop=True)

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

df["day_of_week"] = df["transaction_date"].dt.day_of_week
df["month"] = df["transaction_date"].dt.month
df["day_of_month"] = df["transaction_date"].dt.day
df["is_weekend"] = (df["day_of_week"] >= 5).astype(int)

df["branch_id"] = df["branch_id"].astype("category")
df["medicine_id"] = df["medicine_id"].astype("category")

features = [
    "branch_id", "medicine_id",
    "day_of_week", "month", "day_of_month",
    "is_weekend", "lag_1", "lag_7", "lag_14",
    "rolling_mean_7", "rolling_mean_14"
]

cutoff = df["transaction_date"].max() - pd.Timedelta(days=90)

test = df[df["transaction_date"] >= cutoff].copy()

X_test = test[features]
actual = test["quantity"].to_numpy()

print("Loading saved V2 models...")

classifier = xgb.XGBClassifier()
classifier.load_model(os.path.join(MODEL_DIR, "demand_classifier.json"))

quantity_model = xgb.XGBRegressor()
quantity_model.load_model(os.path.join(MODEL_DIR, "quantity_model.json"))

probabilities = classifier.predict_proba(X_test)[:, 1]

print("\n========== THRESHOLD COMPARISON ==========")

for threshold in [0.30, 0.40, 0.50, 0.60, 0.70]:

    predicted_class = (probabilities >= threshold).astype(int)

    predictions = np.zeros(len(test))

    positive_indices = np.where(predicted_class == 1)[0]

    if len(positive_indices) > 0:
        predictions[positive_indices] = quantity_model.predict(
            X_test.iloc[positive_indices]
        )

    predictions = np.maximum(np.rint(predictions), 0)

    classification_accuracy = accuracy_score(
        actual > 0, predicted_class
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

    print(f"\nThreshold: {threshold}")
    print(f"Classification accuracy: {classification_accuracy:.2f}%")
    print(f"Overall +/- 1 accuracy: {overall_accuracy:.2f}%")
    print(f"Positive-demand +/- 1 accuracy: {positive_accuracy:.2f}%")
    print(f"MAE: {mae:.4f}")
    print(f"RMSE: {rmse:.4f}")
    print(f"R2: {r2:.4f}")

print("\nTHRESHOLD TESTING COMPLETED!")

