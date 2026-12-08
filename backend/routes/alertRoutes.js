
const express = require("express");
const router = express.Router();
const pool = require("../config/db");

router.get("/low-stock", async (req, res) => {
  try {
    const threshold = Number(req.query.threshold || 10);

    if (!Number.isInteger(threshold) || threshold < 0) {
      return res.status(400).json({
        message: "Threshold must be a non-negative integer"
      });
    }

    const result = await pool.query(
      `SELECT
        m.medicine_id,
        m.medicine_name,
        p.pharmacy_id,
        p.pharmacy_name,
        p.city,
        SUM(b.quantity) AS available_quantity
       FROM batches b
       JOIN medicines m ON b.medicine_id = m.medicine_id
       JOIN pharmacies p ON b.pharmacy_id = p.pharmacy_id
       WHERE b.quantity > 0
       AND b.expiry_date >= CURRENT_DATE
       GROUP BY
        m.medicine_id,
        m.medicine_name,
        p.pharmacy_id,
        p.pharmacy_name,
        p.city
       HAVING SUM(b.quantity) <= $1
       ORDER BY available_quantity ASC`,
      [threshold]
    );

    res.json({
      threshold,
      alerts: result.rows
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
