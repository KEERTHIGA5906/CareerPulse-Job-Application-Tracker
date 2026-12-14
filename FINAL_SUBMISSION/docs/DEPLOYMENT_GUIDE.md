# Deployment Guide — CareerPulse Job Application Tracker

## 1. Local Production Verification (Waitress + Vite Build)

### Frontend Production Build
```bash
cd frontend
npm ci
npm run build
```
The compiled static assets are generated in `frontend/dist/`.

### Backend Production WSGI Server (Windows / Linux)
On Windows or cross-platform environments, use Waitress (`backend/wsgi.py`):
```bash
cd backend
venv\Scripts\python.exe wsgi.py
```
On Linux / containers, use Gunicorn:
```bash
gunicorn --bind 0.0.0.0:5000 --workers 3 wsgi:app
```

---

## 2. Docker Compose Deployment (Recommended)

The root [`docker-compose.yml`](../docker-compose.yml) orchestrates three containers:
1. **`mysql`** (`mysql:8.0`) — auto-runs `database/schema.sql` on first boot, persists data in `mysql_data` volume.
2. **`backend`** (`backend/Dockerfile`) — runs Flask + Gunicorn on port `5000`.
3. **`frontend`** (`frontend/Dockerfile`) — multi-stage Vite build served by Nginx on port `80` (mapped to `8080`), proxying `/api/*` requests directly to `backend:5000`.

### Steps to Launch with Docker
1. Copy `.env.example` to `.env` and set secure values for `SECRET_KEY`, `JWT_SECRET_KEY`, and `DB_PASSWORD`.
2. Build and start services:
   ```bash
   docker compose up -d --build
   ```
3. Seed optional demo data:
   ```bash
   docker compose exec backend python ../database/seed.py
   ```
4. Access the application at `http://localhost:8080`.

---

## 3. Cloud Free-Tier Deployment Options

| Component | Recommended Free/Low-Cost Platforms | Configuration Notes |
|---|---|---|
| **Frontend (`frontend/dist`)** | Vercel, Netlify, Cloudflare Pages | Set `VITE_API_BASE_URL` to your deployed backend URL + `/api`. Add SPA rewrite (`/* -> /index.html`). |
| **Backend (`backend/`)** | Render, Railway, Fly.io, PythonAnywhere | Start command: `gunicorn --bind 0.0.0.0:$PORT wsgi:app`. Set `FLASK_ENV=production`, `CORS_ORIGINS`, `SECRET_KEY`, `JWT_SECRET_KEY`. |
| **MySQL Database** | Aiven for MySQL, Railway MySQL, PlanetScale, FreeSQLDatabase | Set `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` (or `DATABASE_URL`). Run `database/schema.sql`. |

---

## 4. Environment Variables Checklist
- `FLASK_ENV=production`
- `SECRET_KEY` (strong random 32+ chars)
- `JWT_SECRET_KEY` (distinct strong random 32+ chars)
- `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`
- `CORS_ORIGINS` (comma-separated allowed frontend origins)
