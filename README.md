# Suraksha - Women Safety and Emergency Alert System

A responsive PWA for emergency SOS activation, trusted contacts, GPS location sharing, offline local alerts, emergency history and role-based administration.

## Technology
- React, Vite, Tailwind CSS, React Router, Axios, Lucide React
- Flask, Flask-JWT-Extended, SQLAlchemy, Flask-CORS, Flask-Limiter
- SQLite locally; MySQL in production
- IndexedDB, Browser Geolocation, Web Notifications, Service Worker/PWA

## Project structure
```text
frontend/   React web application
backend/    Flask REST API
database/   MySQL schema
documentation/
```

## Requirements
- Node.js 18+
- Python 3.10+
- MySQL 8+ for production

## Local setup

### Frontend
```powershell
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.

### Backend
```powershell
cd backend
py -3.12 -m venv .venv
.venv\Scripts\Activate.ps1
py -m pip install -r requirements.txt
copy .env.example .env
py app.py
```
The API runs at `http://localhost:5000`. SQLite is used by default.

## MySQL
Set `DATABASE_URL=mysql+pymysql://user:password@host:3306/women_safety_db` in `backend/.env`, then import `database/schema.sql` or let SQLAlchemy create the tables.

## Environment variables
Copy `.env.example` files and never commit real credentials.
- `DATABASE_URL`
- `JWT_SECRET_KEY`
- `FRONTEND_ORIGINS`
- `VITE_API_URL`
- Optional Twilio variables in `backend/.env`

## API
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `GET|POST /api/contacts`
- `PUT|DELETE /api/contacts/{id}`
- `POST|GET /api/alerts`
- `GET /api/alerts/{id}`
- `POST /api/alerts/sync`
- `GET|PUT /api/profile`
- `GET /api/admin/users`
- `GET /api/admin/alerts`
All protected endpoints require `Authorization: Bearer <token>`.

## Offline and SMS behavior
Offline alerts are stored in IndexedDB and can be synchronized through `POST /api/alerts/sync`. An SOS opens a device SMS composer with prefilled recipients and text; browsers cannot confirm that a message was delivered. Automatic delivery requires approved Twilio/other provider credentials or a separate Android SMS application. Provider configurations must never be placed in frontend code.

## Testing
```powershell
cd backend
.venv\Scripts\Activate.ps1
pytest

cd ..\frontend
npm run build
```

## Deployment
- Frontend: build and deploy `frontend/dist` to Vercel or Netlify.
- Backend: deploy `backend` to Render; set environment variables and use a managed MySQL database.
- HTTPS is required for geolocation, service worker and notifications in production.
