# CRM Nova — Chrome Extension (v1)

Lead capture for LinkedIn, websites, and any page → CRM Nova.

## Install (developer mode)

1. Open `chrome://extensions`
2. Enable **Developer mode** (top right)
3. Click **Load unpacked** and select this `extension/` folder
4. Pin the extension and sign in with your CRM Nova credentials

## Features

- **Auto-capture** name, company, email, phone, website, LinkedIn URL
- **LinkedIn-aware** (profile + company pages)
- **Quick actions**: tags, assign user, service, notes
- **Duplicate check** by company/website
- **Auto signals**: hiring, funding, tech stack, expansion
- **Background sync** via Supabase Edge Functions
- MV3, minimal permissions: `activeTab`, `storage`, `scripting`

## Endpoints used

- `POST extension-auth` — login (email/password) → token
- `GET  extension-meta` — tags, users, service categories
- `POST extension-capture` — save prospect (with tags/assign/service)

## Files

```
extension/
  manifest.json    MV3 manifest
  popup.html       Popup UI
  popup.css        Styling
  popup.js         UI logic + API calls
  content.js       Page scraper (LinkedIn + generic)
  background.js    Service worker (badge + lifecycle)
  config.js        Supabase URL + anon key
```
