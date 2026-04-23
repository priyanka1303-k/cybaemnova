// CRM Nova — background service worker (MV3)
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === "install") {
    console.log("CRM Nova extension installed");
  }
});

// Allow popup to flash a badge after save
chrome.runtime.onMessage.addListener((msg) => {
  if (msg?.action === "CRM_NOVA_BADGE") {
    chrome.action.setBadgeText({ text: msg.text || "✓" });
    chrome.action.setBadgeBackgroundColor({ color: msg.color || "#10b981" });
    setTimeout(() => chrome.action.setBadgeText({ text: "" }), 2500);
  }
});
