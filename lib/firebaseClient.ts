import { getApps, initializeApp, type FirebaseApp } from "firebase/app";
import {
  getToken,
  initializeAppCheck,
  ReCaptchaV3Provider,
  type AppCheck,
} from "firebase/app-check";
import { getAuth, type Auth } from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";
import { getStorage, type FirebaseStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

let appCheckInitialized = false;
let appCheckInstance: AppCheck | null = null;

type AppCheckDebugGlobal = typeof globalThis & {
  FIREBASE_APPCHECK_DEBUG_TOKEN?: boolean | string;
};

function appCheckSiteKey(): string | null {
  const siteKey = process.env.NEXT_PUBLIC_FIREBASE_APPCHECK_SITE_KEY?.trim();
  return siteKey || null;
}

export function appCheckDebugToken(): boolean | string | null {
  // Debug tokens are for local development. In a production build they replace
  // the real reCAPTCHA check, so every visitor would fail verification.
  if (process.env.NODE_ENV === "production") return null;

  const token = process.env.NEXT_PUBLIC_FIREBASE_APPCHECK_DEBUG_TOKEN?.trim();

  if (!token || token === "0" || token.toLowerCase() === "false") {
    return null;
  }

  return token.toLowerCase() === "true" ? true : token;
}

export function getFirebaseClientApp(): FirebaseApp {
  const existingApp = getApps()[0];
  return existingApp ?? initializeApp(firebaseConfig);
}

export function initializeFirebaseAppCheck(): AppCheck | null {
  if (typeof window === "undefined" || appCheckInitialized) {
    return appCheckInstance;
  }

  const siteKey = appCheckSiteKey();
  if (!siteKey) {
    return null;
  }

  const debugToken = appCheckDebugToken();
  if (debugToken) {
    (globalThis as AppCheckDebugGlobal).FIREBASE_APPCHECK_DEBUG_TOKEN = debugToken;
  }

  try {
    appCheckInstance = initializeAppCheck(getFirebaseClientApp(), {
      provider: new ReCaptchaV3Provider(siteKey),
      isTokenAutoRefreshEnabled: true,
    });
    appCheckInitialized = true;
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (!message.includes("already initialized") && !message.includes("already-initialized")) {
      console.error("[firebase] App Check initialization failed.", error);
    }
    appCheckInitialized = true;
  }

  return appCheckInstance;
}

const APP_CHECK_TOKEN_TIMEOUT_MS = 4000;

/**
 * Request headers for calls to first-party APIs that verify App Check
 * (currently POST /api/forms). Never throws and never blocks for long: if App
 * Check is not configured, or the token cannot be fetched in time, the header
 * is simply omitted and the server decides what to do (see lib/appCheck.ts).
 */
export async function getAppCheckHeaders(): Promise<Record<string, string>> {
  const appCheck = initializeFirebaseAppCheck();
  if (!appCheck) return {};

  try {
    const result = await Promise.race([
      getToken(appCheck, false),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), APP_CHECK_TOKEN_TIMEOUT_MS)),
    ]);
    return result?.token ? { "X-Firebase-AppCheck": result.token } : {};
  } catch (error) {
    console.warn("[firebase] Could not obtain an App Check token.", error);
    return {};
  }
}

export function getFirebaseAuth(): Auth {
  initializeFirebaseAppCheck();
  return getAuth(getFirebaseClientApp());
}

export function getFirebaseFirestore(): Firestore {
  initializeFirebaseAppCheck();
  return getFirestore(getFirebaseClientApp());
}

export function getFirebaseStorage(): FirebaseStorage {
  initializeFirebaseAppCheck();
  return getStorage(getFirebaseClientApp());
}
