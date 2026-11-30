# 🗄️ Database Schema

EnStore uses **PostgreSQL** (`booktime` by default) managed through Django ORM models defined in [`backend/main/models.py`](../backend/main/models.py).

---

## 1. Entity-Relationship Diagram

```mermaid
erDiagram
    User ||--o{ Address : "owns"
    User ||--o{ Basket : "has"
    User ||--o{ Order : "places"

    Product }o--o{ ProductTag : "categorized_by"
    Product ||--o{ ProductImage : "has"
    Product ||--o{ FeaturedGalleryProduct : "featured_in"
    Product ||--o{ HeroFeaturedProduct : "highlighted_in"

    Basket ||--o{ BasketLine : "contains"
    Product ||--o{ BasketLine : "added_to"

    Order ||--o{ OrderLine : "contains"
    Product ||--o{ OrderLine : "purchased_in"

    User {
        int id PK
        string email UK
        string first_name
        string last_name
        boolean is_staff
        boolean is_active
    }

    Product {
        int id PK
        string name
        text description
        decimal price
        string slug
        boolean active
        boolean in_stock
        datetime date_updated
    }

    ProductTag {
        int id PK
        string name
        string slug
        text description
        boolean active
    }

    ProductImage {
        int id PK
        int product_id FK
        string image
        string thumbnail
    }

    Address {
        int id PK
        int user_id FK
        string name
        string address1
        string address2
        string zip_code
        string city
        string country
    }

    Basket {
        int id PK
        int user_id FK
        int status
    }

    BasketLine {
        int id PK
        int basket_id FK
        int product_id FK
        int quantity
    }

    Order {
        int id PK
        int user_id FK
        int status
        string billing_name
        string billing_address1
        string shipping_name
        string shipping_address1
        datetime date_added
        datetime date_updated
    }

    OrderLine {
        int id PK
        int order_id FK
        int product_id FK
        int status
    }

    FeaturedGalleryProduct {
        int id PK
        int product_id FK
        int order
    }

    HeroFeaturedProduct {
        int id PK
        int product_id FK
        int order
        string badge
    }
```

---

## 2. Model Responsibilities & Key Behaviors

- **`User` (`AUTH_USER_MODEL = "main.User"`)**: Replaces `username` with unique `email` login via `UserManager`.
- **`Product` & `ProductTag`**: Products use `ActiveManager` (`Product.objects.active()`) and many-to-many category tags.
- **`ProductImage`**: Uses a `pre_save` signal in `main/signals.py` (`generate_thumbnail`) with Pillow (`Image.LANCZOS`) to automatically generate `300x300` JPEG thumbnails on upload.
- **`FeaturedGalleryProduct` & `HeroFeaturedProduct`**: Admin-curated ordering models powering the homepage Circular Gallery and 4-card Hero Deck.
- **`Address`**: Stores customer addresses supporting `cam` (Cambodia), `uk` (United Kingdom), and `us` (United States of America).
- **`Basket` & `BasketLine`**: Tracks `OPEN (10)` and `SUBMITTED (20)` carts. `Basket.create_order()` snapshots billing and shipping address fields into an immutable `Order`, creates one `OrderLine` per unit (`PROTECT` on `Product`), and marks the basket `SUBMITTED`.
- **`Order` & `OrderLine`**: Order statuses: `NEW (10)`, `PAID (20)`, `DONE (30)`; line statuses: `NEW (10)`, `PROCESSING (20)`, `SENT (30)`, `CANCELLED (40)`.
