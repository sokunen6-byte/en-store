# 🔌 REST API Specification

All API routes are mounted under `/api/` in `backend/config/urls.py` and implemented in `backend/main/api/`.

- **Base URL (Local):** `http://127.0.0.1:8000/api`
- **Authentication:** `Authorization: Bearer <access_token>` (via `rest_framework_simplejwt`)

---

## 1. Service Health

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Public | Service status JSON and quick route index |
| `GET` | `/api/health/` | Public | API health check endpoint |

---

## 2. Authentication & Account (`/api/auth/`)

| Method | Endpoint | Auth | Request Body / Notes |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register/` | Public | `{ "email", "password", "first_name", "last_name" }` (password min 6 chars) |
| `POST` | `/api/auth/login/` | Public | `{ "email", "password", "remember_me" }` — `remember_me: true` extends refresh lifetime to 30 days |
| `POST` | `/api/auth/token/refresh/` | Public | `{ "refresh": "<refresh_token>" }` — returns fresh `access` token |
| `GET` | `/api/auth/me/` | 🔒 Bearer | Returns `{ id, email, first_name, last_name, is_staff }` |
| `PATCH` | `/api/auth/me/` | 🔒 Bearer | Updates `first_name` / `last_name` for current user |

---

## 3. Products, Categories & Editorial Showcases

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/products/` | Public | Lists active products (`?tag=<slug>`, `?search=<query>`, `?sort=price_asc\|price_desc`) |
| `GET` | `/api/products/<id>/` | Public | Retrieves single product with `tags` and `images` (`image_url`, `thumbnail_url`) |
| `POST` | `/api/products/` | 🔒 Admin | Creates a product (`tag_ids` supported) |
| `PATCH` / `DELETE` | `/api/products/<id>/` | 🔒 Admin | Updates or deletes a product |
| `POST` | `/api/products/<id>/images/` | 🔒 Admin | `multipart/form-data` (`image` file); auto-generates `300x300` thumbnail |
| `GET` | `/api/tags/` | Public | Lists active `ProductTag` categories |
| `POST` / `PATCH` / `DELETE` | `/api/tags/` | 🔒 Admin | Manages categories |
| `GET` | `/api/gallery/` | Public | Returns products pinned via `FeaturedGalleryProduct` (falls back to active products with images) |
| `GET` | `/api/hero-products/` | Public | Returns up to 4 curated `HeroFeaturedProduct` cards with badges (auto-fills fallback slots) |

---

## 4. Shopping Basket (`/api/basket/`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/basket/` | Public / Bearer | Returns the open basket (`id`, `status`, `total_items`, `total_price`, `lines`) |
| `POST` | `/api/basket/` | 🔒 Bearer | Adds or increments `{ "product_id", "quantity" }` in the user's open basket |
| `PATCH` | `/api/basket/items/<line_id>/` | Public / Bearer | Sets line `quantity` (deletes line if `quantity <= 0`) |
| `DELETE` | `/api/basket/items/<line_id>/` | Public / Bearer | Removes a line item from the basket |

---

## 5. Addresses & Orders (`/api/addresses/`, `/api/orders/`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` / `POST` | `/api/addresses/` | 🔒 Bearer | Lists or creates customer shipping/billing addresses (`cam`, `uk`, `us`) |
| `GET` / `PATCH` / `DELETE` | `/api/addresses/<id>/` | 🔒 Bearer | Retrieves, updates, or deletes a user-owned address |
| `POST` | `/api/orders/checkout/` | 🔒 Bearer | `{ "billing_address_id", "shipping_address_id" }` — converts open basket into an `Order` (`201 Created`) |
| `GET` | `/api/orders/` | 🔒 Bearer | Lists authenticated user's orders (or all orders for `is_staff` admins), newest first |
| `GET` | `/api/orders/<id>/` | 🔒 Bearer | Retrieves full order details, address snapshots, and `lines` |
