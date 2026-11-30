# 📂 Project Folder Structure

Complete layout of the **EnStore** repository across backend, frontend, documentation, and developer scripts.

```text
EnStore/
├── backend/                               # Django 5.2 + DRF REST API
│   ├── config/                            # Project configuration package
│   │   ├── settings.py                    # Environment-aware Django, JWT, CORS & DB config
│   │   ├── urls.py                        # Root URL router (/, /api/health/, /admin/, /api/)
│   │   ├── wsgi.py                        # WSGI entry point
│   │   └── asgi.py                        # ASGI entry point
│   ├── main/                              # Core e-commerce application
│   │   ├── api/                           # REST API layer
│   │   │   ├── serializers.py             # DRF serializers & nested media URLs
│   │   │   ├── views.py                   # Auth, catalog, gallery, basket & checkout views
│   │   │   └── urls.py                    # DRF router & API endpoints
│   │   ├── fixtures/                      # Sample CSV, JSON tags, and starter book images
│   │   ├── management/commands/           # Custom CLI commands (import_data.py)
│   │   ├── migrations/                    # Django schema migration history
│   │   ├── tests/                         # Unit & API integration tests
│   │   ├── admin.py                       # Django Admin configuration
│   │   ├── exceptions.py                  # Custom domain exceptions (BasketException)
│   │   ├── forms.py                       # Django forms
│   │   ├── middlewares.py                 # Basket session middleware
│   │   ├── models.py                      # ORM models (User, Product, Basket, Order, etc.)
│   │   ├── signals.py                     # Automatic 300x300 thumbnail generation
│   │   ├── urls.py                        # Legacy template URL routes
│   │   ├── views.py                       # Legacy server-rendered views
│   │   └── widgets.py                     # Custom form widgets
│   ├── media/                             # Local uploaded media (ignored by Git via .gitignore)
│   ├── .env.example                       # Backend environment variables template
│   ├── manage.py                          # Django CLI entry point
│   ├── populate_catalog.py                # Standalone sample catalog & Unsplash image seeder
│   └── requirements.txt                   # Pinned Python dependencies
│
├── frontend/                              # React 19 + Vite 8 + Tailwind CSS v4 SPA
│   ├── public/                            # Unbundled static assets (logos, manifest, KHQR)
│   │   ├── logo/                          # Favicons, Apple Touch Icon & Android Chrome icons
│   │   ├── aba-khqr.jpg                   # Bakong KHQR preview asset
│   │   └── site.webmanifest               # Web App Manifest
│   ├── src/
│   │   ├── assets/                        # Bundled static media & index exports
│   │   ├── components/                    # Reusable UI components (JSX + CSS Modules)
│   │   │   ├── AuthShell/                 # Editorial split-screen auth wrapper
│   │   │   ├── BakongQRModal/             # Interactive Bakong KHQR payment modal
│   │   │   ├── BrandMark/                 # Brand SVG emblem
│   │   │   ├── CircularGallery/           # Interactive homepage product gallery
│   │   │   ├── CreditCardForm/            # Card payment form with live card preview
│   │   │   ├── CurvedLoop/                # Curved marquee accent component
│   │   │   ├── Footer/                    # Multi-column site footer
│   │   │   ├── GooeyNav/                  # Animated droplet navigation bar
│   │   │   ├── Login/                     # Login form view
│   │   │   ├── Navbar/                    # Responsive sticky header with cart & theme toggle
│   │   │   ├── ProductCard/               # Catalog product card
│   │   │   ├── ProductDetailSkeleton/     # Loading skeleton for product details
│   │   │   ├── ProductImage/              # Resilient image renderer with fallback
│   │   │   ├── ProvinceCombobox/          # Searchable province selector
│   │   │   ├── Register/                  # Account registration form view
│   │   │   ├── SkeletonCard/              # Loading skeleton for catalog grid
│   │   │   └── ToastContainer/            # Global toast notification stack
│   │   ├── config/constants.js            # API base URL, app metadata & route constants
│   │   ├── context/ThemeContext.jsx       # Theme React Context provider
│   │   ├── hooks/                         # Custom hooks (useAuth, useCart, useTheme, useScrollToTop)
│   │   ├── layouts/MainLayout.jsx         # Shared shell (Skip link, Navbar, Outlet, Footer)
│   │   ├── locales/                       # Bilingual dictionaries (en.json, km.json)
│   │   ├── pages/                         # Route pages (Home, Products, ProductDetail, Cart, Checkout, Orders, OrderSuccess, AboutUs, ContactUs, Login, Register)
│   │   ├── routes/                        # AppRoutes.jsx & ProtectedRoute.jsx
│   │   ├── services/api.js                # Axios client + JWT request/refresh interceptors
│   │   ├── store/                         # Zustand stores (authStore, cartStore, toastStore)
│   │   ├── styles/                        # Design tokens (theme.css, tokens.js)
│   │   ├── utils/                         # Formatters, helpers & token storage utilities
│   │   ├── App.jsx                        # Root router & toast mount
│   │   ├── index.css                      # Tailwind v4 entry & base typography
│   │   └── main.jsx                       # React DOM root & theme initializer
│   ├── .env.example                       # Frontend environment template
│   ├── .oxlintrc.json                     # Oxlint linter configuration
│   ├── index.html                         # HTML shell & anti-flash theme script
│   ├── package.json                       # Node dependencies & npm scripts
│   ├── README.md                          # Frontend-specific quick guide
│   └── vite.config.js                     # Vite 8 + React + Tailwind v4 config
│
├── docs/                                  # Architectural & setup documentation
├── scripts/                               # Cross-shell dev server launchers
│   ├── dev.bat                            # Windows Batch 1-click full-stack launcher
│   └── dev.ps1                            # Windows PowerShell 1-click full-stack launcher
├── .gitignore                             # Git ignore rules
└── README.md                              # Root project documentation
```
