# EnStore Backend Cheat Sheet

A 1-page visual guide to how the **Django 5.2 + DRF + PostgreSQL** backend (`backend/`) is organized and how to work with it day to day.

---

## 1. Big Picture: Two Paths, One Database

```mermaid
flowchart LR
    React["React Storefront (localhost:5173)"] -->|/api/... JSON| API["main/api/urls.py & views.py"]
    Admin["You / Staff (/admin/)"] -->|/admin/... HTML| AdminPanel["main/admin.py & templates/admin/"]
    API --> Models["main/models.py (ORM)"]
    AdminPanel --> Models
    Models --> DB[("PostgreSQL")]
```

- **`backend/config/`** = Project settings ([settings.py](file:///d:/Bacholor/Y3S1/Python%20II/EnStore/backend/config/settings.py)) and root URL router ([urls.py](file:///d:/Bacholor/Y3S1/Python%20II/EnStore/backend/config/urls.py)).
- **`backend/main/`** = All store models, storefront REST APIs (`main/api/`), Django Admin (`admin.py`), live dashboard metrics (`dashboard_metrics.py`), and autocomplete search (`search_trie.py`).
- **`backend/templates/`** = Custom Obsidian & Gold HTML templates for `/admin/` (Dashboard, Login, Breadcrumbs, Protected Delete).

---

## 2. Database Models at a Glance (`main/models.py`)

```mermaid
erDiagram
    User ||--o{ Address : has
    User ||--o{ Basket : owns
    User ||--o{ Order : places
    User ||--o{ ProductReview : writes
    Product }o--o{ ProductTag : categorized_by
    Product ||--o{ ProductImage : has
    Product ||--o{ ProductReview : receives
    Product ||--o{ FeaturedGalleryProduct : pinned_in_gallery
    Product ||--o{ LandingFeaturedProduct : pinned_in_landing
    Basket ||--o{ BasketLine : contains
    BasketLine }o--|| Product : references
    Order ||--o{ OrderLine : contains
    OrderLine }o--|| Product : protected_ref
```

### Status Codes Quick Reference
| Model | Status Values | Meaning |
| :--- | :--- | :--- |
| **Basket** | `10` = **Open**, `20` = **Submitted** | `Open` = customer still shopping; `Submitted` = checked out into an `Order` |
| **Order** | `10` = **New**, `20` = **Paid**, `30` = **Done** | `New` = placed/pending; `Paid` = payment confirmed; `Done` = delivered/complete |
| **OrderLine** | `10` = **New**, `20` = **Processing**, `30` = **Sent**, `40` = **Cancelled** | Per-item fulfillment status; `Product` uses `on_delete=PROTECT` so order history cannot be wiped |

---

## 3. Key URLs

### Storefront API (`/api/...`)
| Endpoint | Purpose |
| :--- | :--- |
| `POST /api/auth/register/` & `POST /api/auth/login/` | Sign up & JWT login |
| `GET /api/products/` & `GET /api/tags/` | Browse products & categories |
| `GET /api/gallery/` & `GET /api/landing-products/` | Homepage Gallery (`10` max) & Best Sellers (`12` max) |
| `GET/POST /api/basket/` & `PATCH/DELETE /api/basket/items/<id>/` | Shopping cart CRUD |
| `POST /api/orders/checkout/` & `GET /api/orders/` | Place order & view order history |
| `GET/POST /api/products/<id>/reviews/` | Read & write 1–5 star product reviews |

### Admin Control Center (`/admin/...`)
| URL | Purpose |
| :--- | :--- |
| `/admin/` | Live Analytics Dashboard (KPIs, Revenue Overview, Sales by Category, Recent Orders, Top Products) |
| `/admin/main/product/` | Manage products, stock, `In Appearing` badges, and images |
| `/admin/main/order/` | View & update customer orders (`New` → `Paid` → `Done`) |
| `/admin/main/product/<id>/delete/` | Shows **Who Ordered This Product** when deletion is blocked by `OrderLine` |

---

## 4. Legacy Files Note
- `main/views.py`, `main/urls.py`, `main/forms.py`, and `main/widgets.py` are from the earlier server-rendered Django setup before the React frontend was built.
- `main/middlewares.py` (`basket_middleware`) is still active in `config/settings.py`.

---

## 5. Everyday Commands (run inside `backend/`)

```powershell
# Start the backend server
..\.venv\Scripts\python.exe manage.py runserver

# Check for configuration or model issues
..\.venv\Scripts\python.exe manage.py check

# Apply database changes after editing models.py
..\.venv\Scripts\python.exe manage.py makemigrations
..\.venv\Scripts\python.exe manage.py migrate

# Create a new admin user
..\.venv\Scripts\python.exe manage.py createsuperuser

# Run backend tests
..\.venv\Scripts\python.exe manage.py test
```
