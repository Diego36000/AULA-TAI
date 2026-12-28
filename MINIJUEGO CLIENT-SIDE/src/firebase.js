import { getAuth } from "firebase/auth";
import { initializeApp } from "firebase/app";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};

if (Object.values(firebaseConfig).some(value => !value)) {
  throw new Error("Configura VITE_FIREBASE_* en MINIJUEGO CLIENT-SIDE/.env.local.");
}

const firebaseApp = initializeApp(firebaseConfig);
export const auth = getAuth(firebaseApp);
