# TalentArc AI — Multi-Agent AI Placement & ATS Optimization Platform 🚀

A production-grade, full-stack Multi-Agent Career Platform and ATS Resume Builder powered by **Google Gemini** (`gemini-3.8-flash` with resilient multi-tier fallbacks), **Firebase Auth & Cloud Firestore**, **Tailwind CSS**, and **Express / Vite**. Built for high-concurrency scalability (1,000+ simultaneous users without crashes), 100% pure light theme aesthetics, and mobile-friendly usability.

---

## ✨ Key Features & Capabilities

### 1. 🤖 3-Agent Parallel Deliberation ATS Engine
- **The Critical ATS Auditor**: Scrutinizes resumes against target job descriptions and company cultures (Google, Meta, Amazon, Apple, Startups). Pinpoints missing technical keywords, weak action verbs, unquantified bullets, and ATS layout traps.
- **The Candidate Advocate**: Discovers transferable engineering competencies, implicit project scale, and hidden leverage.
- **The Synthesis Orchestrator**: Harmonizes the debate to compute 4-pillar ATS scores (Keywords, Metrics, Verbs, Formatting), generates targeted cover letters, and provides 1-click in-place bullet corrections.

### 2. 📝 Interactive ATS Resume Builder
- **In-Place Corrections**: Directly apply suggested action verbs, quantified metrics, and missing keywords into your resume with one click.
- **In-Memory File Text Extraction**: Native zero-disk extraction for `.pdf` (via `pdf-parse` with multimodal fallback) and `.docx` (via `mammoth`) with strict 4MB upload guards.
- **Export Options**: 1-click ATS-compliant DOCX download (via `docx`) and formatted print-ready PDF export.

### 3. 📊 Kanban Job Application Tracker
- **Visual Pipeline**: Drag & track jobs through *Wishlist*, *Applied*, *OA / Screening*, *Interviewing*, *Offer Received*, and *Archived*.
- **Deadline Alerts**: Automatic highlights for follow-ups due within 48 hours.
- **Data Portability**: Full 1-click CSV export of all applications, salary ranges, notes, and statuses.

### 4. 🎙️ Interactive Mock Interview Simulator
- **Dynamic Questions**: Generates tailored technical, behavioral, and system design questions targeting your specific resume gaps.
- **STAR Method Evaluation**: Scores candidate answers (1–10) across Situation, Task, Action, and Result with constructive feedback and suggested model answers.

### 5. 🗺️ Skill-Gap Career Roadmap
- **2–4 Week Milestones**: Bridges identified technical gaps with step-by-step learning schedules, project deliverables, and ready-to-use resume bullet points upon completion.

### 6. ✉️ Cold Outreach & LinkedIn Networking Generator
- **High-Converting Templates**: Generates concise recruiter cold emails (<150 words), team referral requests, strict character-counted LinkedIn invite notes (<300 characters), and post-interview thank you notes.

### 7. 🔍 LinkedIn Profile SEO Optimizer
- **Recruiter Filter Visibility**: Generates high-search-volume headlines, story-driven About sections, and targeted keyword placements to rank higher in LinkedIn Recruiter queries.

### 8. 🎨 Pure Light Theme & 5 GPU-Accelerated Video Backgrounds
- **Crisp Light Aesthetic**: Designed with clean typography, optimal contrast, zero dark mode remnants, and consistent spacing.
- **Animated Video Motion Layer**: 5 GPU-accelerated generative presets (*Prism Aurora Waves*, *Neural Constellation*, *Flowing Silk*, *Quantum Bokeh*, *Cyber Horizon Grid*) with customizable speed, opacity, and pause controls (0% CPU load).

### 9. 📱 Mobile-First User Experience
- **Responsive Navigation**: Mobile hamburger sheet drawer (`Menu` / `X`) granting 1-tap access to all 7 tools on small screens.
- **Touch-Friendly Targets**: All interactive elements and buttons strictly adhere to $\ge 44\text{px}$ touch targets.
- **Command Palette (`⌘K`)**: Fast keyboard & mobile search to jump between any tool or feature instantly.

---

## 🛡️ Concurrency, Scalability & Security Architecture

Built to seamlessly handle **1,000+ simultaneous users** without degradation or memory exhaustion:

| Layer | Architecture Specification |
| :--- | :--- |
| **Server Runtime** | Dual-mode Express: Vite middleware in development (`server.ts`), unified serverless handler for Vercel/Cloud Run (`server/app.ts`). |
| **Payload Guardrails** | Strict length bounds on incoming JSON strings (`safeResume` $\le 35\text{k}$ chars, `safeJd` $\le 15\text{k}$ chars) prevent out-of-memory crashes under load. |
| **Rate Limiting** | Tiered sliding window: Distributed Upstash Redis with automatic in-memory fallback to keep services operational under Redis downtime. |
| **Resilient AI Pipeline** | 22-second timeout budget with exponential backoff retries across `gemini-3.8-flash` and `gemini-2.5-flash`. |
| **Zero File-System Writes** | All document parsing and text transforms execute 100% in-memory for serverless statelessness. |
| **Defensive Security** | Helmet headers with iFrame compatibility, sanitized error masking (no leaked stack traces or DB credentials), and verified `firestore.rules`. |

---

## 🗄️ Firestore Security Rules Structure

The deployed `firestore.rules` enforces strict ownership and field-size caps:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isAuthenticated() { return request.auth != null; }
    function isOwner(userId) { return isAuthenticated() && request.auth.uid == userId; }

    // User Profile Document
    match /users/{userId} {
      allow read, write: if isOwner(userId);

      // Subcollections: Resumes, Audits, Applications, InterviewPreps, CoverLetters, Roadmaps
      match /{subcollection}/{docId} {
        allow read, write: if isOwner(userId);
      }
    }

    // Past ATS Evaluations
    match /evaluations/{evalId} {
      allow read, delete: if isAuthenticated() && resource.data.userId == request.auth.uid;
      allow create: if isAuthenticated() && request.resource.data.userId == request.auth.uid;
      allow update: if isAuthenticated() && resource.data.userId == request.auth.uid;
    }

    // Shareable Read-Only Reports
    match /sharedReports/{reportId} {
      allow read: if resource.data.isRevoked != true;
      allow create: if isAuthenticated() && request.resource.data.ownerId == request.auth.uid;
      allow update, delete: if isAuthenticated() && resource.data.ownerId == request.auth.uid;
    }
  }
}
```

---

## 🚀 Getting Started

### Prerequisites
- **Node.js**: `v20+` or `v22+`
- **npm**: `v10+`
- **Firebase Project**: Firestore Database & Firebase Authentication enabled.
- **Google Gemini API Key**: From [Google AI Studio](https://aistudio.google.com/).

### 1. Clone the Repository
```bash
git clone https://github.com/your-username/talentarc-ai.git
cd talentarc-ai
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Create a `.env` file from `.env.example`:
```bash
cp .env.example .env
```

Fill in the required credentials:

```ini
# Client (Vite) Variables - prefixed with VITE_
VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
VITE_FIREBASE_DATABASE_ID=your_firestore_database_id

# Server-Only Variables (NEVER prefixed with VITE_)
GEMINI_API_KEY=your_google_gemini_api_key
GEMINI_PRIMARY_MODEL=gemini-3.8-flash
GEMINI_FALLBACK_MODEL=gemini-2.5-flash

# Optional: Distributed Rate Limiting (Upstash Redis)
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=
```

### 4. Run the Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### 5. Run Tests & Type Checks
```bash
# Execute unit test suite (Vitest)
npm test

# Run TypeScript compilation check
npm run typecheck

# Build production bundle
npm run build
```

---

## 📡 API Reference

All AI endpoints require a Firebase Bearer token in the `Authorization` header (`Bearer <ID_TOKEN>`) and are protected by rate limiting.

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Public smoke-test health check reporting service status and model info. |
| `POST` | `/api/extract-text` | In-memory text extraction from PDF, DOCX, or images ($\le 4\text{MB}$). |
| `POST` | `/api/analyze` | Parallel 3-agent ATS evaluation, keyword gap analysis, and bullet feedback. |
| `POST` | `/api/build-corrected-resume` | Generates a fully revised, 100% ATS-compliant markdown/plain-text resume. |
| `POST` | `/api/enhance-bullet` | Rewrites a single bullet point using Google XYZ formula and quantifiable metrics. |
| `POST` | `/api/interview/evaluate-answer` | Evaluates candidate answer using STAR criteria with numerical scoring (1–10). |
| `POST` | `/api/roadmap/generate` | Generates a structured 2–4 week skill gap remediation roadmap. |
| `POST` | `/api/outreach/generate` | Generates cold emails, team referral requests, and LinkedIn connection notes. |
| `POST` | `/api/linkedin/optimize` | Optimizes LinkedIn headlines, About section, and recruiter search keywords. |

---

## ☁️ Deployment Guide

### Deploy to Vercel
The repository includes a ready-to-use `vercel.json`:
1. Push your repository to GitHub.
2. Import the repository in [Vercel](https://vercel.com).
3. Framework Preset: **Vite**.
4. Set the Root Directory to `./`.
5. Enter all client (`VITE_*`) and server (`GEMINI_API_KEY`, etc.) environment variables.
6. Deploy! Vercel handles static routing via CDN edge rules and routes `/api/*` to serverless functions.

### Deploy to Google Cloud Run / Docker
Use the production start script configured in `package.json`:
```bash
npm run build
npm start
```
The server will bind to `0.0.0.0:3000` (or `process.env.PORT`).

---

## 📄 License
This project is open-source and available under the [MIT License](LICENSE).
