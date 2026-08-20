from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import joblib
import pandas as pd
import numpy as np
from sklearn.preprocessing import LabelEncoder
from typing import Optional
import threading
import json
from kafka import KafkaConsumer
from collections import deque

app = FastAPI()

# Allow React frontend to talk to this API
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load model artifacts
model = joblib.load('models/fraud_model.pkl')
feature_names = joblib.load('models/feature_names.pkl')
threshold = joblib.load('models/threshold.pkl')

cat_cols = ['ProductCD', 'card4', 'card6', 'P_emaildomain', 'M1', 'M2', 'M3', 'M4', 'M6']
le = LabelEncoder()

# In-memory store of recent transactions (last 100)
recent_transactions = deque(maxlen=100)

def process_transaction(transaction):
    row = {}
    for feature in feature_names:
        val = transaction.get(feature, None)
        row[feature] = 0 if val is None else val

    X = pd.DataFrame([row])[feature_names]
    for col in cat_cols:
        if col in X.columns:
            X[col] = le.fit_transform(X[col].astype(str))
    X = X.apply(pd.to_numeric, errors='coerce').fillna(0)

    proba = float(model.predict_proba(X)[0][1])
    is_fraud = proba >= threshold

    return {
        "transaction_id": int(transaction.get('TransactionID', 0)),
        "amount": float(transaction.get('TransactionAmt', 0)),
        "score": round(proba, 4),
        "is_fraud": bool(is_fraud),
        "product": str(transaction.get('ProductCD', 'N/A')),
        "card_type": str(transaction.get('card4', 'N/A')),
    }

def kafka_listener():
    consumer = KafkaConsumer(
        'transactions',
        bootstrap_servers='localhost:9092',
        auto_offset_reset='latest',
        value_deserializer=lambda v: json.loads(v.decode('utf-8'))
    )
    for message in consumer:
        result = process_transaction(message.value)
        recent_transactions.appendleft(result)

# Start Kafka listener in background thread
thread = threading.Thread(target=kafka_listener, daemon=True)
thread.start()

# Routes
@app.get("/")
def root():
    return {"status": "running"}

@app.get("/transactions")
def get_transactions():
    return list(recent_transactions)

@app.get("/stats")
def get_stats():
    txns = list(recent_transactions)
    if not txns:
        return {"total": 0, "fraud_count": 0, "fraud_rate": 0, "avg_score": 0}
    fraud = [t for t in txns if t["is_fraud"]]
    return {
        "total": len(txns),
        "fraud_count": len(fraud),
        "fraud_rate": round(len(fraud) / len(txns) * 100, 2),
        "avg_score": round(sum(t["score"] for t in txns) / len(txns), 4)
    }