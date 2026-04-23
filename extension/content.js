// CRM Nova — content script. Extracts data from the active page on demand.
(function () {
  function text(el) { return (el?.innerText || el?.textContent || "").trim(); }
  function attr(el, a) { return (el?.getAttribute(a) || "").trim(); }
  function firstMatch(re, str) { const m = (str || "").match(re); return m ? m[0] : ""; }

  function detectPageType() {
    const h = location.hostname;
    if (h.includes("linkedin.com")) {
      if (location.pathname.startsWith("/in/")) return "linkedin_profile";
      if (location.pathname.startsWith("/company/")) return "linkedin_company";
      if (location.pathname.includes("/jobs/")) return "linkedin_job";
      return "linkedin";
    }
    if (h.includes("indeed.com") || h.includes("naukri.com")) return "job_portal";
    if (h.includes("crunchbase.com") || h.includes("angel.co")) return "directory";
    return "website";
  }

  function extractEmails(html) {
    const matches = (html || "").match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || [];
    return [...new Set(matches)].filter(e => !e.endsWith(".png") && !e.endsWith(".jpg"));
  }
  function extractPhones(html) {
    const matches = (html || "").match(/(\+?\d[\d\s\-()]{8,}\d)/g) || [];
    return [...new Set(matches.map(s => s.trim()))].slice(0, 5);
  }

  function extractMeta(name) {
    const el = document.querySelector(`meta[name="${name}"], meta[property="${name}"]`);
    return attr(el, "content");
  }

  function extractLinkedIn(pageType) {
    const data = { source: pageType };
    if (pageType === "linkedin_profile") {
      data.contact_name = text(document.querySelector("h1"));
      const titleEl = document.querySelector(".text-body-medium");
      data.contact_title = text(titleEl);
      // Current company
      const expCompany = document.querySelector('[aria-label*="Current company"]') ||
        document.querySelector('button[aria-label*="company"] span[aria-hidden="true"]');
      data.company_name = text(expCompany);
      const locEl = document.querySelector(".text-body-small.inline.t-black--light");
      data.location = text(locEl);
      data.contact_linkedin = location.href.split("?")[0];
    } else if (pageType === "linkedin_company") {
      data.company_name = text(document.querySelector("h1"));
      const aboutEl = document.querySelector('p.break-words');
      data.description = text(aboutEl);
      const websiteLink = document.querySelector('a[href^="http"][data-tracking-control-name*="website"]')
        || document.querySelector('a.link-without-visited-state[href^="http"]');
      data.website = attr(websiteLink, "href");
    }
    return data;
  }

  function extractGeneric() {
    const data = {};
    data.company_name = extractMeta("og:site_name") || document.title.split(/[|–-]/)[0].trim();
    data.website = `${location.protocol}//${location.hostname}`;
    data.description = extractMeta("description") || extractMeta("og:description") || "";
    const html = document.body.innerHTML.slice(0, 200000);
    const emails = extractEmails(html);
    const phones = extractPhones(document.body.innerText.slice(0, 50000));
    if (emails.length) data.contact_email = emails[0];
    if (phones.length) data.contact_phone = phones[0];
    // Try to find an explicit "About" / hero heading as company display name
    const h1 = text(document.querySelector("h1"));
    if (h1 && h1.length < 80) data.contact_name = data.contact_name || "";
    return data;
  }

  function detectSignals() {
    const body = (document.body.innerText || "").toLowerCase();
    const signals = [];
    if (/\b(hiring|we['']re hiring|join our team|careers|openings)\b/.test(body)) {
      signals.push({ type: "hiring", label: "Active hiring" });
    }
    if (/\b(series [a-d]|raised|funding|seed round)\b/.test(body)) {
      signals.push({ type: "funding", label: "Funding signal" });
    }
    if (/\b(aws|azure|google cloud|kubernetes|salesforce|hubspot)\b/.test(body)) {
      signals.push({ type: "tech", label: "Tech stack mentioned" });
    }
    if (/\b(expand|expansion|new office|opening soon|launching)\b/.test(body)) {
      signals.push({ type: "growth", label: "Expansion signal" });
    }
    return signals;
  }

  function capture() {
    const pageType = detectPageType();
    let data = {};
    if (pageType.startsWith("linkedin")) {
      data = extractLinkedIn(pageType);
      // Always layer generic data underneath in case LinkedIn fields are empty
      const g = extractGeneric();
      data = { ...g, ...data };
    } else {
      data = extractGeneric();
      data.source = pageType;
    }
    data.source_url = location.href;
    data.page_title = document.title;
    data.signals = detectSignals();
    data.industry = data.industry || "";
    return data;
  }

  function extractProfileDetail() {
    const about = text(
      document.querySelector("section[data-section='summary'] .pv-shared-text-with-see-more") ||
      document.querySelector("div.display-flex.ph5.pv3 .pv-shared-text-with-see-more") ||
      document.querySelector("section.summary")
    );
    const expEls = document.querySelectorAll(
      "section[data-section='experience'] li, section#experience li, .pvs-list__paged-list-item"
    );
    const experience = Array.from(expEls).slice(0, 4).map((e) => text(e).slice(0, 220)).join("\n---\n");
    return { about, experience };
  }

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg?.action === "CRM_NOVA_CAPTURE") {
      try { sendResponse({ ok: true, data: capture() }); }
      catch (e) { sendResponse({ ok: false, error: String(e) }); }
      return true;
    }
    if (msg?.action === "CRM_NOVA_PROFILE_DETAIL") {
      try {
        const base = capture();
        const detail = extractProfileDetail();
        sendResponse({ ok: true, data: { ...base, ...detail } });
      } catch (e) { sendResponse({ ok: false, error: String(e) }); }
      return true;
    }
  });
})();
