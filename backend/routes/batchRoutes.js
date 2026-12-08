
const express = require("express");
const router = express.Router();
const pool = require("../config/db");

router.post("/", async (req, res) => {
  try {
    const {
      medicine_id,
      pharmacy_id,
      batch_number,
      manufacturing_date,
      expiry_date,
      quantity
    } = req.body;

    if (!medicine_id || !pharmacy_id || !batch_number || !expiry_date || quantity == null) {
      return res.status(400).json({ message: "Required batch details are missing" });
    }

    if (!Number.isInteger(quantity) || quantity < 0) {
      return res.status(400).json({ message: "Quantity must be a non-negative integer" });
    }

    const result = await pool.query(
      `INSERT INTO batches
       (medicine_id, pharmacy_id, batch_number, manufacturing_date, expiry_date, quantity)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [medicine_id, pharmacy_id, batch_number, manufacturing_date || null, expiry_date, quantity]
    );

    res.status(201).json({
      message: "Batch added successfully",
      batch: result.rows[0]
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/", async (req, res) => {
  try {
    const result = await pool.query(
    `SELECT
  b.batch_id,
  b.medicine_id,
  b.pharmacy_id,
  b.batch_number,
  TO_CHAR(b.manufacturing_date, 'YYYY-MM-DD') AS manufacturing_date,
  TO_CHAR(b.expiry_date, 'YYYY-MM-DD') AS expiry_date,
  b.quantity,
  m.medicine_name,
  p.pharmacy_name
 FROM batches b
 JOIN medicines m ON b.medicine_id = m.medicine_id
 JOIN pharmacies p ON b.pharmacy_id = p.pharmacy_id
 ORDER BY b.expiry_date`
    );

    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put("/:id/stock", async (req, res) => {
  try {
    const { quantity } = req.body;

    if (!Number.isInteger(quantity) || quantity < 0) {
      return res.status(400).json({ message: "Quantity must be a non-negative integer" });
    }

    const result = await pool.query(
      `UPDATE batches SET quantity = $1
       WHERE batch_id = $2
       RETURNING *`,
      [quantity, req.params.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Batch not found" });
    }

    res.json({
      message: "Stock updated successfully",
      batch: result.rows[0]
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
