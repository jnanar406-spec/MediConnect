
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

async function fetchData(url) {
  const response = await fetch(url);
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || data.error || "Failed to load data");
  }

  return data;
}

function getExpiryStatus(expiryDate) {
  if (!expiryDate) return "Unknown";

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const expiry = new Date(`${expiryDate}T00:00:00`);
  const daysLeft = Math.ceil(
    (expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
  );

  if (daysLeft < 0) return "Expired";
  if (daysLeft <= 30) return "Expiring Soon";
  return "Safe";
}

const modules = [
  {
    title: "Inventory Management",
    description: "Manage medicines, batches and stock levels.",
    href: "/inventory",
    icon: "📦",
  },
  {
    title: "Expiry Management",
    description: "Track expired and soon-to-expire medicines.",
    href: "/expiry",
    icon: "📅",
  },
  {
    title: "Pharmacy Collaboration",
    description: "Find medicines and coordinate stock transfers.",
    href: "/network",
    icon: "🏥",
  },
  {
    title: "Demand Prediction",
    description: "View medicine demand predictions.",
    href: "/demand",
    icon: "📊",
  },
  {
    title: "Medicine Scanner",
    description: "Upload medicine images for data extraction.",
    href: "/ocr",
    icon: "📷",
  },
];

export default function HomePage() {
  const [medicines, setMedicines] = useState([]);
  const [batches, setBatches] = useState([]);
  const [lowStockAlerts, setLowStockAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadDashboard() {
    setLoading(true);
    setError("");

    try {
      const [medicineData, batchData, alertData] = await Promise.all([
        fetchData(`${API_URL}/api/medicines`),
        fetchData(`${API_URL}/api/batches`),
        fetchData(`${API_URL}/api/alerts/low-stock?threshold=25`),
      ]);

      setMedicines(medicineData);
      setBatches(batchData);
      setLowStockAlerts(alertData.alerts || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  const totalStock = batches.reduce(
    (total, batch) => total + Number(batch.quantity || 0),
    0
  );

  const expiryAlerts = batches
    .filter(
      (batch) =>
        Number(batch.quantity) > 0 &&
        ["Expired", "Expiring Soon"].includes(
          getExpiryStatus(batch.expiry_date)
        )
    )
    .sort(
      (a, b) =>
        new Date(a.expiry_date) - new Date(b.expiry_date)
    );

  return (
    <main className="home-dashboard">
      <header className="home-header">
        <div>
          <p className="home-eyebrow">MEDICONNECT DASHBOARD</p>
          <h1>Welcome to MediConnect</h1>
          <p className="home-subtitle">
            Your pharmacy inventory and collaboration overview.
          </p>
        </div>

        <button
          type="button"
          className="home-refresh-button"
          onClick={loadDashboard}
          disabled={loading}
        >
          {loading ? "Refreshing..." : "↻ Refresh"}
        </button>
      </header>

      {error && (
        <div className="home-error">
          <p>{error}</p>
          <small>
            Check whether the backend server is running on port 5000.
          </small>
        </div>
      )}

      <section className="home-stats">
        <div className="home-stat-card">
          <span>Total Medicines</span>
          <strong>{loading ? "—" : medicines.length}</strong>
          <small>Registered medicines</small>
        </div>

        <div className="home-stat-card">
          <span>Total Batches</span>
          <strong>{loading ? "—" : batches.length}</strong>
          <small>Recorded inventory batches</small>
        </div>

        <div className="home-stat-card">
          <span>Available Stock</span>
          <strong>{loading ? "—" : totalStock}</strong>
          <small>Total units across batches</small>
        </div>

        <div className="home-stat-card">
          <span>Low Stock Alerts</span>
          <strong>{loading ? "—" : lowStockAlerts.length}</strong>
          <small>Medicines needing attention</small>
        </div>
      </section>

      <section className="home-modules-section">
        <div className="home-section-heading">
          <div>
            <h2>Quick Access</h2>
            <p>Choose a module to manage your pharmacy operations.</p>
          </div>
        </div>

        <div className="home-module-grid">
          {modules.map((module) => (
            <Link
              href={module.href}
              className="home-module-card"
              key={module.href}
            >
              <span className="home-module-icon">{module.icon}</span>
              <h3>{module.title}</h3>
              <p>{module.description}</p>
              <span className="home-module-link">Open module →</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="home-alerts-grid">
        <div className="home-alert-card">
          <div className="home-section-heading">
            <div>
              <h2>Low Stock Alerts</h2>
              <p>Stock levels that need attention.</p>
            </div>
            <Link href="/inventory">View Inventory →</Link>
          </div>

          {loading ? (
            <p className="home-empty">Loading alerts...</p>
          ) : lowStockAlerts.length === 0 ? (
            <p className="home-empty">
              No low-stock alerts at the moment.
            </p>
          ) : (
            <div className="home-alert-list">
              {lowStockAlerts.slice(0, 5).map((alert, index) => (
                <div
                  className="home-alert-item"
                  key={`${alert.medicine_id}-${alert.pharmacy_id}-${index}`}
                >
                  <div>
                    <strong>{alert.medicine_name}</strong>
                    <span>
                      {alert.pharmacy_name} · {alert.city}
                    </span>
                  </div>
                  <span className="home-alert-quantity">
                    {alert.available_quantity} units
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="home-alert-card">
          <div className="home-section-heading">
            <div>
              <h2>Expiry Alerts</h2>
              <p>Expired or soon-to-expire batches.</p>
            </div>
            <Link href="/expiry">View Expiry →</Link>
          </div>

          {loading ? (
            <p className="home-empty">Loading expiry information...</p>
          ) : expiryAlerts.length === 0 ? (
            <p className="home-empty">
              No expiry alerts at the moment.
            </p>
          ) : (
            <div className="home-alert-list">
              {expiryAlerts.slice(0, 5).map((batch) => (
                <div
                  className="home-alert-item"
                  key={batch.batch_id}
                >
                  <div>
                    <strong>{batch.medicine_name}</strong>
                    <span>
                      Batch {batch.batch_number} · {batch.pharmacy_name}
                    </span>
                  </div>
                  <span className="home-expiry-label">
                    {getExpiryStatus(batch.expiry_date)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <footer className="home-footer">
        <Link href="/settings">Settings</Link>
        <span>·</span>
        <Link href="/about">About MediConnect</Link>
      </footer>
    </main>
  );
}
