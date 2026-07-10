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

// Server-assisted redirect: if a support link opens on a Lovable preview origin,
// look up the tenant's canonical hosted support domain and jump to it before the
// app renders. Ensures previously sent preview ticket URLs land on the correct host.
const SUPPORT_PATH_RE = /^\/support\/([^/]+)(\/.*)?$/i;
const isLovablePreviewHost = (host: string) =>
  /(^|\.)lovable\.app$/i.test(host) || /(^|\.)lovableproject\.com$/i.test(host);

if (typeof window !== "undefined" && isLovablePreviewHost(window.location.hostname)) {
  const match = window.location.pathname.match(SUPPORT_PATH_RE);
  if (match) {
    const slug = match[1];
    const rest = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    const cacheKey = `support-domain:${slug}`;
    const cached = (() => {
      try { return localStorage.getItem(cacheKey) || ""; } catch { return ""; }
    })();

    const doRedirect = (host: string) => {
      const clean = host.replace(/^https?:\/\//i, "").replace(/\/$/, "");
      if (!clean || isLovablePreviewHost(clean)) return;
      window.location.replace(`https://${clean}${rest}`);
    };

    if (cached) {
      doRedirect(cached);
    } else {
      const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
      const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;
      if (SUPABASE_URL && SUPABASE_KEY) {
        fetch(`${SUPABASE_URL}/functions/v1/support-portal`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            apikey: SUPABASE_KEY,
            Authorization: `Bearer ${SUPABASE_KEY}`,
          },
          body: JSON.stringify({ action: "resolve_domain", slug }),
        })
          .then((r) => (r.ok ? r.json() : null))
          .then((data) => {
            const host = data?.domain as string | undefined;
            if (host) {
              try { localStorage.setItem(cacheKey, host); } catch { /* ignore */ }
              doRedirect(host);
            }
          })
          .catch(() => { /* fall through to preview */ });
      }
    }
  }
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