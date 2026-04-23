// CRM Nova — background service worker (MV3)
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === "install") {
    console.log("CRM Nova extension installed");
  }
});

// In-memory hand-off so the popup can pick up payloads from content scripts.
const handoff = {
  intent: null,    // { author, text, url, source }
  bulk: null,      // [{ name, title, location, linkedin }]
};

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg?.action === "CRM_NOVA_BADGE") {
    chrome.action.setBadgeText({ text: msg.text || "✓" });
    chrome.action.setBadgeBackgroundColor({ color: msg.color || "#10b981" });
    setTimeout(() => chrome.action.setBadgeText({ text: "" }), 2500);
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
    sendResponse?.({ ok: true });
    return true;
  }
});
