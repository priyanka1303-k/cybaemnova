// Cybaem AI Chrome Extension - Popup Script
// Enhanced with LinkedIn-specific features

const API_BASE_URL = 'https://pkwlgywowvyztnbsvjff.supabase.co/functions/v1';

// DOM Elements
let authScreen, mainScreen, loadingState, captureView;
let authError, captureStatus;
let linkedInPanel;

// State
let authToken = null;
let currentUser = null;
let extractedData = {};
let isLinkedInPage = false;

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
  // Get DOM elements
  authScreen = document.getElementById('auth-screen');
  mainScreen = document.getElementById('main-screen');
  loadingState = document.getElementById('loading-state');
  captureView = document.getElementById('capture-view');
  authError = document.getElementById('auth-error');
  captureStatus = document.getElementById('capture-status');
  linkedInPanel = document.getElementById('linkedin-panel');

  // Event listeners
  document.getElementById('login-btn').addEventListener('click', handleLogin);
  document.getElementById('logout-btn').addEventListener('click', handleLogout);
  document.getElementById('capture-btn').addEventListener('click', handleCapture);
  document.getElementById('copy-ai-btn').addEventListener('click', copyAIResponse);

  // LinkedIn-specific buttons
  const captureJobsBtn = document.getElementById('capture-jobs-btn');
  const captureDmBtn = document.getElementById('capture-dm-btn');
  const enrichLinkedInBtn = document.getElementById('enrich-linkedin-btn');
  
  if (captureJobsBtn) captureJobsBtn.addEventListener('click', captureLinkedInJobs);
  if (captureDmBtn) captureDmBtn.addEventListener('click', captureDecisionMaker);
  if (enrichLinkedInBtn) enrichLinkedInBtn.addEventListener('click', enrichFromLinkedIn);

  // LinkedIn Post Analysis button
  const analyzePostBtn = document.getElementById('analyze-post-btn');
  if (analyzePostBtn) analyzePostBtn.addEventListener('click', analyzeLinkedInPost);

  // AI Quick Actions
  document.querySelectorAll('.ai-chip').forEach(chip => {
    chip.addEventListener('click', () => handleAIQuery(chip.dataset.query));
  });

  // Check stored auth
  const stored = await chrome.storage.local.get(['authToken', 'user']);
  if (stored.authToken && stored.user) {
    authToken = stored.authToken;
    currentUser = stored.user;
    showMainScreen();
    extractPageData();
  }
});

// Auth Handlers
async function handleLogin() {
  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;
  
  if (!email || !password) {
    showAuthError('Please enter email and password');
    return;
  }

  const loginBtn = document.getElementById('login-btn');
  loginBtn.disabled = true;
  loginBtn.textContent = 'Signing in...';
  authError.textContent = '';

  try {
    const response = await fetch(`${API_BASE_URL}/extension-auth`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'login', email, password })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Login failed');
    }

    authToken = data.token;
    currentUser = data.user;

    await chrome.storage.local.set({ authToken, user: currentUser });
    
    showMainScreen();
    extractPageData();

  } catch (error) {
    showAuthError(error.message);
  } finally {
    loginBtn.disabled = false;
    loginBtn.textContent = 'Sign In';
  }
}

async function handleLogout() {
  await chrome.storage.local.remove(['authToken', 'user']);
  authToken = null;
  currentUser = null;
  showAuthScreen();
}

// Screen Navigation
function showAuthScreen() {
  authScreen.classList.remove('hidden');
  mainScreen.classList.add('hidden');
}

function showMainScreen() {
  authScreen.classList.add('hidden');
  mainScreen.classList.remove('hidden');
}

function showAuthError(message) {
  authError.textContent = message;
}

// Page Data Extraction
async function extractPageData() {
  loadingState.classList.remove('hidden');
  captureView.classList.add('hidden');

  try {
    // Get current tab
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    // Update page info
    const pageType = detectPageType(tab.url);
    isLinkedInPage = tab.url.includes('linkedin.com');
    
    document.getElementById('page-type').textContent = pageType.label;
    document.getElementById('page-type').className = `badge ${pageType.badgeClass}`;
    document.getElementById('page-url').textContent = tab.url.substring(0, 40) + '...';

    // Show/hide LinkedIn-specific panel
    if (linkedInPanel) {
      linkedInPanel.classList.toggle('hidden', !isLinkedInPage);
    }

    // Extract data from page via content script
    const response = await chrome.tabs.sendMessage(tab.id, { action: 'extract' });
    
    if (response && response.data) {
      extractedData = response.data;
      populateForm(extractedData);
      updateSignals(extractedData.signals || []);
      
      // Update LinkedIn-specific UI
      if (isLinkedInPage && extractedData.pageType) {
        updateLinkedInUI(extractedData);
      }
    }

  } catch (error) {
    console.log('Extraction error:', error);
    // Page might not have content script, that's ok
  } finally {
    loadingState.classList.add('hidden');
    captureView.classList.remove('hidden');
  }
}

function detectPageType(url) {
  if (url.includes('linkedin.com/company')) {
    return { label: 'LinkedIn Company', badgeClass: 'badge-linkedin' };
  } else if (url.includes('linkedin.com/in/')) {
    return { label: 'LinkedIn Profile', badgeClass: 'badge-linkedin' };
  } else if (url.includes('linkedin.com/jobs')) {
    return { label: 'LinkedIn Jobs', badgeClass: 'badge-linkedin' };
  } else if (url.includes('linkedin.com')) {
    return { label: 'LinkedIn', badgeClass: 'badge-linkedin' };
  } else if (url.includes('indeed.com') || url.includes('naukri.com')) {
    return { label: 'Job Portal', badgeClass: 'badge-job' };
  } else if (url.includes('crunchbase.com') || url.includes('angel.co')) {
    return { label: 'Directory', badgeClass: 'badge-directory' };
  }
  return { label: 'Website', badgeClass: 'badge-website' };
}

function populateForm(data) {
  if (data.companyName) document.getElementById('company-name').value = data.companyName;
  if (data.website) document.getElementById('website').value = data.website;
  if (data.industry) document.getElementById('industry').value = data.industry;
  if (data.location) document.getElementById('location').value = data.location;
  if (data.employeeSize) document.getElementById('employee-size').value = data.employeeSize;
  if (data.contactName) document.getElementById('contact-name').value = data.contactName;
  if (data.contactTitle) document.getElementById('contact-title').value = data.contactTitle;
  if (data.contactLinkedin) document.getElementById('contact-linkedin').value = data.contactLinkedin;
  if (data.contactEmail) document.getElementById('contact-email').value = data.contactEmail;
}

function updateSignals(signals) {
  const container = document.getElementById('signals-list');
  
  if (!signals.length) {
    container.innerHTML = '<span class="signal-badge signal-none">No signals detected</span>';
    return;
  }

  container.innerHTML = signals.map(signal => {
    const signalClass = getSignalClass(signal.type);
    return `<span class="signal-badge ${signalClass}">${signal.label}</span>`;
  }).join('');
}

function getSignalClass(type) {
  switch(type) {
    case 'hiring': return 'signal-hiring';
    case 'tech': return 'signal-tech';
    case 'growth': return 'signal-growth';
    case 'funding': return 'signal-funding';
    default: return 'signal-none';
  }
}

// LinkedIn-specific UI updates
function updateLinkedInUI(data) {
  const linkedInInfo = document.getElementById('linkedin-info');
  if (!linkedInInfo) return;

  let html = '';
  
  if (data.pageType === 'company') {
    html = `
      <div class="linkedin-detail">
        <span class="label">📊 Company Page</span>
        ${data.openJobsCount ? `<span class="value">${data.openJobsCount} open jobs</span>` : ''}
      </div>
    `;
    if (data.foundedYear) {
      html += `<div class="linkedin-detail"><span class="label">Founded:</span> ${data.foundedYear}</div>`;
    }
  } else if (data.pageType === 'profile') {
    html = `
      <div class="linkedin-detail">
        <span class="label">👤 ${data.roleCategory === 'c_level' ? 'C-Level' : data.roleCategory || 'Profile'}</span>
        ${data.isDecisionMaker ? '<span class="badge badge-hot">Decision Maker</span>' : ''}
      </div>
    `;
    if (data.itRole) {
      html += `<div class="linkedin-detail"><span class="label">IT Role:</span> ${data.itRole}</div>`;
    }
  } else if (data.pageType === 'jobs' && data.jobs) {
    const itJobs = data.jobs.filter(j => j.isItRelevant);
    html = `
      <div class="linkedin-detail">
        <span class="label">💼 ${data.jobs.length} jobs found</span>
        <span class="value">${itJobs.length} IT-relevant</span>
      </div>
    `;
  }
  
  linkedInInfo.innerHTML = html;
}

// Capture Prospect
async function handleCapture() {
  const captureBtn = document.getElementById('capture-btn');
  captureBtn.disabled = true;
  captureBtn.textContent = 'Saving...';
  captureStatus.classList.add('hidden');

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    const prospectData = {
      company_name: document.getElementById('company-name').value,
      website: document.getElementById('website').value,
      industry: document.getElementById('industry').value,
      city: document.getElementById('location').value,
      employee_size_label: document.getElementById('employee-size').value,
      primary_contact_name: document.getElementById('contact-name').value,
      primary_contact_title: document.getElementById('contact-title').value,
      primary_contact_linkedin: document.getElementById('contact-linkedin').value,
      primary_contact_email: document.getElementById('contact-email').value,
      source_url: tab.url,
      source_type: 'chrome_extension',
      signals: extractedData.signals || []
    };

    if (!prospectData.company_name) {
      throw new Error('Company name is required');
    }

    const response = await fetch(`${API_BASE_URL}/extension-capture`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`
      },
      body: JSON.stringify(prospectData)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Failed to save prospect');
    }

    showCaptureStatus('success', `✓ Prospect saved! Score: ${data.lead_score || 'N/A'}`);

    // If LinkedIn data, also enrich via LinkedIn endpoint
    if (isLinkedInPage && extractedData.linkedinUrl) {
      await enrichFromLinkedIn(data.prospect_id);
    }

    // Clear form after success
    setTimeout(() => {
      document.querySelectorAll('.input').forEach(input => {
        if (input.tagName === 'INPUT') input.value = '';
        if (input.tagName === 'SELECT') input.selectedIndex = 0;
      });
    }, 2000);

  } catch (error) {
    showCaptureStatus('error', error.message);
  } finally {
    captureBtn.disabled = false;
    captureBtn.textContent = '➕ Add as New Prospect';
  }
}

function showCaptureStatus(type, message) {
  captureStatus.className = `status-msg ${type}`;
  captureStatus.textContent = message;
  captureStatus.classList.remove('hidden');
}

// LinkedIn-specific: Enrich company from current page
async function enrichFromLinkedIn(prospectId) {
  try {
    if (!extractedData.isLinkedIn) return;

    const companyData = {
      name: extractedData.companyName,
      industry: extractedData.industry,
      location: extractedData.location,
      employeeSize: extractedData.employeeSize,
      website: extractedData.website,
      description: extractedData.description,
      openJobsCount: extractedData.openJobsCount,
      foundedYear: extractedData.foundedYear,
      specialties: extractedData.specialties,
      linkedinUrl: extractedData.linkedinUrl,
    };

    const response = await fetch(`${API_BASE_URL}/linkedin-enrichment`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`
      },
      body: JSON.stringify({
        action: 'enrich_company',
        linkedinUrl: extractedData.linkedinUrl,
        companyData,
        prospectId,
        source: 'extension'
      })
    });

    const data = await response.json();
    
    if (response.ok) {
      console.log('LinkedIn enrichment successful:', data);
    }
  } catch (error) {
    console.log('LinkedIn enrichment error:', error);
  }
}

// LinkedIn-specific: Capture job listings
async function captureLinkedInJobs() {
  const btn = document.getElementById('capture-jobs-btn');
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Scanning...';
  }

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    // Get job listings from content script
    const response = await chrome.tabs.sendMessage(tab.id, { action: 'extractLinkedInJobs' });
    
    if (!response || !response.jobs || response.jobs.length === 0) {
      showCaptureStatus('error', 'No jobs found on this page');
      return;
    }

    const jobs = response.jobs;
    
    // Get prospect ID if we have a company
    const companyName = document.getElementById('company-name').value;
    if (!companyName) {
      showCaptureStatus('error', 'First capture the company as a prospect');
      return;
    }

    // TODO: Find or create prospect by company name, then bulk add jobs
    // For now, show the count
    const itJobs = jobs.filter(j => j.isItRelevant);
    showCaptureStatus('success', `Found ${jobs.length} jobs (${itJobs.length} IT-relevant)`);

  } catch (error) {
    showCaptureStatus('error', error.message);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = '📋 Capture Jobs';
    }
  }
}

// LinkedIn-specific: Capture decision maker from profile
async function captureDecisionMaker() {
  const btn = document.getElementById('capture-dm-btn');
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Adding...';
  }

  try {
    if (!extractedData.pageType || extractedData.pageType !== 'profile') {
      showCaptureStatus('error', 'Navigate to a LinkedIn profile first');
      return;
    }

    const dmData = {
      name: extractedData.contactName,
      title: extractedData.contactTitle,
      linkedinUrl: extractedData.contactLinkedin,
      company: extractedData.companyName,
    };

    if (!dmData.name || !dmData.title) {
      showCaptureStatus('error', 'Could not extract profile data');
      return;
    }

    // For now, add to AI assist with context
    showCaptureStatus('success', 
      `${extractedData.isDecisionMaker ? '🎯 Decision Maker: ' : '👤 '}${dmData.name} - ${dmData.title}`
    );

  } catch (error) {
    showCaptureStatus('error', error.message);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = '👤 Add Decision Maker';
    }
  }
}

// AI Assist
async function handleAIQuery(queryType) {
  const aiLoading = document.getElementById('ai-loading');
  const aiResponse = document.getElementById('ai-response');
  const aiContent = aiResponse.querySelector('.ai-response-content');

  aiLoading.classList.remove('hidden');
  aiResponse.classList.add('hidden');

  try {
    const context = {
      companyName: document.getElementById('company-name').value,
      industry: document.getElementById('industry').value,
      location: document.getElementById('location').value,
      signals: extractedData.signals || [],
      contactName: extractedData.contactName,
      contactTitle: extractedData.contactTitle,
      isLinkedIn: isLinkedInPage,
      linkedInPageType: extractedData.pageType,
    };

    const response = await fetch(`${API_BASE_URL}/extension-ai`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`
      },
      body: JSON.stringify({ queryType, context })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'AI request failed');
    }

    aiContent.textContent = data.response;
    aiResponse.classList.remove('hidden');

  } catch (error) {
    aiContent.textContent = `Error: ${error.message}`;
    aiResponse.classList.remove('hidden');
  } finally {
    aiLoading.classList.add('hidden');
  }
}

function copyAIResponse() {
  const aiContent = document.querySelector('.ai-response-content');
  navigator.clipboard.writeText(aiContent.textContent);
  document.getElementById('copy-ai-btn').textContent = '✓ Copied';
  setTimeout(() => {
    document.getElementById('copy-ai-btn').textContent = '📋 Copy';
  }, 1500);
}

// Deep AI Research - triggers comprehensive company analysis
async function runDeepResearch() {
  const companyName = document.getElementById('company-name').value;
  if (!companyName) {
    showCaptureStatus('error', 'Enter company name first');
    return;
  }
  
  handleAIQuery('deep_research');
}

// Find Similar Companies (Lookalikes)
async function findLookalikes() {
  const companyName = document.getElementById('company-name').value;
  const industry = document.getElementById('industry').value;
  
  if (!companyName) {
    showCaptureStatus('error', 'Enter company name first');
    return;
  }
  
  handleAIQuery('find_lookalikes');
}

// Add directly to HOT leads queue
async function addToHotLeads() {
  const captureBtn = document.getElementById('capture-btn');
  captureBtn.disabled = true;
  captureBtn.textContent = '🔥 Adding to HOT...';
  
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    const prospectData = {
      company_name: document.getElementById('company-name').value,
      website: document.getElementById('website').value,
      industry: document.getElementById('industry').value,
      city: document.getElementById('location').value,
      employee_size_label: document.getElementById('employee-size').value,
      primary_contact_name: document.getElementById('contact-name').value,
      primary_contact_title: document.getElementById('contact-title').value,
      primary_contact_linkedin: document.getElementById('contact-linkedin').value,
      primary_contact_email: document.getElementById('contact-email').value,
      source_url: tab.url,
      source_type: 'chrome_extension',
      signals: extractedData.signals || [],
      call_immediately: true,
      lead_classification: 'hot'
    };

    const response = await fetch(`${API_BASE_URL}/extension-capture`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`
      },
      body: JSON.stringify(prospectData)
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Failed');

    showCaptureStatus('success', '🔥 Added to HOT Leads Queue!');
  } catch (error) {
    showCaptureStatus('error', error.message);
  } finally {
    captureBtn.disabled = false;
    captureBtn.textContent = '➕ Add as New Prospect';
  }
}

// Detect LinkedIn job changes
async function detectJobChanges() {
  handleAIQuery('job_change_detection');
}

// Analyze LinkedIn Post for lead intent
async function analyzeLinkedInPost() {
  const btn = document.getElementById('analyze-post-btn');
  const resultSection = document.getElementById('post-analysis-result');
  const resultContent = document.getElementById('post-analysis-content');

  if (!authToken) {
    showStatus('Please sign in first', 'error');
    return;
  }

  btn.disabled = true;
  btn.textContent = '⏳ Analyzing...';

  try {
    // Extract post data from the current page via content script
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const response = await chrome.tabs.sendMessage(tab.id, { action: 'extractLinkedInPost' });

    if (!response?.post?.post_content) {
      showStatus('Could not extract post content. Make sure you are on a LinkedIn post.', 'error');
      btn.disabled = false;
      btn.textContent = '🎯 Analyze Post';
      return;
    }

    const postData = response.post;

    // Call the analyze-linkedin-post edge function
    const apiResponse = await fetch(`${API_BASE_URL}/analyze-linkedin-post`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        action: 'analyze',
        post_content: postData.post_content,
        author_name: postData.author_name,
        author_headline: postData.author_headline,
        post_url: postData.post_url,
      }),
    });

    const data = await apiResponse.json();

    if (!apiResponse.ok || data.error) {
      throw new Error(data.error || 'Analysis failed');
    }

    const a = data.analysis;

    // Display results
    resultContent.innerHTML = `
      <div style="margin-bottom: 6px;">
        <strong>${a.is_lead ? '🎯 LEAD DETECTED' : '❌ No Lead Intent'}</strong>
        ${a.is_lead ? ` <span style="color: #059669; font-weight: bold;">Score: ${a.lead_score}/10</span>` : ''}
      </div>
      ${a.requirement_type ? `<div style="margin-bottom: 4px;"><strong>Type:</strong> ${a.requirement_type}</div>` : ''}
      ${a.intent_summary ? `<div style="margin-bottom: 4px;"><strong>Intent:</strong> ${a.intent_summary}</div>` : ''}
      ${a.urgency ? `<div style="margin-bottom: 4px;"><strong>Urgency:</strong> ${a.urgency}</div>` : ''}
      ${a.suggested_action ? `<div style="margin-bottom: 4px;"><strong>Action:</strong> ${a.suggested_action}</div>` : ''}
      ${a.ai_comment ? `
        <div style="margin-top: 8px; padding: 6px; background: #e0f2fe; border-radius: 4px;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
            <strong>💬 Comment:</strong>
            <button onclick="navigator.clipboard.writeText(\`${a.ai_comment.replace(/`/g, '\\`').replace(/\\/g, '\\\\')}\`); this.textContent='✓ Copied'" style="font-size: 10px; cursor: pointer; border: 1px solid #93c5fd; border-radius: 3px; padding: 1px 6px; background: white;">📋 Copy</button>
          </div>
          <div style="font-size: 11px;">${a.ai_comment}</div>
        </div>
      ` : ''}
      ${a.ai_dm_message ? `
        <div style="margin-top: 6px; padding: 6px; background: #f0fdf4; border-radius: 4px;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
            <strong>✉️ DM:</strong>
            <button onclick="navigator.clipboard.writeText(\`${a.ai_dm_message.replace(/`/g, '\\`').replace(/\\/g, '\\\\')}\`); this.textContent='✓ Copied'" style="font-size: 10px; cursor: pointer; border: 1px solid #86efac; border-radius: 3px; padding: 1px 6px; background: white;">📋 Copy</button>
          </div>
          <div style="font-size: 11px; white-space: pre-wrap;">${a.ai_dm_message}</div>
        </div>
      ` : ''}
    `;
    resultSection.classList.remove('hidden');
    showStatus('Post analyzed successfully!', 'success');

  } catch (error) {
    console.error('Post analysis error:', error);
    showStatus(`Analysis failed: ${error.message}`, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = '🎯 Analyze Post';
  }
}
