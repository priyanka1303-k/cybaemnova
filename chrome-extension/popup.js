// Cybaem AI Chrome Extension - Popup Script

const API_BASE_URL = 'https://pkwlgywowvyztnbsvjff.supabase.co/functions/v1';

// DOM Elements
let authScreen, mainScreen, loadingState, captureView;
let authError, captureStatus;

// State
let authToken = null;
let currentUser = null;
let extractedData = {};

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
  // Get DOM elements
  authScreen = document.getElementById('auth-screen');
  mainScreen = document.getElementById('main-screen');
  loadingState = document.getElementById('loading-state');
  captureView = document.getElementById('capture-view');
  authError = document.getElementById('auth-error');
  captureStatus = document.getElementById('capture-status');

  // Event listeners
  document.getElementById('login-btn').addEventListener('click', handleLogin);
  document.getElementById('logout-btn').addEventListener('click', handleLogout);
  document.getElementById('capture-btn').addEventListener('click', handleCapture);
  document.getElementById('copy-ai-btn').addEventListener('click', copyAIResponse);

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
    document.getElementById('page-type').textContent = pageType.label;
    document.getElementById('page-type').className = `badge ${pageType.badgeClass}`;
    document.getElementById('page-url').textContent = tab.url.substring(0, 40) + '...';

    // Extract data from page via content script
    const response = await chrome.tabs.sendMessage(tab.id, { action: 'extract' });
    
    if (response && response.data) {
      extractedData = response.data;
      populateForm(extractedData);
      updateSignals(extractedData.signals || []);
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
  if (url.includes('linkedin.com')) {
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
      signals: extractedData.signals || []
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

// NEW: Deep AI Research - triggers comprehensive company analysis
async function runDeepResearch() {
  const companyName = document.getElementById('company-name').value;
  if (!companyName) {
    showCaptureStatus('error', 'Enter company name first');
    return;
  }
  
  handleAIQuery('deep_research');
}

// NEW: Find Similar Companies (Lookalikes)
async function findLookalikes() {
  const companyName = document.getElementById('company-name').value;
  const industry = document.getElementById('industry').value;
  
  if (!companyName) {
    showCaptureStatus('error', 'Enter company name first');
    return;
  }
  
  handleAIQuery('find_lookalikes');
}

// NEW: Add directly to HOT leads queue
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

// NEW: Detect LinkedIn job changes
async function detectJobChanges() {
  handleAIQuery('job_change_detection');
}
