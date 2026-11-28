# M3LOMH Platform — Deployment

1. **Firebase**: create a project → add a Web App → paste its config into `js/firebase-config.js`.
2. Enable **Authentication → Email/Password**; create your admin user; copy its **UID**.
3. **Firestore Database** (production mode) → Rules → paste `firestore.rules`, replace `ADMIN_UID_HERE` with your UID → Publish.
4. Authentication → Settings → **Authorized domains**: add `<user>.github.io`. Enable **App Check** (reCAPTCHA v3) when possible.
5. **GitHub Pages**: push this folder to a repo → Settings → Pages → Deploy from branch `main` / root.
6. Open `/vault-ctrl-m3.html` (never link to it). `/admin.html` is the honeypot decoy.
7. First run: in the vault, pick `site_settings` and save theme/social links. Promo codes: the Document ID **is** the code (uppercase), e.g. `M3LOMH25`.

## DOMPurify SRI
Generate the hash and add `integrity="sha384-..."` to the script tag in `index.html`:
`curl -s https://cdnjs.cloudflare.com/ajax/libs/dompurify/3.1.6/purify.min.js | openssl dgst -sha384 -binary | openssl base64 -A`

## Notes
- All dynamic content is rendered with `textContent` (no `innerHTML`), and external URLs must be `https://`.
- Client-side lockout is a deterrent only; real protection is `firestore.rules` + Firebase Auth.
- GitHub Pages cannot set HTTP headers, so CSP is applied via `<meta>`.

## Structure (v2)
```
index.html  vault-ctrl-m3.html  admin.html  firestore.rules  README.md
assets/shield.png (shield only, transparent) assets/logo.png (full logo)
css/style.css   js/{firebase-config,i18n,app,vault,honeypot}.js
```
Collections: `tracks` (parent empty = main section), `lessons` (track = track id), `materials`, `commands`, `promo_codes` (doc id = code), `site_settings/global`, `security_logs`.

## Enable Firebase App Check (recommended)
1. Google Cloud / reCAPTCHA admin: create a **reCAPTCHA v3** key, add your `<user>.github.io` domain, copy the **site key**.
2. Firebase Console → App Check → your Web app → Register → reCAPTCHA v3 → paste the **secret key**.
3. In `js/firebase-config.js` replace `RECAPTCHA_SITE_KEY_HERE` with the site key (the code is a safe no-op until you do).
4. Test the site, check App Check metrics for verified requests, then click **Enforce** for Cloud Firestore.
5. For local testing use a debug token (`self.FIREBASE_APPCHECK_DEBUG_TOKEN = true`) and register it in the console.

## Security notes
- `js/honeypot.js` (decoy page) contains only the log writer; `js/vault.js` is loaded by the vault page only.
- Logged in as a non-admin? The vault logs `unauthorized_vault_access` and signs you out.
- Prices in WhatsApp messages are client-generated: use **Verify Order / Promo** in the vault to confirm the official price by Order ID.
