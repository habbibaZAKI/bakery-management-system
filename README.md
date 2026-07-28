# Bakery SWS

Internal management system for a bakery/café: employee accounts, roles (manager/employee), and shift scheduling. Not a customer-facing ordering system.

- **Backend**: Flask + SQLAlchemy + Flask-Migrate, PostgreSQL, session-based auth
- **Frontend**: React + TypeScript (Vite), Tailwind CSS, shadcn/ui (Base UI primitives)

## Prerequisites

- Python 3.x
- Node.js + npm
- PostgreSQL, running locally

## First-time setup

### 1. Database

Create the dev database (adjust the user if you're not using the `postgres` superuser):

```powershell
createdb -U postgres bakery_sws_dev
```

### 2. Backend

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Copy `.env.example` to `.env` and fill in your actual Postgres password:

```powershell
copy .env.example .env
```

```
SECRET_KEY=dev-secret-change-in-production
DATABASE_URL=postgresql+psycopg://postgres:YOUR_PASSWORD@localhost:5432/bakery_sws_dev
FLASK_DEBUG=1
```

Run migrations and seed a starter manager account:

```powershell
$env:FLASK_APP = "run.py"
flask db upgrade
python seed.py
```

This creates `manager` / `employee` roles and one manager login:

| Role | Email | Password |
|---|---|---|
| Manager | `manager@bakery.test` | `password123` |

### 3. Frontend

```powershell
cd frontend
npm install
```

`.env` is already set up to point at `http://localhost:5000` — change `VITE_API_URL` there if your backend runs elsewhere.

## Running locally

Two terminals, both left running:

**Terminal 1 — backend** (from `backend/`):
```powershell
.\venv\Scripts\Activate.ps1
python run.py
```
Serves the API at `http://localhost:5000`.

**Terminal 2 — frontend** (from `frontend/`):
```powershell
npm run dev
```
Serves the app at `http://localhost:5173` (Vite will print the actual URL).

Open the frontend URL in your browser and log in with the seeded manager account above. Managers can create additional employee accounts from the **Employees** tab.

Flask's debug reloader restarts automatically on backend code changes; Vite hot-reloads the frontend — no manual restarts needed during normal development.

## Project structure

```
backend/
  app/
    models.py          Role, Employee, Shift (SQLAlchemy models)
    routes/             auth, employees, shifts blueprints
    decorators.py       login_required / manager_required
  migrations/           Alembic migrations
  seed.py               creates roles + a starter manager account
  run.py                dev server entrypoint

frontend/
  src/
    lib/api.ts          typed fetch client for the backend API
    contexts/           auth session state
    pages/               LoginPage, ManagerDashboard, EmployeeDashboard
    pages/manager/       shift schedule + employee management (manager-only)
    components/ui/       shadcn/ui components
```

## API overview

All routes are under `/api`. Auth uses Flask session cookies (not JWT); the frontend sends requests with `credentials: "include"`.

| Area | Routes | Access |
|---|---|---|
| Auth | `POST /auth/login`, `POST /auth/logout`, `GET /auth/me` | public / any logged-in user |
| Employees | `GET/POST /employees`, `GET/PATCH/DELETE /employees/:id`, `POST /employees/:id/reactivate` | manager-only, except an employee may `GET` their own record |
| Shifts | `GET/POST /shifts`, `GET/PATCH/DELETE /shifts/:id` | manager-only for create/edit/delete; employees can only view their own shifts |

Shift rules: no overlapping shifts per employee, 1–14 hour length, same-day only (no crossing midnight), and shifts can only be created/edited for currently active employees. Deactivating an employee doesn't touch their existing shift history.

## Deployment

Backend + Postgres on Render or Railway; frontend on Vercel. The code is deployment-ready:

- `config.py` reads `SECRET_KEY` and `DATABASE_URL` from the environment (no local values baked in), and normalizes `postgres://`/`postgresql://` connection strings to the `postgresql+psycopg://` scheme the psycopg3 driver needs — Render/Railway both hand out URLs in the former style.
- CORS origins come from the `CORS_ORIGINS` env var (comma-separated), not a hardcoded list.
- When `FLASK_ENV=production`, session cookies are set with `Secure` + `SameSite=None`, required since the frontend (Vercel) and backend (Render/Railway) are on different domains — a real cross-site request, unlike local dev where both run on `localhost`.
- `requirements.txt` includes `gunicorn`; the `Procfile` runs migrations then starts it: `flask db upgrade && gunicorn run:app`.
- `seed.py` reads `SEED_MANAGER_EMAIL` / `SEED_MANAGER_PASSWORD` / `SEED_MANAGER_NAME` from the environment instead of using the hardcoded local dev values, so production doesn't end up with a publicly-known default password.
- Frontend API calls go through `VITE_API_URL` everywhere — no hardcoded `localhost` in source.

### Environment variables to set on Render/Railway (backend)

| Variable | Value |
|---|---|
| `SECRET_KEY` | a long random string, e.g. output of `python -c "import secrets; print(secrets.token_hex(32))"` |
| `DATABASE_URL` | connection string from the platform's managed Postgres |
| `FLASK_ENV` | `production` |
| `CORS_ORIGINS` | your Vercel URL, e.g. `https://bakery-sws.vercel.app` (update once known, then redeploy) |
| `SEED_MANAGER_EMAIL`, `SEED_MANAGER_PASSWORD` | a real email/password for the first manager account — used once, when you run `seed.py` |

### Environment variable to set on Vercel (frontend)

| Variable | Value |
|---|---|
| `VITE_API_URL` | your Render/Railway backend URL, e.g. `https://bakery-sws-backend.onrender.com` |

Vite bakes env vars in at build time — changing `VITE_API_URL` requires a rebuild/redeploy on Vercel, not just an env var update.

After the first backend deploy, run `python seed.py` once (via the platform's shell/one-off command feature) to create the roles and the first manager account — it's idempotent, safe to re-run.
