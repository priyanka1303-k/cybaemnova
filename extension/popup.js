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
    $("pageType").textContent = "Unsupported page";
    return;
  }
  let result;
  try {
    result = await chrome.tabs.sendMessage(tab.id, { action: "CRM_NOVA_CAPTURE" });
  } catch {
    // Content script not injected (e.g., page loaded before extension). Inject on demand.
    try {
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["content.js"] });
      result = await chrome.tabs.sendMessage(tab.id, { action: "CRM_NOVA_CAPTURE" });
    } catch (e) {
      $("pageType").textContent = "Cannot read page";
      return;
    }
  }
  if (!result?.ok) {
    $("pageType").textContent = "Capture failed";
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

// ---------- Boot ----------
document.addEventListener("DOMContentLoaded", async () => {
  await loadAuth();
  if (state.token) await enterMain();
  $("loginBtn").addEventListener("click", login);
  $("logoutBtn").addEventListener("click", logout);
  $("saveBtn").addEventListener("click", save);
  $("password").addEventListener("keydown", (e) => { if (e.key === "Enter") login(); });
});
