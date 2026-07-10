import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import ErrorBoundary from "./components/ErrorBoundary";
// Geist typography (Vercel/shadcn aesthetic)
import "@fontsource/geist-sans/300.css";
import "@fontsource/geist-sans/400.css";
import "@fontsource/geist-sans/500.css";
import "@fontsource/geist-sans/600.css";
import "@fontsource/geist-sans/700.css";
import "@fontsource/geist-mono/400.css";
import "@fontsource/geist-mono/500.css";
import "./index.css";
import "./styles/calendar-overrides.css";
import "tippy.js/dist/tippy.css";
import "./i18n";

const CYBAEM_SUPPORT_DOMAIN = "nova.cybaemtech.com";

if (
  typeof window !== "undefined" &&
  window.location.hostname !== CYBAEM_SUPPORT_DOMAIN &&
  /(^|\.)lovable\.app$/i.test(window.location.hostname) &&
  window.location.pathname.startsWith("/support/cybaemtech/")
) {
  window.location.replace(`https://${CYBAEM_SUPPORT_DOMAIN}${window.location.pathname}${window.location.search}${window.location.hash}`);
}

// Global error logging to surface silent failures
if (typeof window !== "undefined") {
  window.addEventListener("error", (event) => {
    console.error("[Global Error]", event.error || event.message, {
      source: event.filename,
      line: event.lineno,
      col: event.colno,
    });
  });
  window.addEventListener("unhandledrejection", (event) => {
    console.error("[Unhandled Promise Rejection]", event.reason);
  });
}

const isInIframe = (() => {
  try { return window.self !== window.top; } catch { return true; }
})();

const isPreviewHost =
  typeof window !== 'undefined' && (
    window.location.hostname.includes('id-preview--') ||
    window.location.hostname.includes('lovableproject.com') ||
    window.location.hostname.includes('lovable.app')
  );

const clearPreviewServiceWorkerCache = async () => {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  if (!isPreviewHost && !isInIframe) return;

  try {
    const registrations = await navigator.serviceWorker.getRegistrations();
    await Promise.all(registrations.map((registration) => registration.unregister()));

    if ('caches' in window) {
      const cacheKeys = await caches.keys();
      await Promise.all(cacheKeys.map((key) => caches.delete(key)));
    }
  } catch (error) {
    console.warn('Preview cache cleanup failed:', error);
  }
};

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);

void clearPreviewServiceWorkerCache();