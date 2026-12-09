
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const pool = require("./config/db");

const medicineRoutes = require("./routes/medicineRoutes");
const batchRoutes = require("./routes/batchRoutes");
const pharmacyRoutes = require("./routes/pharmacyRoutes");
const expiryRoutes = require("./routes/expiryRoutes");
const availabilityRoutes = require("./routes/availabilityRoutes");
const transferRoutes = require("./routes/transferRoutes");
const salesRoutes = require("./routes/salesRoutes");
const alertRoutes = require("./routes/alertRoutes");
const demandRoutes = require("./routes/demandRoutes");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({ message: "MediConnect Backend is running" });
});

app.get("/db-test", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW()");
    res.json({
      message: "Database connected successfully",
      time: result.rows[0].now
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.use("/api/medicines", medicineRoutes);
app.use("/api/batches", batchRoutes);
app.use("/api/pharmacies", pharmacyRoutes);
app.use("/api/expiry", expiryRoutes);
app.use("/api/availability", availabilityRoutes);
app.use("/api/transfers", transferRoutes);
app.use("/api/sales", salesRoutes);
app.use("/api/alerts", alertRoutes);
app.use("/api/demand", demandRoutes);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

