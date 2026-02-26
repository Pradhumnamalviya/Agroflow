import pathway as pw
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import uvicorn
import requests
import threading
import time
import os

FIREBASE_URL = os.environ.get(
    "FIREBASE_DATABASE_URL",
    "https://hack-for-green-default-rtdb.firebaseio.com/sensor_data.json"
)

if not FIREBASE_URL.endswith(".json"):
    FIREBASE_URL = f"{FIREBASE_URL}/sensor_data.json"

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ✅ CamelCase Schema
class SensorSchema(pw.Schema):
    soilMoisture: float
    temperature: float
    humidity: float
    timestamp: int

data_queue = []

class SensorSubject(pw.io.python.ConnectorSubject):
    def run(self):
        global data_queue
        while True:
            if data_queue:
                self.next(data_queue.pop(0))
            else:
                time.sleep(0.5)

sensor_table = pw.io.python.read(
    SensorSubject(),
    schema=SensorSchema
)

processed = sensor_table.select(
    soilMoisture=pw.this.soilMoisture,
    temperature=pw.this.temperature,
    humidity=pw.this.humidity,
    timestamp=pw.this.timestamp,
    irrigationNeeded=(pw.this.soilMoisture < 40) | (pw.this.humidity < 30),
    efficiencyScore=pw.if_else(pw.this.soilMoisture < 20, 40, 85)
)

latest_output = {
    "soilMoisture": 0,
    "temperature": 0,
    "humidity": 0,
    "irrigationNeeded": False,
    "efficiencyScore": 100,
    "timestamp": 0,
}

def pathway_runner():
    print("Pathway Stream Processor Starting...")
    pw.run()

threading.Thread(target=pathway_runner, daemon=True).start()

# ✅ Firebase Listener (CamelCase Compatible)
def firebase_listener():
    global latest_output

    print(f"Connecting to Firebase Stream: {FIREBASE_URL}")
    session = requests.Session()

    while True:
        try:
            res = session.get(FIREBASE_URL, timeout=10)
            res.raise_for_status()
            data = res.json()

            if not isinstance(data, dict):
                time.sleep(5)
                continue

            # If Firebase sends single object like {"soilMoisture":80}
            if "soilMoisture" in data:
                latest = data
            else:
                latest_key = max(
                    data,
                    key=lambda k: data[k].get("timestamp", 0)
                    if isinstance(data[k], dict)
                    else 0
                )
                latest = data[latest_key]

            new_row = {
                "soilMoisture": float(latest.get("soilMoisture", 0)),
                "temperature": float(latest.get("temperature", 25)),
                "humidity": float(latest.get("humidity", 50)),
                "timestamp": int(latest.get("timestamp", time.time())),
            }

            data_queue.append(new_row)

            latest_output = {
                **new_row,
                "irrigationNeeded": new_row["soilMoisture"] < 40
                or new_row["humidity"] < 30,
                "efficiencyScore": 40
                if new_row["soilMoisture"] < 20
                else 85,
                "stressIndex": (100 - new_row["soilMoisture"]) * 0.6
                + (100 - new_row["humidity"]) * 0.4,
                "pathwayStatus": "streaming",
            }

        except Exception as e:
            print("Firebase Stream Error:", e)

        time.sleep(5)

threading.Thread(target=firebase_listener, daemon=True).start()

@app.get("/sensor")
async def get_sensor():
    return latest_output

@app.post("/v1/pw_ai_answer")
async def ai_answer(query_data: dict):
    crop = query_data.get("metadata", {}).get("crop", "crop")

    return {
        "answer": f"Based on real-time data, soil moisture is currently {latest_output['soilMoisture']}%. Irrigation is recommended if it drops below 40%.",
        "latency_ms": 120,
        "index_freshness": "Live",
    }

@app.post("/push")
async def push_sensor(data: dict):
    global latest_output, data_queue

    new_data = {
        "soilMoisture": float(data.get("soilMoisture", 50)),
        "temperature": float(data.get("temperature", 25)),
        "humidity": float(data.get("humidity", 50)),
        "timestamp": int(time.time()),
    }

    data_queue.append(new_data)

    latest_output = {
        **new_data,
        "irrigationNeeded": new_data["soilMoisture"] < 40,
        "efficiencyScore": 90,
        "stressIndex": (100 - new_data["soilMoisture"]) * 0.6
        + (100 - new_data["humidity"]) * 0.4,
        "status": "manual_push",
    }

    return {"status": "success", "data": latest_output}

@app.get("/health")
async def health():
    return {"status": "pathway_active"}

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)