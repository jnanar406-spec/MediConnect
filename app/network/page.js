"use client";

import { useEffect, useMemo, useState } from "react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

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

export default function NetworkPage() {
  const [medicines, setMedicines] = useState([]);
  const [pharmacies, setPharmacies] = useState([]);
  const [batches, setBatches] = useState([]);
  const [transfers, setTransfers] = useState([]);
  const [availability, setAvailability] = useState([]);

  const [searchMedicine, setSearchMedicine] = useState("");
  const [searchCity, setSearchCity] = useState("");

  const [transferForm, setTransferForm] = useState({
    medicine_id: "",
    from_pharmacy_id: "",
    to_pharmacy_id: "",
    batch_id: "",
    quantity: "",
  });

  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [updatingTransfer, setUpdatingTransfer] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadPageData() {
    setLoading(true);
    setError("");

    try {
      const [
        medicineData,
        pharmacyData,
        batchData,
        transferData,
        availabilityData,
      ] = await Promise.all([
        apiRequest(`${API_URL}/api/medicines`),
        apiRequest(`${API_URL}/api/pharmacies`),
        apiRequest(`${API_URL}/api/batches`),
        apiRequest(`${API_URL}/api/transfers`),
        apiRequest(`${API_URL}/api/availability`),
      ]);

      setMedicines(medicineData);
      setPharmacies(pharmacyData);
      setBatches(batchData);
      setTransfers(transferData);
      setAvailability(availabilityData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPageData();
  }, []);

  const availableBatches = useMemo(() => {
    return batches.filter(
      (batch) =>
        String(batch.medicine_id) ===
          String(transferForm.medicine_id) &&
        String(batch.pharmacy_id) ===
          String(transferForm.from_pharmacy_id) &&
        Number(batch.quantity) > 0
    );
  }, [batches, transferForm.medicine_id, transferForm.from_pharmacy_id]);

  async function handleAvailabilitySearch(event) {
    event.preventDefault();
    setSearching(true);
    setError("");
    setSuccess("");

    try {
      const params = new URLSearchParams();

      if (searchMedicine.trim()) {
        params.set("medicine", searchMedicine.trim());
      }

      if (searchCity.trim()) {
        params.set("city", searchCity.trim());
      }

      const query = params.toString();
      const url = `${API_URL}/api/availability${query ? `?${query}` : ""}`;

      const data = await apiRequest(url);
      setAvailability(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setSearching(false);
    }
  }

  function handleTransferFieldChange(event) {
    const { name, value } = event.target;

    setTransferForm((previous) => ({
      ...previous,
      [name]: value,
      ...(name === "medicine_id" || name === "from_pharmacy_id"
        ? { batch_id: "" }
        : {}),
    }));
  }

  async function handleTransferSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");

    const {
      medicine_id,
      from_pharmacy_id,
      to_pharmacy_id,
      batch_id,
      quantity,
    } = transferForm;

    if (
      !medicine_id ||
      !from_pharmacy_id ||
      !to_pharmacy_id ||
      !batch_id ||
      !quantity
    ) {
      setError("Please complete all transfer details.");
      return;
    }

    if (from_pharmacy_id === to_pharmacy_id) {
      setError("Source and destination pharmacies must be different.");
      return;
    }

    const selectedBatch = batches.find(
      (batch) => String(batch.batch_id) === String(batch_id)
    );

    const requestedQuantity = Number(quantity);

    if (
      !Number.isInteger(requestedQuantity) ||
      requestedQuantity <= 0
    ) {
      setError("Enter a valid whole-number quantity.");
      return;
    }

    if (
      !selectedBatch ||
      requestedQuantity > Number(selectedBatch.quantity)
    ) {
      setError("Requested quantity exceeds the available batch stock.");
      return;
    }

    setSubmitting(true);

    try {
      await apiRequest(`${API_URL}/api/transfers`, {
        method: "POST",
        body: JSON.stringify({
          medicine_id: Number(medicine_id),
          from_pharmacy_id: Number(from_pharmacy_id),
          to_pharmacy_id: Number(to_pharmacy_id),
          batch_id: Number(batch_id),
          quantity: requestedQuantity,
        }),
      });

      setSuccess("Stock transfer request created successfully.");

      setTransferForm({
        medicine_id: "",
        from_pharmacy_id: "",
        to_pharmacy_id: "",
        batch_id: "",
        quantity: "",
      });

      await loadPageData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleTransferUpdate(transferId, status) {
    setError("");
    setSuccess("");
    setUpdatingTransfer(transferId);

    try {
      await apiRequest(`${API_URL}/api/transfers/${transferId}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });

      setSuccess(`Transfer ${status} successfully.`);
      await loadPageData();
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingTransfer(null);
    }
  }

  return (
    <main className="network-page">
      <header className="network-header">
        <div>
          <p className="network-eyebrow">MEDICONNECT / COLLABORATION</p>
          <h1>Pharmacy Network</h1>
          <p>
            Find medicine availability and coordinate stock transfers
            between pharmacies.
          </p>
        </div>

        <button
          type="button"
          className="network-refresh-button"
          onClick={loadPageData}
          disabled={loading}
        >
          {loading ? "Loading..." : "↻ Refresh"}
        </button>
      </header>

      {error && (
        <div className="network-message network-error">
          {error}
        </div>
      )}

      {success && (
        <div className="network-message network-success">
          {success}
        </div>
      )}

      <section className="network-section">
        <div className="network-section-heading">
          <h2>Find Medicine Availability</h2>
          <p>
            Search for medicines available at other pharmacies.
          </p>
        </div>

        <form
          className="network-search-form"
          onSubmit={handleAvailabilitySearch}
        >
          <div>
            <label htmlFor="search-medicine">Medicine name</label>
            <input
              id="search-medicine"
              type="text"
              placeholder="e.g. Paracetamol"
              value={searchMedicine}
              onChange={(event) =>
                setSearchMedicine(event.target.value)
              }
            />
          </div>

          <div>
            <label htmlFor="search-city">City</label>
            <input
              id="search-city"
              type="text"
              placeholder="e.g. Bengaluru"
              value={searchCity}
              onChange={(event) =>
                setSearchCity(event.target.value)
              }
            />
          </div>

          <button type="submit" disabled={searching}>
            {searching ? "Searching..." : "Search"}
          </button>
        </form>

        <div className="network-results">
          <h3>Availability Results</h3>

          {loading || searching ? (
            <p className="network-empty">Loading results...</p>
          ) : availability.length === 0 ? (
            <p className="network-empty">
              No matching medicine availability found.
            </p>
          ) : (
            <div className="network-table-wrapper">
              <table className="network-table">
                <thead>
                  <tr>
                    <th>Medicine</th>
                    <th>Pharmacy</th>
                    <th>City</th>
                    <th>Available Stock</th>
                    <th>Earliest Expiry</th>
                  </tr>
                </thead>
                <tbody>
                  {availability.map((item, index) => (
                    <tr
                      key={`${item.medicine_id}-${item.pharmacy_id}-${index}`}
                    >
                      <td>{item.medicine_name}</td>
                      <td>{item.pharmacy_name}</td>
                      <td>{item.city}</td>
                      <td>{item.available_quantity}</td>
                      <td>{item.earliest_expiry || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      <section className="network-section">
        <div className="network-section-heading">
          <h2>Request a Stock Transfer</h2>
          <p>
            Request medicine stock from one pharmacy to another.
          </p>
        </div>

        <form
          className="network-transfer-form"
          onSubmit={handleTransferSubmit}
        >
          <div>
            <label htmlFor="transfer-medicine">Medicine</label>
            <select
              id="transfer-medicine"
              name="medicine_id"
              value={transferForm.medicine_id}
              onChange={handleTransferFieldChange}
              required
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
          </div>

          <div>
            <label htmlFor="from-pharmacy">From pharmacy</label>
            <select
              id="from-pharmacy"
              name="from_pharmacy_id"
              value={transferForm.from_pharmacy_id}
              onChange={handleTransferFieldChange}
              required
            >
              <option value="">Select source pharmacy</option>
              {pharmacies.map((pharmacy) => (
                <option
                  key={pharmacy.pharmacy_id}
                  value={pharmacy.pharmacy_id}
                >
                  {pharmacy.pharmacy_name} — {pharmacy.city}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="to-pharmacy">To pharmacy</label>
            <select
              id="to-pharmacy"
              name="to_pharmacy_id"
              value={transferForm.to_pharmacy_id}
              onChange={handleTransferFieldChange}
              required
            >
              <option value="">Select destination pharmacy</option>
              {pharmacies
                .filter(
                  (pharmacy) =>
                    String(pharmacy.pharmacy_id) !==
                    String(transferForm.from_pharmacy_id)
                )
                .map((pharmacy) => (
                  <option
                    key={pharmacy.pharmacy_id}
                    value={pharmacy.pharmacy_id}
                  >
                    {pharmacy.pharmacy_name} — {pharmacy.city}
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label htmlFor="transfer-batch">Batch</label>
            <select
              id="transfer-batch"
              name="batch_id"
              value={transferForm.batch_id}
              onChange={handleTransferFieldChange}
              required
              disabled={availableBatches.length === 0}
            >
              <option value="">Select batch</option>
              {availableBatches.map((batch) => (
                <option
                  key={batch.batch_id}
                  value={batch.batch_id}
                >
                  {batch.batch_number} — {batch.quantity} units
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="transfer-quantity">Quantity</label>
            <input
              id="transfer-quantity"
              type="number"
              name="quantity"
              min="1"
              max={
                availableBatches.find(
                  (batch) =>
                    String(batch.batch_id) ===
                    String(transferForm.batch_id)
                )?.quantity || undefined
              }
              value={transferForm.quantity}
              onChange={handleTransferFieldChange}
              placeholder="Enter quantity"
              required
            />
          </div>

          <button type="submit" disabled={submitting}>
            {submitting ? "Submitting..." : "Request Transfer"}
          </button>
        </form>

        {transferForm.medicine_id &&
          transferForm.from_pharmacy_id &&
          availableBatches.length === 0 && (
            <p className="network-empty">
              No available batches for this medicine at the selected
              source pharmacy.
            </p>
          )}
      </section>

      <section className="network-section">
        <div className="network-section-heading">
          <h2>Stock Transfer Requests</h2>
          <p>
            Review and manage requests between pharmacies.
          </p>
        </div>

        {loading ? (
          <p className="network-empty">Loading transfer requests...</p>
        ) : transfers.length === 0 ? (
          <p className="network-empty">
            No stock transfer requests found.
          </p>
        ) : (
          <div className="network-table-wrapper">
            <table className="network-table">
              <thead>
                <tr>
                  <th>Medicine</th>
                  <th>From</th>
                  <th>To</th>
                  <th>Quantity</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {transfers.map((transfer) => (
                  <tr key={transfer.transfer_id}>
                    <td>{transfer.medicine_name}</td>
                    <td>{transfer.from_pharmacy}</td>
                    <td>{transfer.to_pharmacy}</td>
                    <td>{transfer.quantity}</td>
                    <td>
                      <span className="network-status">
                        {transfer.status}
                      </span>
                    </td>
                    <td>
                      {String(transfer.status).toLowerCase() ===
                      "pending" ? (
                        <div className="network-actions">
                          <button
                            type="button"
                            onClick={() =>
                              handleTransferUpdate(
                                transfer.transfer_id,
                                "approved"
                              )
                            }
                            disabled={
                              updatingTransfer === transfer.transfer_id
                            }
                          >
                            Approve
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              handleTransferUpdate(
                                transfer.transfer_id,
                                "rejected"
                              )
                            }
                            disabled={
                              updatingTransfer === transfer.transfer_id
                            }
                          >
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span>—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}