import firebase_admin
from firebase_admin import credentials, db
import time
import random

# 🔥 Load Firebase credentials
cred = credentials.Certificate("firebase_key.json")

firebase_admin.initialize_app(cred, {
    'databaseURL': 'https://hack-for-green-default-rtdb.firebaseio.com/'
})

# Reference to sensor_data node
ref = db.reference('sensor_data')

print("🚀 Real-time Sensor Simulator Started...")

while True:
    data = {
        "soil_moisture": random.randint(30, 80),
        "temperature": random.randint(20, 40),
        "humidity": random.randint(40, 90),
        "timestamp": int(time.time() * 1000)  # milliseconds
    }

    # 🔥 Push instead of set (adds new entry)
    ref.push(data)

    print("📡 Data Sent:", data)

    time.sleep(1)  # Send every 1 second (real-time feel)