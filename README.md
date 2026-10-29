# CareerForge Engine — Multi-Agent AI Placement & ATS Optimization Platform 🚀

A production-ready, full-stack Multi-Agent Career Platform and ATS Resume Builder powered by **Google Gemini** (`gemini-3.8-flash` with resilient fallbacks), **Firebase Auth & Firestore**, and designed specifically for **zero-configuration Vercel deployment** alongside local Node.js development.

---

## 🏗️ Architecture & Server Split

The codebase uses a serverless-safe split architecture:

- **Serverless API (`server/app.ts`)**: An Express app configured with Helmet security headers, CORS controls, and Zod request/environment validation. It **never** calls `app.listen()` and **never** imports Vite.
- **Vercel Serverless Function (`api/index.ts`)**: Re-exports `server/app.ts` as a unified Vercel serverless function handling all `/api/*` endpoints.
- **Local Dev Server (`server.ts`)**: Mounts Vite middleware on top of `server/app.ts` and listens on `http://localhost:3000`.
- **Static Frontend**: Static Vite SPA bundle compiled into `dist/` served via Vercel CDN edge rewrites.
- **In-Memory Text Parsers**: PDF (`pdf-parse`) and DOCX (`mammoth`) in-memory parsing with a 4MB serverless body guard.
- **Distributed Rate Limiting**: Upstash Redis sliding window with automatic Firestore transaction fallback.

---

## 🔥 Firebase Setup

Follow these exact steps in the [Firebase Console](https://console.firebase.google.com/):

### 1. Enable Authentication Providers
1. Go to **Authentication -> Sign-in method**.
2. Enable **Email/Password**.
3. Enable **Google** (set your project support email).
4. Enable **Anonymous** (for guest candidate evaluations).

### 2. Configure Authorized Domains
1. In **Authentication -> Settings -> Authorized Domains**, add:
   - `localhost`
   - `127.0.0.1`
   - `your-project.vercel.app` (your production Vercel deployment domain)
   - Your custom domain (e.g., `careerforge.ai`)

### 3. Configure Google Cloud OAuth Client
1. Go to [Google Cloud Console -> APIs & Services -> Credentials](https://console.cloud.google.com/apis/credentials).
2. Select your **Web client (auto created by Google Service)** under OAuth 2.0 Client IDs.
3. Under **Authorized JavaScript origins**, add:
   - `http://localhost:3000`
   - `https://your-project.vercel.app`
4. Under **Authorized redirect URIs**, add:
   - `https://your-project.vercel.app/__/auth/handler`
   - `https://<FIREBASE_PROJECT_ID>.firebaseapp.com/__/auth/handler`
5. Click **Save**.

### 4. Deploy Firestore Security Rules
Deploy the included `firestore.rules` and `firestore.indexes.json` using the Firebase CLI or copy them directly into the Firestore Console:
```bash
firebase deploy --only firestore:rules,firestore:indexes
```

### 5. Generate Firebase Admin Service Account
1. Go to **Project Settings -> Service accounts**.
2. Click **Generate new private key** and download the JSON file.
3. Base64-encode the file:
   - **Linux**: `base64 -w0 serviceAccountKey.json`
   - **macOS**: `base64 -i serviceAccountKey.json`
4. Copy the encoded string into your `FIREBASE_SERVICE_ACCOUNT_BASE64` environment variable.

---

## ⚡ Deploy to Vercel

The project is pre-configured with `vercel.json` for zero manual code changes:

### Step 1: Push to GitHub
```bash
git add .
git commit -m "feat: production Vercel-ready CareerForge platform"
git push origin main
```

### Step 2: Import into Vercel
1. Log in to [Vercel](https://vercel.com/) and click **Add New -> Project**.
2. Select your GitHub repository and click **Import**.
3. Set **Framework Preset** to `Vite`.
4. Ensure **Root Directory** is `./`.
5. Build settings will automatically detect:
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`

### Step 3: Configure Environment Variables
In the Vercel Project Settings, add the following variables:

#### Client-side (Vite)
- `VITE_FIREBASE_API_KEY`: Your Firebase web API key
- `VITE_FIREBASE_AUTH_DOMAIN`: `your-project.firebaseapp.com`
- `VITE_FIREBASE_PROJECT_ID`: Your Firebase project ID
- `VITE_FIREBASE_STORAGE_BUCKET`: `your-project.firebasestorage.app`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`: Your sender ID
- `VITE_FIREBASE_APP_ID`: Your Firebase web app ID
- `VITE_FIREBASE_DATABASE_ID`: (Optional) Your provisioned Firestore database ID

#### Server-side (Serverless Functions)
- `GEMINI_API_KEY`: Your Google Gemini API key from [Google AI Studio](https://aistudio.google.com/)
- `GEMINI_PRIMARY_MODEL`: `gemini-3.8-flash` (or override)
- `GEMINI_FALLBACK_MODEL`: `gemini-2.5-flash`
- `FIREBASE_SERVICE_ACCOUNT_BASE64`: The base64 string from Firebase Setup step 5
- `ALLOWED_ORIGINS`: `https://your-project.vercel.app`
- `UPSTASH_REDIS_REST_URL`: (Optional) Upstash Redis URL for rate limiting
- `UPSTASH_REDIS_REST_TOKEN`: (Optional) Upstash Redis token

### Step 4: Deploy
Click **Deploy**. Once the initial deployment finishes:
1. Copy your live deployment URL (e.g. `https://careerforge.vercel.app`).
2. Add that URL to Firebase Authorized Domains (Step 2 above) and Google OAuth Client (Step 3 above).
3. Trigger a redeploy in Vercel to activate all hooks.

---

## 🧪 Production Smoke-Test Checklist

Verify each of the following before public launch:

- [x] **Smoke Test Route**: `GET /api/health` returns `{ ok: true, status: "healthy" }` without requiring an auth header.
- [x] **Registration**: Register with Email + Password; live password strength meter enforces 8+ chars and numbers.
- [x] **Verification**: A banner displays if unverified with a 30s cooldown on the "Resend Verification" button.
- [x] **Login**: Email + Password login with "Remember Me" local persistence.
- [x] **Google Sign-In**: Popup opens Google account chooser; popup closes silently if dismissed; falls back to redirect on mobile or popup blocker.
- [x] **Guest Sign-In**: "Continue as Guest" logs in anonymously; upgrading via registration or Google links the credential and preserves existing data.
- [x] **Password Reset**: "Forgot Password" sends a generic confirmation message without disclosing email existence.
- [x] **Protected Routes**: Navigating directly to `/dashboard` while logged out redirects to `/login` and remembers the return path.
- [x] **Deep Linking**: Refreshing `/dashboard`, `/tracker`, `/interview`, or `/report/:id` serves `index.html` via Vercel rewrites without a 404.
- [x] **AI Route Protection**: AI routes (`/api/analyze`, `/api/build-corrected-resume`, etc.) return `401 Unauthorized` without a Bearer token and `200 OK` with a valid Firebase ID token.
- [x] **Token Refresh**: Client `apiClient` automatically forces an ID token refresh and retries once on 401.
- [x] **Rate Limiting**: Exceeding the hourly quota returns `429 Too Many Requests` with a `Retry-After` header.
- [x] **Server-Sent Events**: `/api/analyze/stream` streams deliberation stages with graceful JSON fallback.
- [x] **Document Import**: Importing a PDF or DOCX file under 4MB parses text in-memory; files exceeding 4MB trigger a friendly 413 error.
- [x] **DOCX & PDF Export**: Resumes export to Word `.docx` via `docx` library and ATS-compliant print PDF.
- [x] **Account Deletion**: "Delete Account" deletes all user subcollections in Firestore and deletes the Firebase Auth user.

---

## 💻 Local Development

```bash
# Install dependencies
npm install

# Start local full-stack dev server on port 3000
npm run dev

# Run unit tests
npm test

# Check TypeScript types
npm run typecheck

# Build production bundle
npm run build
```
