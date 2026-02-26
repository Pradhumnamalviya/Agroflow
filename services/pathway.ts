
/**
 * Pathway Integration Service
 * Connecting to the local FastAPI RAG server
 */

export interface PathwayQueryResponse {
  answer: string;
  sources: { doc_id: string; text: string; score: number }[];
  latency_ms: number;
  index_freshness: string;
  weather: {
    temp: number;
    humidity: number;
    forecast: string;
    windSpeed: number;
  };
}

const DEFAULT_WEATHER = {
  temp: 26,
  humidity: 45,
  forecast: 'Sunny',
  windSpeed: 10
};

export async function queryPathwayLiveRAG(query: string, farmData: any): Promise<PathwayQueryResponse> {
  const payload = {
    query: query,
    metadata: {
      crop: farmData.crop || "Unknown",
      soilMoisture: farmData.soilMoisture || 0,
      location: farmData.location || "Local",
      area: farmData.area || 0,
      farmerName: farmData.farmerName || "Farmer",
      plantingDate: farmData.plantingDate || new Date().toISOString()
    },
    user_id: "farmer_01",
    timestamp: new Date().toISOString()
  };

  try {
    // Use the proxy endpoint instead of direct localhost:8000
    const response = await fetch('/api/pathway/ai_answer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      // Fallback to direct localhost if proxy fails (for local dev without proxy)
      if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
        const directRes = await fetch('http://localhost:8000/v1/pw_ai_answer', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        if (directRes.ok) {
          const data = await directRes.json();
          return {
            answer: data.answer,
            sources: data.sources || [],
            latency_ms: data.latency_ms || 0,
            index_freshness: data.index_freshness || "Live",
            weather: data.weather || DEFAULT_WEATHER
          };
        }
      }
      throw new Error("Pathway Backend Offline");
    }
    
    const data = await response.json();
    return {
      answer: data.answer,
      sources: data.sources || [],
      latency_ms: data.latency_ms || 0,
      index_freshness: data.index_freshness || "Live",
      // Ensure weather is never undefined to prevent crashes in components
      weather: data.weather || DEFAULT_WEATHER
    };
  } catch (error) {
    console.warn("Pathway Backend not reachable at :8000. Fallback to simulation.");
    return {
      answer: "I'm currently unable to access your indexed manuals because the Pathway server is offline. Please ensure server.py is running on port 8000.",
      sources: [],
      latency_ms: 0,
      index_freshness: "Offline",
      weather: DEFAULT_WEATHER
    };
  }
}

export interface PathwaySensorData {
  soil_moisture: number;
  temperature: number;
  humidity: number;
  irrigation_needed: boolean;
  efficiency_score: number;
  stress_index: number;
  timestamp: number;
  status?: string;
}

export async function fetchPathwaySensorData(): Promise<PathwaySensorData> {
  try {
    // Try the proxy first (works in AI Studio and locally)
    const response = await fetch('/api/pathway/sensor');
    if (response.ok) return await response.json();
    
    // If proxy fails and we are on localhost, try direct connection to Pathway
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
      const directRes = await fetch('http://127.0.0.1:8000/sensor');
      if (directRes.ok) return await directRes.json();
    }
    
    throw new Error("Pathway Sensor API Offline");
  } catch (error) {
    console.warn("Pathway fetch failed, using fallback:", error);
    return {
      soil_moisture: 35.5,
      temperature: 24.2,
      humidity: 45.0,
      irrigation_needed: true,
      efficiency_score: 85,
      stress_index: 60.7,
      timestamp: Date.now(),
      status: "client_fallback"
    };
  }
}
