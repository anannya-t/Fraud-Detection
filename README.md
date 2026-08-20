# FraudStream — Real-Time Credit Card Fraud Detection Pipeline

An end-to-end, real-time fraud detection system that simulates a live transaction stream, scores each transaction with a trained ML model, and visualizes results on a live dashboard.

![Status](https://img.shields.io/badge/status-active-success)

## Overview

FraudStream ingests simulated credit card transactions through **Apache Kafka**, scores each one in real time using a trained **XGBoost** classifier served by a **FastAPI** backend, and displays live results — transaction feed, fraud rate, and risk trends — on a **React** dashboard. The entire stack runs with a single `docker-compose up`.

## Architecture

```
┌─────────────┐      ┌───────┐      ┌──────────────┐      ┌───────────┐
│  Producer   │ ──▶  │ Kafka │ ──▶  │  FastAPI     │ ──▶  │  React     │
│ (simulates  │      │ topic │      │  (consumes + │      │  Dashboard │
│  txns from  │      │       │      │   scores with│      │  (polls    │
│  dataset)   │      │       │      │   XGBoost)   │      │   API)     │
└─────────────┘      └───────┘      └──────────────┘      └───────────┘
```

- **Producer** streams transactions from the IEEE-CIS dataset to a Kafka topic, simulating real-world transaction flow.
- **FastAPI backend** consumes from Kafka in a background thread, scores each transaction against a pre-trained model, and exposes REST endpoints (`/transactions`, `/stats`) for the frontend.
- **React frontend** polls the API every couple of seconds and renders a live transaction table, summary stats, and a risk-score-over-time chart.

## Model

- **Algorithm:** XGBoost classifier
- **Dataset:** IEEE-CIS Fraud Detection (Kaggle), ~590K transactions
- **Class imbalance handling:** SMOTE oversampling (fraud rate ~3%)
- **Performance:** 95% precision, 93% recall
- **Explainability:** SHAP values used for global feature importance analysis (see `notebooks/shap_summary.png`)

## Tech Stack

| Layer | Technology |
|---|---|
| Streaming | Apache Kafka + Zookeeper |
| Backend / Inference | FastAPI, XGBoost, scikit-learn, pandas |
| Frontend | React, Recharts, Axios |
| Deployment | Docker, Docker Compose |

## Getting Started

### Prerequisites
- Docker & Docker Compose
- The IEEE-CIS Fraud Detection dataset from [Kaggle](https://www.kaggle.com/c/ieee-fraud-detection/data) — download `train_transaction.csv` and `train_identity.csv` and place them in `data/`

### Run the full stack

```bash
git clone https://github.com/anannya-t/Fraud-Detection.git
cd Fraud-Detection
docker-compose up --build
```

This starts:
- `zookeeper` + `kafka` — the streaming backbone
- `producer` — streams simulated transactions into Kafka
- `backend` — FastAPI service consuming and scoring transactions
- `frontend` — the live dashboard

Once everything is up, open the dashboard at:

```
http://localhost:3000
```

The backend API is available at:

```
http://localhost:8000
```

### Running components individually (without Docker)

<details>
<summary>Expand for local dev setup</summary>

**Backend**
```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload
```

**Producer**
```bash
cd backend
python producer.py
```

**Frontend**
```bash
cd frontend
npm install
npm start
```

You'll need Kafka and Zookeeper running locally (or via `docker-compose up kafka zookeeper`) for this to work.

</details>

## Project Structure

```
fraud-detection/
├── backend/
│   ├── main.py            # FastAPI app + Kafka consumer
│   ├── producer.py        # Simulates transaction stream into Kafka
│   ├── consumer.py        # Standalone debug consumer (optional)
│   └── requirements.txt
├── data/                  # Kaggle dataset (not committed — see setup)
├── models/                # Trained model artifacts
├── notebooks/
│   └── 01_eda_and_model.ipynb   # EDA, training, SHAP analysis
├── frontend/               # React dashboard
├── docker-compose.yml
└── README.md
```

## Screenshots

<!-- Add a screenshot of the dashboard here -->
<!-- ![Dashboard](path/to/screenshot.png) -->

## Future Improvements

- Expose per-transaction SHAP explanations via the API and surface them in the dashboard
- Add automated tests for the scoring endpoint
- Deploy a live demo (Railway/Render + Vercel)

## License

MIT
