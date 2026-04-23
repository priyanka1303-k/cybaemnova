// CRM Nova — LinkedIn intent scanner & bulk-capture overlay.
// Runs only on linkedin.com. Scans visible feed posts for buying-intent
// keywords and adds a "Capture Lead" badge. On search/Sales Navigator pages,
// adds a checkbox per profile card and a floating "Import Selected" toolbar.
(function () {
  if (!/linkedin\.com$/i.test(location.hostname) && !/\.linkedin\.com$/i.test(location.hostname)) return;

  const INTENT_PATTERNS = [
    /\blooking for\b/i,
    /\blooking to hire\b/i,
    /\bneed help (with|on)\b/i,
    /\bneed a\b.*\b(agency|partner|vendor|developer|designer|consultant)\b/i,
    /\bsuggest(ions)?\b.*\b(agency|partner|vendor|tool|software|service)\b/i,
    /\bany recommendations?\b/i,
    /\bcan anyone recommend\b/i,
    /\brecommend(ation)? for\b/i,
    /\bhiring (for|a)\b/i,
    /\bwe['']?re hiring\b/i,
    /\bopen role\b/i,
    /\bin (the )?market for\b/i,
    /\brfp\b|\brfq\b/i,
    /\bdm me\b.*\b(price|quote|proposal)\b/i,
  ];

  const SCAN_THROTTLE_MS = 1200;
  let pending = false;
  let lastRun = 0;

  function text(el) { return ((el && (el.innerText || el.textContent)) || "").trim(); }

  function findIntentMatch(t) {
    if (!t || t.length < 30) return null;
    for (const re of INTENT_PATTERNS) {
      const m = t.match(re);
      if (m) return m[0];
    }
    return null;
  }

  function getPostAuthor(post) {
    const a =
      post.querySelector(".update-components-actor__title span[aria-hidden='true']") ||
      post.querySelector(".feed-shared-actor__name") ||
      post.querySelector(".update-components-actor__name");
    return text(a);
  }

  function getPostText(post) {
    const t =
      post.querySelector(".feed-shared-update-v2__description") ||
      post.querySelector(".update-components-text") ||
      post.querySelector(".feed-shared-text");
    return text(t).slice(0, 2000);
  }

  function getPostLink(post) {
    const a = post.querySelector("a[href*='/feed/update/']") || post.querySelector("a[href*='activity-']");
    return a ? a.href.split("?")[0] : "";
  }

  function decorateFeedPost(post) {
    if (post.dataset.crmNovaScanned === "1") return;
    post.dataset.crmNovaScanned = "1";
    const body = getPostText(post);
    const matched = findIntentMatch(body);
    if (!matched) return;

    post.classList.add("crm-nova-intent-post");

    const badge = document.createElement("div");
    badge.className = "crm-nova-intent-badge";
    badge.innerHTML = `
      <span class="crm-nova-dot"></span>
      <span class="crm-nova-label">High-intent: "${matched.slice(0, 40)}"</span>
      <button type="button" class="crm-nova-capture">⚡ Capture Lead</button>
    `;
    post.prepend(badge);

    badge.querySelector(".crm-nova-capture").addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      const payload = {
        author: getPostAuthor(post),
        text: body,
        url: getPostLink(post) || location.href,
        source: "linkedin_feed",
      };
      chrome.runtime.sendMessage({ action: "CRM_NOVA_INTENT_CAPTURE", payload }, () => {
        badge.classList.add("captured");
        const btn = badge.querySelector(".crm-nova-capture");
        if (btn) btn.textContent = "✓ Sent to popup";
      });
    });
  }

  function scanFeed() {
    const posts = document.querySelectorAll(
      ".feed-shared-update-v2, [data-urn^='urn:li:activity:'], div.update-components-update-v2"
    );
    posts.forEach(decorateFeedPost);
  }

  // ---------- Bulk capture on search / Sales Navigator ----------
  function getSearchProfileCards() {
    return Array.from(
      document.querySelectorAll([
        "li.reusable-search__result-container",
        "div.entity-result__item",
        "li.artdeco-list__item",
        "li.search-results__result-item",
      ].join(","))
    ).filter((el) => el.querySelector("a[href*='/in/']"));
  }

  function decorateProfileCard(card) {
    if (card.dataset.crmNovaCard === "1") return;
    card.dataset.crmNovaCard = "1";
    const cb = document.createElement("label");
    cb.className = "crm-nova-card-check";
    cb.innerHTML = `<input type="checkbox" /> <span>CRM</span>`;
    card.style.position = card.style.position || "relative";
    card.appendChild(cb);
    cb.querySelector("input").addEventListener("change", () => updateBulkToolbar());
  }

  function extractCardData(card) {
    const link = card.querySelector("a[href*='/in/']");
    const linkedin = link ? link.href.split("?")[0] : "";
    const nameEl =
      card.querySelector("span[aria-hidden='true']") ||
      card.querySelector(".entity-result__title-text a") ||
      link;
    const titleEl = card.querySelector(".entity-result__primary-subtitle, .t-14.t-black");
    const locEl = card.querySelector(".entity-result__secondary-subtitle, .t-14.t-normal");
    return {
      name: text(nameEl),
      title: text(titleEl),
      location: text(locEl),
      linkedin,
    };
  }

  let toolbarEl = null;
  function ensureToolbar() {
    if (toolbarEl) return toolbarEl;
    toolbarEl = document.createElement("div");
    toolbarEl.id = "crm-nova-bulk-toolbar";
    toolbarEl.innerHTML = `
      <span class="crm-nova-toolbar-logo">⚡</span>
      <span id="crm-nova-bulk-count">0 selected</span>
      <button type="button" id="crm-nova-bulk-scroll">↓ Auto-scroll</button>
      <button type="button" id="crm-nova-bulk-import" disabled>📥 Import Selected</button>
      <button type="button" id="crm-nova-bulk-close" title="Hide">✕</button>
    `;
    document.body.appendChild(toolbarEl);
    toolbarEl.querySelector("#crm-nova-bulk-import").addEventListener("click", () => {
      const profiles = collectSelectedProfiles();
      if (!profiles.length) return;
      chrome.runtime.sendMessage({ action: "CRM_NOVA_BULK_PREVIEW", profiles });
    });
    toolbarEl.querySelector("#crm-nova-bulk-scroll").addEventListener("click", autoScrollPage);
    toolbarEl.querySelector("#crm-nova-bulk-close").addEventListener("click", () => {
      toolbarEl.remove();
      toolbarEl = null;
    });
    return toolbarEl;
  }

  function collectSelectedProfiles() {
    return getSearchProfileCards()
      .filter((c) => {
        const i = c.querySelector(".crm-nova-card-check input");
        return i && i.checked;
      })
      .map(extractCardData)
      .filter((p) => p.linkedin);
  }

  function updateBulkToolbar() {
    const sel = collectSelectedProfiles();
    if (!sel.length) {
      if (toolbarEl) {
        toolbarEl.querySelector("#crm-nova-bulk-count").textContent = "0 selected";
        toolbarEl.querySelector("#crm-nova-bulk-import").disabled = true;
      }
      return;
    }
    const tb = ensureToolbar();
    tb.querySelector("#crm-nova-bulk-count").textContent = `${sel.length} selected`;
    tb.querySelector("#crm-nova-bulk-import").disabled = false;
  }

  let scrolling = false;
  async function autoScrollPage() {
    if (scrolling) return;
    scrolling = true;
    const btn = toolbarEl?.querySelector("#crm-nova-bulk-scroll");
    if (btn) btn.textContent = "Scrolling…";
    const startCount = getSearchProfileCards().length;
    let stableLoops = 0;
    let lastCount = startCount;
    for (let i = 0; i < 12 && stableLoops < 2; i++) {
      window.scrollBy({ top: window.innerHeight * 0.9, behavior: "smooth" });
      await new Promise((r) => setTimeout(r, 1100));
      decorateSearchPage();
      const c = getSearchProfileCards().length;
      if (c === lastCount) stableLoops++; else { stableLoops = 0; lastCount = c; }
    }
    scrolling = false;
    if (btn) btn.textContent = "↓ Auto-scroll";
  }

  function decorateSearchPage() {
    const cards = getSearchProfileCards();
    cards.forEach(decorateProfileCard);
  }

  // ---------- Main scheduler ----------
  function isFeedPage() { return /\/feed\/?/.test(location.pathname) || location.pathname === "/"; }
  function isSearchPage() {
    return /\/search\//.test(location.pathname)
      || /\/sales\/search\//.test(location.pathname)
      || /\/sales\/lists\//.test(location.pathname);
  }

  function scheduleScan() {
    if (pending) return;
    pending = true;
    const now = Date.now();
    const wait = Math.max(0, SCAN_THROTTLE_MS - (now - lastRun));
    setTimeout(() => {
      pending = false;
      lastRun = Date.now();
      try {
        if (isFeedPage()) scanFeed();
        if (isSearchPage()) decorateSearchPage();
      } catch (e) {
        // swallow — never break LinkedIn
        console.debug("[CRM Nova] scan error:", e);
      }
    }, wait);
  }

  // Initial pass
  scheduleScan();

  // Observe DOM changes (LinkedIn is a SPA)
  const obs = new MutationObserver(scheduleScan);
  obs.observe(document.body, { childList: true, subtree: true });

  // Listen for the popup asking which payload was queued
  chrome.runtime.onMessage.addListener((msg, _s, sendResponse) => {
    if (msg?.action === "CRM_NOVA_LINKEDIN_PROFILE_INFO") {
      // Profile-page extraction lives in content.js; this just answers presence checks.
      sendResponse({ ok: true, page: location.pathname });
      return true;
    }
  });
})();
