import { useRef, useState } from "react";
import {
  Upload,
  Image as ImageIcon,
  ScanLine,
  X,
  Loader2,
  CheckCircle2,
  AlertCircle,
  FileImage,
  RotateCcw,
} from "lucide-react";

import { detectVehicle } from "../services/api";
import "./Scanner.css";

function Scanner() {
  const fileInputRef = useRef(null);

  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const handleFile = (selectedFile) => {
    if (!selectedFile) return;

    if (!["image/jpeg", "image/png", "image/jpg"].includes(selectedFile.type)) {
      setError("Please upload a JPG or PNG image.");
      return;
    }

    setFile(selectedFile);
    setPreview(URL.createObjectURL(selectedFile));
    setResult(null);
    setError("");
  };

  const handleDrop = (event) => {
    event.preventDefault();
    const droppedFile = event.dataTransfer.files[0];
    handleFile(droppedFile);
  };

  const handleScan = async () => {
    if (!file) {
      setError("Please select an image first.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setResult(null);

      const response = await detectVehicle(file);
      setResult(response);
    } catch (err) {
      console.error("Detection error:", err);
      setError(
        err.response?.data?.detail ||
          "Something went wrong while processing the image."
      );
    } finally {
      setLoading(false);
    }
  };

  const resetScanner = () => {
    setFile(null);
    setPreview("");
    setResult(null);
    setError("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Handles the backend response without assuming a single response structure.
  const aiResults = result?.ai_results ?? result?.data?.ai_results ?? {};

  const detections = Array.isArray(aiResults)
    ? aiResults
    : aiResults.detections ??
      result?.detections ??
      [];

  const totalPlates =
    aiResults.total_plates ??
    result?.total_plates ??
    detections.length;

  const getRegistration = (item) =>
    item.registration_number ??
    item.plate_number ??
    item.text ??
    item.registration ??
    "Not recognised";

  const getConfidence = (item) => {
    const value =
      item.detection_confidence ??
      item.confidence ??
      item.ocr_confidence;

    return typeof value === "number"
      ? `${(value <= 1 ? value * 100 : value).toFixed(2)}%`
      : "N/A";
  };

  const getValidation = (item) =>
    item.valid_format ??
    item.is_valid ??
    item.validation?.valid ??
    null;

  return (
    <div className="scanner-page">
      <div className="scanner-heading">
        <div>
          <span className="scanner-eyebrow">ANPR MODULE</span>
          <h1>Number Plate Scanner</h1>
          <p>
            Upload a vehicle image to detect and recognise its registration
            number.
          </p>
        </div>

        <div className="scanner-status">
          <span className="status-dot"></span>
          Detection system
          <strong>Ready</strong>
        </div>
      </div>

      <div className="scanner-layout">
        <section className="scanner-card upload-card">
          <div className="card-heading">
            <div>
              <h2>Upload Image</h2>
              <p>Select a vehicle image for analysis.</p>
            </div>
            <FileImage size={21} />
          </div>

          {!preview ? (
            <div
              className="upload-zone"
              onDragOver={(event) => event.preventDefault()}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
            >
              <div className="upload-icon">
                <Upload size={27} />
              </div>

              <h3>Drop your image here</h3>
              <p>or click to browse your files</p>

              <span className="upload-format">
                Supported formats: JPG, JPEG, PNG
              </span>

              <input
                ref={fileInputRef}
                type="file"
                accept=".jpg,.jpeg,.png"
                hidden
                onChange={(event) => handleFile(event.target.files[0])}
              />
            </div>
          ) : (
            <div className="preview-container">
              <img src={preview} alt="Selected vehicle" />

              <button
                className="remove-image"
                onClick={resetScanner}
                aria-label="Remove image"
              >
                <X size={18} />
              </button>

              <div className="preview-file">
                <ImageIcon size={17} />
                <span>{file?.name}</span>
              </div>
            </div>
          )}

          {error && (
            <div className="scanner-error">
              <AlertCircle size={17} />
              {error}
            </div>
          )}

          <div className="scanner-actions">
            <button
              className="scan-button"
              onClick={handleScan}
              disabled={!file || loading}
            >
              {loading ? (
                <>
                  <Loader2 size={19} className="spin" />
                  Processing Image...
                </>
              ) : (
                <>
                  <ScanLine size={19} />
                  Start Detection
                </>
              )}
            </button>

            <button
              className="reset-button"
              onClick={resetScanner}
              disabled={loading}
            >
              <RotateCcw size={17} />
              Reset
            </button>
          </div>

          <div className="scanner-note">
            <AlertCircle size={15} />
            Processing time depends on image size and system performance.
          </div>
        </section>

        <section className="scanner-card results-card">
          <div className="card-heading">
            <div>
              <h2>Detection Results</h2>
              <p>AI recognition output.</p>
            </div>
            <ScanLine size={21} />
          </div>

          {!result && !loading && (
            <div className="empty-results">
              <div className="empty-results-icon">
                <ImageIcon size={30} />
              </div>
              <h3>Waiting for image</h3>
              <p>
                Your detection results will appear here after image processing.
              </p>
            </div>
          )}

          {loading && (
            <div className="empty-results">
              <Loader2 size={35} className="spin loading-icon" />
              <h3>Analysing image...</h3>
              <p>YOLO and EasyOCR are processing your image.</p>
            </div>
          )}

          {result && (
            <div className="results-content">
              <div className="result-success">
                <CheckCircle2 size={19} />
                <div>
                  <strong>Image processed</strong>
                  <span>Detection request completed.</span>
                </div>
              </div>

              <div className="result-total">
                <span>Total plates detected</span>
                <strong>{totalPlates}</strong>
              </div>

              {detections.length > 0 ? (
                detections.map((item, index) => {
                  const registration = getRegistration(item);
                  const validation = getValidation(item);

                  return (
                    <div className="plate-result" key={index}>
                      <div className="plate-result-top">
                        <span>DETECTED PLATE #{index + 1}</span>
                        {validation === true ? (
                          <span className="validation valid">Valid format</span>
                        ) : validation === false ? (
                          <span className="validation invalid">Invalid format</span>
                        ) : (
                          <span className="validation unknown">Unverified</span>
                        )}
                      </div>

                      <div className="registration-number">
                        {registration}
                      </div>

                      <div className="confidence-row">
                        <span>Confidence</span>
                        <strong>{getConfidence(item)}</strong>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="no-detection">
                  <AlertCircle size={20} />
                  <div>
                    <strong>No readable plate information</strong>
                    <p>
                      The image was processed, but no plate result was returned.
                      Try a clearer, front-facing vehicle image.
                    </p>
                  </div>
                </div>
              )}

              <div className="result-disclaimer">
                <AlertCircle size={15} />
                Results are generated by the project's AI detection pipeline
                and may contain recognition errors.
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default Scanner;