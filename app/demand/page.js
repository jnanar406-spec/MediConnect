"use client";

import Link from "next/link";

const forecastInputs = [
  {
    title: "Historical Sales",
    description: "Past medicine sales records.",
  },
  {
    title: "Current Stock",
    description: "Available quantity in each pharmacy.",
  },
  {
    title: "Season and Time",
    description: "Day, month and seasonal demand patterns.",
  },
  {
    title: "Supplier Lead Time",
    description: "Time required to replenish stock.",
  },
];

export default function DemandPage() {
  return (
    <main className="demand-page">
      <header className="demand-header">
        <div>
          <p className="demand-eyebrow">MEDICONNECT / ANALYTICS</p>
          <h1>Demand Prediction</h1>
          <p>
            Estimate future medicine requirements and make better
            inventory decisions.
          </p>
        </div>
      </header>

      <section className="demand-status-card">
        <div className="demand-status-content">
          <span className="demand-status-label">
            FORECASTING SERVICE
          </span>
          <h2>Prediction model is being prepared</h2>
          <p>
            The forecasting service will be connected after the
            machine learning model has been trained, evaluated and
            integrated with the backend.
          </p>
          <span className="demand-status-badge">
            Integration pending
          </span>
        </div>
        <div className="demand-status-icon">📊</div>
      </section>

      <section className="demand-section">
        <div className="demand-section-heading">
          <h2>How demand prediction works</h2>
          <p>
            The model will use pharmacy data to estimate future
            medicine requirements.
          </p>
        </div>

        <div className="demand-input-grid">
          {forecastInputs.map((item) => (
            <article className="demand-input-card" key={item.title}>
              <h3>{item.title}</h3>
              <p>{item.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="demand-section">
        <div className="demand-section-heading">
          <h2>Forecasting Model</h2>
          <p>
            The proposed machine learning approach for demand
            forecasting.
          </p>
        </div>

        <div className="demand-model-card">
          <div>
            <span className="demand-model-label">PROPOSED ALGORITHM</span>
            <h3>XGBoost Regressor</h3>
            <p>
              A regression model planned to learn from historical
              sales and related factors to predict future medicine
              demand.
            </p>
          </div>

          <div className="demand-model-details">
            <div>
              <span>Model training</span>
              <strong>Pending</strong>
            </div>
            <div>
              <span>Model evaluation</span>
              <strong>Pending</strong>
            </div>
            <div>
              <span>Backend integration</span>
              <strong>Pending</strong>
            </div>
          </div>
        </div>
      </section>

      <section className="demand-section">
        <div className="demand-section-heading">
          <h2>Prediction Results</h2>
          <p>
            Actual forecast results will appear here once the
            prediction service is connected.
          </p>
        </div>

        <div className="demand-empty-state">
          <span className="demand-empty-icon">📈</span>
          <h3>No predictions available yet</h3>
          <p>
            Predictions, recommended stock quantities and model
            evaluation metrics will be displayed here after
            integration.
          </p>
          <Link href="/inventory" className="demand-inventory-link">
            View Current Inventory →
          </Link>
        </div>
      </section>
    </main>
  );
}