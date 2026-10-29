import { initializeApp, getApps, cert, App } from "firebase-admin/app";
import { getAuth, Auth } from "firebase-admin/auth";
import { getFirestore, Firestore } from "firebase-admin/firestore";
import { getServerEnv } from "./env";

let adminApp: App | null = null;

export function getFirebaseAdmin(): App {
  const existingApps = getApps();
  if (existingApps.length > 0 && existingApps[0]) {
    return existingApps[0];
  }

  if (adminApp) {
    return adminApp;
  }

  const env = getServerEnv();
  const serviceAccountBase64 = env.FIREBASE_SERVICE_ACCOUNT_BASE64;

  if (serviceAccountBase64) {
    try {
      const decodedJson = Buffer.from(serviceAccountBase64, "base64").toString("utf-8");
      const serviceAccount = JSON.parse(decodedJson);

      if (serviceAccount.private_key) {
        serviceAccount.private_key = serviceAccount.private_key.replace(/\\n/g, "\n");
      }

      adminApp = initializeApp({
        credential: cert(serviceAccount),
        projectId: serviceAccount.project_id || "hopeful-geography-ls7sz",
      });
      return adminApp;
    } catch (err) {
      console.warn("[Firebase Admin Warning] Failed to parse FIREBASE_SERVICE_ACCOUNT_BASE64:", err);
    }
  }

  // Fallback: initialize with project ID
  adminApp = initializeApp({
    projectId: process.env.VITE_FIREBASE_PROJECT_ID || "hopeful-geography-ls7sz",
  });

  return adminApp;
}

export function getAdminAuth(): Auth {
  const app = getFirebaseAdmin();
  return getAuth(app);
}

export function getAdminFirestore(): Firestore {
  const app = getFirebaseAdmin();
  const dbId = process.env.VITE_FIREBASE_DATABASE_ID || "ai-studio-placementassista-3376e46b-cb0d-4611-9a5e-b57533b5f961";
  try {
    return getFirestore(app, dbId);
  } catch {
    return getFirestore(app);
  }
}
