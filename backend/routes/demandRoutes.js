

const express = require("express");
const { execFile } = require("child_process");
const path = require("path");
const fs = require("fs");
const { promisify } = require("util");

const router = express.Router();
const runPython = promisify(execFile);

const possiblePaths = [
  path.resolve(__dirname, "../../ml"),
  path.resolve(__dirname, "../../frontend/ml")
];

const mlDir = possiblePaths.find(dir =>
  fs.existsSync(path.join(dir, "predict_v2.py"))
);

router.post("/predict", async (req, res) => {
  const { branch_id, medicine_id } = req.body;

  if (!branch_id || !medicine_id) {
    return res.status(400).json({
      error: "branch_id and medicine_id are required"
    });
  }

  if (!mlDir) {
    return res.status(500).json({
      error: "ML files not found"
    });
  }

  const python = path.join(
    mlDir, ".venv", "Scripts", "python.exe"
  );

  const script = path.join(mlDir, "predict_v2.py");

  try {
    const { stdout } = await runPython(
      python,
      [script, String(branch_id), String(medicine_id)],
      {
        timeout: 120000,
        maxBuffer: 1024 * 1024
      }
    );

    res.json(JSON.parse(stdout));
  } catch (error) {
    res.status(500).json({
      error: error.stderr?.trim() || error.message
    });
  }
});

module.exports = router;
