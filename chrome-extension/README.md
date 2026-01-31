# Cybaem AI Chrome Extension

Capture prospects from LinkedIn, company websites, and job portals with one click.

## Installation

### Development Mode

1. Open Chrome and navigate to `chrome://extensions/`
2. Enable "Developer mode" (toggle in top right)
3. Click "Load unpacked"
4. Select the `chrome-extension` folder from this project

### Production

The extension will be published to Chrome Web Store for easy installation.

## Features

### One-Click Capture
- Works on LinkedIn (Company & Profile pages)
- Job portals (Indeed, Naukri)
- Startup directories (Crunchbase, AngelList)
- Google Maps business listings
- Any company website

### Auto-Extraction
- Company name & details
- Decision maker info
- Intent signals (hiring, tech stack, funding)
- Public contact information

### AI Assist
Built-in AI assistant for:
- "Does this company need IT services?"
- "What Cybaem Tech service fits here?"
- "Generate LinkedIn outreach message"
- "Generate cold email"

### Security
- Requires Cybaem AI login
- Tenant-isolated data
- Captures public information only
- No credential storage

## Required Icons

Create the following icon files in the `icons/` folder:
- icon16.png (16x16 pixels)
- icon48.png (48x48 pixels)
- icon128.png (128x128 pixels)

Use the Cybaem AI logo or a brain emoji (🧠) styled icon.

## API Endpoints

The extension communicates with:
- `/extension-auth` - Authentication
- `/extension-capture` - Save prospects
- `/extension-ai` - AI assist queries

## Compliance Notes

- Manual capture only (no automation)
- Public data only
- User must confirm before saving
- Rate limited per user
