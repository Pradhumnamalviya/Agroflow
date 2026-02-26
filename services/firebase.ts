
// import { initializeApp, getApps, getApp } from "https://esm.sh/firebase@10.8.0/app";
// import { getDatabase, ref, onValue, off } from "https://esm.sh/firebase@10.8.0/database";
// import { FirebaseSettings } from "../types";

// export function subscribeToMoisture(
//   settings: FirebaseSettings,
//   onUpdate: (moisture: number) => void
// ) {
//   if (!settings.enabled || !settings.databaseURL || !settings.deviceId) {
//     return () => {};
//   }

//   const firebaseConfig = {
//     apiKey: settings.apiKey,
//     databaseURL: settings.databaseURL,
//     projectId: settings.projectId,
//   };

//   try {
//     const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
//     const db = getDatabase(app);
    
//     // Assuming ESP32 sends to path: sensors/{deviceId}/moisture
//     const moistureRef = ref(db, `sensors/${settings.deviceId}/moisture`);

//     const unsubscribe = onValue(moistureRef, (snapshot) => {
//       const value = snapshot.val();
//       if (typeof value === 'number') {
//         onUpdate(value);
//       } else if (typeof value === 'string') {
//         const parsed = parseFloat(value);
//         if (!isNaN(parsed)) onUpdate(parsed);
//       }
//     });

//     return () => off(moistureRef, "value", unsubscribe);
//   } catch (error) {
//     console.error("Firebase subscription error:", error);
//     return () => {};
//   }
// }

import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getDatabase, ref, onValue } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js";
import { FirebaseSettings } from "../types";

export function subscribeToMoisture(
  settings: FirebaseSettings,
  onUpdate: (moisture: number) => void
) {
  // 1. Safety Check
  if (!settings.enabled || !settings.databaseURL || !settings.deviceId) {
    console.warn("Firebase is disabled or missing configuration.");
    return () => {};
  }

  const firebaseConfig = {
    apiKey: settings.apiKey,
    databaseURL: settings.databaseURL,
    projectId: settings.projectId,
  };

  try {
    // 2. Initialize App (preventing duplicate app errors)
    const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
    const db = getDatabase(app);
    
    // 3. Reference to your ESP32 data path
    const moistureRef = ref(db, `sensors/${settings.deviceId}/moisture`);

    // 4. Real-time Listener
    const unsubscribe = onValue(moistureRef, (snapshot) => {
      const value = snapshot.val();
      
      if (typeof value === 'number') {
        onUpdate(value);
      } else if (typeof value === 'string') {
        const parsed = parseFloat(value);
        if (!isNaN(parsed)) onUpdate(parsed);
      }
    }, (error) => {
      console.error("Firebase Permission/Network Error:", error);
    });

    // 5. Return the cleanup function
    return unsubscribe; 
  } catch (error) {
    console.error("Critical Firebase Initialization Error:", error);
    return () => {};
  }
}