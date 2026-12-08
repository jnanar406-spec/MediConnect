"use client";

import { useEffect, useMemo, useState } from "react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

async function fetchBatches() {
  const response = await fetch(`${API_URL}/api/batches`);
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || data.error || "Unable to load batches");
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

function getDaysLeft(expiryDate) {
  if (!expiryDate) return null;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const expiry = new Date(`${expiryDate}T00:00:00`);

  return Math.ceil(
    (expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
  );
}

export default function ExpiryPage() {
  const [batches, setBatches] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadBatches() {
    setLoading(true);
    setError("");

    try {
      const data = await fetchBatches();
      setBatches(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadBatches();
  }, []);

  const expiredCount = batches.filter(
    (batch) => getExpiryStatus(batch.expiry_date) === "Expired"
  ).length;

  const expiringCount = batches.filter(
    (batch) => getExpiryStatus(batch.expiry_date) === "Expiring Soon"
  ).length;

  const safeCount = batches.filter(
    (batch) => getExpiryStatus(batch.expiry_date) === "Safe"
  ).length;

  const filteredBatches = useMemo(() => {
    return batches
      .filter((batch) => {
        const searchText = search.toLowerCase();

        const matchesSearch =
          (batch.medicine_name || "").toLowerCase().includes(searchText) ||
          (batch.batch_number || "").toLowerCase().includes(searchText) ||
          (batch.pharmacy_name || "").toLowerCase().includes(searchText);

        const status = getExpiryStatus(batch.expiry_date);

        const matchesStatus =
          statusFilter === "all" ||
          status.toLowerCase().replaceAll(" ", "-") === statusFilter;

        return matchesSearch && matchesStatus;
      })
      .sort((a, b) => {
        if (!a.expiry_date) return 1;
        if (!b.expiry_date) return -1;
        return a.expiry_date.localeCompare(b.expiry_date);
      });
  }, [batches, search, statusFilter]);

  return (
    <main className="expiry-page">
      <div className="expiry-heading">
        <div>
          <p className="expiry-eyebrow">MEDICONNECT / INVENTORY</p>
          <h1>Expiry Management</h1>
          <p className="expiry-subtitle">
            Monitor medicine batches and identify products approaching expiry.
          </p>
        </div>

        <button
          className="expiry-refresh-button"
          onClick={loadBatches}
          disabled={loading}
        >
          Refresh
        </button>
      </div>

      {error && <div className="expiry-error">{error}</div>}

      <section className="expiry-stats">
        <div className="expiry-stat-card">
          <span>Total Batches</span>
          <strong>{batches.length}</strong>
        </div>

        <div className="expiry-stat-card">
          <span>Expired</span>
          <strong>{expiredCount}</strong>
        </div>

        <div className="expiry-stat-card">
          <span>Expiring Soon</span>
          <strong>{expiringCount}</strong>
        </div>

        <div className="expiry-stat-card">
          <span>Safe</span>
          <strong>{safeCount}</strong>
        </div>
      </section>

      <section className="expiry-table-card">
        <div className="expiry-table-heading">
          <div>
            <h2>Batch Expiry Details</h2>
            <p>
              Batches are arranged by earliest expiry date first, supporting
              First Expiry, First Out (FEFO).
            </p>
          </div>
        </div>

        <div className="expiry-filters">
          <input
            type="search"
            placeholder="Search medicine, batch or pharmacy..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="all">All Statuses</option>
            <option value="expired">Expired</option>
            <option value="expiring-soon">Expiring Soon</option>
            <option value="safe">Safe</option>
          </select>
        </div>

        {loading ? (
          <p className="expiry-empty">Loading expiry details...</p>
        ) : filteredBatches.length === 0 ? (
          <p className="expiry-empty">No matching batches found.</p>
        ) : (
          <div className="expiry-table-wrapper">
            <table className="expiry-table">
              <thead>
                <tr>
                  <th>Medicine</th>
                  <th>Batch Number</th>
                  <th>Pharmacy</th>
                  <th>Quantity</th>
                  <th>Expiry Date</th>
                  <th>Days Left</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {filteredBatches.map((batch) => {
                  const status = getExpiryStatus(batch.expiry_date);
                  const daysLeft = getDaysLeft(batch.expiry_date);

                  return (
                    <tr key={batch.batch_id}>
                      <td className="expiry-medicine-name">
                        {batch.medicine_name}
                      </td>
                      <td>{batch.batch_number}</td>
                      <td>{batch.pharmacy_name}</td>
                      <td>{batch.quantity}</td>
                      <td>{batch.expiry_date || "—"}</td>
                      <td>
                        {daysLeft === null
                          ? "—"
                          : daysLeft < 0
                            ? `${Math.abs(daysLeft)} days ago`
                            : `${daysLeft} days`}
                      </td>
                      <td>
                        <span
                          className={`expiry-status expiry-status-${status
                            .toLowerCase()
                            .replaceAll(" ", "-")}`}
                        >
                          {status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}