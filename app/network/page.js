
export default function PharmacyNetwork() {
    return (
        <>
            <nav className="navbar">
                <a href="/home" className="back-btn">← Back to Home</a>
                <h2>💊 MediConnect</h2>

                <div className="nav-links">
                    
                 
                    
                    
                    <a href="/inventory">Inventory</a>
                    <a href="/network">Pharmacy Network</a>
                </div>
            </nav>

            <section className="dashboard">
                <h1>Pharmacy Network</h1>
                <p>Find medicines available in other connected pharmacies.</p>

                <div className="scanner-box">
                    <h3>Search for Medicines</h3>

                    <input
                        type="text"
                        placeholder="Enter medicine name"
                    />

                    <br /><br />

                    <button className="main-btn">
                        Search Medicine
                    </button>
                </div>

                <h2 className="section-heading">Connected Pharmacies</h2>

                <div className="dashboard-links">
                    <div className="dash-option">
                        <h3>City Medical Store</h3>
                        <p>Location: Mangalore</p>
                        <p>Available Medicines: 45</p>
                    </div>

                    <div className="dash-option">
                        <h3>Health Plus Pharmacy</h3>
                        <p>Location: Mangalore</p>
                        <p>Available Medicines: 32</p>
                    </div>

                    <div className="dash-option">
                        <h3>Care Medicals</h3>
                        <p>Location: Mangalore</p>
                        <p>Available Medicines: 28</p>
                    </div>
                </div>
            </section>

            <footer>
                <p>© 2026 MediConnect | Smart Pharmacy Network</p>
            </footer>
        </>
    );
}
