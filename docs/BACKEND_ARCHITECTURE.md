# ⚙️ Backend Architecture (`backend/`)

The **EnStore** backend is built with **Python 3.12**, **Django 5.2**, and **Django REST Framework (DRF 3.18)** backed by **PostgreSQL**.

---

## 1. Request Lifecycle

```mermaid
flowchart TD
    Req["HTTP Request"] --> CORS["CorsMiddleware"]
    CORS --> Security["SecurityMiddleware & SessionMiddleware"]
    Security --> BasketMW["main.middlewares.basket_middleware"]
    BasketMW --> Router{"config/urls.py"}
    Router -->|"/" or "/api/health/"| Health["api_root_status JSON"]
    Router -->|"/admin/"| Admin["Django Admin Panel"]
    Router -->|"/api/"| APIUrls["main/api/urls.py"]
    APIUrls --> JWT["SimpleJWT / Session Auth"]
    JWT --> Views["DRF Views & ViewSets"]
    Views --> Serializers["DRF Serializers"]
    Serializers --> ORM["Django ORM -> PostgreSQL"]
```

---

## 2. Core Packages & Modules

### `backend/config/`
- **`settings.py`**: Loads optional `backend/.env`, configures PostgreSQL (`DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT`), registers `corsheaders`, `rest_framework`, `rest_framework_simplejwt`, and `main`, sets JWT lifetimes (`1 day` access / `7 days` refresh), and optionally enables Cloudinary media storage when `CLOUDINARY_CLOUD_NAME` is configured.
- **`urls.py`**: Maps `/` and `/api/health/` to `api_root_status`, `/admin/` to Django Admin, `/api/` to `main.api.urls`, and serves `MEDIA_URL` during local development.

### `backend/main/`
- **`models.py`**: Core domain models (`User`, `Product`, `ProductTag`, `ProductImage`, `FeaturedGalleryProduct`, `HeroFeaturedProduct`, `Address`, `Basket`, `BasketLine`, `Order`, `OrderLine`).
- **`api/serializers.py`**: Serializes nested product tags, absolute `image_url` / `thumbnail_url`, basket totals, address country labels, and order lines.
- **`api/views.py`**:
  - `RememberMeTokenObtainPairView`: Issues JWTs; extends refresh lifetime to 30 days when `remember_me` is truthy.
  - `RegisterView` & `CurrentUserView`: Customer sign-up and profile retrieval/update.
  - `ProductViewSet` & `ProductTagViewSet`: Public catalog browsing (`?tag=`, `?search=`, `?sort=price_asc|price_desc`) with admin-restricted writes.
  - `GalleryView` & `HeroFeaturedView`: Curated homepage showcases with automatic active-product fallbacks.
  - `BasketView` & `BasketItemDetailView`: Authenticated/session basket lookup and line mutations.
  - `AddressViewSet`, `CheckoutView`, & `OrderViewSet`: User-scoped address CRUD and atomic order creation.
- **`signals.py`**: Listens to `pre_save` on `ProductImage` and generates a `300x300` JPEG thumbnail via Pillow.
- **`admin.py`**: Customizes Django Admin with inline image thumbnails, editable stock/active flags, and curated homepage gallery/hero ordering.

---

## 3. Management Commands & Seeding

- **`python manage.py import_data <csvfile> <image_basedir>`**: Imports products, pipe-delimited tags, and local product images from CSV (`main/management/commands/import_data.py`).
- **`python populate_catalog.py`**: Seeds 5 categories and curated sample products with images.

---

## 4. Automated Test Suite

Located in `backend/main/tests/`:
- `test_models.py`: `ActiveManager`, `Basket.create_order()`, and logging assertions.
- `tests_views.py`: API root health, product filtering/sorting, auth, basket, and checkout endpoints.
- `test_commands.py`: CSV import command verification.
- `test_signals.py`: Automatic thumbnail generation signal verification.
- `tests_from.py`: Form validation checks.

Run all tests from `backend/`:

```bash
python manage.py test main
```
