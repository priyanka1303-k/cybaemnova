// CRM Nova — popup logic
const $ = (id) => document.getElementById(id);
const state = {
  token: null,
  user: null,
  meta: { tags: [], users: [], services: [] },
  selectedTagIds: new Set(),
  pageData: null,
};

// ---------- Storage ----------
async function loadAuth() {
  const { auth } = await chrome.storage.local.get("auth");
  if (auth?.token) {
    state.token = auth.token;
    state.user = auth.user;
  }
}
async function saveAuth(token, user) {
  state.token = token;
  state.user = user;
  await chrome.storage.local.set({ auth: { token, user } });
}
async function clearAuth() {
  state.token = null;
  state.user = null;
  await chrome.storage.local.remove("auth");
}

// ---------- API ----------
async function api(name, { method = "POST", body, auth = true } = {}) {
  const headers = {
    "Content-Type": "application/json",
    apikey: SUPABASE_ANON_KEY,
  };
  if (auth && state.token) headers.Authorization = `Bearer ${state.token}`;
  const res = await fetch(FN(name), {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error || `Request failed (${res.status})`);
  return data;
}

// ---------- UI helpers ----------
function show(el) { el.classList.remove("hidden"); }
function hide(el) { el.classList.add("hidden"); }
function setMsg(node, text, kind = "") {
  node.textContent = text || "";
  node.className = `msg ${kind}`;
}

// ---------- Auth ----------
async function login() {
  const email = $("email").value.trim();
  const password = $("password").value;
  if (!email || !password) return setMsg($("authMsg"), "Email and password required", "error");
  $("loginBtn").disabled = true;
  setMsg($("authMsg"), "Signing in…");
  try {
    const data = await api("extension-auth", { body: { action: "login", email, password }, auth: false });
    await saveAuth(data.token, data.user);
    await enterMain();
  } catch (e) {
    setMsg($("authMsg"), e.message || "Login failed", "error");
  } finally {
    $("loginBtn").disabled = false;
  }
}

async function logout() {
  await clearAuth();
  hide($("main"));
  show($("auth"));
  setMsg($("authMsg"), "");
}

// ---------- Main ----------
async function enterMain() {
  hide($("auth"));
  show($("main"));
  $("userLabel").textContent = state.user?.name || state.user?.email || "Signed in";
  try {
    const v = chrome.runtime.getManifest()?.version;
    const el = $("extVersion");
    if (el && v) el.textContent = `v${v}`;
  } catch {}
  await Promise.all([loadMeta(), capturePage()]);
}

async function loadMeta() {
  try {
    const data = await api("extension-meta", { method: "GET" });
    state.meta = {
      tags: data.tags || [],
      users: data.users || [],
      services: data.services || [],
    };
  } catch (e) {
    console.warn("meta load failed:", e);
  }
  renderPickers();
}

function renderPickers() {
  // Services
  const svc = $("service");
  svc.innerHTML = '<option value="">— Select service —</option>' +
    state.meta.services.map(s => `<option value="${escapeAttr(s)}">${escapeHtml(s)}</option>`).join("");
  // Users
  const asg = $("assignee");
  asg.innerHTML = '<option value="">— Unassigned —</option>' +
    state.meta.users.map(u => `<option value="${u.id}">${escapeHtml(u.name || u.email)}</option>`).join("");
  // Tags
  const tp = $("tagPicker");
  if (!state.meta.tags.length) {
    tp.innerHTML = '<span class="tag-empty">No tags available yet.</span>';
  } else {
    tp.innerHTML = state.meta.tags.map(t =>
      `<button type="button" class="tag-chip" data-id="${t.id}" style="${t.color ? `border-color:${t.color}` : ""}">${escapeHtml(t.name)}</button>`
    ).join("");
    tp.querySelectorAll(".tag-chip").forEach(btn => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.id;
        if (state.selectedTagIds.has(id)) {
          state.selectedTagIds.delete(id);
          btn.classList.remove("active");
        } else {
          state.selectedTagIds.add(id);
          btn.classList.add("active");
        }
      });
    });
  }
}

function escapeHtml(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function escapeAttr(s) { return escapeHtml(s); }

// ---------- Capture ----------
async function getActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

async function capturePage() {
  const tab = await getActiveTab();
  $("pageUrl").textContent = tab?.url || "";
  if (!tab?.id || !tab.url || !/^https?:\/\//i.test(tab.url)) {
    $("pageType").textContent = "Unsupported page (open a LinkedIn profile/post or a website)";
    setMsg($("status"), "Open a LinkedIn profile, post, or company website, then reopen.", "error");
    return;
  }
  let result;
  let lastErr = "";
  try {
    result = await chrome.tabs.sendMessage(tab.id, { action: "CRM_NOVA_CAPTURE" });
  } catch (e1) {
    lastErr = e1?.message || String(e1);
    // Content script not injected (e.g., page loaded before extension). Inject on demand.
    try {
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["content.js"] });
      // Give the content script a moment to bind its message listener
      await new Promise((r) => setTimeout(r, 350));
      result = await chrome.tabs.sendMessage(tab.id, { action: "CRM_NOVA_CAPTURE" });
    } catch (e2) {
      lastErr = e2?.message || String(e2);
      $("pageType").textContent = "Cannot read page";
      setMsg(
        $("status"),
        `Couldn't read this page. Reload the tab and reopen the extension. (${lastErr})`,
        "error"
      );
      return;
    }
  }
  if (!result?.ok) {
    $("pageType").textContent = "Capture failed";
    setMsg(
      $("status"),
      result?.error || "Couldn't extract data. Scroll the page to load content, then reopen.",
      "error"
    );
    return;
  }
  state.pageData = result.data;
  fillForm(result.data);
}

function fillForm(d) {
  $("pageType").textContent = labelForType(d.source);
  $("companyName").value = d.company_name || "";
  $("contactName").value = d.contact_name || "";
  $("contactTitle").value = d.contact_title || "";
  $("contactEmail").value = d.contact_email || "";
  $("contactPhone").value = d.contact_phone || "";
  $("website").value = d.website || "";
  $("contactLinkedin").value = d.contact_linkedin || "";
  $("industry").value = d.industry || "";
  $("location").value = d.location || "";
  if (d.description) $("notes").value = `Source: ${d.source_url}\n\n${d.description.slice(0, 600)}`;
  else $("notes").value = `Source: ${d.source_url}`;
}

function labelForType(t) {
  switch (t) {
    case "linkedin_profile": return "LinkedIn Profile";
    case "linkedin_company": return "LinkedIn Company";
    case "linkedin_job": return "LinkedIn Job";
    case "linkedin": return "LinkedIn";
    case "job_portal": return "Job Portal";
    case "directory": return "Directory";
    case "website": return "Website";
    default: return t || "Page";
  }
}

// ---------- Save ----------
async function save() {
  setMsg($("status"), "");
  hide($("dupBanner"));
  const payload = {
    company_name: $("companyName").value.trim(),
    primary_contact_name: $("contactName").value.trim(),
    primary_contact_title: $("contactTitle").value.trim(),
    primary_contact_email: $("contactEmail").value.trim(),
    primary_contact_phone: $("contactPhone").value.trim(),
    primary_contact_linkedin: $("contactLinkedin").value.trim(),
    website: $("website").value.trim(),
    industry: $("industry").value.trim(),
    city: $("location").value.trim(),
    notes: $("notes").value.trim(),
    service: $("service").value || null,
    assigned_to: $("assignee").value || null,
    tag_ids: Array.from(state.selectedTagIds),
    signals: state.pageData?.signals || [],
    source_url: state.pageData?.source_url || "",
  };
  if (!payload.company_name && !payload.primary_contact_name) {
    return setMsg($("status"), "Add at least a company or contact name.", "error");
  }
  $("saveBtn").disabled = true;
  setMsg($("status"), "Saving…");
  try {
    const res = await api("extension-capture", { body: payload });
    if (res.warning) {
      const banner = $("dupBanner");
      banner.classList.remove("error");
      banner.textContent = `⚠ ${res.warning}: ${res.existing_name}`;
      show(banner);
      setMsg($("status"), "Already in CRM — not duplicated.", "");
    } else {
      setMsg($("status"), `✅ Saved! Lead score: ${res.lead_score ?? "—"}`, "success");
      chrome.runtime.sendMessage({ action: "CRM_NOVA_BADGE", text: "✓", color: "#10b981" });
      state.selectedTagIds.clear();
      document.querySelectorAll(".tag-chip.active").forEach(el => el.classList.remove("active"));
    }
  } catch (e) {
    setMsg($("status"), e.message || "Save failed", "error");
    chrome.runtime.sendMessage({ action: "CRM_NOVA_BADGE", text: "!", color: "#ef4444" });
  } finally {
    $("saveBtn").disabled = false;
  }
}

// ========= Intent / AI insights / Bulk / Email =========
const handoffState = { intent: null, bulk: null };

async function loadHandoff() {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage({ action: "CRM_NOVA_GET_HANDOFF" }, (res) => {
      if (res?.intent) {
        handoffState.intent = res.intent;
        renderIntentPanel(res.intent);
      }
      if (res?.bulk) {
        handoffState.bulk = res.bulk;
        renderBulkPanel(res.bulk);
      }
      resolve();
    });
  });
}

function renderIntentPanel(intent) {
  const panel = $("intentPanel");
  $("intentAuthor").textContent = intent.author ? `From: ${intent.author}` : "";
  $("intentText").textContent = (intent.text || "").slice(0, 500);
  show(panel);
}

async function analyzeIntent() {
  if (!handoffState.intent) return;
  const btn = $("intentAnalyze");
  btn.disabled = true; btn.textContent = "Analyzing…";
  try {
    const r = await api("extension-ai", { body: {
      action: "intent",
      text: handoffState.intent.text,
      author: handoffState.intent.author,
    }});
    const v = r.result || {};
    $("intentScoreVal").textContent = v.intent_score ?? "—";
    $("intentService").textContent = v.suggested_service || v.service_required || "—";
    $("intentUrgency").textContent = v.urgency || "—";
    $("intentPriority").textContent = v.priority_tag || "—";
    $("intentSummary").textContent = v.summary || "";
    show($("intentScores")); show($("intentSummary"));
    handoffState.intent.analysis = v;
    // Pre-fill main form so "Save as Prospect" works
    if (v.suggested_service) {
      const opts = Array.from($("service").options);
      const match = opts.find((o) => o.value && o.value.toLowerCase().includes(String(v.suggested_service).toLowerCase().split(" ")[0]));
      if (match) $("service").value = match.value;
    }
    if (handoffState.intent.author) $("contactName").value = $("contactName").value || handoffState.intent.author;
    $("notes").value = `LinkedIn intent post:\n"${(handoffState.intent.text||"").slice(0,400)}"\n\nSource: ${handoffState.intent.url||""}\n${v.summary||""}`;
  } catch (e) {
    setMsg($("status"), e.message || "AI analysis failed", "error");
  } finally {
    btn.disabled = false; btn.textContent = "🧠 Analyze with AI";
  }
}

function clearIntent() {
  handoffState.intent = null;
  hide($("intentPanel"));
  chrome.runtime.sendMessage({ action: "CRM_NOVA_CLEAR_HANDOFF", kind: "intent" });
}

function renderBulkPanel(bulk) {
  const list = $("bulkList");
  $("bulkSummary").textContent = `${bulk.profiles.length} profile(s) selected`;
  list.innerHTML = bulk.profiles.map((p, i) => `
    <div class="bulk-row" data-i="${i}">
      <div style="flex:1">
        <div class="bulk-name">${escapeHtml(p.name || "(no name)")}</div>
        <div class="bulk-meta">${escapeHtml(p.title || "")} ${p.location ? "• " + escapeHtml(p.location) : ""}</div>
      </div>
    </div>
  `).join("");
  show($("bulkPanel"));
}

async function runBulkImport() {
  if (!handoffState.bulk) return;
  const btn = $("bulkImportBtn");
  btn.disabled = true; btn.textContent = "Importing…";
  setMsg($("bulkStatus"), "");
  try {
    const r = await api("extension-ai", { body: {
      action: "bulk_import",
      profiles: handoffState.bulk.profiles,
      tag_ids: Array.from(state.selectedTagIds),
      assigned_to: $("assignee").value || null,
    }});
    (r.results || []).forEach((row, i) => {
      const el = document.querySelector(`.bulk-row[data-i="${i}"]`);
      if (!el) return;
      if (row.duplicate) el.classList.add("dup");
      else if (row.status === "created") el.classList.add("created");
      else if (row.status === "failed") el.classList.add("failed");
    });
    const s = r.summary || {};
    setMsg($("bulkStatus"), `✅ ${s.created} created • ${s.duplicates} duplicates • ${s.skipped} skipped`, "success");
    chrome.runtime.sendMessage({ action: "CRM_NOVA_BADGE", text: String(s.created || 0), color: "#10b981" });
  } catch (e) {
    setMsg($("bulkStatus"), e.message || "Bulk import failed", "error");
  } finally {
    btn.disabled = false; btn.textContent = "📥 Import all";
  }
}

function clearBulk() {
  handoffState.bulk = null;
  hide($("bulkPanel"));
  chrome.runtime.sendMessage({ action: "CRM_NOVA_CLEAR_HANDOFF", kind: "bulk" });
}

async function showAIInsights() {
  const btn = $("aiInsightsBtn");
  btn.disabled = true; btn.textContent = "Thinking…";
  show($("aiInsights"));
  $("aiInsightsContent").innerHTML = '<p class="muted">Analyzing profile…</p>';
  try {
    // Try richer profile detail first
    const tab = await getActiveTab();
    let detail = state.pageData || {};
    try {
      const res = await chrome.tabs.sendMessage(tab.id, { action: "CRM_NOVA_PROFILE_DETAIL" });
      if (res?.ok) detail = res.data;
    } catch { /* fall back */ }
    const r = await api("extension-ai", { body: {
      action: "profile_summary",
      context: {
        name: $("contactName").value,
        title: $("contactTitle").value,
        company: $("companyName").value,
        location: $("location").value,
        about: detail.description || detail.about || "",
        experience: detail.experience || "",
      },
    }});
    const v = r.result || {};
    $("aiInsightsContent").innerHTML = `
      <h4>Who they are</h4><p>${escapeHtml(v.who_they_are || "—")}</p>
      <h4>What they need</h4><p>${escapeHtml(v.what_they_need || "—")}</p>
      <h4>Business potential</h4>
      <p><span class="potential ${v.business_potential || ''}">${escapeHtml(v.business_potential || "—")}</span> ${escapeHtml(v.potential_reason || "")}</p>
      <h4>Best-fit service</h4><p>${escapeHtml(v.best_fit_service || "—")}</p>
      <h4>Icebreaker</h4><p><em>${escapeHtml(v.icebreaker || "—")}</em></p>
      ${Array.isArray(v.talking_points) && v.talking_points.length ? `<h4>Talking points</h4><ul>${v.talking_points.map(t=>`<li>${escapeHtml(t)}</li>`).join("")}</ul>` : ""}
    `;
  } catch (e) {
    $("aiInsightsContent").innerHTML = `<p class="msg error">${escapeHtml(e.message || "AI failed")}</p>`;
  } finally {
    btn.disabled = false; btn.textContent = "🧠 AI Insights";
  }
}

async function showIntroEmail() {
  const btn = $("introEmailBtn");
  btn.disabled = true; btn.textContent = "Drafting…";
  show($("emailPreview"));
  $("emailSubject").value = "Drafting…"; $("emailBody").value = "";
  try {
    const r = await api("extension-ai", { body: {
      action: "email",
      context: {
        companyName: $("companyName").value,
        industry: $("industry").value,
        location: $("location").value,
        signals: state.pageData?.signals || [],
      },
    }});
    const txt = r.response || "";
    const m = txt.match(/subject:\s*(.+)/i);
    let subject = m ? m[1].trim() : `Quick intro — ${$("companyName").value || "your team"}`;
    let body = m ? txt.replace(/^[\s\S]*?subject:\s*.+\n+/i, "") : txt;
    const name = $("contactName").value;
    if (name) body = `Hi ${name.split(" ")[0]},\n\n${body.trim()}`;
    $("emailSubject").value = subject;
    $("emailBody").value = body.trim();
  } catch (e) {
    $("emailBody").value = e.message || "AI failed";
  } finally {
    btn.disabled = false; btn.textContent = "✉ Intro Email";
  }
}

function openMailto() {
  const to = $("contactEmail").value.trim();
  const subject = encodeURIComponent($("emailSubject").value || "");
  const body = encodeURIComponent($("emailBody").value || "");
  const url = `mailto:${to}?subject=${subject}&body=${body}`;
  chrome.tabs.create({ url });
}

async function copyEmail() {
  const text = `Subject: ${$("emailSubject").value}\n\n${$("emailBody").value}`;
  try { await navigator.clipboard.writeText(text); setMsg($("status"), "✅ Copied", "success"); }
  catch { setMsg($("status"), "Copy failed", "error"); }
}

// ========= Time Tracker =========
const tt = {
  context: { leads: [], deals: [], tasks: [] },
  active: null,
  tickHandle: null,
};

function fmtHMS(totalSec) {
  const s = Math.max(0, Math.floor(totalSec));
  const h = String(Math.floor(s / 3600)).padStart(2, "0");
  const m = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
  const sec = String(s % 60).padStart(2, "0");
  return `${h}:${m}:${sec}`;
}
function fmtDur(min) {
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return `${h}h ${m}m`;
}

function ttSetIdle() {
  $("ttClock").textContent = "00:00:00";
  $("ttClock").className = "tt-time";
  $("ttStatus").textContent = "Idle";
  $("ttForm").classList.remove("hidden");
  $("ttStartBtn").classList.remove("hidden");
  $("ttStopBtn").classList.add("hidden");
  if (tt.tickHandle) { clearInterval(tt.tickHandle); tt.tickHandle = null; }
  tt.active = null;
}
function ttSetRunning(timer) {
  tt.active = timer;
  $("ttForm").classList.add("hidden");
  $("ttStartBtn").classList.add("hidden");
  $("ttStopBtn").classList.remove("hidden");
  const label = `${timer.activity_type || "Tracking"}${timer.entity_name ? " · " + timer.entity_name : ""}`;
  $("ttStatus").textContent = timer.paused_at ? `Paused — ${label}` : `Tracking — ${label}`;
  $("ttClock").className = `tt-time ${timer.paused_at ? "paused" : "running"}`;
  if (tt.tickHandle) clearInterval(tt.tickHandle);
  const tick = () => {
    if (!tt.active) return;
    const startMs = new Date(tt.active.start_time).getTime();
    const endMs = tt.active.paused_at ? tt.active.paused_at : Date.now();
    $("ttClock").textContent = fmtHMS((endMs - startMs) / 1000);
  };
  tick();
  tt.tickHandle = setInterval(tick, 1000);
}

function ttRenderEntities() {
  const type = $("ttEntityType").value;
  const row = $("ttEntityRow");
  const sel = $("ttEntityId");
  if (type === "general") {
    row.classList.add("hidden");
    sel.innerHTML = "";
    return;
  }
  row.classList.remove("hidden");
  $("ttEntityLabel").textContent = type;
  const list = type === "lead" ? tt.context.leads
              : type === "deal" ? tt.context.deals
              : tt.context.tasks;
  if (!list.length) {
    sel.innerHTML = `<option value="">No ${type}s assigned to you</option>`;
  } else {
    sel.innerHTML = list.map(i =>
      `<option value="${i.id}" data-name="${escapeAttr(i.label)}">${escapeHtml(i.label)}${i.sub ? " — " + escapeHtml(i.sub) : ""}</option>`
    ).join("");
  }
}

async function ttLoadContext() {
  try {
    const data = await api("extension-time", { body: { action: "context" } });
    tt.context = { leads: data.leads || [], deals: data.deals || [], tasks: data.tasks || [] };
    ttRenderEntities();
  } catch (e) { console.warn("tt context", e); }
}

async function ttLoadStatus() {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage({ action: "TIMER_STATUS" }, (res) => {
      if (res?.ok && res.timer) ttSetRunning(res.timer);
      else ttSetIdle();
      resolve();
    });
  });
}

async function ttLoadToday() {
  try {
    const data = await api("extension-time", { body: { action: "today" } });
    $("ttTodayTotal").textContent = `${fmtDur(data.total_minutes || 0)} today`;
    const breakdown = data.breakdown || {};
    const keys = Object.keys(breakdown);
    if (keys.length) {
      $("ttBreakdown").classList.remove("hidden");
      $("ttBreakdown").innerHTML = keys.map(k =>
        `<div class="tt-row"><span>${escapeHtml(k)}</span><b>${fmtDur(breakdown[k])}</b></div>`
      ).join("");
    } else {
      $("ttBreakdown").classList.add("hidden");
    }
  } catch (e) { /* silent */ }
}

function ttStart() {
  const entityType = $("ttEntityType").value || "general";
  const activityType = $("ttActivity").value || "Client Work";
  let entityId = null, entityName = "";
  if (entityType !== "general") {
    const opt = $("ttEntityId").selectedOptions[0];
    if (!opt || !opt.value) {
      setMsg($("ttMsg"), `Pick a ${entityType} first.`, "error");
      return;
    }
    entityId = opt.value;
    entityName = opt.dataset.name || opt.textContent;
  }
  setMsg($("ttMsg"), "Starting…");
  $("ttStartBtn").disabled = true;
  chrome.runtime.sendMessage({
    action: "TIMER_START",
    entity_type: entityType,
    entity_id: entityId,
    entity_name: entityName,
    activity_type: activityType,
  }, (res) => {
    $("ttStartBtn").disabled = false;
    if (res?.ok) {
      setMsg($("ttMsg"), "");
      ttSetRunning({
        ...res.timer,
        entity_type: entityType,
        entity_id: entityId,
        entity_name: entityName,
        activity_type: activityType,
      });
    } else {
      setMsg($("ttMsg"), res?.error || "Failed to start", "error");
    }
  });
}

function ttStop() {
  setMsg($("ttMsg"), "Stopping…");
  $("ttStopBtn").disabled = true;
  chrome.runtime.sendMessage({ action: "TIMER_STOP" }, (res) => {
    $("ttStopBtn").disabled = false;
    if (res?.ok) {
      const mins = res.stopped?.duration_minutes ?? 0;
      setMsg($("ttMsg"), `✅ Logged ${fmtDur(mins)} to CRM`, "success");
      ttSetIdle();
      ttLoadToday();
    } else {
      setMsg($("ttMsg"), res?.error || "Failed to stop", "error");
      ttSetIdle();
    }
  });
}

// ---------- Boot ----------
document.addEventListener("DOMContentLoaded", async () => {
  await loadAuth();
  if (state.token) {
    await enterMain();
    await loadHandoff();
    ttLoadStatus();
    ttLoadContext();
    ttLoadToday();
  }
  $("loginBtn").addEventListener("click", login);
  $("logoutBtn").addEventListener("click", logout);
  $("saveBtn").addEventListener("click", save);
  $("password").addEventListener("keydown", (e) => { if (e.key === "Enter") login(); });

  $("intentDismiss")?.addEventListener("click", clearIntent);
  $("intentAnalyze")?.addEventListener("click", analyzeIntent);
  $("intentSaveProspect")?.addEventListener("click", () => {
    if (handoffState.intent?.author) $("contactName").value = $("contactName").value || handoffState.intent.author;
    save();
  });
  $("bulkDismiss")?.addEventListener("click", clearBulk);
  $("bulkImportBtn")?.addEventListener("click", runBulkImport);
  $("aiInsightsBtn")?.addEventListener("click", showAIInsights);
  $("aiInsightsDismiss")?.addEventListener("click", () => hide($("aiInsights")));
  $("introEmailBtn")?.addEventListener("click", showIntroEmail);
  $("emailDismiss")?.addEventListener("click", () => hide($("emailPreview")));
  $("emailOpenBtn")?.addEventListener("click", openMailto);
  $("emailCopyBtn")?.addEventListener("click", copyEmail);

  $("ttEntityType")?.addEventListener("change", ttRenderEntities);
  $("ttStartBtn")?.addEventListener("click", ttStart);
  $("ttStopBtn")?.addEventListener("click", ttStop);
});
