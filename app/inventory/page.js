
export default function Inventory() {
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
                <h1>Medicine Inventory</h1>
                <p>View and manage the medicines available in your pharmacy.</p>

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
                        <tr>
                            <td>Paracetamol</td>
                            <td>PCM101</td>
                            <td>50</td>
                            <td>15-08-2027</td>
                            <td>Available</td>
                        </tr>

                        <tr>
                            <td>Amoxicillin</td>
                            <td>AMX202</td>
                            <td>8</td>
                            <td>10-03-2027</td>
                            <td>Low Stock</td>
                        </tr>

                        <tr>
                            <td>Cetirizine</td>
                            <td>CET303</td>
                            <td>30</td>
                            <td>20-12-2026</td>
                            <td>Available</td>
                        </tr>

                        <tr>
                            <td>Azithromycin</td>
                            <td>AZI404</td>
                            <td>5</td>
                            <td>05-02-2027</td>
                            <td>Low Stock</td>
                        </tr>
                    </tbody>
                </table>
            </section>

            <footer>
                <p>© 2026 MediConnect | Smart Pharmacy Network</p>
            </footer>
        </>
    );
}
