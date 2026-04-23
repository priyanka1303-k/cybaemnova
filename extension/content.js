// CRM Nova — content script (v1.4.1 robust scraper)
// Reliable extraction with: waitForElement, multi-selector fallbacks,
// retry loop, contact-info modal, regex extraction, clean & log.
(function () {
  "use strict";

  const LOG = (...a) => { try { console.log("[CRM Nova]", ...a); } catch (_) {} };

  // ---------- helpers ----------
  const clean = (s) =>
    (s || "")
      .replace(/\u00a0/g, " ")
      .replace(/[\r\n\t]+/g, " ")
      .replace(/\s{2,}/g, " ")
      .trim();

  const text = (el) => clean(el?.innerText || el?.textContent || "");
  const attr = (el, a) => clean(el?.getAttribute(a) || "");

  function pickFirst(selectors, root = document) {
    for (const sel of selectors) {
      try {
        const el = root.querySelector(sel);
        const val = text(el);
        if (val) {
          LOG("matched selector:", sel, "=>", val.slice(0, 60));
          return { el, val };
        }
      } catch (_) {}
    }
    return { el: null, val: "" };
  }

  function waitForElement(selectors, timeout = 4000) {
    const list = Array.isArray(selectors) ? selectors : [selectors];
    return new Promise((resolve) => {
      const tryNow = () => {
        for (const s of list) {
          const el = document.querySelector(s);
          if (el) return el;
        }
        return null;
      };
      const found = tryNow();
      if (found) return resolve(found);

      const obs = new MutationObserver(() => {
        const el = tryNow();
        if (el) { obs.disconnect(); resolve(el); }
      });
      obs.observe(document.body, { childList: true, subtree: true });
      setTimeout(() => { obs.disconnect(); resolve(null); }, timeout);
    });
  }

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  // ---------- regex ----------
  const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
  const PHONE_RE = /(\+?\d[\d\s\-().]{8,}\d)/g;

  function extractEmails(str) {
    const matches = (str || "").match(EMAIL_RE) || [];
    return [...new Set(matches.map((e) => e.trim()))]
      .filter((e) => !/\.(png|jpe?g|gif|svg|webp)$/i.test(e))
      .filter((e) => !/sentry|wixpress|example\.com|@2x|noreply@/i.test(e));
  }
  function extractPhones(str) {
    const matches = (str || "").match(PHONE_RE) || [];
    return [...new Set(matches.map((s) => s.trim()))]
      .filter((p) => p.replace(/\D/g, "").length >= 10)
      .slice(0, 5);
  }
  function extractMeta(name) {
    const el = document.querySelector(
      `meta[name="${name}"], meta[property="${name}"]`
    );
    return attr(el, "content");
  }

  // ---------- page type ----------
  function detectPageType() {
    const h = location.hostname;
    if (h.includes("linkedin.com")) {
      const p = location.pathname;
      if (p.includes("/posts/") || p.includes("/feed/update/") || /activity-\d+/.test(p)) return "linkedin_post";
      if (p.startsWith("/in/")) return "linkedin_profile";
      if (p.startsWith("/company/")) return "linkedin_company";
      if (p.includes("/jobs/")) return "linkedin_job";
      return "linkedin";
    }
    if (h.includes("indeed.com") || h.includes("naukri.com")) return "job_portal";
    if (h.includes("crunchbase.com") || h.includes("angel.co")) return "directory";
    return "website";
  }

  // ---------- LinkedIn extractors ----------
  const LI_SELECTORS = {
    name: [
      "h1.text-heading-xlarge",
      ".text-heading-xlarge",
      "main h1",
      "h1",
    ],
    title: [
      ".text-body-medium.break-words",
      "div.text-body-medium",
      ".pv-text-details__left-panel .text-body-medium",
    ],
    location: [
      ".pv-text-details__left-panel .text-body-small.inline.t-black--light",
      ".text-body-small.inline.t-black--light",
      ".pv-text-details__left-panel .text-body-small",
      "span.text-body-small.inline",
    ],
    company: [
      "button[aria-label*='Current company'] span[aria-hidden='true']",
      "[aria-label*='Current company'] span",
      "div.inline-show-more-text a[data-field='experience_company_logo']",
      ".pv-text-details__right-panel a[href*='/company/']",
      "section[data-section='experience'] a[href*='/company/'] span[aria-hidden='true']",
      "ul.pv-text-details__right-panel li a",
    ],
  };

  const LI_COMPANY_SELECTORS = {
    name: ["h1", ".org-top-card-summary__title", ".org-top-card__title"],
    tagline: [".org-top-card-summary__tagline", "p.break-words"],
    website: [
      "a[data-tracking-control-name*='website']",
      "a.org-about-us-company-module__website",
      "a.link-without-visited-state[href^='http']:not([href*='linkedin.com'])",
      "dd a[href^='http']:not([href*='linkedin.com'])",
    ],
    industry: [
      ".org-top-card-summary-info-list__info-item",
      "div.org-page-details__definition-text",
    ],
    location: [".org-top-card-summary__headquarter", ".org-locations-module__location-link"],
  };

  async function openContactInfoModal() {
    try {
      const btn = document.querySelector(
        "a#top-card-text-details-contact-info, a[href*='/overlay/contact-info/']"
      );
      if (!btn) return null;
      btn.click();
      const modal = await waitForElement(
        ["section.pv-contact-info", "div[aria-labelledby='pv-contact-info']", ".artdeco-modal__content"],
        2500
      );
      return modal;
    } catch (_) { return null; }
  }

  function parseContactInfoModal(modal) {
    const out = { email: "", phone: "", website: "" };
    if (!modal) return out;
    const t = text(modal);
    const emails = extractEmails(t);
    if (emails.length) out.email = emails[0];
    const phones = extractPhones(t);
    if (phones.length) out.phone = phones[0];
    const link = modal.querySelector("a[href^='http']:not([href*='linkedin.com'])");
    if (link) out.website = attr(link, "href");
    return out;
  }

  async function extractLinkedInProfile() {
    const data = { source: "linkedin_profile" };
    await waitForElement(LI_SELECTORS.name, 4000);
    data.contact_name = pickFirst(LI_SELECTORS.name).val;
    data.contact_title = pickFirst(LI_SELECTORS.title).val;
    data.location = pickFirst(LI_SELECTORS.location).val;
    data.company_name = pickFirst(LI_SELECTORS.company).val;
    data.contact_linkedin = location.href.split("?")[0];

    // try contact info modal for email/website
    const modal = await openContactInfoModal();
    if (modal) {
      const ci = parseContactInfoModal(modal);
      if (ci.email) data.contact_email = ci.email;
      if (ci.phone) data.contact_phone = ci.phone;
      if (ci.website) data.website = ci.website;
      // close modal
      const close = document.querySelector("button[aria-label='Dismiss'], button.artdeco-modal__dismiss");
      if (close) close.click();
    }
    return data;
  }

  async function extractLinkedInCompany() {
    const data = { source: "linkedin_company" };
    await waitForElement(LI_COMPANY_SELECTORS.name, 4000);
    data.company_name = pickFirst(LI_COMPANY_SELECTORS.name).val;
    data.description = pickFirst(LI_COMPANY_SELECTORS.tagline).val;
    const w = pickFirst(LI_COMPANY_SELECTORS.website);
    data.website = attr(w.el, "href") || w.val;
    data.location = pickFirst(LI_COMPANY_SELECTORS.location).val;
    data.industry = pickFirst(LI_COMPANY_SELECTORS.industry).val;
    return data;
  }

  // ---------- LinkedIn POST extractor ----------
  const LI_POST_SELECTORS = {
    container: [
      "div.feed-shared-update-v2",
      "[data-test-id='main-feed-activity-card']",
      "div.scaffold-finite-scroll__content article",
      "main article",
    ],
    author: [
      "span.feed-shared-actor__name",
      ".update-components-actor__title span[aria-hidden='true']",
      ".update-components-actor__name span[aria-hidden='true']",
      ".update-components-actor__name",
      "a.app-aware-link strong span",
      "a.app-aware-link strong",
    ],
    authorSubtitle: [
      ".feed-shared-actor__description",
      ".update-components-actor__description",
      ".update-components-actor__supplementary-actor-info",
    ],
    authorLink: [
      "a.app-aware-link[href*='/in/']",
      "a[href*='/in/'][data-test-app-aware-link]",
      ".update-components-actor__container a[href*='/in/']",
    ],
    description: [
      ".feed-shared-update-v2__description .update-components-text",
      ".feed-shared-update-v2__description",
      ".update-components-text",
      "[data-test-id='main-feed-activity-card'] .update-components-text",
      "div.feed-shared-inline-show-more-text",
    ],
  };

  function getPostContainer() {
    for (const s of LI_POST_SELECTORS.container) {
      const el = document.querySelector(s);
      if (el) return el;
    }
    return document.body;
  }

  function extractIndustryHint(text) {
    if (!text) return "";
    const m = text.match(/industry\s*[:\-–]\s*([A-Za-z0-9 &/+\-]{2,60})/i);
    return m ? clean(m[1]) : "";
  }

  function extractWebsiteFromText(text) {
    if (!text) return "";
    const urls = text.match(/https?:\/\/[^\s)<>"']+/gi) || [];
    for (const raw of urls) {
      const u = raw.replace(/[.,;)\]]+$/, "");
      try {
        const host = new URL(u).hostname.replace(/^www\./, "");
        if (!/linkedin|lnkd\.in|fb\.com|facebook|twitter|x\.com|instagram|youtube|youtu\.be|t\.co|bit\.ly/i.test(host)) {
          return u;
        }
      } catch (_) {}
    }
    // bare domains like acme.com
    const bare = text.match(/\b([a-z0-9-]+\.(?:com|in|io|co|ai|net|org|tech|app|dev|biz|me|us|uk|ca|de))\b/gi) || [];
    for (const d of bare) {
      if (!/linkedin|facebook|instagram|twitter|youtube|gmail|outlook|yahoo|hotmail/i.test(d)) {
        return `https://${d.toLowerCase()}`;
      }
    }
    return "";
  }

  async function extractLinkedInPost() {
    const data = { source: "linkedin_post" };
    await waitForElement(
      [...LI_POST_SELECTORS.container, ...LI_POST_SELECTORS.description],
      4500
    );
    const container = getPostContainer();

    // Expand "see more" if present so we capture full text
    try {
      const seeMore = container.querySelector(
        "button.feed-shared-inline-show-more-text__see-more-less-toggle, button[aria-label*='see more' i]"
      );
      if (seeMore) { seeMore.click(); await sleep(250); }
    } catch (_) {}

    // Author
    data.contact_name = pickFirst(LI_POST_SELECTORS.author, container).val
      || pickFirst(LI_POST_SELECTORS.author).val;

    // Author title/headline (subtitle under name)
    data.contact_title = pickFirst(LI_POST_SELECTORS.authorSubtitle, container).val;

    // Author profile link
    const authorAnchor =
      container.querySelector(LI_POST_SELECTORS.authorLink.join(",")) ||
      document.querySelector(LI_POST_SELECTORS.authorLink.join(","));
    if (authorAnchor) data.contact_linkedin = (authorAnchor.href || "").split("?")[0];

    // FULL post text
    const descEl =
      container.querySelector(LI_POST_SELECTORS.description.join(",")) ||
      document.querySelector(LI_POST_SELECTORS.description.join(","));
    const description = clean(descEl?.innerText || descEl?.textContent || "");
    data.description = description;
    data.ai_research_summary = description;

    LOG("post description length:", description.length);

    // Email/phone from post content ONLY
    const emails = extractEmails(description);
    const phones = extractPhones(description);
    if (emails.length) { data.contact_email = emails[0]; LOG("post email:", emails[0]); }
    if (phones.length) { data.contact_phone = phones[0]; LOG("post phone:", phones[0]); }

    // Website from post text (NOT current URL)
    const websiteFromText = extractWebsiteFromText(description);
    if (websiteFromText) { data.website = websiteFromText; LOG("post website:", websiteFromText); }

    // Industry hint
    const ind = extractIndustryHint(description);
    if (ind) data.industry = ind;

    // Company: try author subtitle (often "Founder at Acme" etc.)
    if (!data.company_name && data.contact_title) {
      const m = data.contact_title.match(/\b(?:at|@)\s+([A-Z][A-Za-z0-9&.,'\- ]{1,60})/);
      if (m) data.company_name = clean(m[1]).replace(/[.,]+$/, "");
    }

    // Source url should point to the post itself, not get overwritten with "linkedin.com"
    data.source_url = location.href;

    return data;
  }

  // ---------- generic website extractor ----------
  function findCompanyWebsiteFromLinks() {
    const host = location.hostname.replace(/^www\./, "");
    const links = Array.from(document.querySelectorAll("a[href^='http']"));
    const external = links
      .map((a) => a.href)
      .filter((h) => {
        try {
          const u = new URL(h);
          const eh = u.hostname.replace(/^www\./, "");
          return eh && eh !== host && !/linkedin|facebook|twitter|instagram|youtube|google|github|t\.co/i.test(eh);
        } catch { return false; }
      });
    return external[0] || "";
  }

  function extractGeneric() {
    const data = { source: "website" };
    const titleParts = (document.title || "").split(/[|–\-—]/);
    data.company_name =
      extractMeta("og:site_name") ||
      extractMeta("application-name") ||
      clean(titleParts[titleParts.length - 1]) ||
      clean(titleParts[0]) ||
      location.hostname.replace(/^www\./, "");

    data.website = `${location.protocol}//${location.hostname}`;
    data.description =
      extractMeta("description") ||
      extractMeta("og:description") ||
      extractMeta("twitter:description") ||
      "";

    // Search common contact regions first, then full page (capped)
    const contactRegion = document.querySelector(
      "footer, [class*='contact'], [id*='contact'], address"
    );
    const haystack = (contactRegion?.innerText || "") + "\n" + (document.body?.innerText || "").slice(0, 80000);
    const html = document.body?.innerHTML?.slice(0, 200000) || "";

    const emails = [...new Set([...extractEmails(haystack), ...extractEmails(html)])];
    const phones = extractPhones(haystack);

    if (emails.length) data.contact_email = emails[0];
    if (phones.length) data.contact_phone = phones[0];

    // try mailto / tel anchors
    if (!data.contact_email) {
      const mailto = document.querySelector("a[href^='mailto:']");
      if (mailto) data.contact_email = clean(attr(mailto, "href").replace(/^mailto:/, "").split("?")[0]);
    }
    if (!data.contact_phone) {
      const tel = document.querySelector("a[href^='tel:']");
      if (tel) data.contact_phone = clean(attr(tel, "href").replace(/^tel:/, ""));
    }

    // Hero heading as a hint
    const h1 = text(document.querySelector("h1"));
    if (h1 && h1.length < 100 && !data.company_name) data.company_name = h1;

    return data;
  }

  // ---------- intent signals ----------
  function detectSignals() {
    const body = (document.body?.innerText || "").toLowerCase();
    const signals = [];
    if (/\b(hiring|we['']re hiring|join our team|careers|openings|now hiring)\b/.test(body))
      signals.push({ type: "hiring", label: "Active hiring" });
    if (/\b(series [a-d]|raised|funding|seed round|pre-seed)\b/.test(body))
      signals.push({ type: "funding", label: "Funding signal" });
    if (/\b(aws|azure|google cloud|kubernetes|salesforce|hubspot|snowflake)\b/.test(body))
      signals.push({ type: "tech", label: "Tech stack mentioned" });
    if (/\b(expand|expansion|new office|opening soon|launching|new market)\b/.test(body))
      signals.push({ type: "growth", label: "Expansion signal" });
    return signals;
  }

  // ---------- enrichment ----------
  const GENERIC_DOMAINS = new Set([
    "gmail","yahoo","outlook","hotmail","icloud","live","aol","proton","protonmail",
    "googlemail","msn","me","mail","zoho","yandex","gmx","fastmail","qq","163","126",
  ]);
  function domainFromUrl(url) {
    try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return ""; }
  }
  function domainFromEmail(email) {
    if (!email || !email.includes("@")) return "";
    return email.split("@")[1].toLowerCase().trim();
  }
  function guessCompanyFromDomain(domain) {
    if (!domain) return "";
    const root = domain.split(".")[0];
    if (!root || GENERIC_DOMAINS.has(root)) return "";
    return root.charAt(0).toUpperCase() + root.slice(1);
  }
  function normalizeStr(s) {
    if (!s || typeof s !== "string") return s;
    return s
      .replace(/[\u{1F300}-\u{1FAFF}\u{1F600}-\u{1F64F}\u{2600}-\u{27BF}\u{2700}-\u{27BF}]/gu, "")
      .replace(/\s{2,}/g, " ")
      .trim();
  }
  function enrich(data) {
    if (!data.website && data.contact_email) {
      const dom = domainFromEmail(data.contact_email);
      if (dom && !GENERIC_DOMAINS.has(dom.split(".")[0])) {
        data.website = `https://${dom}`;
        LOG("enriched website from email:", data.website);
      }
    }
    if (!data.company_name) {
      const dom = domainFromUrl(data.website) || domainFromEmail(data.contact_email);
      const guess = guessCompanyFromDomain(dom);
      if (guess) {
        data.company_name = guess;
        data._company_guessed = true;
        LOG("enriched company from domain:", guess);
      }
    }
    return data;
  }

  // ---------- finalize ----------
  const SOCIAL_HOSTS = /(^|\.)(linkedin\.com|lnkd\.in|facebook\.com|fb\.com|twitter\.com|x\.com|instagram\.com|youtube\.com|youtu\.be|t\.co)$/i;
  function sanitizeOutput(data) {
    // Never persist linkedin.com (or other socials) as the company website
    if (data.website) {
      try {
        const host = new URL(data.website).hostname.replace(/^www\./, "");
        if (SOCIAL_HOSTS.test(host)) { LOG("dropping social website:", data.website); delete data.website; }
      } catch { /* keep as-is */ }
    }
    // Never persist generic "LinkedIn" / "Facebook" etc. as a company name
    if (data.company_name && /^(linked\s?in|facebook|instagram|twitter|x|youtube)$/i.test(data.company_name.trim())) {
      LOG("dropping generic company:", data.company_name);
      delete data.company_name;
    }
    // Strip empty strings so CRM payloads don't carry blanks
    Object.keys(data).forEach((k) => {
      if (typeof data[k] === "string" && !data[k].trim()) delete data[k];
    });
    return data;
  }
  function finalize(data) {
    enrich(data);
    Object.keys(data).forEach((k) => { if (typeof data[k] === "string") data[k] = normalizeStr(data[k]); });
    sanitizeOutput(data);
    data.source_url = location.href;
    data.page_title = document.title;
    data.signals = detectSignals();
    data.industry = data.industry || "";
    const expected = ["company_name", "contact_name", "contact_title", "contact_email", "website", "location"];
    const missing = expected.filter((k) => !data[k]);
    data._missing_fields = missing;
    if (missing.length) LOG("missing fields:", missing.join(", "));
    return data;
  }

  function isComplete(d, type) {
    if (type === "linkedin_post") return !!(d.contact_name && d.description && d.description.length > 30);
    if (type === "linkedin_profile") return !!(d.contact_name && d.company_name);
    if (type === "linkedin_company") return !!(d.company_name);
    return !!d.company_name;
  }

  async function captureWithRetry() {
    const pageType = detectPageType();
    let attempts = 0;
    let data = {};
    while (attempts < 3) {
      attempts++;
      try {
        if (pageType === "linkedin_post") {
          // Post pages: do NOT layer generic (would set website=linkedin.com)
          data = await extractLinkedInPost();
        } else if (pageType === "linkedin_profile") {
          data = await extractLinkedInProfile();
          const g = extractGeneric();
          data = { ...g, ...data };
        } else if (pageType === "linkedin_company") {
          data = await extractLinkedInCompany();
          const g = extractGeneric();
          data = { ...g, ...data };
        } else {
          data = extractGeneric();
          data.source = pageType;
        }
      } catch (e) {
        LOG("extract error:", e);
      }
      if (isComplete(data, pageType)) break;
      LOG(`attempt ${attempts} incomplete, retrying in ${500 * attempts}ms…`);
      await sleep(500 * attempts);
    }
    return finalize(data);
  }

  // ---------- profile detail (for AI summary) ----------
  async function extractProfileDetail() {
    await waitForElement(
      [
        "section[data-section='summary']",
        "section#about",
        "div#about",
        "section.pv-about-section",
      ],
      2500
    );
    const about = pickFirst([
      "section[data-section='summary'] .pv-shared-text-with-see-more",
      "div#about ~ div .inline-show-more-text",
      "section#about ~ div .pv-shared-text-with-see-more",
      "section.summary",
    ]).val;

    const expEls = document.querySelectorAll(
      "section[data-section='experience'] li, section#experience ~ div li, .pvs-list__paged-list-item"
    );
    const experience = Array.from(expEls)
      .slice(0, 4)
      .map((e) => clean(text(e)).slice(0, 220))
      .join("\n---\n");
    return { about, experience };
  }

  // ---------- message bridge ----------
  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg?.action === "CRM_NOVA_CAPTURE") {
      captureWithRetry()
        .then((data) => sendResponse({ ok: true, data }))
        .catch((e) => sendResponse({ ok: false, error: String(e) }));
      return true; // async
    }
    if (msg?.action === "CRM_NOVA_PROFILE_DETAIL") {
      (async () => {
        try {
          const base = await captureWithRetry();
          const detail = await extractProfileDetail();
          sendResponse({ ok: true, data: { ...base, ...detail } });
        } catch (e) {
          sendResponse({ ok: false, error: String(e) });
        }
      })();
      return true;
    }
  });

  LOG("content script ready @", location.hostname);
})();
