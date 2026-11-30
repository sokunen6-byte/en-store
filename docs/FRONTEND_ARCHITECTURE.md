# ⚛️ Frontend Architecture (`frontend/`)

The **EnStore** frontend is a **React 19** Single-Page Application compiled with **Vite 8**, styled with **Tailwind CSS v4** + CSS Modules, and backed by **Zustand** global stores.

---

## 1. Component & State Architecture

```mermaid
flowchart TD
    MainJSX["main.jsx<br>(initTheme before first paint)"] --> AppJSX["App.jsx<br>(BrowserRouter + ToastContainer)"]
    AppJSX --> AppRoutes["AppRoutes.jsx<br>(useScrollToTop)"]
    AppRoutes --> MainLayout["MainLayout<br>(Skip link • Navbar • Outlet • Footer)"]

    MainLayout --> PublicPages["Public Pages<br>(Home, Products, ProductDetail, Cart, About, Contact, Login, Register)"]
    MainLayout --> ProtectedRoute["ProtectedRoute Guard"]
    ProtectedRoute --> PrivatePages["Protected Pages<br>(Checkout, OrderSuccess, Orders)"]

    PublicPages & PrivatePages --> Stores["Zustand Stores<br>(authStore • cartStore • toastStore)"]
    Stores --> AxiosAPI["services/api.js<br>(JWT Request & 401 Refresh Interceptors)"]
```

---

## 2. Routing & Page Modules (`src/routes/AppRoutes.jsx`)

| Route | Page Component | Protection | Description |
| :--- | :--- | :--- | :--- |
| `/` | `HomePage` | Public | Editorial hero deck (4 featured cards), circular gallery, perks, and highlights |
| `/products` | `ProductsPage` | Public | Live search, category tag filters, price sorting, and skeleton loading states |
| `/products/:id` | `ProductDetailPage` | Public | Multi-image gallery, stock badge, quantity selector, and add-to-cart |
| `/cart` / `/payment` | `CartPage` | Public | Interactive line quantity controls, item removal, and subtotal summary |
| `/checkout` | `CheckoutPage` | 🔒 Protected | Saved address picker/creator + Bakong KHQR modal, Credit Card form, or COD |
| `/order-success/:id` | `OrderSuccessPage` | 🔒 Protected | Order confirmation summary and invoice reference |
| `/orders` | `OrdersPage` | 🔒 Protected | Order history with line status tracking |
| `/login` | `Login` | Public | Email/password login with `remember_me` support |
| `/register` | `Register` | Public | Account creation with validation |
| `/about-us` | `AboutUsPage` | Public | Brand story and values |
| `/contact-us` | `ContactUsPage` | Public | Contact form and store information |

---

## 3. State Management, Networking & Styling

- **Axios Interceptors (`src/services/api.js`)**: Automatically attaches `Authorization: Bearer <token>` from storage and intercepts `401` responses to refresh the token via `/api/auth/token/refresh/` before retrying.
- **Zustand Stores (`src/store/`)**:
  - `authStore.js`: Manages `user`, `isAuthenticated`, `login`, `register`, `fetchProfile`, and `logout`.
  - `cartStore.js`: Synchronizes cart items and `totalItems` with `/api/basket/`.
  - `toastStore.js`: Drives global feedback alerts rendered by `ToastContainer`.
- **Theming (`src/styles/theme.css` & `tokens.js`)**: Light and Dark themes (`data-theme` attribute) initialized in `index.html` and `main.jsx` to prevent theme flicker.
- **Internationalization (`src/locales/`)**: English (`en.json`) and Khmer (`km.json`) UI dictionaries.
