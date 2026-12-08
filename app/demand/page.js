
"use client";

import { useState } from "react";

export default function DemandPrediction() {
  const [period, setPeriod] = useState("7");

  const medicines = [
    {
      name: "Paracetamol",
      stock: 50,
      demand: 100,
    },
    {
      name: "Cetirizine",
      stock: 30,
      demand: 60,
    },
    {
      name: "Amoxicillin",
      stock: 40,
      demand: 35,
    },
    {
      name: "Vitamin C",
      stock: 25,
      demand: 80,
    },
  ];

  const getPrediction = (medicine) => {
    const predictedDemand = Math.round(
      medicine.demand * (Number(period) / 7)
    );

    const additional = Math.max(
      0,
      predictedDemand - medicine.stock
    );

    return { predictedDemand, additional };
  };

  return (
    <>
      <nav className="navbar">
        <h2>💊 MediConnect</h2>

        <div className="nav-links">
          <a href="/inventory">Inventory</a>
          <a href="/ocr">OCR Scanner</a>
          <a href="/network">Pharmacy Network</a>
        </div>
      </nav>

      <section className="dashboard">

        <div className="heading-row">
          <a href="/home" className="back-btn">
            ← Back to Home
          </a>

          <h1>Demand Prediction</h1>
        </div>

        <p>
          View predicted future medicine requirements
          and recommended additional stock.
        </p>

        <div className="scanner-box">
          <h3>Select Prediction Period</h3>

          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            style={{
              padding: "10px",
              marginTop: "12px",
              borderRadius: "6px",
              border: "1px solid #ccc",
            }}
          >
            <option value="7">Next 7 Days</option>
            <option value="15">Next 15 Days</option>
            <option value="30">Next 30 Days</option>
          </select>
        </div>

        <div className="scanner-box">
          <h3>Predicted Medicine Requirements</h3>

          <div style={{ overflowX: "auto" }}>
            <table className="inventory-table">
              <thead>
                <tr>
                  <th>Medicine Name</th>
                  <th>Current Stock</th>
                  <th>Predicted Demand</th>
                  <th>Recommended Additional Quantity</th>
                </tr>
              </thead>

              <tbody>
                {medicines.map((medicine, index) => {
                  const result = getPrediction(medicine);

                  return (
                    <tr key={index}>
                      <td>{medicine.name}</td>
                      <td>{medicine.stock}</td>
                      <td>{result.predictedDemand}</td>
                      <td>{result.additional}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <p style={{ marginTop: "20px", color: "#777" }}>
          Note: These are sample predictions for demonstration.
          Actual predictions will be provided by the machine
          learning model through the backend.
        </p>

      </section>
    </>
  );
}
