
const express = require("express");
const router = express.Router();
const pool = require("../config/db");

router.get("/", async (req, res) => {
  try {
    const { medicine, city } = req.query;

    const result = await pool.query(
      `SELECT
        m.medicine_id,
        m.medicine_name,
        p.pharmacy_id,
        p.pharmacy_name,
        p.city,
        SUM(b.quantity) AS available_quantity,
        TO_CHAR(MIN(b.expiry_date), 'YYYY-MM-DD') AS earliest_expiry
       FROM batches b
       JOIN medicines m ON b.medicine_id = m.medicine_id
       JOIN pharmacies p ON b.pharmacy_id = p.pharmacy_id
       WHERE b.quantity > 0
       AND b.expiry_date >= CURRENT_DATE
       AND ($1::TEXT IS NULL OR m.medicine_name ILIKE '%' || $1 || '%')
       AND ($2::TEXT IS NULL OR p.city ILIKE '%' || $2 || '%')
       GROUP BY
        m.medicine_id,
        m.medicine_name,
        p.pharmacy_id,
        p.pharmacy_name,
        p.city
       ORDER BY m.medicine_name, p.pharmacy_name`,
      [medicine || null, city || null]
    );

    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
