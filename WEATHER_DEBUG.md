# Weather API Debugging Guide

If weather data is not showing real-time data, follow these steps:

## Step 1: Verify API Key is Set

1. Check `.env.local` file contains:
   ```
   VITE_OPENWEATHER_API_KEY=your_actual_api_key_here
   ```

2. **IMPORTANT**: Restart your development server after changing `.env.local`
   - Stop the server (Ctrl+C)
   - Start it again (`npm run dev` or `yarn dev`)

## Step 2: Check Browser Console

Open browser DevTools (F12) and check the Console tab. You should see logs like:
- `[Weather Service] API Key check: ...`
- `[Weather Service] Fetching weather for: ...`
- `[Weather Service] Successfully fetched weather: ...`

If you see errors, note the error message.

## Step 3: Test API Directly

In the browser console, run:
```javascript
// Check if API key is accessible
console.log('API Key:', import.meta.env.VITE_OPENWEATHER_API_KEY);

// Test weather fetch
import('./services/weather-test').then(m => {
  m.testWeatherAPI('Delhi, India');
});
```

## Step 4: Common Issues

### Issue: "API_KEY_NOT_CONFIGURED"
**Solution**: 
- Make sure `.env.local` has `VITE_OPENWEATHER_API_KEY=...`
- Restart dev server
- Check the key doesn't have quotes around it

### Issue: "Invalid OpenWeatherMap API key"
**Solution**: 
- Verify your API key at https://home.openweathermap.org/api_keys
- Make sure you copied the entire key
- Check for extra spaces

### Issue: "Location not found"
**Solution**: 
- Try using coordinates: `"28.6139, 77.2090"`
- Or use format: `"City, Country"` (e.g., "Delhi, India")

### Issue: API key shows as undefined
**Solution**:
- Vite only exposes variables prefixed with `VITE_`
- Make sure variable name starts with `VITE_`
- Restart dev server after adding/changing env vars

## Step 5: Verify API is Working

Test the API directly:
```bash
curl "https://api.openweathermap.org/data/2.5/weather?q=Delhi,India&appid=YOUR_API_KEY&units=metric"
```

Replace `YOUR_API_KEY` with your actual key. You should get JSON weather data.

## Step 6: Check Network Tab

1. Open DevTools → Network tab
2. Refresh the Dashboard
3. Look for requests to `api.openweathermap.org`
4. Check the response status and data

## Visual Indicators

- ✅ **Green checkmark**: Weather data fetched successfully
- ⚠️ **Yellow warning**: Using fallback data (check console for error)
- 🔄 **Spinning icon**: Currently fetching weather data
- **"Updated Xm ago"**: Shows when weather was last refreshed

## Still Not Working?

1. Check the browser console for detailed error messages
2. Verify your OpenWeatherMap account is active
3. Check if you've exceeded API rate limits
4. Try a different location format
5. Verify your internet connection
