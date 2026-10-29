import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyBnNXnErToTMn2bMvCVeyD-UdehIdTiw_A",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "hopeful-geography-ls7sz.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "hopeful-geography-ls7sz",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "hopeful-geography-ls7sz.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "942697300489",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:942697300489:web:0ba03ed8883e86baab2ed8",
};

// Singleton initialization for Client Firebase
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

const databaseId = import.meta.env.VITE_FIREBASE_DATABASE_ID || "ai-studio-placementassista-3376e46b-cb0d-4611-9a5e-b57533b5f961";
const db = getFirestore(app, databaseId);
const auth = getAuth(app);

// Configure Google Auth Provider
const googleProvider = new GoogleAuthProvider();
googleProvider.addScope("profile");
googleProvider.addScope("email");
googleProvider.setCustomParameters({ prompt: "select_account" });

export { app, db, auth, googleProvider };
