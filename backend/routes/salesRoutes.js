
const express = require("express");
const router = express.Router();
const pool = require("../config/db");

router.post("/", async (req, res) => {
  const { pharmacy_id, medicine_id, quantity_sold } = req.body;

  if (
    !Number.isInteger(pharmacy_id) ||
    !Number.isInteger(medicine_id) ||
    !Number.isInteger(quantity_sold) ||
    quantity_sold <= 0
  ) {
    return res.status(400).json({
      message: "Valid pharmacy, medicine and sale quantity are required"
    });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const batches = await client.query(
      `SELECT *
       FROM batches
       WHERE pharmacy_id = $1
       AND medicine_id = $2
       AND quantity > 0
       AND expiry_date >= CURRENT_DATE
       ORDER BY expiry_date ASC
       FOR UPDATE`,
      [pharmacy_id, medicine_id]
    );

    const totalStock = batches.rows.reduce(
      (total, batch) => total + batch.quantity,
      0
    );

    if (totalStock < quantity_sold) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        message: "Insufficient available stock",
        available_stock: totalStock
      });
    }

    let remaining = quantity_sold;
    const sales = [];

    for (const batch of batches.rows) {
      if (remaining === 0) break;

      const sold = Math.min(batch.quantity, remaining);

      await client.query(
        "UPDATE batches SET quantity = quantity - $1 WHERE batch_id = $2",
        [sold, batch.batch_id]
      );

      const sale = await client.query(
        `INSERT INTO sales
         (pharmacy_id, medicine_id, batch_id, quantity_sold)
         VALUES ($1, $2, $3, $4)
         RETURNING *`,
        [pharmacy_id, medicine_id, batch.batch_id, sold]
      );

      sales.push(sale.rows[0]);
      remaining -= sold;
    }

    await client.query("COMMIT");

    res.status(201).json({
      message: "Sale recorded successfully",
      total_quantity_sold: quantity_sold,
      sales
    });
  } catch (error) {
    await client.query("ROLLBACK");
    res.status(500).json({ error: error.message });
  } finally {
    client.release();
  }
});

router.get("/", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
        s.sale_id,
        s.pharmacy_id,
        p.pharmacy_name,
        s.medicine_id,
        m.medicine_name,
        s.batch_id,
        s.quantity_sold,
        s.sold_at
       FROM sales s
       JOIN pharmacies p ON s.pharmacy_id = p.pharmacy_id
       JOIN medicines m ON s.medicine_id = m.medicine_id
       ORDER BY s.sold_at DESC`
    );

    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
