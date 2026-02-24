import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { getFunctions } from "firebase/functions";
import { getAnalytics, isSupported } from "firebase/analytics";
import { initializeAppCheck, ReCaptchaV3Provider, getToken } from "firebase/app-check";

/* =====================================================
   🔥 ENABLE APP CHECK DEBUG MODE (DEV ONLY)
   ===================================================== */
if (import.meta.env.DEV) {
  self.FIREBASE_APPCHECK_DEBUG_TOKEN = import.meta.env.VITE_APP_CHECK_DEBUG_TOKEN;
}

/* =====================================================
   🔐 FIREBASE CONFIG (Using Vite Environment Variables)
   ===================================================== */
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

/* =====================================================
   🚀 INITIALIZE FIREBASE APP
   ===================================================== */
const app = initializeApp(firebaseConfig);

/* =====================================================
   🔐 INITIALIZE APP CHECK
   ===================================================== */
const appCheck = initializeAppCheck(app, {
  provider: new ReCaptchaV3Provider(
    import.meta.env.VITE_RECAPTCHA_SITE_KEY
  ),
  isTokenAutoRefreshEnabled: true,
});

// Warm up the token to prevent race conditions on initial load
getToken(appCheck).catch(console.error);

/* =====================================================
   📊 INITIALIZE ANALYTICS (Only if supported)
   ===================================================== */
let analytics = null;
isSupported().then((yes) => {
  if (yes) {
    analytics = getAnalytics(app);
  }
});

/* =====================================================
   📦 EXPORT SERVICES
   ===================================================== */
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export const functions = getFunctions(app, "us-central1");

// 🌐 GOOGLE AUTH PROVIDER
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

export { analytics };