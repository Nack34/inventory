# Inventory Manager

Full-stack inventory management app: a **Django REST Framework** API with JWT auth and a **PostgreSQL** database, and an **Angular** single-page app built with standalone components and signals. Stock can only change through an append-only log of movements, protected against race conditions.

![Overview](docs/dashboard.png)

## Features

- JWT login (access + refresh tokens), every endpoint protected
- Products with SKU, category, supplier, unit price and a minimum-stock threshold
- Stock **in/out movements** as an audit log: they can be created and read, never edited or deleted
- Server-side rule: you can't take out more units than you have (`select_for_update` row lock, so two concurrent sales can't both pass the check)
- Filters: search by SKU/name, category, supplier, price range, "low stock only"; ordering and pagination
- Summary report: number of products, units in stock, inventory value and items to restock
- Angular UI: dashboard, product table with filters, stock-in/out dialog with server validation messages, movement history

| Products | Validation from the API |
| --- | --- |
| ![Products](docs/products.png) | ![Stock validation](docs/stock-validation.png) |

## Tech stack

| Part | Choice |
| --- | --- |
| Backend | Python 3.12, Django, Django REST Framework, SimpleJWT, django-filter |
| Database | PostgreSQL (SQLite works for quick local runs) |
| Frontend | Angular (standalone components, signals, new control flow, functional interceptors and guards, lazy-loaded routes) |
| Tests | pytest + pytest-django (98% coverage), Vitest for Angular |
| Delivery | Docker (gunicorn, nginx), Docker Compose, GitHub Actions with a Postgres service |

## Run it

```bash
docker compose up --build
docker compose exec backend python manage.py seed_demo
# open http://localhost:8080 and log in with demo / demo12345
```

Without Docker:

```bash
# Backend (SQLite by default; set DATABASE_URL for Postgres)
cd backend
pip install -r requirements-dev.txt
python manage.py migrate
python manage.py seed_demo
python manage.py runserver

# Frontend (proxies /api to localhost:8000)
cd frontend
npm install
npx ng serve      # http://localhost:4200
```

## End-to-end tests

`e2e/` drives the real app in Chromium with [Playwright](https://playwright.dev): it starts the Django API on a fresh SQLite database (seeded with the demo data) and the Angular dev server, then checks:

- protected pages redirect to login; a wrong password shows an error; the session survives a reload; logout works;
- the dashboard totals match the seed data (5 products, 2 low on stock);
- creating a product, then finding it with search and the category filter;
- a stock-out larger than the stock is refused with a message, a stock-in updates the table, and the movement shows up in the audit log with the user's name.

```bash
cd e2e && npm ci && npx playwright install chromium
npx playwright test            # or: CHROME_PATH=/usr/bin/google-chrome npx playwright test
```

CI runs them after the unit tests and uploads the HTML report (with traces) when something fails.

## API

All endpoints except the token ones require `Authorization: Bearer <access token>`.

| Method | Path | Notes |
| --- | --- | --- |
| POST | `/api/auth/token/` | `username`, `password` → `access`, `refresh` |
| POST | `/api/auth/token/refresh/` | New access token |
| GET, POST | `/api/products/` | Query: `search`, `category`, `supplier`, `min_price`, `max_price`, `low_stock`, `ordering`, `page` |
| GET, PUT, PATCH, DELETE | `/api/products/{id}/` | `stock` is read-only |
| GET, POST | `/api/movements/` | `product`, `kind` (`IN`/`OUT`), `quantity`, `reason`. No update or delete |
| CRUD | `/api/categories/`, `/api/suppliers/` | Deleting a category that has products returns `409` |
| GET | `/api/reports/summary/` | Totals for the dashboard |

## Design decisions

- **Stock is derived from movements.** The `stock` column is a cached total that only `services.register_movement()` changes, inside a transaction, with the product row locked. That keeps an audit trail and avoids lost updates.
- **Business rules live in a service module**, not in views or serializers, so they can be tested and reused (the demo seed command uses the same function).
- **SKUs are normalized** (trimmed, uppercased) before validation, so `kb-001` and `KB-001` can't both exist.
- **`PROTECT` on categories**, translated into a clear `409 Conflict` instead of a server error.
- **Frontend state with signals.** Filters are signals; a `computed` query feeds `toObservable` → `debounceTime` → `switchMap`, so typing in the search box cancels stale requests.
- **One interceptor for auth.** It attaches the token and logs the user out on a `401`.

## Tests

```bash
cd backend && pytest --cov=inventory      # 14 tests
cd frontend && npx ng test --watch=false  # 11 tests
```

## Possible next steps

- Roles (e.g. only managers can delete products)
- CSV import/export of products
- Low-stock email alerts with Celery
- End-to-end tests with Playwright

## License

MIT
