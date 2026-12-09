"use client";

import { useState } from "react";
import Link from "next/link";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const modelMetrics = [
  {
    label: "Classification accuracy",
    value: "80.10%"
  },
  {
    label: "Mean absolute error",
    value: "0.68 units"
  },
  {
    label: "Predictions within ±1 unit",
    value: "81.48%"
  }
];

export default function DemandPage() {
  const [branchId, setBranchId] = useState("BR001");
  const [medicineId, setMedicineId] = useState("MED001");
  const [prediction, setPrediction] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handlePredict(event) {
    event.preventDefault();

    if (!branchId.trim() || !medicineId.trim()) {
      setError("Please enter both Branch ID and Medicine ID.");
      return;
    }

    setLoading(true);
    setError("");
    setPrediction(null);

    try {
      const response = await fetch(`${API_URL}/api/demand/predict`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          branch_id: branchId.trim().toUpperCase(),
          medicine_id: medicineId.trim().toUpperCase()
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || data.message || "Prediction request failed."
        );
      }

      setPrediction(data);
    } catch (err) {
      setError(
        err.message || "Could not connect to the prediction service."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="demand-page">
      <header className="demand-header">
        <div>
          <p className="demand-eyebrow">MEDICONNECT / ANALYTICS</p>
          <h1>Demand Prediction</h1>
          <p>
            Predict medicine demand using historical patterns and
            machine learning.
          </p>
        </div>
      </header>

      <section className="demand-status-card">
        <div className="demand-status-content">
          <span className="demand-status-label">
            MACHINE LEARNING MODEL
          </span>
          <h2>Two-Stage XGBoost Prediction</h2>
          <p>
            A classification model first estimates whether demand
            is expected. A regression model then estimates the
            required quantity.
          </p>
          <span className="demand-status-badge">
            V2 model integrated
          </span>
        </div>

        <div className="demand-status-icon">📊</div>
      </section>

      <div className="demand-notice">
        <strong>Demo dataset notice</strong>
        <p>
          This prediction uses the provided historical Mumbai dataset.
          It is a model demonstration and is not a live forecast from
          MediConnect&apos;s Bengaluru pharmacy inventory.
        </p>
      </div>

      <section className="demand-section">
        <div className="demand-section-heading">
          <h2>Generate a Prediction</h2>
          <p>
            Enter the branch and medicine IDs used in the ML dataset.
          </p>
        </div>

        <form
          className="demand-prediction-form"
          onSubmit={handlePredict}
        >
          <div className="demand-form-grid">
            <div className="demand-form-group">
              <label htmlFor="branch-id">Branch ID</label>
              <input
                id="branch-id"
                type="text"
                value={branchId}
                onChange={(event) => setBranchId(event.target.value)}
                placeholder="Example: BR001"
                autoComplete="off"
              />
              <small>Example branch IDs: BR001 to BR005</small>
            </div>

            <div className="demand-form-group">
              <label htmlFor="medicine-id">Medicine ID</label>
              <input
                id="medicine-id"
                type="text"
                value={medicineId}
                onChange={(event) => setMedicineId(event.target.value)}
                placeholder="Example: MED001"
                autoComplete="off"
              />
              <small>Enter a medicine ID from the ML dataset.</small>
            </div>
          </div>

          <button
            type="submit"
            className="demand-primary-button"
            disabled={loading}
          >
            {loading ? "Generating Prediction..." : "Generate Prediction"}
          </button>
        </form>

        {error && (
          <div className="demand-error" role="alert">
            {error}
          </div>
        )}

        {loading && (
          <p className="demand-loading" role="status">
            The machine learning model is processing your request...
          </p>
        )}

        {prediction && (
          <div className="demand-result-card">
            <div className="demand-result-heading">
              <div>
                <span className="demand-model-label">
                  PREDICTION RESULT
                </span>
                <h3>Demand Forecast</h3>
              </div>

              <span
                className={`demand-result-status ${
                  prediction.has_demand
                    ? "demand-result-positive"
                    : "demand-result-negative"
                }`}
              >
                {prediction.has_demand
                  ? "Demand Expected"
                  : "No Demand Expected"}
              </span>
            </div>

            <div className="demand-results-grid">
              <div className="demand-result-item">
                <span>Demand Probability</span>
                <strong>
                  {(Number(prediction.demand_probability) * 100).toFixed(2)}%
                </strong>
              </div>

              <div className="demand-result-item">
                <span>Predicted Quantity</span>
                <strong>
                  {prediction.predicted_quantity} units
                </strong>
              </div>

              <div className="demand-result-item">
                <span>Prediction Date</span>
                <strong>{prediction.prediction_date}</strong>
              </div>
            </div>

            <p className="demand-result-reference">
              Branch: <strong>{prediction.branch_id}</strong>
              {" "}· Medicine: <strong>{prediction.medicine_id}</strong>
            </p>
          </div>
        )}
      </section>

      <section className="demand-section">
        <div className="demand-section-heading">
          <h2>Model Performance</h2>
          <p>
            Evaluation results from the V2 model&apos;s test dataset.
          </p>
        </div>

        <div className="demand-model-grid">
          {modelMetrics.map((metric) => (
            <article className="demand-model-stat" key={metric.label}>
              <span>{metric.label}</span>
              <strong>{metric.value}</strong>
            </article>
          ))}
        </div>

        <p className="demand-footnote">
          Note: The within-1-unit accuracy is 81.48% across all test
          records. For records with actual positive demand, it is
          52.04%.
        </p>
      </section>

      <section className="demand-section">
        <div className="demand-section-heading">
          <h2>How the Model Works</h2>
          <p>
            The model learns from historical demand patterns to
            generate the next prediction.
          </p>
        </div>

        <div className="demand-input-grid">
          <article className="demand-input-card">
            <h3>Historical Demand</h3>
            <p>
              Uses previous medicine demand values for each branch.
            </p>
          </article>

          <article className="demand-input-card">
            <h3>Lag Features</h3>
            <p>
              Considers demand from the previous day, 7 days and
              14 days.
            </p>
          </article>

          <article className="demand-input-card">
            <h3>Time Features</h3>
            <p>
              Uses weekday, month, day of the month and weekend
              information.
            </p>
          </article>

          <article className="demand-input-card">
            <h3>Two-Stage XGBoost</h3>
            <p>
              Predicts the likelihood of demand and estimates the
              required quantity.
            </p>
          </article>
        </div>

        <Link href="/inventory" className="demand-inventory-link">
          View Current Inventory →
        </Link>
      </section>
    </main>
  );
}