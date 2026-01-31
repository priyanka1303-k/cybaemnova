// Cybaem AI Chrome Extension - Content Script
// Extracts data from supported platforms

(function() {
  'use strict';

  // Listen for extraction requests from popup
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'extract') {
      const data = extractPageData();
      sendResponse({ data });
    }
    return true;
  });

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

  // LinkedIn Extraction
  function extractLinkedIn() {
    const data = {
      signals: []
    };

    // Company page
    if (window.location.pathname.includes('/company/')) {
      data.companyName = getTextContent('.org-top-card-summary__title');
      data.industry = getTextContent('.org-top-card-summary-info-list__info-item');
      data.location = getTextContent('.org-top-card-summary-info-list__info-item:nth-child(2)');
      data.website = getTextContent('a[data-control-name="top_card_website"]', 'href');
      
      // Employee size
      const sizeText = getTextContent('.org-top-card-summary-info-list');
      if (sizeText) {
        if (sizeText.includes('1-10')) data.employeeSize = '1-10';
        else if (sizeText.includes('11-50')) data.employeeSize = '11-50';
        else if (sizeText.includes('51-200')) data.employeeSize = '51-200';
        else if (sizeText.includes('201-500')) data.employeeSize = '201-500';
        else if (sizeText.includes('501-1000')) data.employeeSize = '501-1000';
        else if (sizeText.includes('1001')) data.employeeSize = '1001+';
      }

      // Detect hiring signals from jobs tab or hiring banner
      if (document.querySelector('[href*="/jobs"]') || 
          document.body.innerText.includes('hiring')) {
        data.signals.push({ type: 'hiring', label: '🔥 Hiring' });
      }
    }

    // Person profile
    if (window.location.pathname.includes('/in/')) {
      data.contactName = getTextContent('h1.text-heading-xlarge');
      data.contactTitle = getTextContent('.text-body-medium');
      data.contactLinkedin = window.location.href.split('?')[0];
      
      // Get current company
      const experience = document.querySelector('.experience-section li, [data-field="experience_company_logo"]');
      if (experience) {
        const companyLink = experience.querySelector('a[href*="/company/"]');
        if (companyLink) {
          data.companyName = companyLink.textContent?.trim();
        }
      }

      // Check for relevant titles
      const title = data.contactTitle?.toLowerCase() || '';
      if (title.includes('devops') || title.includes('cloud') || title.includes('sre')) {
        data.signals.push({ type: 'tech', label: '☁️ Cloud/DevOps' });
      }
      if (title.includes('it manager') || title.includes('it director') || title.includes('cto')) {
        data.signals.push({ type: 'tech', label: '💼 IT Decision Maker' });
      }
    }

    return data;
  }

  // Indeed Extraction
  function extractIndeed() {
    const data = { signals: [] };
    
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
    const data = { signals: [] };
    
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
    const data = { signals: [] };
    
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
    const data = { signals: [] };
    
    data.companyName = getTextContent('h1');
    data.industry = getTextContent('.market');
    
    // Startup usually means growth potential
    data.signals.push({ type: 'growth', label: '📈 Startup' });

    return data;
  }

  // Google Maps Extraction
  function extractGoogleMaps() {
    const data = { signals: [] };
    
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
    const data = { signals: [] };
    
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
