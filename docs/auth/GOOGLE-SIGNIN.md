# MediCore HMS — Google Sign-In Architecture & Owner Setup Guide

MediCore uses **Google Identity Services (GIS)** with **backend ID-token verification** (`google-auth-library`). No Google OAuth Client Secret is required or stored.

## 1. End-to-End Authentication Flow

```mermaid
sequenceDiagram
  autonumber
  participant Browser as React AuthUI (/login, /register)
  participant GIS as Google Identity Services (gsi/client)
  participant API as Express POST /api/auth/google
  participant Google as OAuth2Client.verifyIdToken
  participant DB as MongoDB (User + Session)

  Browser->>GIS: Lazily load gsi/client only on auth routes
  GIS-->>Browser: User selects Google account -> returns signed ID token (credential)
  Browser->>API: POST /api/auth/google { credential }
  API->>Google: verifyIdToken({ idToken: credential, audience: GOOGLE_CLIENT_ID })
  Google-->>API: Verified payload (sub, email, email_verified === true, iss, exp, aud)
  API->>DB: Lookup by googleId (sub) -> else verified email -> else create patient
  API->>DB: Verify isActive & account status, createUserSession + audit log
  API-->>Browser: Same { user, token, refreshToken, sessionId, expiresAt, isNewUser } payload
  Browser->>Browser: AuthContext.persistSession + redirect to role dashboard or booking returnTo
```

## 2. Environment Variables

| Scope | Variable | Example | Purpose |
| :--- | :--- | :--- | :--- |
| Backend (`backend/.env`) | `GOOGLE_CLIENT_ID` | `123456-abc.apps.googleusercontent.com` | Expected `aud` verified by `OAuth2Client.verifyIdToken` |
| Frontend (`.env`) | `VITE_GOOGLE_CLIENT_ID` | `123456-abc.apps.googleusercontent.com` | Same Web Client ID passed to `google.accounts.id.initialize`; button stays hidden if unset |

> Never add `GOOGLE_CLIENT_SECRET`. The GIS ID-token flow uses public JWKS verification only.

## 3. Google Cloud Console Setup Steps

1. Open [Google Cloud Console](https://console.cloud.google.com/) and select your MediCore project.
2. Go to **APIs & Services → OAuth consent screen**:
   - Choose **External** (or Internal for Workspace-only).
   - Set app name (`MediCore HMS`), user support email, and developer contact email.
   - Add scopes `openid`, `email`, and `profile`.
   - Link your **Privacy Policy** (`/privacy-policy`) and **Terms** (`/terms`) URLs.
3. Go to **APIs & Services → Credentials → Create Credentials → OAuth client ID**:
   - Application type: **Web application**.
   - Name: `MediCore HMS Web`.
   - Under **Authorized JavaScript origins**, add:
     - `http://localhost:5173` (local Vite dev)
     - `https://<your-production-domain>` (production SPA origin)
   - Leave **Authorized redirect URIs** empty for the GSI credential popup/One-Tap callback flow (or add your SPA origin if using redirect UX).
4. Copy the generated **Client ID** (`...apps.googleusercontent.com`) into both:
   - `backend/.env` as `GOOGLE_CLIENT_ID`
   - `.env` as `VITE_GOOGLE_CLIENT_ID`
5. Rebuild or restart frontend + backend servers.

## 4. Security, CSP, COOP & Account Rules

- **Token verification**: `backend/services/googleAuthService.js` enforces `audience = env.googleClientId`, valid issuer (`accounts.google.com` or `https://accounts.google.com`), non-expired `exp`, non-empty `sub`, normalized email, and `email_verified === true`.
- **Account resolution**:
  1. Matches existing user by sparse unique `googleId` (`sub`).
  2. Otherwise matches existing verified email and links `googleId`, preserving existing `role` (e.g., doctor/admin/patient) and account data without creating duplicate users.
  3. Otherwise creates a new account with server-enforced `role: "patient"` and `authProvider: "google"`. Client-supplied `role`, admin flags, or privileges are ignored.
- **Blocked/suspended/unapproved states**: Inactive users (`isActive: false`) and rejected doctor accounts are refused cleanly with generic HTTP 401 messages so email/account existence is never leaked.
- **Passwordless accounts**: Users created solely via Google have `authProvider: "google"` and no local password hash (`password` schema requirement is conditional on `authProvider !== "google"`). Local email login safely returns generic 401 without crashing, `privacyController` deletion confirmation safely asks passwordless accounts to set a local password first, and users can set a local password anytime through the existing `/forgot-password` OTP reset flow.
- **Existing-doc backfill (optional, idempotent)**:
  - Dry run: `node migrations/scripts/backfillAuthProvider.js --dry-run`
  - Apply: `node migrations/scripts/backfillAuthProvider.js`
- **CSP & COOP headers** updated in `vercel.json`, `nginx.conf`, and `backend/app.js`:
  - `Cross-Origin-Opener-Policy: same-origin-allow-popups`
  - `script-src`: `https://accounts.google.com/gsi/client`
  - `frame-src`: `https://accounts.google.com/gsi/`
  - `connect-src`: `https://accounts.google.com/gsi/` and `https://api.open-meteo.com`
  - `style-src`: `https://accounts.google.com/gsi/style`

## 5. Manual Live Verification Checklist (Owner)

> Automated tests mock `OAuth2Client.verifyIdToken`. Because no real Google OAuth Client ID was provisioned in this environment, the live browser round-trip is marked `NOT VERIFIED` until completed with real credentials:

- [ ] Set real `GOOGLE_CLIENT_ID` in `backend/.env` and matching `VITE_GOOGLE_CLIENT_ID` in `.env` and rebuild/restart.
- [ ] Visit `/login` and confirm the official Google button renders inside the right auth card.
- [ ] Sign in with a brand-new Google account and verify redirection to `/patient/dashboard` (or returning to the pending `/doctors/:id` booking intent).
- [ ] Sign out, visit `/login`, sign in with an existing local user's verified Gmail address, and confirm the same account logs in without duplicating the user record or altering its role.
- [ ] Confirm browser DevTools console shows zero CSP or `Cross-Origin-Opener-Policy` warnings during the Google popup flow.
