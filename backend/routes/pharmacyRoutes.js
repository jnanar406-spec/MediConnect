
const express = require("express");
const router = express.Router();
const pool = require("../config/db");

router.post("/", async (req, res) => {
  try {
    const { pharmacy_name, address, city, latitude, longitude } = req.body;

    if (!pharmacy_name) {
      return res.status(400).json({ message: "Pharmacy name is required" });
    }

    const result = await pool.query(
      `INSERT INTO pharmacies
       (pharmacy_name, address, city, latitude, longitude)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [pharmacy_name, address || null, city || null, latitude || null, longitude || null]
    );

    res.status(201).json({
      message: "Pharmacy added successfully",
      pharmacy: result.rows[0]
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM pharmacies ORDER BY pharmacy_id"
    );

    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
