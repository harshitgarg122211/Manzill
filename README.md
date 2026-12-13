# 🔑 Manzil App

Dark, gaming-style login + approval app. Pure HTML/CSS/JS, **no backend** (data lives in the browser's LocalStorage).

## Files
`index.html` (home/login/request) · `admin.html` (admin panel) · `style.css` · `app.js` · `logo.png`

## Setup
1. Open `app.js` and edit `CFG`: set `ADMIN_NUMBER` (WhatsApp number with country code, no `+`) and change `ADMIN_PASS`.
2. Replace `logo.png` with your own logo (square image).

## Deploy to GitHub Pages
1. Create a new public repo on GitHub named `manzil-app`.
2. Upload all files (Add file → Upload files) and commit to `main`.
3. Go to **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**, select `main` and `/ (root)`, then Save.
5. After about a minute your site is live at `https://YOUR-USERNAME.github.io/manzil-app/`.

## Usage
- Admin login: `admin` / `admin123` (change it) → opens the admin panel.
- Admin saves an `https://` redirect link; approved users are sent there after 1.5 seconds.
- Share the Approval Request Link (`index.html?request=approve`) from the admin panel.

## ⚠️ Limitations
LocalStorage is per browser and per device. Users registered on their phone are **not** visible in the admin's browser, and approvals don't sync between devices. Passwords and the admin login are visible in client-side code. This suits demos and personal use. For real multi-user approval you need a backend (Firebase, Supabase, etc.).
