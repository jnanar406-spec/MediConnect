
"use client";

import { useEffect, useState } from "react";

export default function Expiry() {
    const [medicines, setMedicines] = useState([]);

    useEffect(() => {
        const saved = JSON.parse(
            localStorage.getItem("medicines") || "[]"
        );
        setMedicines(saved);
    }, []);

    function getStatus(date) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const expiry = new Date(date);
        const days = Math.ceil(
            (expiry - today) / (1000 * 60 * 60 * 24)
        );

        if (days < 0)
            return { text: "Expired", color: "#dc2626" };

        if (days <= 90)
            return { text: "Near Expiry", color: "#ea580c" };

        return { text: "Safe", color: "#16845b" };
    }

    const sortedMedicines = [...medicines].sort(
        (a, b) => new Date(a.expiry) - new Date(b.expiry)
    );

    return (
        <div className="dashboard">

            <div className="navbar">
                <h2>💊 MediConnect</h2>
            </div>

            <div className="heading-row">
                <a href="/home" className="back-btn">
                    ← Back to Home
                </a>
                <h1>Stock Expiry Management</h1>
            </div>

            <p>
                Monitor medicine expiry dates and prioritise
                medicines that expire first.
            </p>

            <div className="dashboard-cards">
                <div className="dash-card">
                    <h3>Total Medicines</h3>
                    <h2>{medicines.length}</h2>
                </div>

                <div className="dash-card">
                    <h3>Expired</h3>
                    <h2 style={{ color: "#dc2626" }}>
                        {medicines.filter(m => getStatus(m.expiry).text === "Expired").length}
                    </h2>
                </div>

                <div className="dash-card">
                    <h3>Near Expiry</h3>
                    <h2 style={{ color: "#ea580c" }}>
                        {medicines.filter(m => getStatus(m.expiry).text === "Near Expiry").length}
                    </h2>
                </div>

                <div className="dash-card">
                    <h3>Safe</h3>
                    <h2>
                        {medicines.filter(m => getStatus(m.expiry).text === "Safe").length}
                    </h2>
                </div>
            </div>

            <h2 className="section-heading">
                Medicine Expiry Details
            </h2>

            <p>
                Medicines are arranged by earliest expiry date
                (First Expiry, First Out).
            </p>

            <table className="inventory-table">
                <thead>
                    <tr>
                        <th>Medicine Name</th>
                        <th>Batch Number</th>
                        <th>Quantity</th>
                        <th>Expiry Date</th>
                        <th>Status</th>
                    </tr>
                </thead>

                <tbody>
                    {sortedMedicines.map((medicine, index) => (
                        <tr key={index}>
                            <td>{medicine.name}</td>
                            <td>{medicine.batch}</td>
                            <td>{medicine.quantity}</td>
                            <td>{medicine.expiry}</td>
                            <td>
                                <strong style={{
                                    color: getStatus(medicine.expiry).color
                                }}>
                                    {getStatus(medicine.expiry).text}
                                </strong>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>

            {medicines.length === 0 && (
                <p style={{ marginTop: "20px" }}>
                    No medicines added yet. Scan medicines using
                    the OCR Scanner to see them here.
                </p>
            )}

        </div>
    );
}
