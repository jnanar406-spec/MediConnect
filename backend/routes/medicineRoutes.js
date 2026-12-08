
const express = require("express");
const router = express.Router();
const pool = require("../config/db");

router.post("/", async (req, res) => {
  try {
    const { medicine_name, manufacturer, category, strength } = req.body;

    if (!medicine_name) {
      return res.status(400).json({ message: "Medicine name is required" });
    }

    const result = await pool.query(
      `INSERT INTO medicines (medicine_name, manufacturer, category, strength)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [medicine_name, manufacturer, category, strength]
    );

    res.status(201).json({
      message: "Medicine added successfully",
      medicine: result.rows[0]
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM medicines ORDER BY medicine_id"
    );

    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
