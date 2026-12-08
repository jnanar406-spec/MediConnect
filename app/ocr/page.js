"use client";

import { useEffect, useState } from "react";

export default function OCRPage() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  function handleFileChange(event) {
    const file = event.target.files?.[0];

    setError("");

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file.");
      event.target.value = "";
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError("Image size must be less than 10 MB.");
      event.target.value = "";
      return;
    }

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  }

  function handleRemoveFile() {
    setSelectedFile(null);
    setPreviewUrl("");
    setError("");

    const fileInput = document.getElementById("ocr-file-input");

    if (fileInput) {
      fileInput.value = "";
    }
  }

  return (
    <main className="ocr-page">
      <header className="ocr-header">
        <div>
          <p className="ocr-eyebrow">MEDICONNECT / SMART SCANNER</p>
          <h1>Medicine Scanner</h1>
          <p>
            Upload a medicine image to prepare it for automatic
            information extraction.
          </p>
        </div>
      </header>

      <section className="ocr-upload-section">
        <div className="ocr-section-heading">
          <h2>Upload Medicine Image</h2>
          <p>
            Select a clear image of a medicine package or label.
          </p>
        </div>

        <div className="ocr-upload-area">
          {!selectedFile ? (
            <label className="ocr-upload-box" htmlFor="ocr-file-input">
              <span className="ocr-upload-icon">📷</span>
              <strong>Choose an image</strong>
              <span>Click here to browse your device</span>
              <small>Image files only · Maximum size: 10 MB</small>
              <input
                id="ocr-file-input"
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                hidden
              />
            </label>
          ) : (
            <div className="ocr-preview-container">
              <div className="ocr-preview-image">
                <img
                  src={previewUrl}
                  alt="Selected medicine"
                />
              </div>

              <div className="ocr-file-details">
                <strong>{selectedFile.name}</strong>
                <span>
                  {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                </span>
                <button
                  type="button"
                  className="ocr-remove-button"
                  onClick={handleRemoveFile}
                >
                  Remove Image
                </button>
              </div>
            </div>
          )}
        </div>

        {error && (
          <p className="ocr-error">{error}</p>
        )}

        <div className="ocr-scan-action">
          <button
            type="button"
            className="ocr-scan-button"
            disabled
          >
            Scan Medicine
          </button>
          <p>
            Automatic scanning will be available after OCR backend
            integration.
          </p>
        </div>
      </section>

      <section className="ocr-info-section">
        <h2>Information to be Extracted</h2>
        <p>
          Once the OCR service is connected, the scanner will be
          designed to identify details such as:
        </p>

        <div className="ocr-fields-grid">
          <div className="ocr-field-card">
            <span>01</span>
            <strong>Medicine Name</strong>
            <p>Name printed on the medicine package.</p>
          </div>

          <div className="ocr-field-card">
            <span>02</span>
            <strong>Batch Number</strong>
            <p>Manufacturing batch identification number.</p>
          </div>

          <div className="ocr-field-card">
            <span>03</span>
            <strong>Manufacturing Date</strong>
            <p>Date on which the medicine was manufactured.</p>
          </div>

          <div className="ocr-field-card">
            <span>04</span>
            <strong>Expiry Date</strong>
            <p>Date until which the medicine is valid.</p>
          </div>
        </div>
      </section>

      <div className="ocr-notice">
        <strong>OCR integration pending</strong>
        <p>
          The image selection and preview are available. Automatic
          text extraction and saving medicine details will be added
          after the OCR service is connected.
        </p>
      </div>
    </main>
  );
}