
"use client";

import { useState } from "react";

export default function OCR() {
    const [file, setFile] = useState(null);

    return (
        <>
            <nav className="navbar">
                <a href="/home" className="back-btn">
                    ← Back to Home
                </a>

                <h2>💊 MediConnect</h2>

                <div className="nav-links">
                    <a href="/inventory">Inventory</a>
                    <a href="/ocr">OCR Scanner</a>
                    <a href="/network">Pharmacy Network</a>
                </div>
            </nav>

            <section className="dashboard">
                <h1>OCR Medicine Scanner</h1>

                <p>
                    Upload a medicine image to extract its details.
                </p>

                <div className="scanner-box">
                    <h3>Upload Medicine Image</h3>

                    <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => setFile(e.target.files[0])}
                    />

                    {file && (
                        <p>Selected file: {file.name}</p>
                    )}

                    <br /><br />

                    <button
                        className="main-btn"
                        onClick={() =>
                            alert("OCR scanning will be connected to the backend.")
                        }
                    >
                        Scan Medicine
                    </button>
                </div>

                <div className="scanner-box">
                    <h3>Extracted Medicine Details</h3>

                    <p>Medicine Name: Waiting for OCR scan</p>
                    <p>Batch Number: Waiting for OCR scan</p>
                    <p>Expiry Date: Waiting for OCR scan</p>
                </div>
            </section>
        </>
    );
}
