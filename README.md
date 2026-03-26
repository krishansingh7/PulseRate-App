# 📡 PulseAlert — Uptime Monitoring & Alerting

PulseAlert is a full-stack **uptime monitoring platform** that pings your websites and APIs at regular intervals, tracks response times, detects incidents, and sends email alerts when something goes down.

## ✨ Features

- 🔴🟢 Real-time uptime monitoring with animated status badges
- 📊 Response time charts (24h history)
- 🚨 Instant email alerts on downtime & recovery
- 📋 Incident tracking with duration logging
- 📄 Public shareable status pages
- ⏸ Pause/resume monitors without losing data
- 🔐 JWT-based auth (register, login)
- 🐳 Fully Dockerized (backend + MongoDB + Redis)

## 🏗️ Tech Stack

| Layer | Tech |
|---|---|
| Frontend | React 18 + Vite + Recharts |
| Backend | Node.js + Express |
| Database | MongoDB + Mongoose |
| Job Queue | Bull + Redis |
| Email | Nodemailer (Gmail SMTP) |
| Containers | Docker + Docker Compose |
| CI/CD | GitHub Actions |

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- MongoDB (local or Atlas)
- Redis (local or Docker)

### 1. Clone & install

```bash
git clone <your-repo-url>
cd pulsealert
```

### 2. Configure backend environment

```bash
cp backend/.env.example backend/.env
# Edit backend/.env with your MongoDB URI, Redis host, and Gmail credentials
```

### 3. Run with Docker Compose (recommended)

```bash
docker-compose up -d
```

This starts **backend + MongoDB + Redis** automatically.

### 4. Run locally (development)

**Terminal 1 — Backend:**
```bash
cd backend
npm install
npm run dev
```

**Terminal 2 — Frontend:**
```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173** in your browser.

## 📁 Project Structure

```
pulsealert/
├── backend/
│   ├── config/          # DB connection
│   ├── controllers/     # Route handlers
│   ├── middleware/       # JWT auth
│   ├── models/          # Mongoose schemas
│   ├── routes/          # Express routes
│   ├── services/        # Ping engine, queue, email
│   └── server.js        # Entry point
├── frontend/
│   └── src/
│       ├── api/         # Axios API client
│       ├── components/  # Navbar, MonitorCard, Chart, Modal
│       ├── context/     # Auth context
│       └── pages/       # Login, Register, Dashboard, Detail, Status
├── .github/workflows/   # CI/CD
└── docker-compose.yml
```

## 🌐 API Endpoints

| Method | Route | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | ❌ | Register |
| POST | `/api/auth/login` | ❌ | Login |
| GET | `/api/auth/me` | ✅ | Current user |
| GET | `/api/monitors` | ✅ | List monitors |
| POST | `/api/monitors` | ✅ | Create monitor |
| PUT | `/api/monitors/:id` | ✅ | Update monitor |
| DELETE | `/api/monitors/:id` | ✅ | Delete monitor |
| GET | `/api/monitors/:id/stats` | ✅ | Uptime stats |
| GET | `/api/monitors/:id/logs` | ✅ | Ping history |
| GET | `/api/monitors/:id/public` | ❌ | Public status |
| GET | `/api/incidents` | ✅ | All incidents |

## 📧 Email Setup (Gmail)

1. Enable 2-Factor Authentication on your Gmail
2. Generate an **App Password** at [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords)
3. Add to `.env`:
   ```
   EMAIL_USER=your@gmail.com
   EMAIL_PASS=your_16char_app_password
   ```

## 📄 License

MIT
