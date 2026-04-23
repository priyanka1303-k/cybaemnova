// CRM Nova — background service worker (MV3)
// Handles: lead-capture handoff, time-tracker session, idle detection, periodic API ping.

importScripts("config.js");

const TIMER_KEY = "crmNovaTimer"; // { id, start_time, entity_type, entity_id, entity_name, activity_type, paused_at, paused_total_ms }
const IDLE_THRESHOLD_SEC = 300;   // 5 minutes
const HEARTBEAT_ALARM = "crmNovaHeartbeat";

chrome.runtime.onInstalled.addListener(() => {
  chrome.idle.setDetectionInterval?.(IDLE_THRESHOLD_SEC);
  chrome.alarms.create(HEARTBEAT_ALARM, { periodInMinutes: 1 });
});

chrome.runtime.onStartup?.addListener(() => {
  chrome.idle.setDetectionInterval?.(IDLE_THRESHOLD_SEC);
  chrome.alarms.create(HEARTBEAT_ALARM, { periodInMinutes: 1 });
});

// ---------- helpers ----------
async function getAuth() {
  const { auth } = await chrome.storage.local.get("auth");
  return auth || null;
}
async function getTimer() {
  const o = await chrome.storage.local.get(TIMER_KEY);
  return o[TIMER_KEY] || null;
}
async function setTimer(t) {
  if (!t) return chrome.storage.local.remove(TIMER_KEY);
  await chrome.storage.local.set({ [TIMER_KEY]: t });
}

function fnUrl(name) {
  // FN(name) is defined in config.js (popup context). Reconstruct here.
  return `https://${SUPABASE_PROJECT_ID}.functions.supabase.co/${name}`;
}

async function timeApi(body) {
  const auth = await getAuth();
  if (!auth?.token) throw new Error("Not signed in");
  const res = await fetch(fnUrl("extension-time"), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${auth.token}`,
    },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error || `Request failed (${res.status})`);
  return data;
}

function setTimerBadge(running) {
  if (running) {
    chrome.action.setBadgeText({ text: "●" });
    chrome.action.setBadgeBackgroundColor({ color: "#10b981" });
  } else {
    chrome.action.setBadgeText({ text: "" });
  }
}

// ---------- handoff (lead capture / bulk) ----------
const handoff = { intent: null, bulk: null };

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  // Existing lead capture flows
  if (msg?.action === "CRM_NOVA_BADGE") {
    chrome.action.setBadgeText({ text: msg.text || "✓" });
    chrome.action.setBadgeBackgroundColor({ color: msg.color || "#10b981" });
    setTimeout(() => {
      // Restore timer badge if a timer is running
      getTimer().then((t) => setTimerBadge(!!t && !t.paused_at));
    }, 2500);
    return;
  }
  if (msg?.action === "CRM_NOVA_INTENT_CAPTURE") {
    handoff.intent = { ...msg.payload, capturedAt: Date.now() };
    chrome.action.setBadgeText({ text: "!" });
    chrome.action.setBadgeBackgroundColor({ color: "#6366f1" });
    chrome.storage.session?.set?.({ pendingIntent: handoff.intent });
    if (chrome.action.openPopup) chrome.action.openPopup().catch(() => {});
    sendResponse?.({ ok: true });
    return true;
  }
  if (msg?.action === "CRM_NOVA_BULK_PREVIEW") {
    handoff.bulk = { profiles: msg.profiles || [], capturedAt: Date.now() };
    chrome.action.setBadgeText({ text: String(Math.min(99, (msg.profiles || []).length)) });
    chrome.action.setBadgeBackgroundColor({ color: "#8b5cf6" });
    chrome.storage.session?.set?.({ pendingBulk: handoff.bulk });
    if (chrome.action.openPopup) chrome.action.openPopup().catch(() => {});
    sendResponse?.({ ok: true });
    return true;
  }
  if (msg?.action === "CRM_NOVA_GET_HANDOFF") {
    sendResponse({ ok: true, intent: handoff.intent, bulk: handoff.bulk });
    return true;
  }
  if (msg?.action === "CRM_NOVA_CLEAR_HANDOFF") {
    if (msg.kind === "intent") handoff.intent = null;
    if (msg.kind === "bulk") handoff.bulk = null;
    chrome.action.setBadgeText({ text: "" });
    getTimer().then((t) => setTimerBadge(!!t && !t.paused_at));
    sendResponse?.({ ok: true });
    return true;
  }

  // ----- Time Tracker messages -----
  if (msg?.action === "TIMER_START") {
    (async () => {
      try {
        const data = await timeApi({
          action: "start",
          entity_type: msg.entity_type || "general",
          entity_id: msg.entity_id || null,
          entity_name: msg.entity_name || "",
          activity_type: msg.activity_type || "Client Work",
        });
        const t = {
          id: data.active.id,
          start_time: data.active.start_time,
          entity_type: msg.entity_type || "general",
          entity_id: msg.entity_id || null,
          entity_name: msg.entity_name || "",
          activity_type: msg.activity_type || "Client Work",
          paused_at: null,
          paused_total_ms: 0,
        };
        await setTimer(t);
        setTimerBadge(true);
        sendResponse?.({ ok: true, timer: t });
      } catch (e) {
        sendResponse?.({ ok: false, error: e.message });
      }
    })();
    return true;
  }

  if (msg?.action === "TIMER_STOP") {
    (async () => {
      try {
        const t = await getTimer();
        const id = t?.id;
        const data = await timeApi({ action: "stop", id });
        await setTimer(null);
        setTimerBadge(false);
        sendResponse?.({ ok: true, stopped: data.stopped });
      } catch (e) {
        // Best-effort: clear local timer to avoid stuck state
        await setTimer(null);
        setTimerBadge(false);
        sendResponse?.({ ok: false, error: e.message });
      }
    })();
    return true;
  }

  if (msg?.action === "TIMER_STATUS") {
    (async () => {
      const t = await getTimer();
      sendResponse?.({ ok: true, timer: t });
    })();
    return true;
  }
});

// ---------- Idle detection: pause/resume the active timer ----------
chrome.idle?.onStateChanged?.addListener(async (state) => {
  const t = await getTimer();
  if (!t) return;
  if (state === "idle" || state === "locked") {
    if (!t.paused_at) {
      t.paused_at = Date.now();
      await setTimer(t);
      setTimerBadge(false);
      // Stop the server-side running entry so duration is captured cleanly
      try { await timeApi({ action: "stop", id: t.id }); } catch { /* ignore */ }
    }
  } else if (state === "active") {
    if (t.paused_at) {
      // Resume by starting a fresh server entry; keep cumulative tracking client-side
      const elapsedPaused = Date.now() - t.paused_at;
      t.paused_total_ms = (t.paused_total_ms || 0) + elapsedPaused;
      t.paused_at = null;
      try {
        const data = await timeApi({
          action: "start",
          entity_type: t.entity_type,
          entity_id: t.entity_id,
          entity_name: t.entity_name,
          activity_type: t.activity_type,
        });
        t.id = data.active.id;
        t.start_time = data.active.start_time;
      } catch { /* keep local */ }
      await setTimer(t);
      setTimerBadge(true);
    }
  }
});

// ---------- Heartbeat: keep things tidy & ensure badge stays accurate ----------
chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name !== HEARTBEAT_ALARM) return;
  const t = await getTimer();
  setTimerBadge(!!t && !t.paused_at);
});
