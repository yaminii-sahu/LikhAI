# LIKH AI — Vercel & Production Deployment Guide

This guide walks you through deploying **LIKH AI** with:
1. **Frontend (Flutter Web)** hosted on **Vercel** with global CDN caching and automatic HTTPS.
2. **Backend (FastAPI + PaddleOCR)** deployed on a container platform (**Render**, **Google Cloud Run**, or **Railway**).

---

## Architecture Overview

```
┌─────────────────────────────────┐
│        User / Browser           │
└────────────────┬────────────────┘
                 │
                 ▼
┌─────────────────────────────────┐
│   Vercel (Frontend & CDN)       │
│   https://your-likhai.vercel.app│
│   - Flutter Web SPA             │
│   - Reverse Proxy (/api/*)      │
└────────────────┬────────────────┘
                 │ (Proxied or Direct)
                 ▼
┌─────────────────────────────────┐
│  Container Host (Backend API)   │
│  https://likhai-api.onrender.com│
│  - FastAPI                      │
│  - PaddleOCR (PP-OCRv6)         │
│  - OpenCV Preprocessing         │
│  - Gemini / Ollama AI Cleanup   │
└─────────────────────────────────┘
```

---

## Part 1: Deploy Backend (FastAPI + PaddleOCR)

Because PaddleOCR and OpenCV require containerized Python with compiled libraries and model weights, the backend is deployed via Docker.

### Option A: Render (Easiest & Free/Starter)
1. Push your repository to GitHub.
2. Sign in to [Render.com](https://render.com).
3. Click **New +** > **Blueprint**.
4. Connect `yaminii-sahu/LikhAI`. Render will automatically detect `backend/render.yaml`.
5. Add `GEMINI_API_KEY` (optional) under Environment Variables.
6. Click **Apply**.
7. Note down your backend URL (e.g. `https://likhai-api.onrender.com`).

### Option B: Google Cloud Run
```bash
cd backend
gcloud builds submit --tag gcr.io/YOUR_PROJECT_ID/likhai-backend
gcloud run deploy likhai-backend \
  --image gcr.io/YOUR_PROJECT_ID/likhai-backend \
  --platform managed \
  --allow-unauthenticated \
  --memory 2Gi \
  --cpu 2 \
  --port 8000
```

---

## Part 2: Deploy Frontend to Vercel

### Method 1: Vercel Dashboard (Direct Git Import)
1. Go to [Vercel Dashboard](https://vercel.com/dashboard) and click **Add New...** > **Project**.
2. Select your repository `yaminii-sahu/LikhAI`.
3. In the configuration screen:
   - **Framework Preset:** `Other`
   - **Root Directory:** `./`
   - **Build Command:** `bash scripts/build_vercel.sh` (or leave default, Vercel picks it up from `vercel.json` / `package.json`)
   - **Output Directory:** `build/web`
4. **Environment Variables:**
   - Add `API_BASE_URL`: `https://your-backend-api-url.com` (e.g., `https://likhai-api.onrender.com`)
5. Click **Deploy**.

---

### Method 2: GitHub Actions (Recommended for Speed & Caching)
A pre-configured GitHub Actions workflow is included at `.github/workflows/deploy-vercel.yml`.

1. In your GitHub repository, go to **Settings** > **Secrets and variables** > **Actions**.
2. Add the following secrets:
   - `VERCEL_TOKEN`: Generated from [Vercel Account Tokens](https://vercel.com/account/tokens).
   - `VERCEL_ORG_ID`: Found in `.vercel/project.json` or your Vercel Team Settings.
   - `VERCEL_PROJECT_ID`: Found in your Vercel Project Settings.
   - `API_BASE_URL`: Your live backend URL (`https://likhai-api.onrender.com`).
3. Whenever you push to `main`, GitHub Actions builds the Flutter Web application with SDK caching and deploys it directly to Vercel in seconds.

---

### Method 3: Vercel CLI (Local Terminal)
```bash
# 1. Log in to Vercel
vercel login

# 2. Link the repository
vercel link

# 3. Build Flutter Web locally
flutter build web --release --dart-define=API_BASE_URL=https://your-backend-api.com

# 4. Deploy prebuilt to production
vercel deploy --prebuilt --prod
```

---

## Part 3: In-App Backend Switching

LIKH AI includes an active backend resolver:
- **Automatic Web Detection:** When loaded in a browser on `https://...`, it automatically routes through the `/api` reverse proxy or configured `API_BASE_URL`.
- **Runtime Custom Server:** Users can also open **Settings** inside the web app and enter any custom backend IP or HTTPS domain to test connections in real time.
