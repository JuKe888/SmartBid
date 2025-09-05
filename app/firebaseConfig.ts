import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyB0eMwtzyZ8koJvpCDNI4w881AHEv8Z8b0",
  authDomain: "smartbid-661b4.firebaseapp.com",
  projectId: "smartbid-661b4",
  storageBucket: "smartbid-661b4.firebasestorage.app",
  messagingSenderId: "666434768523",
  appId: "1:666434768523:web:f402e05adf2c8cc77c0e8e",
  measurementId: "G-6Y3F2SVY9Y"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
