import json
import joblib
import numpy as np
import pandas as pd
from kafka import KafkaConsumer
from sklearn.preprocessing import LabelEncoder

# Load model artifacts
model = joblib.load('models/fraud_model.pkl')
feature_names = joblib.load('models/feature_names.pkl')
threshold = joblib.load('models/threshold.pkl')

# Categorical columns that need encoding
cat_cols = ['ProductCD', 'card4', 'card6', 'P_emaildomain', 'M1', 'M2', 'M3', 'M4', 'M6']

# Initialize consumer
consumer = KafkaConsumer(
    'transactions',
    bootstrap_servers='localhost:9092',
    auto_offset_reset='latest',
    value_deserializer=lambda v: json.loads(v.decode('utf-8'))
)

print("Consumer started, waiting for transactions...\n")

le = LabelEncoder()

for message in consumer:
    transaction = message.value

    # Build feature vector
    row = {}
    for feature in feature_names:
        val = transaction.get(feature, None)
        row[feature] = 0 if val is None else val

    X = pd.DataFrame([row])[feature_names]

    # Encode categorical columns
    for col in cat_cols:
        if col in X.columns:
            X[col] = le.fit_transform(X[col].astype(str))

    # Ensure all columns are numeric
    X = X.apply(pd.to_numeric, errors='coerce').fillna(0)

    # Predict
    proba = model.predict_proba(X)[0][1]
    is_fraud = proba >= threshold

    status = "FRAUD!!" if is_fraud else "not fraud"
    print(f"[TxID: {int(transaction['TransactionID'])}] "
          f"Amount: ${transaction['TransactionAmt']:.2f} | "
          f"Score: {proba:.4f} | {status}")