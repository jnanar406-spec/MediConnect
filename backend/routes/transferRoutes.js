
const express = require("express");
const router = express.Router();
const pool = require("../config/db");

router.post("/", async (req, res) => {
  const {
    from_pharmacy_id,
    to_pharmacy_id,
    medicine_id,
    batch_id,
    quantity
  } = req.body;

  if (
    !from_pharmacy_id ||
    !to_pharmacy_id ||
    !medicine_id ||
    !batch_id ||
    !Number.isInteger(quantity) ||
    quantity <= 0
  ) {
    return res.status(400).json({ message: "Invalid transfer details" });
  }

  if (from_pharmacy_id === to_pharmacy_id) {
    return res.status(400).json({ message: "Source and destination pharmacies must be different" });
  }

  try {
    const batch = await pool.query(
      `SELECT * FROM batches
       WHERE batch_id = $1
       AND pharmacy_id = $2
       AND medicine_id = $3
       AND quantity >= $4
       AND expiry_date >= CURRENT_DATE`,
      [batch_id, from_pharmacy_id, medicine_id, quantity]
    );

    if (batch.rows.length === 0) {
      return res.status(400).json({
        message: "Batch unavailable, expired, or insufficient stock"
      });
    }

    const result = await pool.query(
      `INSERT INTO stock_transfers
       (from_pharmacy_id, to_pharmacy_id, medicine_id, batch_id, quantity)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [from_pharmacy_id, to_pharmacy_id, medicine_id, batch_id, quantity]
    );

    res.status(201).json({
      message: "Stock transfer request created",
      transfer: result.rows[0]
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
        st.*,
        m.medicine_name,
        fp.pharmacy_name AS from_pharmacy,
        tp.pharmacy_name AS to_pharmacy
       FROM stock_transfers st
       JOIN medicines m ON st.medicine_id = m.medicine_id
       JOIN pharmacies fp ON st.from_pharmacy_id = fp.pharmacy_id
       JOIN pharmacies tp ON st.to_pharmacy_id = tp.pharmacy_id
       ORDER BY st.requested_at DESC`
    );

    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.patch("/:id", async (req, res) => {
  const { status } = req.body;

  if (!["approved", "rejected"].includes(status)) {
    return res.status(400).json({
      message: "Status must be approved or rejected"
    });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const transferResult = await client.query(
      "SELECT * FROM stock_transfers WHERE transfer_id = $1 FOR UPDATE",
      [req.params.id]
    );

    if (transferResult.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({ message: "Transfer request not found" });
    }

    const transfer = transferResult.rows[0];

    if (transfer.status !== "pending") {
      await client.query("ROLLBACK");
      return res.status(400).json({ message: "This transfer has already been processed" });
    }

    if (status === "approved") {
      const batchResult = await client.query(
        `SELECT * FROM batches
         WHERE batch_id = $1
         AND pharmacy_id = $2
         FOR UPDATE`,
        [transfer.batch_id, transfer.from_pharmacy_id]
      );

      if (
        batchResult.rows.length === 0 ||
        batchResult.rows[0].quantity < transfer.quantity ||
        new Date(batchResult.rows[0].expiry_date) < new Date(new Date().toISOString().slice(0, 10))
      ) {
        await client.query("ROLLBACK");
        return res.status(400).json({
          message: "Source batch is expired or has insufficient stock"
        });
      }

      const batch = batchResult.rows[0];

      const destinationBatch = await client.query(
        `SELECT batch_id FROM batches
         WHERE pharmacy_id = $1
         AND medicine_id = $2
         AND batch_number = $3
         FOR UPDATE`,
        [transfer.to_pharmacy_id, transfer.medicine_id, batch.batch_number]
      );

      await client.query(
        "UPDATE batches SET quantity = quantity - $1 WHERE batch_id = $2",
        [transfer.quantity, transfer.batch_id]
      );

      if (destinationBatch.rows.length > 0) {
        await client.query(
          "UPDATE batches SET quantity = quantity + $1 WHERE batch_id = $2",
          [transfer.quantity, destinationBatch.rows[0].batch_id]
        );
      } else {
        await client.query(
          `INSERT INTO batches
           (medicine_id, pharmacy_id, batch_number, manufacturing_date, expiry_date, quantity)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            batch.medicine_id,
            transfer.to_pharmacy_id,
            batch.batch_number,
            batch.manufacturing_date,
            batch.expiry_date,
            transfer.quantity
          ]
        );
      }
    }

    const updated = await client.query(
      `UPDATE stock_transfers
       SET status = $1
       WHERE transfer_id = $2
       RETURNING *`,
      [status, req.params.id]
    );

    await client.query("COMMIT");

    res.json({
      message: `Transfer ${status} successfully`,
      transfer: updated.rows[0]
    });
  } catch (error) {
    await client.query("ROLLBACK");
    res.status(500).json({ error: error.message });
  } finally {
    client.release();
  }
});

module.exports = router;
