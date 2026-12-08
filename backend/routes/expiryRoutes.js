
const express = require("express");
const router = express.Router();
const pool = require("../config/db");

router.get("/", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
        b.batch_id,
        b.batch_number,
        m.medicine_name,
        p.pharmacy_name,
        b.quantity,
        TO_CHAR(b.expiry_date, 'YYYY-MM-DD') AS expiry_date,
        CASE
          WHEN b.expiry_date < CURRENT_DATE THEN 'Expired'
          ELSE 'Expiring Soon'
        END AS expiry_status
       FROM batches b
       JOIN medicines m ON b.medicine_id = m.medicine_id
       JOIN pharmacies p ON b.pharmacy_id = p.pharmacy_id
       WHERE b.quantity > 0
       AND b.expiry_date <= CURRENT_DATE + INTERVAL '30 days'
       ORDER BY b.expiry_date ASC`
    );

    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
