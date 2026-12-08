
export default function Dashboard() {
    return (
        <>
            <nav className="navbar">
                <h2>💊 MediConnect</h2>

                <div className="nav-links">
               <a href="/home">Home</a>
                     <a href="/settings" className="settings-btn">
                ⚙ Settings
            </a>
                    <a href="/inventory">Inventory</a>
                    <a href="/network">Pharmacy Network</a>
                </div>
            </nav>

            <section className="dashboard">
                <h1>Pharmacy Dashboard</h1>
                <p>Welcome to MediConnect. Manage your pharmacy activities here.</p>

                <div className="dashboard-cards">
                    <div className="dash-card">
                        <h3>Total Medicines</h3>
                        <h2>120</h2>
                    </div>

                    <div className="dash-card">
                        <h3>Low Stock Medicines</h3>
                        <h2>08</h2>
                    </div>

                    <div className="dash-card">
                        <h3>Near Expiry</h3>
                        <h2>12</h2>
                    </div>

                    <div className="dash-card">
                        <h3>Pending Requests</h3>
                        <h2>03</h2>
                    </div>
                </div>

                <h2 className="section-heading">Manage Your Pharmacy</h2>

                <div className="dashboard-links">
                    <div className="dash-option">
                        <h3>Medicine Inventory</h3>
                        <p>View and update available medicine stock.</p>
                        <a href="/inventory">View Inventory →</a>
                    </div>

                    <div className="dash-option">
                        <h3>OCR Scanner</h3>
                        <p>Upload medicine images and extract details.</p>
                        <a href="/ocr">Open Scanner →</a>
                    </div>

                    <div className="dash-option">
                        <h3>Pharmacy Network</h3>
                        <p>Find medicines available in other pharmacies.</p>
                        <a href="/network">View Pharmacies →</a>
                    </div>
                    <div className="dash-option">
    <h3>Stock Expiry Management</h3>
    <p>Track expired and near-expiry medicines and prioritise stock.</p>
    <a href="/expiry">Manage Expiry →</a>
</div>
                </div>
                <div className="dash-option">
  <h3>Demand Prediction</h3>
  <p>
    Predict future medicine requirements and
    plan additional stock.
  </p>
  <a href="/demand">View Predictions →</a>
</div>
            </section>

            <footer>
                <p>© 2026 MediConnect | Smart Pharmacy Network</p>
            </footer>
        </>
    );
}
