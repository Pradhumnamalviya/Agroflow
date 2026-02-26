/**
 * Weather API Test Utility
 * Run this in browser console to test weather API:
 * 
 * import { testWeatherAPI } from './services/weather-test';
 * testWeatherAPI('Delhi, India');
 */

import { fetchWeatherData, getWeatherData } from './weather';

export async function testWeatherAPI(location: string = 'Delhi, India') {
  console.log('=== Weather API Test ===');
  console.log('Location:', location);
  
  // Check environment variable
  const apiKey = (import.meta as any).env?.VITE_OPENWEATHER_API_KEY;
  console.log('API Key from env:', apiKey ? `${apiKey.substring(0, 8)}...` : 'NOT FOUND');
  
  try {
    console.log('\n1. Testing getWeatherData (with fallback)...');
    const result1 = await getWeatherData(location);
    console.log('✅ Result:', result1);
    
    if (apiKey && apiKey !== 'your_openweather_api_key_here') {
      console.log('\n2. Testing fetchWeatherData (direct API call)...');
      const result2 = await fetchWeatherData(location, apiKey);
      console.log('✅ Direct API Result:', result2);
    } else {
      console.log('\n⚠️ Skipping direct API test - API key not configured');
    }
    
    return { success: true, data: result1 };
  } catch (error: any) {
    console.error('❌ Test failed:', error.message);
    console.error('Full error:', error);
    return { success: false, error: error.message };
  }
}

// Make it available globally for easy testing
if (typeof window !== 'undefined') {
  (window as any).testWeatherAPI = testWeatherAPI;
}
