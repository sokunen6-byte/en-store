<p align="center">
  <img src="frontend/public/logo/android-chrome-192x192.png" alt="EnStore Logo" width="110" />
</p>

# 🛍️ EnStore

> **Full-Stack Curated E-Commerce Platform**

A modern, decoupled full-stack e-commerce application built with **React 19 + Vite 8** on the frontend and **Django 5.2 + Django REST Framework** connected to **PostgreSQL** on the backend. Engineered with JWT authentication, a persistent shopping basket, editorial product showcases, multi-method checkout (**Bakong KHQR**, **Credit/Debit Card**, **Cash on Delivery**), light/dark theming, and bilingual (**EN / KM**) localization.

![Python](https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=white) ![Django](https://img.shields.io/badge/Django-5.2-092E20?logo=django&logoColor=white) ![DRF](https://img.shields.io/badge/DRF-3.18-A30000?logo=django&logoColor=white) ![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black) ![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white) ![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white) ![PostgreSQL](https://img.shields.io/badge/Database-PostgreSQL-4169E1?logo=postgresql&logoColor=white) ![Zustand](https://img.shields.io/badge/State-Zustand_5-443E38?logo=react&logoColor=white) ![JWT](https://img.shields.io/badge/Auth-SimpleJWT-000000?logo=jsonwebtokens&logoColor=white) ![Cloudinary](https://img.shields.io/badge/Media-Cloudinary_%2F_Pillow-3448C5?logo=cloudinary&logoColor=white)

---

## 📑 Table of Contents

- [🌟 Key Features](#-key-features)
- [📐 System Architectures](#-system-architectures)
  - [1. Full System Architecture](#1-full-system-architecture)
  - [2. Frontend Architecture](#2-frontend-architecture)
  - [3. Backend Architecture](#3-backend-architecture)
  - [4. Cart & Checkout Lifecycle](#4-cart--checkout-lifecycle)
- [🛠️ Technology Stack](#️-technology-stack)
- [📂 Project Architecture & Directory Structure](#-project-architecture--directory-structure)
- [📋 Prerequisites](#-prerequisites)
- [⚡ Quick Start Guide](#-quick-start-guide)
  - [Terminal Navigation Guide](#terminal-navigation-guide-backend-vs-frontend)
  - [Option A: 1-Click Windows Launchers](#option-a-1-click-windows-launchers)
  - [Option B: Manual Step-by-Step Setup](#option-b-manual-step-by-step-setup)
- [🔑 REST API Endpoints](#-rest-api-endpoints)
- [🛠️ Management & Seeding Commands](#️-management--seeding-commands)
- [🧪 Running Automated Tests & Linting](#-running-automated-tests--linting)
- [📚 In-Depth Documentation](#-in-depth-documentation)
- [📄 License & Academic Context](#-license--academic-context)

---

## 🌟 Key Features

- **Curated Storefront & Editorial Showcases**:
  - **Hero Featured Deck (`/api/hero-products/`)**: Admin-curated 4-card deck with custom badges (*Editor's pick*, *Trending now*, *Staff favourite*, *New arrival*) and automatic active-product fallbacks.
  - **Circular Gallery (`/api/gallery/`)**: Interactive showcase powered by `FeaturedGalleryProduct` ordering.
- **Full Catalog Discovery & Filtering**:
  - Real-time search (`?search=`), category tag filtering (`?tag=`), and price sorting (`?sort=price_asc` / `price_desc`).
  - Multi-image product detail gallery with live stock indicators and skeleton loaders.
- **Stateless JWT Authentication & Remember-Me**:
  - Email-first custom `User` model (`USERNAME_FIELD = "email"`).
  - SimpleJWT access/refresh tokens with optional **Remember Me** (`30-day` refresh lifetime) and transparent Axios `401` auto-refresh interceptors.
- **Persistent Shopping Basket & Order Pipeline**:
  - Server-synced `Basket` and `BasketLine` models (`OPEN` $\to$ `SUBMITTED`) with live Navbar item count badge via Zustand.
  - Atomic `Basket.create_order()` snapshots customer billing and shipping addresses into immutable `Order` and `OrderLine` records.
- **Multi-Method Checkout Experience**:
  - Saved shipping/billing address management (`cam`, `uk`, `us`) with searchable province selector.
  - Interactive **Bakong KHQR** modal with countdown, **Credit/Debit Card** form with live metallic card preview, and **Cash on Delivery**.
- **Modern UI, Theming & Bilingual Localization**:
  - Seamless **Light & Dark** theme switching (`data-theme`) initialized pre-paint to prevent flicker.
  - English (`en.json`) and Khmer (`km.json`) i18n dictionaries.
- **Automated Media Processing**:
  - Pillow `pre_save` signal automatically generates `300x300` JPEG thumbnails on `ProductImage` upload, with optional **Cloudinary** cloud storage support.

---

## 📐 System Architectures

### 1. Full System Architecture

```mermaid
flowchart TD
    subgraph Client["Client Browser"]
        Browser["Desktop & Mobile Browsers"]
        ReactApp["React 19 + Vite 8 SPA<br>(Zustand Stores • React Router v7 • Tailwind CSS v4)"]
    end

    subgraph BackendLayer["Backend Application Layer (Django 5.2)"]
        CORSMiddleware["django-cors-headers Middleware"]
        DjangoRouter["Root Router (config/urls.py)"]
        DRF["Django REST Framework<br>(main/api/views.py • Serializers • SimpleJWT)"]
        Signals["Pillow Image Signal (main/signals.py)<br>(Auto 300x300 JPEG Thumbnails)"]
    end

    subgraph DataLayer["Persistence & Media Layer"]
        Postgres[("PostgreSQL Database<br>(booktime)")]
        MediaStore["Local media/ or Cloudinary Storage<br>(Product Images & Thumbnails)"]
    end

    Browser --> ReactApp
    ReactApp -->|"REST API / Bearer JWT"| CORSMiddleware
    CORSMiddleware --> DjangoRouter
    DjangoRouter --> DRF
    DRF -->|"Django ORM"| Postgres
    DRF --> Signals
    Signals --> MediaStore
```

---

### 2. Frontend Architecture

```mermaid
flowchart TD
    subgraph Entry["Entry & Theme Initialization"]
        IndexHTML["index.html<br>(Pre-paint Theme Script)"] --> MainJSX["main.jsx<br>(initTheme + StrictMode)"]
        MainJSX --> AppJSX["App.jsx<br>(BrowserRouter + ToastContainer)"]
    end

    subgraph Routing["Routing & Layout Shell (AppRoutes.jsx)"]
        AppJSX --> MainLayout["MainLayout<br>(Skip Link • Navbar • Outlet • Footer)"]
        MainLayout --> PublicPages["Public Routes<br>(Home, Products, ProductDetail, Cart, About, Contact, Login, Register)"]
        MainLayout --> ProtectedRoute["ProtectedRoute Guard"]
        ProtectedRoute --> PrivatePages["Protected Routes<br>(Checkout, OrderSuccess, Orders)"]
    end

    subgraph StateNetwork["State & HTTP Layer"]
        PublicPages & PrivatePages --> Stores["Zustand Stores<br>(authStore • cartStore • toastStore)"]
        Stores --> AxiosClient["services/api.js<br>(JWT Header & 401 Refresh Interceptors)"]
    end
```

---

### 3. Backend Architecture

```mermaid
flowchart TD
    subgraph Gateway["Middleware Pipeline"]
        Req["Incoming HTTP Request"] --> CORS["CorsMiddleware"]
        CORS --> AuthMW["Session & Auth Middleware"]
        AuthMW --> BasketMW["main.middlewares.basket_middleware"]
    end

    subgraph Routing["URL Dispatcher (config/urls.py)"]
        BasketMW --> Root{"Route Matcher"}
        Root -->|"/" or "/api/health/"| Health["api_root_status JSON"]
        Root -->|"/admin/"| DjangoAdmin["Django Admin Panel"]
        Root -->|"/api/"| APIRouter["main/api/urls.py (DRF DefaultRouter)"]
    end

    subgraph Endpoints["REST API Modules (main/api/views.py)"]
        APIRouter --> AuthAPI["/api/auth/*<br>(Register, Login + RememberMe, Refresh, Me)"]
        APIRouter --> CatalogAPI["/api/products/, /tags/, /gallery/, /hero-products/"]
        APIRouter --> BasketAPI["/api/basket/ & /api/basket/items/<id>/"]
        APIRouter --> OrderAPI["/api/addresses/, /api/orders/checkout/, /api/orders/"]
    end

    subgraph Storage["ORM & Media"]
        AuthAPI & CatalogAPI & BasketAPI & OrderAPI --> Models["main/models.py (Django ORM)"]
        Models --> Postgres[("PostgreSQL")]
        CatalogAPI --> PillowSignal["main/signals.py -> Pillow / Cloudinary"]
    end
```

---

### 4. Cart & Checkout Lifecycle

```mermaid
sequenceDiagram
    autonumber
    actor Customer as Shopper
    participant UI as React UI (Cart & Checkout)
    participant Store as Zustand (cartStore)
    participant API as Django REST API
    participant DB as PostgreSQL

    Customer->>UI: Clicks "Add to Cart" on ProductCard / Detail
    UI->>Store: addItem(productId, quantity)
    Store->>API: POST /api/basket/ { product_id, quantity }
    API->>DB: Get/Create OPEN Basket & increment BasketLine
    DB-->>API: Updated Basket
    API-->>Store: JSON { total_items, total_price, lines }
    Store-->>UI: Updates Navbar cart badge

    Customer->>UI: Navigates to /checkout (ProtectedRoute)
    UI->>API: GET /api/addresses/
    API-->>UI: Saved user addresses
    Customer->>UI: Selects Address & Payment (Bakong KHQR / Card / COD)
    UI->>API: POST /api/orders/checkout/ { billing_address_id, shipping_address_id }
    API->>DB: Snapshot addresses -> Create Order & OrderLines -> Mark Basket SUBMITTED
    DB-->>API: Created Order (status = NEW)
    API-->>UI: 201 Created { id, status_display, lines }
    UI->>Customer: Redirects to /order-success/:id
```

---

## 🛠️ Technology Stack

| Layer | Technologies | Description |
| :--- | :--- | :--- |
| **Backend API** | Python 3.12, Django 5.2.17, Django REST Framework 3.18.3 | Modular REST API with custom email `User` model and Django Admin |
| **Authentication** | `djangorestframework-simplejwt` 5.5.1, `PyJWT` 2.15.1 | Stateless Bearer JWT auth with 1d access, 7d/30d refresh tokens |
| **Database** | PostgreSQL, `psycopg2` 2.9.12 | ACID-compliant relational storage for catalog, carts, addresses, and orders |
| **Media & Imaging** | Pillow 12.3.0, Cloudinary 1.47.0, `django-cloudinary-storage` | Automatic `300x300` thumbnail generation and optional Cloudinary sync |
| **Frontend UI** | React 19.3, Vite 8.3, Tailwind CSS v4.3, CSS Modules | Responsive SPA with light/dark design tokens and EN/KM localization |
| **State & Routing** | Zustand 5.1, Axios 1.21, React Router DOM 7.18, Lucide React | Reactive global stores, auto-refresh HTTP client, and protected routes |
| **Tooling & QA** | Oxlint 1.90, Django `TestCase`, DRF `APIClient` | Fast static linting and automated unit/API integration test suite |

---

## 📂 Project Architecture & Directory Structure

```text
EnStore/
├── backend/                             # Django 5.2 + DRF REST API
│   ├── config/                          # Project settings, root URLs, WSGI/ASGI
│   ├── main/                            # Core e-commerce application
│   │   ├── api/                         # Serializers, views, and DRF URL router
│   │   ├── fixtures/                    # Sample CSV, tag JSON, and starter book images
│   │   ├── management/commands/         # Custom CLI commands (import_data)
│   │   ├── migrations/                  # Database schema migrations
│   │   ├── tests/                       # Model, view, command, signal & form tests
│   │   ├── admin.py                     # Django Admin customizations
│   │   ├── models.py                    # User, Product, Tag, Basket, Address, Order models
│   │   └── signals.py                   # Pillow 300x300 thumbnail generation signal
│   ├── media/                           # Local uploaded media (gitignored)
│   ├── .env.example                     # Backend environment variables template
│   ├── manage.py                        # Django CLI entry point
│   ├── populate_catalog.py              # Standalone sample catalog & image seeder
│   └── requirements.txt                 # Pinned Python dependencies
├── frontend/                            # React 19 + Vite 8 frontend application
│   ├── public/                          # Favicons, manifest, and Bakong KHQR asset
│   ├── src/
│   │   ├── components/                  # Navbar, Footer, ProductCard, BakongQRModal, CreditCardForm, etc.
│   │   ├── config/                      # API base URL, app config & route constants
│   │   ├── context/                     # ThemeContext provider
│   │   ├── hooks/                       # useAuth, useCart, useTheme, useScrollToTop
│   │   ├── layouts/                     # MainLayout shell
│   │   ├── locales/                     # EN / KM translation dictionaries
│   │   ├── pages/                       # Home, Products, ProductDetail, Cart, Checkout, Orders, Auth, Info
│   │   ├── routes/                      # AppRoutes & ProtectedRoute guard
│   │   ├── services/                    # Axios instance with JWT refresh interceptors
│   │   ├── store/                       # Zustand stores (authStore, cartStore, toastStore)
│   │   ├── styles/                      # Semantic light/dark theme tokens
│   │   └── utils/                       # Formatters, helpers & token storage
│   ├── .env.example                     # Frontend environment template
│   ├── package.json                     # Node dependencies & npm scripts
│   └── vite.config.js                   # Vite 8 + React + Tailwind v4 config
├── docs/                                # In-depth architectural & setup guides
├── scripts/                             # Windows 1-click full-stack dev launchers
│   ├── dev.bat                          # Batch launcher
│   └── dev.ps1                          # PowerShell launcher
├── .gitignore                           # Git ignore rules
└── README.md                            # Root documentation
```

---

## 📋 Prerequisites

Before running **EnStore** locally, ensure you have installed:

1. **Git**: [Download Git](https://git-scm.com/)
2. **Python** (3.12+): [Download Python](https://www.python.org/downloads/)
3. **Node.js** (18.x / 20.x+) & **npm**: [Download Node.js](https://nodejs.org/)
4. **PostgreSQL** (14+): [Download PostgreSQL](https://www.postgresql.org/download/)

---

## ⚡ Quick Start Guide

### Terminal Navigation Guide (Backend vs. Frontend)

> [!IMPORTANT]
> **Understanding Full-Stack Terminals**:
> EnStore consists of **two independent applications** communicating over HTTP that must run simultaneously:
> 1. **Backend (Django REST API)** $\longrightarrow$ Located in `backend/`
> 2. **Frontend (React + Vite UI)** $\longrightarrow$ Located in `frontend/`
>
> | Task / Command | Directory | Terminal | Example Commands |
> | :--- | :--- | :--- | :--- |
> | **Python / Django / Database** | `cd backend` | **Terminal 1** (Backend) | `python manage.py migrate`<br>`python manage.py runserver` |
> | **Node / React / Vite UI** | `cd frontend` | **Terminal 2** (Frontend) | `npm install`<br>`npm run dev` |

---

### Option A: 1-Click Windows Launchers

Once initial database migrations and `npm install` are complete, launch both servers from the repository root:

```powershell
# Batch launcher
.\scripts\dev.bat

# Or PowerShell launcher
.\scripts\dev.ps1
```

This opens two terminal windows running the **Django API** (`http://127.0.0.1:8000/`) and **Vite UI** (`http://localhost:5173/`).

---

### Option B: Manual Step-by-Step Setup

#### Step 1: Clone the Repository

```bash
git clone https://github.com/sokunen6-byte/en-store.git
cd en-store
```

#### Step 2: Database Setup (PostgreSQL)

Ensure your PostgreSQL service is running and create the database:

```sql
CREATE DATABASE booktime;
```

#### Step 3: Backend Setup (Terminal 1 — `cd backend`)

1. **Navigate to the backend directory**:
   ```bash
   cd backend
   ```
2. **Create and activate a virtual environment**:
   - **Windows**:
     ```bash
     python -m venv .venv
     .venv\Scripts\activate
     ```
   - **macOS / Linux**:
     ```bash
     python3 -m venv .venv
     source .venv/bin/activate
     ```
3. **Install Python dependencies**:
   ```bash
   pip install --upgrade pip
   pip install -r requirements.txt
   ```
4. **Configure Environment Variables**:
   - **Windows (PowerShell)**: `Copy-Item .env.example .env`
   - **macOS / Linux**: `cp .env.example .env`

   Update `backend/.env` with your local PostgreSQL credentials:
   ```env
   SECRET_KEY=your-secret-key-here
   DEBUG=True
   ALLOWED_HOSTS=localhost,127.0.0.1,testserver

   DB_NAME=booktime
   DB_USER=postgres
   DB_PASSWORD=your-postgres-password
   DB_HOST=127.0.0.1
   DB_PORT=5432
   ```
   Optional services:
   ```env
   # Cloudinary media storage (falls back to local media/ when omitted)
   CLOUDINARY_CLOUD_NAME=
   CLOUDINARY_API_KEY=
   CLOUDINARY_API_SECRET=

   # Bakong KHQR payments (KHQR checkout is disabled when token/account are blank)
   BAKONG_DEV_TOKEN=
   BAKONG_ACCOUNT_ID=
   BAKONG_MERCHANT_NAME=EnStore
   BAKONG_MERCHANT_CITY=Phnom Penh
   BAKONG_PAYMENT_TTL_SECONDS=300
   ```
5. **Apply Migrations & Create an Admin Account**:
   ```bash
   python manage.py migrate
   python manage.py createsuperuser
   ```
6. **Start the Django Server**:
   ```bash
   python manage.py runserver
   ```
   - API Root: **`http://127.0.0.1:8000/`**
   - REST API: **`http://127.0.0.1:8000/api/`**
   - Django Admin: **`http://127.0.0.1:8000/admin/`**

#### Step 4: Frontend Setup (Terminal 2 — `cd frontend`)

1. **Navigate to the frontend directory**:
   ```bash
   cd frontend
   ```
2. **Install Node dependencies**:
   ```bash
   npm install
   ```
3. **Configure Frontend Environment**:
   - **Windows (PowerShell)**: `Copy-Item .env.example .env`
   - **macOS / Linux**: `cp .env.example .env`

   Verify `frontend/.env` contains:
   ```env
   VITE_API_BASE_URL=http://127.0.0.1:8000/api
   ```
4. **Start the Vite Development Server**:
   ```bash
   npm run dev
   ```
   Open **`http://localhost:5173/`** in your browser.

---

## 🔑 REST API Endpoints

| Method | Endpoint | Description | Auth |
| :--- | :--- | :--- | :--- |
| `GET` | `/` & `/api/health/` | Backend service health and route overview | Public |
| `POST` | `/api/auth/register/` | Register a new user account | Public |
| `POST` | `/api/auth/login/` | Obtain JWT pair (`remember_me` extends refresh to 30 days) | Public |
| `POST` | `/api/auth/token/refresh/` | Refresh JWT access token | Public |
| `GET` / `PATCH` | `/api/auth/me/` | Retrieve or update authenticated user profile | 🔒 Bearer |
| `GET` | `/api/products/` | List active products (`?tag=`, `?search=`, `?sort=`) | Public |
| `GET` | `/api/products/<id>/` | Retrieve single product with tags and images | Public |
| `POST` | `/api/products/<id>/images/` | Upload product image (auto-generates thumbnail) | 🔒 Admin |
| `GET` | `/api/tags/` | List active product categories | Public |
| `GET` | `/api/gallery/` | Curated homepage gallery products | Public |
| `GET` | `/api/hero-products/` | Curated 4-card homepage hero deck | Public |
| `GET` | `/api/basket/` | Retrieve current open basket | Public / 🔒 Bearer |
| `POST` | `/api/basket/` | Add or increment product quantity in basket | 🔒 Bearer |
| `PATCH` / `DELETE` | `/api/basket/items/<line_id>/` | Update line quantity or remove item | Public / 🔒 Bearer |
| `GET` / `POST` | `/api/addresses/` | List or create user shipping/billing addresses | 🔒 Bearer |
| `POST` | `/api/orders/checkout/` | Convert open basket into an immutable order | 🔒 Bearer |
| `GET` | `/api/orders/` | List user order history (or all orders for staff) | 🔒 Bearer |
| `POST` | `/api/payments/khqr/` | Create a pending Bakong KHQR payment for the open basket | 🔒 Bearer |
| `GET` | `/api/payments/khqr/<reference>/` | Get KHQR payment status | 🔒 Bearer |
| `POST` | `/api/payments/khqr/<reference>/verify/` | Verify payment with Bakong; creates the PAID order once confirmed | 🔒 Bearer |
| `POST` | `/api/payments/khqr/<reference>/cancel/` | Cancel/expire a pending KHQR payment | 🔒 Bearer |
| `POST` | `/api/contact/` | Submit a customer contact message (stored for Django Admin) | Public |

---

## 🛠️ Management & Seeding Commands

Run from the **`backend/`** directory:

```bash
# Import starter products and images from CSV fixtures
python manage.py import_data main/fixtures/product-sample.csv main/fixtures/product-sampleimages

# Seed curated multi-category catalog with sample photography
python populate_catalog.py

# Validate Django configuration
python manage.py check
```

---

## 🧪 Running Automated Tests & Linting

### Backend Tests (`backend/`)

```bash
cd backend
python manage.py test main
```

### Frontend Linting & Production Build (`frontend/`)

```bash
cd frontend
npm run lint
npm run build
```

---

## 📚 In-Depth Documentation

Explore the [`docs/`](docs) directory for detailed technical references:

- [**Documentation Hub**](docs/README.md): Central index of all guides.
- [**System Architecture**](docs/ARCHITECTURE.md): Decoupled SPA + REST API design, JWT refresh flow, and checkout sequence diagrams.
- [**REST API Specification**](docs/API.md): Full endpoint contracts, query parameters, and payloads.
- [**Database Schema**](docs/DATABASE.md): PostgreSQL relational models, Mermaid ER diagram, and thumbnail signals.
- [**Project Folder Structure**](docs/FOLDER_STRUCTURE.md): Complete directory and file ownership guide.
- [**Backend Architecture**](docs/BACKEND_ARCHITECTURE.md): Django 5.2 + DRF internals, admin customizations, and test suite.
- [**Frontend Architecture**](docs/FRONTEND_ARCHITECTURE.md): React 19, Zustand stores, Axios interceptors, themes, and EN/KM localization.
- [**Setup & Local Development**](docs/SETUP.md): Detailed local environment and PostgreSQL setup walkthrough.
- [**Technology Stack**](docs/TECH_STACK.md): Full library matrix and architectural rationale.

---

## 📄 License & Academic Context

EnStore is developed as a **Year 3 Semester 1 — Python II** full-stack web engineering project demonstrating decoupled REST API architecture with **Django REST Framework**, **PostgreSQL**, **JWT Authentication**, and **React 19 + Vite**.


