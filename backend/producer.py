import json
import time
import pandas as pd
import numpy as np
from kafka import KafkaProducer

# Load the original transaction data
df = pd.read_csv('data/train_transaction.csv')

# Initialize producer
producer = KafkaProducer(
    bootstrap_servers='localhost:9092',
    value_serializer=lambda v: json.dumps(v).encode('utf-8')
)

print(f"Starting transaction stream... ({len(df)} transactions)")
print("Press Ctrl+C to stop\n")

for idx, row in df.iterrows():
    transaction = row.to_dict()

    # Replace NaN with None for JSON serialization
    transaction = {k: (None if isinstance(v, float) and np.isnan(v) else v)
                   for k, v in transaction.items()}

    producer.send('transactions', value=transaction)

    print(f"[{idx}] TransactionID: {int(transaction['TransactionID'])} | "
          f"Amount: ${transaction['TransactionAmt']:.2f} | "
          f"Fraud: {int(transaction['isFraud'])}")

    time.sleep(0.5)  # simulate 2 transactions per second

producer.flush()
print("Stream complete.")