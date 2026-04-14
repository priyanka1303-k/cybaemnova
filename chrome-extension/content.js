// Cybaem AI Chrome Extension - Content Script
// Extracts data from supported platforms with enhanced LinkedIn support

(function() {
  'use strict';

  // Listen for extraction requests from popup
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'extract') {
      const data = extractPageData();
      sendResponse({ data });
    } else if (request.action === 'extractLinkedInJobs') {
      const jobs = extractLinkedInJobListings();
      sendResponse({ jobs });
    } else if (request.action === 'extractLinkedInPeople') {
      const people = extractLinkedInPeople();
      sendResponse({ people });
    } else if (request.action === 'extractLinkedInPost') {
      const post = extractLinkedInPost();
      sendResponse({ post });
    }
    return true;
  });

  // Extract LinkedIn post data from feed or post page
  function extractLinkedInPost() {
    const url = window.location.href;
    const result = { post_content: '', author_name: '', author_headline: '', post_url: url };

    // Single post page (linkedin.com/feed/update/ or linkedin.com/posts/)
    if (url.includes('/feed/update/') || url.includes('/posts/')) {
      const postContainer = document.querySelector('.feed-shared-update-v2') ||
                            document.querySelector('[data-urn]') ||
                            document.querySelector('.scaffold-finite-scroll__content');

      if (postContainer) {
        result.post_content = (postContainer.querySelector('.feed-shared-update-v2__description') ||
                               postContainer.querySelector('.feed-shared-text') ||
                               postContainer.querySelector('[data-ad-preview="message"]') ||
                               postContainer.querySelector('.break-words'))?.innerText?.trim() || '';

        result.author_name = (postContainer.querySelector('.feed-shared-actor__name') ||
                              postContainer.querySelector('.update-components-actor__name') ||
                              postContainer.querySelector('[data-ad-preview="author-name"]'))?.innerText?.trim() || '';

        result.author_headline = (postContainer.querySelector('.feed-shared-actor__description') ||
                                  postContainer.querySelector('.update-components-actor__description'))?.innerText?.trim() || '';
      }
    }

    // If selectors failed, try broader selectors
    if (!result.post_content) {
      const allPosts = document.querySelectorAll('.feed-shared-update-v2, .occludable-update');
      if (allPosts.length > 0) {
        const firstPost = allPosts[0];
        result.post_content = (firstPost.querySelector('.break-words') ||
                               firstPost.querySelector('[dir="ltr"]'))?.innerText?.trim() || '';
        result.author_name = (firstPost.querySelector('.update-components-actor__name span[aria-hidden="true"]') ||
                              firstPost.querySelector('.feed-shared-actor__name'))?.innerText?.trim() || '';
        result.author_headline = (firstPost.querySelector('.update-components-actor__description span[aria-hidden="true"]') ||
                                  firstPost.querySelector('.feed-shared-actor__description'))?.innerText?.trim() || '';
      }
    }

    // Fallback: get from page title / meta
    if (!result.author_name) {
      const metaTitle = document.querySelector('meta[property="og:title"]')?.getAttribute('content');
      if (metaTitle) result.author_name = metaTitle.split(' on LinkedIn')[0] || metaTitle;
    }
    if (!result.post_content) {
      const metaDesc = document.querySelector('meta[property="og:description"]')?.getAttribute('content');
      if (metaDesc) result.post_content = metaDesc;
    }

    return result;
  }

  // Add floating capture button
  function addFloatingButton() {
    if (document.getElementById('cybaem-capture-btn')) return;

    const btn = document.createElement('div');
    btn.id = 'cybaem-capture-btn';
    btn.innerHTML = '🧠';
    btn.title = 'Capture to Cybaem AI';
    btn.style.cssText = `
      position: fixed;
      bottom: 20px;
      right: 20px;
      width: 48px;
      height: 48px;
      background: linear-gradient(135deg, #00d4ff 0%, #0077b5 100%);
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 24px;
      cursor: pointer;
      box-shadow: 0 4px 12px rgba(0, 212, 255, 0.4);
      z-index: 999999;
      transition: transform 0.2s;
    `;

    btn.addEventListener('mouseenter', () => {
      btn.style.transform = 'scale(1.1)';
    });
    btn.addEventListener('mouseleave', () => {
      btn.style.transform = 'scale(1)';
    });
    btn.addEventListener('click', () => {
      // Open extension popup (user needs to click extension icon)
      chrome.runtime.sendMessage({ action: 'openPopup' });
    });

    document.body.appendChild(btn);
  }

  // Main extraction function
  function extractPageData() {
    const url = window.location.href;
    
    if (url.includes('linkedin.com')) {
      return extractLinkedIn();
    } else if (url.includes('indeed.com')) {
      return extractIndeed();
    } else if (url.includes('naukri.com')) {
      return extractNaukri();
    } else if (url.includes('crunchbase.com')) {
      return extractCrunchbase();
    } else if (url.includes('angel.co')) {
      return extractAngelList();
    } else if (url.includes('google.com/maps')) {
      return extractGoogleMaps();
    } else {
      return extractGenericWebsite();
    }
  }

  // Enhanced LinkedIn Company Extraction
  function extractLinkedIn() {
    const data = {
      signals: [],
      isLinkedIn: true,
      pageType: 'unknown'
    };

    // Company page
    if (window.location.pathname.includes('/company/')) {
      data.pageType = 'company';
      
      // Multiple selector fallbacks for different LinkedIn layouts
      data.companyName = getTextContent('.org-top-card-summary__title') ||
                         getTextContent('h1.ember-view') ||
                         getTextContent('[data-test-id="org-info-card-name"]') ||
                         getTextContent('h1');
      
      // Industry
      data.industry = getTextContent('.org-top-card-summary-info-list__info-item') ||
                      getTextContent('[data-test-id="org-info-card-industry"]');
      
      // Location
      const infoItems = document.querySelectorAll('.org-top-card-summary-info-list__info-item');
      if (infoItems.length >= 2) {
        data.location = infoItems[1]?.textContent?.trim();
      }
      
      // Website from company about section
      data.website = getTextContent('a[data-control-name="top_card_website"]', 'href') ||
                     getTextContent('.link-without-visited-state[href*="http"]', 'href');
      
      // Employee size - enhanced detection
      const pageText = document.body.innerText;
      const sizePatterns = [
        { pattern: /(\d{1,3}[,.]?\d{3})\+?\s*employees/i, extract: (m) => m[1] },
        { pattern: /1-10\s*employees/i, size: '1-10' },
        { pattern: /11-50\s*employees/i, size: '11-50' },
        { pattern: /51-200\s*employees/i, size: '51-200' },
        { pattern: /201-500\s*employees/i, size: '201-500' },
        { pattern: /501-1,?000\s*employees/i, size: '501-1000' },
        { pattern: /1,?001-5,?000\s*employees/i, size: '1001-5000' },
        { pattern: /5,?001-10,?000\s*employees/i, size: '5001-10000' },
        { pattern: /10,?001\+?\s*employees/i, size: '10001+' },
      ];
      
      for (const p of sizePatterns) {
        const match = pageText.match(p.pattern);
        if (match) {
          data.employeeSize = p.size || match[1];
          break;
        }
      }

      // Description
      data.description = getTextContent('.org-about-us-organization-description__text') ||
                         getTextContent('[data-test-id="about-us__description"]');

      // Open jobs count
      const jobsLink = document.querySelector('a[href*="/jobs"]');
      if (jobsLink) {
        const jobsText = jobsLink.textContent;
        const jobMatch = jobsText?.match(/(\d+)\s*jobs?/i);
        if (jobMatch) {
          data.openJobsCount = parseInt(jobMatch[1]);
          if (data.openJobsCount > 0) {
            data.signals.push({ type: 'hiring', label: `🔥 ${data.openJobsCount} Open Jobs` });
          }
        }
      }

      // Founded year
      const foundedMatch = pageText.match(/Founded\s*:?\s*(\d{4})/i);
      if (foundedMatch) {
        data.foundedYear = parseInt(foundedMatch[1]);
      }

      // Specialties
      const specialtiesEl = document.querySelector('.org-about-us-organization-description__specialties');
      if (specialtiesEl) {
        data.specialties = specialtiesEl.textContent.split(',').map(s => s.trim()).filter(Boolean);
      }

      // Detect IT/Tech signals from specialties or about
      const descLower = (data.description || '').toLowerCase();
      const techSignals = [
        { keywords: ['cloud', 'aws', 'azure', 'gcp'], label: '☁️ Cloud Services' },
        { keywords: ['cybersecurity', 'security', 'infosec'], label: '🔒 Security Focus' },
        { keywords: ['saas', 'software as a service'], label: '💻 SaaS Company' },
        { keywords: ['it services', 'managed services', 'outsourcing'], label: '🖥️ IT Services' },
        { keywords: ['devops', 'automation', 'ci/cd'], label: '🔧 DevOps Focus' },
      ];
      
      techSignals.forEach(({ keywords, label }) => {
        if (keywords.some(kw => descLower.includes(kw))) {
          data.signals.push({ type: 'tech', label });
        }
      });

      // LinkedIn URL for the company
      data.linkedinUrl = window.location.href.split('?')[0];
    }

    // Person profile
    if (window.location.pathname.includes('/in/')) {
      data.pageType = 'profile';
      
      data.contactName = getTextContent('h1.text-heading-xlarge') ||
                         getTextContent('h1.inline') ||
                         getTextContent('h1');
      
      data.contactTitle = getTextContent('.text-body-medium.break-words') ||
                          getTextContent('.pv-top-card--list .text-body-medium') ||
                          getTextContent('.pv-top-card-profile-picture + div .text-body-medium');
      
      data.contactLinkedin = window.location.href.split('?')[0];
      
      // Get current company from experience section
      const experienceSection = document.querySelector('#experience') ||
                               document.querySelector('[data-field="experience"]') ||
                               document.querySelector('.experience-section');
      
      if (experienceSection) {
        const firstExperience = experienceSection.querySelector('li');
        if (firstExperience) {
          const companyLink = firstExperience.querySelector('a[href*="/company/"]');
          if (companyLink) {
            data.companyName = companyLink.textContent?.trim();
            data.companyLinkedin = companyLink.href;
          }
        }
      }

      // Role categorization for decision maker identification
      const title = (data.contactTitle || '').toLowerCase();
      
      // C-Level detection
      if (title.match(/\b(ceo|cto|cio|cfo|coo|chief|founder|co-founder)\b/)) {
        data.roleCategory = 'c_level';
        data.signals.push({ type: 'tech', label: '👔 C-Level Executive' });
        data.isDecisionMaker = true;
      }
      // VP detection
      else if (title.match(/\b(vp|vice president|svp|evp)\b/)) {
        data.roleCategory = 'vp';
        data.signals.push({ type: 'tech', label: '💼 VP Level' });
        data.isDecisionMaker = true;
      }
      // Director detection
      else if (title.match(/\b(director|head of)\b/)) {
        data.roleCategory = 'director';
        data.signals.push({ type: 'tech', label: '📊 Director Level' });
        data.isDecisionMaker = true;
      }
      // Manager detection
      else if (title.match(/\b(manager|lead|supervisor)\b/)) {
        data.roleCategory = 'manager';
        data.signals.push({ type: 'tech', label: '👤 Manager Level' });
      }

      // IT-specific role detection
      if (title.match(/\b(devops|cloud|sre|infrastructure|platform)\b/)) {
        data.signals.push({ type: 'tech', label: '☁️ Cloud/DevOps' });
        data.itRole = 'cloud_devops';
      }
      if (title.match(/\b(security|cybersecurity|infosec|soc)\b/)) {
        data.signals.push({ type: 'tech', label: '🔒 Security' });
        data.itRole = 'security';
      }
      if (title.match(/\b(it manager|it director|systems|network)\b/)) {
        data.signals.push({ type: 'tech', label: '🖥️ IT Operations' });
        data.itRole = 'it_ops';
      }
    }

    // Jobs page
    if (window.location.pathname.includes('/jobs/')) {
      data.pageType = 'jobs';
      data.jobs = extractLinkedInJobListings();
    }

    return data;
  }

  // Extract job listings from LinkedIn Jobs page
  function extractLinkedInJobListings() {
    const jobs = [];
    const jobCards = document.querySelectorAll('.jobs-search-results__list-item, .job-card-container');
    
    jobCards.forEach(card => {
      const title = card.querySelector('.job-card-list__title, .job-card-container__link')?.textContent?.trim();
      const company = card.querySelector('.job-card-container__company-name, .job-card-container__primary-description')?.textContent?.trim();
      const location = card.querySelector('.job-card-container__metadata-item, .job-card-container__metadata-wrapper')?.textContent?.trim();
      const link = card.querySelector('a[href*="/jobs/view/"]')?.href;
      
      if (title) {
        // Categorize the job
        const titleLower = title.toLowerCase();
        let category = 'other';
        
        if (titleLower.match(/devops|cloud|aws|azure|gcp|sre|infrastructure|platform engineer|kubernetes/)) {
          category = 'cloud_devops';
        } else if (titleLower.match(/security|cybersecurity|infosec|soc|penetration/)) {
          category = 'cybersecurity';
        } else if (titleLower.match(/it manager|it director|head of it|vp of it|cto|cio|technology director/)) {
          category = 'it_manager';
        } else if (titleLower.match(/software|developer|engineer|full stack|backend|frontend/)) {
          category = 'engineering';
        }
        
        jobs.push({
          title,
          company,
          location,
          url: link,
          category,
          isItRelevant: category !== 'other'
        });
      }
    });
    
    return jobs;
  }

  // Extract people from LinkedIn search or company employees page
  function extractLinkedInPeople() {
    const people = [];
    const personCards = document.querySelectorAll('.entity-result, .reusable-search__result-container');
    
    personCards.forEach(card => {
      const name = card.querySelector('.entity-result__title-text a, .app-aware-link span[aria-hidden="true"]')?.textContent?.trim();
      const title = card.querySelector('.entity-result__primary-subtitle, .entity-result__summary')?.textContent?.trim();
      const link = card.querySelector('a[href*="/in/"]')?.href?.split('?')[0];
      
      if (name && title) {
        const titleLower = title.toLowerCase();
        let roleCategory = 'other';
        let isDecisionMaker = false;
        
        if (titleLower.match(/\b(ceo|cto|cio|cfo|coo|chief|founder)\b/)) {
          roleCategory = 'c_level';
          isDecisionMaker = true;
        } else if (titleLower.match(/\b(vp|vice president)\b/)) {
          roleCategory = 'vp';
          isDecisionMaker = true;
        } else if (titleLower.match(/\b(director|head of)\b/)) {
          roleCategory = 'director';
          isDecisionMaker = true;
        } else if (titleLower.match(/\b(manager|lead)\b/)) {
          roleCategory = 'manager';
        }
        
        people.push({
          name,
          title,
          linkedinUrl: link,
          roleCategory,
          isDecisionMaker
        });
      }
    });
    
    return people;
  }

  // Indeed Extraction
  function extractIndeed() {
    const data = { signals: [], isLinkedIn: false };
    
    data.companyName = getTextContent('[data-testid="inlineHeader-companyName"]');
    data.location = getTextContent('[data-testid="inlineHeader-companyLocation"]');
    
    // Job title analysis for signals
    const jobTitle = getTextContent('.jobsearch-JobInfoHeader-title');
    if (jobTitle) {
      const titleLower = jobTitle.toLowerCase();
      if (titleLower.includes('devops') || titleLower.includes('cloud') || titleLower.includes('aws')) {
        data.signals.push({ type: 'hiring', label: '🔥 Hiring Cloud/DevOps' });
      }
      if (titleLower.includes('it manager') || titleLower.includes('system admin')) {
        data.signals.push({ type: 'hiring', label: '🔥 Hiring IT Staff' });
      }
      if (titleLower.includes('security') || titleLower.includes('cybersecurity')) {
        data.signals.push({ type: 'hiring', label: '🔒 Hiring Security' });
      }
    }

    return data;
  }

  // Naukri Extraction
  function extractNaukri() {
    const data = { signals: [], isLinkedIn: false };
    
    data.companyName = getTextContent('.comp-name');
    data.location = getTextContent('.loc');
    
    const jobTitle = getTextContent('.jd-header-title');
    if (jobTitle) {
      const titleLower = jobTitle.toLowerCase();
      if (titleLower.includes('devops') || titleLower.includes('cloud')) {
        data.signals.push({ type: 'hiring', label: '🔥 Hiring Cloud/DevOps' });
      }
    }

    return data;
  }

  // Crunchbase Extraction
  function extractCrunchbase() {
    const data = { signals: [], isLinkedIn: false };
    
    data.companyName = getTextContent('h1.profile-name');
    data.industry = getTextContent('.field-type-enum_list');
    data.location = getTextContent('[data-testid="location-link"]');
    data.website = getTextContent('a[data-testid="website-link"]', 'href');
    
    // Funding signal
    const fundingText = document.body.innerText;
    if (fundingText.includes('Series') || fundingText.includes('raised') || fundingText.includes('funding')) {
      data.signals.push({ type: 'funding', label: '💰 Recently Funded' });
    }

    // Employee growth
    const employees = getTextContent('[data-testid="employees-count"]');
    if (employees) {
      data.employeeSize = employees;
    }

    return data;
  }

  // AngelList Extraction
  function extractAngelList() {
    const data = { signals: [], isLinkedIn: false };
    
    data.companyName = getTextContent('h1');
    data.industry = getTextContent('.market');
    
    // Startup usually means growth potential
    data.signals.push({ type: 'growth', label: '📈 Startup' });

    return data;
  }

  // Google Maps Extraction
  function extractGoogleMaps() {
    const data = { signals: [], isLinkedIn: false };
    
    data.companyName = getTextContent('[data-item-id="title"]') || 
                       getTextContent('.fontHeadlineLarge') ||
                       getTextContent('h1');
    data.location = getTextContent('[data-item-id="address"]') ||
                    getTextContent('button[data-item-id="address"]');
    data.website = getTextContent('a[data-item-id="authority"]', 'href');

    return data;
  }

  // Generic Website Extraction
  function extractGenericWebsite() {
    const data = { signals: [], isLinkedIn: false };
    
    // Try to get company name from title or headers
    data.companyName = document.title.split(' - ')[0].split(' | ')[0].trim();
    data.website = window.location.origin;
    
    // Try to find contact info
    const page = document.body.innerText.toLowerCase();
    
    // Look for tech stack keywords
    const techKeywords = ['aws', 'azure', 'google cloud', 'kubernetes', 'docker', 'devops'];
    techKeywords.forEach(keyword => {
      if (page.includes(keyword)) {
        data.signals.push({ type: 'tech', label: `🔧 Uses ${keyword.toUpperCase()}` });
      }
    });

    // Look for hiring signals
    if (page.includes('careers') || page.includes('we are hiring') || page.includes('join our team')) {
      data.signals.push({ type: 'hiring', label: '🔥 Hiring' });
    }

    // Limit to unique signals
    const uniqueSignals = [];
    const seen = new Set();
    data.signals.forEach(s => {
      if (!seen.has(s.label)) {
        seen.add(s.label);
        uniqueSignals.push(s);
      }
    });
    data.signals = uniqueSignals.slice(0, 3);

    return data;
  }

  // Helper function
  function getTextContent(selector, attribute = null) {
    const el = document.querySelector(selector);
    if (!el) return null;
    if (attribute) return el.getAttribute(attribute);
    return el.textContent?.trim() || null;
  }

  // Initialize
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', addFloatingButton);
  } else {
    addFloatingButton();
  }
})();
