from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pathlib import Path

from app.detection.anpr_pipeline import run_anpr
from app.database.vehicle_manager import (
    generate_vehicle_report,
    get_all_vehicles
)
from app.database.db import get_connection

import shutil
import uuid


app = FastAPI(
    title="ANPR-X API",
    description="Intelligent Automated Number Plate Recognition System",
    version="1.0.0"
)


# React frontend connection
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


BASE_DIR = Path(__file__).resolve().parents[2]
UPLOAD_DIR = BASE_DIR / "uploads"
UPLOAD_DIR.mkdir(exist_ok=True)


@app.get("/")
def home():
    return {
        "project": "ANPR-X",
        "status": "Running",
        "message": "Welcome to ANPR-X API"
    }


@app.get("/health")
def health():
    return {
        "status": "healthy",
        "service": "ANPR-X Backend"
    }


# GET ALL VEHICLES
@app.get("/api/vehicles")
def all_vehicles():
    return get_all_vehicles()


# GET INDIVIDUAL VEHICLE
@app.get("/api/vehicle/{registration}")
def vehicle_details(registration: str):

    registration = registration.upper().strip()

    report = generate_vehicle_report(registration)

    if not report["found"]:
        raise HTTPException(
            status_code=404,
            detail="Vehicle not found in ANPR-X database"
        )

    return report


# GET ALL CHALLANS
@app.get("/api/challans")
def all_challans():

    conn = get_connection()
    cursor = conn.cursor()

    try:
        cursor.execute("""
            SELECT *
            FROM challans
            ORDER BY violation_date DESC
        """)

        records = [dict(row) for row in cursor.fetchall()]

        total = len(records)

        paid = [
            record for record in records
            if str(record.get("payment_status", "")).lower() == "paid"
        ]

        pending = [
            record for record in records
            if str(record.get("payment_status", "")).lower() == "pending"
        ]

        total_amount = sum(
            record.get("amount") or 0 for record in records
        )

        pending_amount = sum(
            record.get("amount") or 0 for record in pending
        )

        violations = {}

        for record in records:
            violation = record.get("violation_type", "Unknown")
            violations[violation] = violations.get(violation, 0) + 1

        return {
            "total": total,
            "paid": len(paid),
            "pending": len(pending),
            "total_fine_amount": total_amount,
            "pending_fine_amount": pending_amount,
            "violations": violations,
            "challans": records
        }

    finally:
        conn.close()


# DETECTION HISTORY
@app.get("/api/detections")
def detection_history():

    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute("""
        SELECT *
        FROM detections
        ORDER BY id DESC
    """)

    records = cursor.fetchall()
    conn.close()

    return {
        "total": len(records),
        "detections": [dict(row) for row in records]
    }


# ANPR IMAGE DETECTION
@app.post("/api/detect")
async def detect_vehicle(file: UploadFile = File(...)):

    allowed_extensions = {".jpg", ".jpeg", ".png"}

    extension = Path(file.filename or "").suffix.lower()

    if extension not in allowed_extensions:
        raise HTTPException(
            status_code=400,
            detail="Only JPG, JPEG and PNG images are supported"
        )

    filename = f"{uuid.uuid4().hex}{extension}"
    file_path = UPLOAD_DIR / filename

    try:
        with file_path.open("wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        result = run_anpr(file_path)

        return {
            "status": "success",
            "filename": filename,
            "ai_results": result
        }

    finally:
        await file.close()
