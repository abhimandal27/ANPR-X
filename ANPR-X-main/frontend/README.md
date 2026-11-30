# ANPR-X 🚘
### AI-Powered Automatic Number Plate Recognition and Vehicle Intelligence System

ANPR-X is an AI-powered vehicle identification system that detects license plates from uploaded images, extracts registration numbers using OCR, validates registration formats, and retrieves available vehicle information from a local database.

Built using **Python, FastAPI, YOLO, OpenCV, EasyOCR, React, and SQLite**.

## Features

- **AI License Plate Detection:** Detects number plates using YOLO.
- **OCR Recognition:** Extracts registration numbers using EasyOCR.
- **Image Processing:** Uses OpenCV for image preprocessing.
- **Registration Validation:** Checks extracted text against configured registration formats.
- **Vehicle Management:** Displays and searches locally stored vehicle records.
- **Challan Management:** Displays stored challan records and payment status.
- **Detection History:** Stores and displays successful format-valid detections.
- **Interactive Dashboard:** Provides a responsive React-based interface.

## Tech Stack

| Technology | Purpose |
|---|---|
| Python | Backend programming |
| FastAPI | REST API development |
| YOLO | License plate detection |
| OpenCV | Image processing |
| EasyOCR | Text recognition |
| PyTorch | Machine learning framework |
| React.js | Frontend development |
| Vite | Frontend build tool |
| SQLite | Database |
| Axios | API communication |
| Framer Motion | UI animations |
| Lucide React | Icons |

## System Architecture

```text
             USER
               |
               v
        REACT FRONTEND
               |
             AXIOS
               |
               v
        FASTAPI BACKEND
               |
               v
        YOLO DETECTION
               |
               v
        OPENCV PROCESSING
               |
               v
          EASYOCR
               |
               v
       PLATE VALIDATION
               |
               v
        SQLITE DATABASE
               |
               v
        DETECTION RESULT
               |
               v
        REACT DASHBOARD
```

## Project Structure

```text
ANPR-X/
│
├── backend/
│   ├── app/
│   │   ├── api/
│   │   ├── detection/
│   │   ├── preprocessing/
│   │   ├── ocr/
│   │   ├── verification/
│   │   └── database/
│   │
│   ├── weights/
│   ├── uploads/
│   ├── venv/
│   └── requirements.txt
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   └── assets/
│   │
│   ├── package.json
│   └── vite.config.js
│
└── README.md
```

*Note: The directory tree is a logical overview. Adjust individual filenames and folders to match the final repository.*

## Installation

### Prerequisites

- Python installed
- Node.js and npm installed
- Git installed
- Compatible system for running the AI models

### 1. Clone the Repository

```bash
git clone https://github.com/PRANIL-3102/ANPR-X.git
cd ANPR-X
```

### 2. Backend Setup

```bash
cd backend
python -m venv venv
```

Activate the virtual environment on Windows:

```bash
venv\Scripts\activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Start the backend:

```bash
uvicorn app.api.main:app --reload
```

Backend:

```text
http://127.0.0.1:8000
```

API Documentation:

```text
http://127.0.0.1:8000/docs
```

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend:

```text
http://localhost:5173
```

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | Root endpoint |
| GET | `/health` | Backend health check |
| GET | `/api/vehicles` | Get all vehicles |
| GET | `/api/vehicle/{registration}` | Get vehicle details |
| GET | `/api/challans` | Get challan records |
| GET | `/api/detections` | Get detection history |
| POST | `/api/detect` | Process uploaded vehicle image |

## How It Works

1. The user uploads a vehicle image.
2. The backend receives the image through FastAPI.
3. YOLO detects the license plate.
4. OpenCV extracts and preprocesses the plate region.
5. EasyOCR recognizes the registration characters.
6. The registration number is checked against the configured validation rules.
7. The backend searches the local vehicle database.
8. Available results are returned to the frontend.
9. Successful format-valid detections are stored in detection history.

## Application Modules

### Dashboard
Displays an overview of vehicle, challan, and detection information.

### ANPR Scanner
Allows users to upload vehicle images and view recognition results.

### Vehicle Management
Displays and searches available vehicle records.

### Challan Records
Displays stored challan details, payment status, and fine information.

### Detection History
Displays previously stored successful detections.

## Important Notes

- Vehicle and challan information is retrieved from the project's local database.
- The system does not currently connect to official government RTO or traffic challan databases.
- Recognition performance depends on image quality, lighting, camera angle, and model performance.
- The current application is designed primarily for uploaded-image recognition.

## Future Improvements

- Real-time CCTV integration.
- Video-based number plate recognition.
- Multi-state registration support.
- Cloud database integration.
- Improved OCR recognition.
- Authorized external vehicle information services.
- Advanced vehicle analytics.

## Contributors

- **Pranil Singha Mahapatra** — Development and Integration
- [Add other team members]

## License

This project was developed for academic and educational purposes.