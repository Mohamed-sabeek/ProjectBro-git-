import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'

import * as Sentry from "@sentry/react"
import './index.css'
import App from './App.jsx'
import { HelmetProvider } from 'react-helmet-async'
import { AuthProvider } from "./context/AuthContext";

Sentry.init({
  dsn: import.meta.env.VITE_SENTRY_DSN, // ⚠️ REPLACE WITH YOUR ACTUAL DSN
  integrations: [
    Sentry.browserTracingIntegration(),
    Sentry.replayIntegration(),
  ],
  tracesSampleRate: import.meta.env.MODE === "production" ? 0.1 : 1.0,
  replaysSessionSampleRate: 0.1,
  replaysOnErrorSampleRate: 1.0,
});

// --- 📊 Production Monitoring: Global Error Listeners ---
if (import.meta.env.PROD) {
  window.addEventListener("unhandledrejection", (event) => {
    Sentry.captureException(event.reason);
    console.error("Unhandled Promise Rejection:", event.reason);
  });

  window.addEventListener("error", (event) => {
    if (event.error) {
      Sentry.captureException(event.error);
    }
    console.error("Global Error Caught:", event.message);
  });
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Sentry.ErrorBoundary fallback={<div className="text-white text-center p-10"><h2>An error has occurred.</h2><p>Our team has been notified.</p></div>}>
      <BrowserRouter>
        <HelmetProvider>
          <AuthProvider>
            <App />
          </AuthProvider>
        </HelmetProvider>
      </BrowserRouter>
    </Sentry.ErrorBoundary>
  </StrictMode>,
)
