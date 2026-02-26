/**
 * Weather Service - OpenWeatherMap API Integration
 * Fetches real-time weather data for farm locations
 */

export interface WeatherData {
  temp: number;
  humidity: number;
  forecast: string;
  windSpeed: number;
  description?: string;
  feelsLike?: number;
  pressure?: number;
  visibility?: number;
  uvIndex?: number;
}

/**
 * Parse location string to extract coordinates or city name
 * Supports formats:
 * - "lat, lon" (e.g., "28.6139, 77.2090")
 * - "City, Country" (e.g., "Delhi, India")
 * - "City" (e.g., "Delhi")
 */
function parseLocation(location: string): { lat?: number; lon?: number; city?: string } {
  const trimmed = location.trim();
  
  // Check if it's coordinates (lat, lon format)
  const coordMatch = trimmed.match(/^(-?\d+\.?\d*),\s*(-?\d+\.?\d*)$/);
  if (coordMatch) {
    const lat = parseFloat(coordMatch[1]);
    const lon = parseFloat(coordMatch[2]);
    if (!isNaN(lat) && !isNaN(lon) && lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180) {
      return { lat, lon };
    }
  }
  
  // Otherwise treat as city name
  return { city: trimmed };
}

/**
 * Fetch current weather data from OpenWeatherMap API
 */
export async function fetchWeatherData(location: string, apiKey: string): Promise<WeatherData> {
  if (!apiKey) {
    throw new Error('OpenWeatherMap API key is required');
  }

  const parsed = parseLocation(location);
  let url: string;

  if (parsed.lat !== undefined && parsed.lon !== undefined) {
    // Use coordinates
    url = `https://api.openweathermap.org/data/2.5/weather?lat=${parsed.lat}&lon=${parsed.lon}&appid=${apiKey}&units=metric`;
  } else if (parsed.city) {
    // Use city name
    url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(parsed.city)}&appid=${apiKey}&units=metric`;
  } else {
    throw new Error('Invalid location format. Use "lat, lon" or "City, Country"');
  }

  try {
    const response = await fetch(url);
    
    if (!response.ok) {
      if (response.status === 401) {
        throw new Error('Invalid OpenWeatherMap API key');
      } else if (response.status === 404) {
        throw new Error(`Location "${location}" not found`);
      } else if (response.status === 429) {
        throw new Error('OpenWeatherMap API rate limit exceeded. Please try again later.');
      }
      throw new Error(`Weather API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();

    // Map OpenWeatherMap response to our WeatherData format
    const weatherMain = data.weather?.[0]?.main || 'Unknown';
    const weatherDescription = data.weather?.[0]?.description || '';
    
    // Map weather conditions to forecast strings
    const forecastMap: Record<string, string> = {
      'Clear': 'Clear Sky',
      'Clouds': 'Cloudy',
      'Rain': 'Light Rain',
      'Drizzle': 'Light Rain',
      'Thunderstorm': 'Thunderstorms',
      'Snow': 'Snow',
      'Mist': 'Mist',
      'Fog': 'Mist',
      'Haze': 'Mist',
      'Dust': 'Mist',
      'Sand': 'Mist',
      'Ash': 'Mist',
      'Squall': 'Windy',
      'Tornado': 'Thunderstorms'
    };

    return {
      temp: Math.round(data.main?.temp || 0),
      humidity: data.main?.humidity || 0,
      forecast: forecastMap[weatherMain] || weatherMain,
      windSpeed: Math.round((data.wind?.speed || 0) * 3.6), // Convert m/s to km/h
      description: weatherDescription,
      feelsLike: Math.round(data.main?.feels_like || data.main?.temp || 0),
      pressure: data.main?.pressure,
      visibility: data.visibility ? Math.round(data.visibility / 1000) : undefined, // Convert to km
      uvIndex: undefined // UV index requires separate API call
    };
  } catch (error: any) {
    // If it's already a formatted error, rethrow it
    if (error.message && error.message.includes('API') || error.message.includes('Location')) {
      throw error;
    }
    // Network or other errors
    throw new Error(`Failed to fetch weather data: ${error.message || 'Unknown error'}`);
  }
}

/**
 * Get weather data with fallback to default values if API fails
 */
export async function getWeatherData(location: string, apiKey?: string): Promise<WeatherData> {
  // Try to get API key from environment if not provided
  // Vite automatically exposes VITE_ prefixed env vars via import.meta.env
  const envApiKey = (import.meta as any).env?.VITE_OPENWEATHER_API_KEY;
  const finalApiKey = apiKey || envApiKey;
  
  console.log('[Weather Service] API Key check:', {
    provided: !!apiKey,
    fromEnv: !!envApiKey,
    final: !!finalApiKey,
    location
  });
  
  if (!finalApiKey || finalApiKey === 'your_openweather_api_key_here' || finalApiKey.trim() === '') {
    console.warn('[Weather Service] OpenWeatherMap API key not configured. Using default weather data.');
    throw new Error('API_KEY_NOT_CONFIGURED');
  }

  try {
    console.log('[Weather Service] Fetching weather for:', location);
    const result = await fetchWeatherData(location, finalApiKey);
    console.log('[Weather Service] Successfully fetched weather:', result);
    return result;
  } catch (error: any) {
    console.error('[Weather Service] Weather API error:', error.message);
    // Re-throw the error so callers know it failed
    throw error;
  }
}
