# Weather API Setup Guide

This application now integrates with **OpenWeatherMap API** to provide real-time weather data for your farm location.

## Getting Your API Key

1. Visit [OpenWeatherMap](https://openweathermap.org/api)
2. Sign up for a free account (or log in if you already have one)
3. Navigate to the [API Keys](https://home.openweathermap.org/api_keys) section
4. Generate a new API key (or use an existing one)
5. Copy your API key

## Configuration

1. Open the `.env.local` file in the `agroflow` directory
2. Replace `your_openweather_api_key_here` with your actual API key:
   ```
   VITE_OPENWEATHER_API_KEY=your_actual_api_key_here
   ```
3. Save the file
4. Restart your development server if it's running

## Location Format

The application supports two location formats:

1. **City Name**: `"Delhi, India"` or `"New York, USA"`
2. **Coordinates**: `"28.6139, 77.2090"` (latitude, longitude)

You can enter either format in the Location field when setting up your farm profile. The app will automatically detect which format you're using.

## Real-Time Updates

The application automatically refreshes weather data:
- **Auto-refresh**: Every 5 minutes when the Dashboard is open
- **Manual refresh**: Click the refresh icon next to the weather card
- **On profile save**: Weather is fetched when you save your farm profile
- **On budget refresh**: Weather updates when you click "Sync All Streams"

Weather data is fetched directly from OpenWeatherMap API and displayed in real-time on the Dashboard.

## Free Tier Limits

The free tier of OpenWeatherMap includes:
- 60 calls/minute
- 1,000,000 calls/month
- Current weather data
- 5-day/3-hour forecast

With auto-refresh every 5 minutes, you'll use approximately 288 calls/day (well within the free tier limit).

## Troubleshooting

- **"Invalid API key"**: Make sure you've copied the entire API key correctly
- **"Location not found"**: Try using coordinates instead of city name, or use a more specific location (e.g., "City, Country")
- **Rate limit errors**: The free tier has limits; if you exceed them, wait a minute before trying again
