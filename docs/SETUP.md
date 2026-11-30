# ⚡ Setup & Local Development Guide

Follow this guide to run **EnStore** locally using PostgreSQL, Django, and React.

---

## 1. Prerequisites

- **Git**
- **Python 3.12+**
- **Node.js 18+ / 20+** and **npm**
- **PostgreSQL 14+**

---

## 2. Create PostgreSQL Database

Ensure PostgreSQL is running locally and create the database referenced in `backend/.env.example`:

```sql
CREATE DATABASE booktime;
```

---

## 3. Backend Setup (Terminal 1 — `backend/`)

```bash
cd backend

# Create and activate a virtual environment
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS / Linux:
# source .venv/bin/activate

# Install Python dependencies
pip install --upgrade pip
pip install -r requirements.txt

# Configure environment variables
# Windows PowerShell: Copy-Item .env.example .env
# macOS / Linux:      cp .env.example .env
```

Edit `backend/.env` with your PostgreSQL credentials (`DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT`), then run migrations and create an admin user:

```bash
python manage.py migrate
python manage.py createsuperuser
```

### Seed Sample Catalog Data (Optional)

Import the starter fixture catalog:

```bash
python manage.py import_data main/fixtures/product-sample.csv main/fixtures/product-sampleimages
```

Or run the standalone catalog script (requires internet access for Unsplash sample images):

```bash
python populate_catalog.py
```

Start the Django development server:

```bash
python manage.py runserver
```

- **Backend API:** `http://127.0.0.1:8000/api/`
- **Django Admin:** `http://127.0.0.1:8000/admin/`

---

## 4. Frontend Setup (Terminal 2 — `frontend/`)

```bash
cd frontend
npm install

# Configure frontend environment
# Windows PowerShell: Copy-Item .env.example .env
# macOS / Linux:      cp .env.example .env

npm run dev
```

Open **`http://localhost:5173/`** in your browser.

---

## 5. 1-Click Windows Launchers (`scripts/`)

On Windows, after completing initial setup (`migrate` and `npm install`), you can launch both servers simultaneously from the repository root:

- **Batch:** `.\scripts\dev.bat`
- **PowerShell:** `.\scripts\dev.ps1`
