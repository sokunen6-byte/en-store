# 📐 System Architecture

EnStore is engineered as a **decoupled full-stack web application** separating the **React 19 Single-Page Application (SPA)** from the **Django 5.2 REST API**, communicating strictly over JSON/HTTP with stateless JWT authentication.

---

## 1. High-Level System Architecture

```mermaid
flowchart TD
    subgraph Client["Client Browser"]
        Browser["Desktop & Mobile Browser"]
        ReactApp["React 19 + Vite 8 SPA<br>(Zustand Stores • React Router v7 • Tailwind CSS v4)"]
    end

    subgraph API["Backend Application Layer (Django 5.2)"]
        CORS["django-cors-headers Middleware"]
        DjangoRouter["Root Router (config/urls.py)"]
        DRF["Django REST Framework Views & ViewSets<br>(main/api/views.py)"]
        SimpleJWT["SimpleJWT Authentication<br>(Access 1d • Refresh 7d / 30d Remember-Me)"]
        Signals["Django Signals (main/signals.py)<br>(Pillow 300x300 Thumbnail Generator)"]
    end

    subgraph Persistence["Database & Media Layer"]
        Postgres[("PostgreSQL Database<br>(booktime)")]
        MediaStorage["Local media/ or Cloudinary<br>(Product Images & Thumbnails)"]
    end

    Browser --> ReactApp
    ReactApp -->|"REST API + Bearer JWT"| CORS
    CORS --> DjangoRouter
    DjangoRouter --> DRF
    DRF --> SimpleJWT
    DRF -->|"Django ORM"| Postgres
    DRF --> Signals
    Signals --> MediaStorage
```

---

## 2. Authentication & Token Refresh Flow

`frontend/src/services/api.js` injects the stored JWT access token onto outgoing requests and transparently refreshes expired access tokens on `401 Unauthorized` responses.

```mermaid
sequenceDiagram
    autonumber
    actor User as Shopper
    participant UI as React Frontend (authStore)
    participant Axios as Axios Client (services/api.js)
    participant API as Django REST API (/api/auth/)

    User->>UI: Submits email, password, and remember_me
    UI->>API: POST /api/auth/login/
    API-->>UI: Returns access token + refresh token (7d or 30d)
    UI->>UI: Persists tokens & fetches GET /api/auth/me/

    Note over Axios,API: Subsequent Protected Request
    Axios->>API: GET /api/orders/ (Authorization: Bearer <access>)
    alt Access token valid
        API-->>Axios: 200 OK (Order list)
    else Access token expired (401)
        API-->>Axios: 401 Unauthorized
        Axios->>API: POST /api/auth/token/refresh/ { refresh }
        API-->>Axios: 200 OK { access }
        Axios->>API: Retries GET /api/orders/ with new access token
        API-->>Axios: 200 OK (Order list)
    end
```

---

## 3. Shopping Basket & Checkout Flow

```mermaid
sequenceDiagram
    autonumber
    actor Customer as Authenticated Shopper
    participant UI as Products / Cart / Checkout Pages
    participant Store as cartStore (Zustand)
    participant API as Django REST API (main/api/views.py)
    participant DB as PostgreSQL

    Customer->>UI: Clicks "Add to Cart"
    UI->>Store: addItem(productId, quantity)
    Store->>API: POST /api/basket/ { product_id, quantity }
    API->>DB: Get or create OPEN Basket + update BasketLine
    DB-->>API: Updated Basket & BasketLines
    API-->>Store: JSON Basket { total_items, total_price, lines }
    Store-->>UI: Updates Navbar bag badge & cart drawer/page

    Customer->>UI: Proceeds to /checkout & selects Address + Payment (KHQR / Card / COD)
    UI->>API: POST /api/orders/checkout/ { billing_address_id, shipping_address_id }
    API->>DB: Snapshot addresses -> Create Order & OrderLines -> Mark Basket SUBMITTED
    DB-->>API: Created Order (status = NEW)
    API-->>UI: 201 Created { id, status_display, lines, ... }
    UI->>Customer: Redirects to /order-success/:id
```
