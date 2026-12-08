"use client";

import { useEffect, useMemo, useState } from "react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const emptyBatch = {
  medicine_id: "",
  pharmacy_id: "",
  batch_number: "",
  manufacturing_date: "",
  expiry_date: "",
  quantity: "",
};

const emptyMedicine = {
  medicine_name: "",
  manufacturer: "",
  category: "",
  strength: "",
};

async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || data.error || "Something went wrong");
  }

  return data;
}

function getExpiryStatus(expiryDate) {
  if (!expiryDate) return "Unknown";

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const expiry = new Date(`${expiryDate}T00:00:00`);
  const difference = Math.ceil(
    (expiry - today) / (1000 * 60 * 60 * 24)
  );

  if (difference < 0) return "Expired";
  if (difference <= 30) return "Expiring Soon";
  return "Safe";
}

export default function InventoryPage() {
  const [batches, setBatches] = useState([]);
  const [medicines, setMedicines] = useState([]);
  const [pharmacies, setPharmacies] = useState([]);

  const [search, setSearch] = useState("");
  const [pharmacyFilter, setPharmacyFilter] = useState("all");

  const [batchForm, setBatchForm] = useState(emptyBatch);
  const [medicineForm, setMedicineForm] = useState(emptyMedicine);

  const [showBatchForm, setShowBatchForm] = useState(false);
  const [showMedicineForm, setShowMedicineForm] = useState(false);

  const [editingBatchId, setEditingBatchId] = useState(null);
  const [editQuantity, setEditQuantity] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadInventory() {
    setLoading(true);
    setError("");

    try {
      const [batchData, medicineData, pharmacyData] = await Promise.all([
        apiRequest(`${API_URL}/api/batches`),
        apiRequest(`${API_URL}/api/medicines`),
        apiRequest(`${API_URL}/api/pharmacies`),
      ]);

      setBatches(batchData);
      setMedicines(medicineData);
      setPharmacies(pharmacyData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadInventory();
  }, []);

  const filteredBatches = useMemo(() => {
    return batches.filter((batch) => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        (batch.medicine_name || "").toLowerCase().includes(searchText) ||
        (batch.batch_number || "").toLowerCase().includes(searchText);

      const matchesPharmacy =
        pharmacyFilter === "all" ||
        String(batch.pharmacy_id) === pharmacyFilter;

      return matchesSearch && matchesPharmacy;
    });
  }, [batches, search, pharmacyFilter]);

  const totalUnits = batches.reduce(
    (total, batch) => total + Number(batch.quantity || 0),
    0
  );

  const expiredCount = batches.filter(
    (batch) => getExpiryStatus(batch.expiry_date) === "Expired"
  ).length;

  const expiringCount = batches.filter(
    (batch) => getExpiryStatus(batch.expiry_date) === "Expiring Soon"
  ).length;

  async function handleAddMedicine(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    try {
      await apiRequest(`${API_URL}/api/medicines`, {
        method: "POST",
        body: JSON.stringify(medicineForm),
      });

      setMedicineForm(emptyMedicine);
      setShowMedicineForm(false);
      setMessage("Medicine added successfully.");
      await loadInventory();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleAddBatch(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    const quantity = Number(batchForm.quantity);

    if (!Number.isInteger(quantity) || quantity < 0) {
      setError("Quantity must be a non-negative whole number.");
      setSaving(false);
      return;
    }

    try {
      await apiRequest(`${API_URL}/api/batches`, {
        method: "POST",
        body: JSON.stringify({
          ...batchForm,
          medicine_id: Number(batchForm.medicine_id),
          pharmacy_id: Number(batchForm.pharmacy_id),
          quantity,
          manufacturing_date: batchForm.manufacturing_date || null,
        }),
      });

      setBatchForm(emptyBatch);
      setShowBatchForm(false);
      setMessage("Batch added successfully.");
      await loadInventory();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleUpdateStock(batchId) {
    const quantity = Number(editQuantity);

    if (!Number.isInteger(quantity) || quantity < 0) {
      setError("Enter a valid non-negative whole number.");
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");

    try {
      await apiRequest(`${API_URL}/api/batches/${batchId}/stock`, {
        method: "PUT",
        body: JSON.stringify({ quantity }),
      });

      setEditingBatchId(null);
      setEditQuantity("");
      setMessage("Stock updated successfully.");
      await loadInventory();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="inventory-page">
      <div className="inventory-heading">
        <div>
          <p className="inventory-eyebrow">MEDICONNECT / MANAGEMENT</p>
          <h1>Inventory Management</h1>
          <p className="inventory-subtitle">
            Manage medicines, batches and pharmacy stock in one place.
          </p>
        </div>

        <button
          className="inventory-primary-button"
          onClick={() => {
            setShowBatchForm(!showBatchForm);
            setShowMedicineForm(false);
          }}
        >
          + Add Batch
        </button>
      </div>

      {error && <div className="inventory-alert inventory-error">{error}</div>}
      {message && (
        <div className="inventory-alert inventory-success">{message}</div>
      )}

      <section className="inventory-stats">
        <div className="inventory-stat-card">
          <span>Total Batches</span>
          <strong>{batches.length}</strong>
        </div>
        <div className="inventory-stat-card">
          <span>Total Stock Units</span>
          <strong>{totalUnits}</strong>
        </div>
        <div className="inventory-stat-card">
          <span>Expiring Soon</span>
          <strong>{expiringCount}</strong>
        </div>
        <div className="inventory-stat-card">
          <span>Expired Batches</span>
          <strong>{expiredCount}</strong>
        </div>
      </section>

      {showBatchForm && (
        <section className="inventory-form-card">
          <div className="inventory-form-heading">
            <h2>Add New Batch</h2>
            <button
              className="inventory-text-button"
              onClick={() => setShowBatchForm(false)}
            >
              Cancel
            </button>
          </div>

          <form onSubmit={handleAddBatch} className="inventory-form-grid">
            <label>
              Medicine
              <select
                required
                value={batchForm.medicine_id}
                onChange={(event) =>
                  setBatchForm({
                    ...batchForm,
                    medicine_id: event.target.value,
                  })
                }
              >
                <option value="">Select medicine</option>
                {medicines.map((medicine) => (
                  <option
                    key={medicine.medicine_id}
                    value={medicine.medicine_id}
                  >
                    {medicine.medicine_name}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Pharmacy
              <select
                required
                value={batchForm.pharmacy_id}
                onChange={(event) =>
                  setBatchForm({
                    ...batchForm,
                    pharmacy_id: event.target.value,
                  })
                }
              >
                <option value="">Select pharmacy</option>
                {pharmacies.map((pharmacy) => (
                  <option
                    key={pharmacy.pharmacy_id}
                    value={pharmacy.pharmacy_id}
                  >
                    {pharmacy.pharmacy_name}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Batch Number
              <input
                required
                value={batchForm.batch_number}
                onChange={(event) =>
                  setBatchForm({
                    ...batchForm,
                    batch_number: event.target.value,
                  })
                }
                placeholder="e.g. PCM002"
              />
            </label>

            <label>
              Quantity
              <input
                required
                type="number"
                min="0"
                step="1"
                value={batchForm.quantity}
                onChange={(event) =>
                  setBatchForm({
                    ...batchForm,
                    quantity: event.target.value,
                  })
                }
                placeholder="Enter quantity"
              />
            </label>

            <label>
              Manufacturing Date
              <input
                type="date"
                value={batchForm.manufacturing_date}
                onChange={(event) =>
                  setBatchForm({
                    ...batchForm,
                    manufacturing_date: event.target.value,
                  })
                }
              />
            </label>

            <label>
              Expiry Date
              <input
                required
                type="date"
                value={batchForm.expiry_date}
                onChange={(event) =>
                  setBatchForm({
                    ...batchForm,
                    expiry_date: event.target.value,
                  })
                }
              />
            </label>

            <div className="inventory-form-actions">
              <button
                type="submit"
                className="inventory-primary-button"
                disabled={saving}
              >
                {saving ? "Saving..." : "Save Batch"}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="inventory-add-medicine">
        <button
          className="inventory-secondary-button"
          onClick={() => {
            setShowMedicineForm(!showMedicineForm);
            setShowBatchForm(false);
          }}
        >
          {showMedicineForm ? "Close Medicine Form" : "+ Add New Medicine"}
        </button>

        {showMedicineForm && (
          <div className="inventory-form-card">
            <h2>Add Medicine</h2>
            <form
              onSubmit={handleAddMedicine}
              className="inventory-form-grid"
            >
              <label>
                Medicine Name
                <input
                  required
                  value={medicineForm.medicine_name}
                  onChange={(event) =>
                    setMedicineForm({
                      ...medicineForm,
                      medicine_name: event.target.value,
                    })
                  }
                  placeholder="Medicine name"
                />
              </label>

              <label>
                Manufacturer
                <input
                  value={medicineForm.manufacturer}
                  onChange={(event) =>
                    setMedicineForm({
                      ...medicineForm,
                      manufacturer: event.target.value,
                    })
                  }
                  placeholder="Manufacturer"
                />
              </label>

              <label>
                Category
                <input
                  value={medicineForm.category}
                  onChange={(event) =>
                    setMedicineForm({
                      ...medicineForm,
                      category: event.target.value,
                    })
                  }
                  placeholder="e.g. Pain relief"
                />
              </label>

              <label>
                Strength
                <input
                  value={medicineForm.strength}
                  onChange={(event) =>
                    setMedicineForm({
                      ...medicineForm,
                      strength: event.target.value,
                    })
                  }
                  placeholder="e.g. 500 mg"
                />
              </label>

              <div className="inventory-form-actions">
                <button
                  type="submit"
                  className="inventory-primary-button"
                  disabled={saving}
                >
                  {saving ? "Saving..." : "Save Medicine"}
                </button>
              </div>
            </form>
          </div>
        )}
      </section>

      <section className="inventory-table-card">
        <div className="inventory-table-heading">
          <div>
            <h2>Medicine Stock</h2>
            <p>View and update stock across pharmacies.</p>
          </div>

          <button
            className="inventory-refresh-button"
            onClick={loadInventory}
            disabled={loading}
          >
            Refresh
          </button>
        </div>

        <div className="inventory-filters">
          <input
            type="search"
            placeholder="Search medicine or batch..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            value={pharmacyFilter}
            onChange={(event) => setPharmacyFilter(event.target.value)}
          >
            <option value="all">All Pharmacies</option>
            {pharmacies.map((pharmacy) => (
              <option
                key={pharmacy.pharmacy_id}
                value={pharmacy.pharmacy_id}
              >
                {pharmacy.pharmacy_name}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <p className="inventory-empty">Loading inventory...</p>
        ) : filteredBatches.length === 0 ? (
          <p className="inventory-empty">No matching batches found.</p>
        ) : (
          <div className="inventory-table-wrapper">
            <table className="inventory-table">
              <thead>
                <tr>
                  <th>Medicine</th>
                  <th>Batch Number</th>
                  <th>Pharmacy</th>
                  <th>Quantity</th>
                  <th>Expiry Date</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredBatches.map((batch) => {
                  const status = getExpiryStatus(batch.expiry_date);

                  return (
                    <tr key={batch.batch_id}>
                      <td className="inventory-medicine-name">
                        {batch.medicine_name}
                      </td>
                      <td>{batch.batch_number}</td>
                      <td>{batch.pharmacy_name}</td>
                      <td>
                        {editingBatchId === batch.batch_id ? (
                          <input
                            className="inventory-quantity-input"
                            type="number"
                            min="0"
                            step="1"
                            value={editQuantity}
                            onChange={(event) =>
                              setEditQuantity(event.target.value)
                            }
                          />
                        ) : (
                          batch.quantity
                        )}
                      </td>
                      <td>{batch.expiry_date || "—"}</td>
                      <td>
                        <span
                          className={`inventory-status inventory-status-${status
                            .toLowerCase()
                            .replaceAll(" ", "-")}`}
                        >
                          {status}
                        </span>
                      </td>
                      <td>
                        {editingBatchId === batch.batch_id ? (
                          <div className="inventory-row-actions">
                            <button
                              className="inventory-save-button"
                              disabled={saving}
                              onClick={() =>
                                handleUpdateStock(batch.batch_id)
                              }
                            >
                              Save
                            </button>
                            <button
                              className="inventory-cancel-button"
                              onClick={() => {
                                setEditingBatchId(null);
                                setEditQuantity("");
                              }}
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            className="inventory-edit-button"
                            onClick={() => {
                              setEditingBatchId(batch.batch_id);
                              setEditQuantity(String(batch.quantity));
                              setError("");
                              setMessage("");
                            }}
                          >
                            Update Stock
                          </button>
                        )}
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