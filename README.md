# ShipsKart Pricing Intelligence Benchmarking

A full-stack shipping price analytics and benchmarking platform. The backend exposes a FastAPI REST API over a large CSV dataset; the frontend is a Next.js 15 dashboard with cascading product filters and interactive charts.

---

## Project Structure

```
shipskart/
├── shipskart-backend/     # FastAPI backend
│   ├── main.py            # Application entry point & all API routes
│   ├── data_service.py    # Data loading, filtering, aggregation
│   ├── models.py          # Pydantic request/response models
│   ├── start.py           # Convenience startup script
│   ├── requirements.txt
│   └── .env.example
├── shipskart-dashboard/   # Next.js 15 frontend
│   ├── src/
│   │   ├── app/           # Next.js App Router
│   │   ├── components/    # Dashboard & filter components
│   │   ├── services/      # Client-side data service (CSV fallback)
│   │   ├── types/         # TypeScript interfaces
│   │   └── lib/           # Utilities
│   ├── public/
│   ├── .env.example
│   └── next.config.ts
└── README.md
```

---

## Prerequisites

- Python 3.10+
- Node.js 18+
- The data CSV file (`merged_filtered_with_port_id.csv`) placed at the project root

---

## Backend Setup

```bash
cd shipskart-backend

# Create and activate a virtual environment
python -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Copy env file and configure
cp .env.example .env
# Edit .env to set DATA_FILE_PATH and CORS_ORIGINS as needed

# Start the server
python main.py
# or
uvicorn main:app --reload --port 8000
```

The API will be available at `http://localhost:8000`.
Interactive docs: `http://localhost:8000/docs`

### Key Environment Variables (backend)

| Variable | Default | Description |
|---|---|---|
| `HOST` | `0.0.0.0` | Bind address |
| `PORT` | `8000` | Listen port |
| `RELOAD` | `false` | Hot-reload (dev only) |
| `LOG_LEVEL` | `info` | Uvicorn log level |
| `CORS_ORIGINS` | localhost:3000–3002 | Comma-separated allowed origins |
| `DATA_FILE_PATH` | auto-detected | Absolute path to the CSV data file |

---

## Frontend Setup

```bash
cd shipskart-dashboard

# Install dependencies
npm install

# Copy env file
cp .env.example .env.local
# Edit .env.local and set NEXT_PUBLIC_API_URL if backend is not on localhost:8000

# Start development server
npm run dev
```

The dashboard will be available at `http://localhost:3000`.

### Key Environment Variables (frontend)

| Variable | Default | Description |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | `http://localhost:8000` | Backend API base URL |

> In production, set `NEXT_PUBLIC_API_URL` to your deployed backend URL. The Next.js config also proxies `/api/*` requests to the backend, so the dashboard works with relative URLs when deployed behind the same hostname.

---

## API Endpoints

| Method | Path | Description |
|---|---|---|
| GET | `/health` | Health check |
| POST | `/api/data` | Filtered & paginated shipment data |
| GET | `/api/filters/values` | Unique filter values (products, ports, vendors…) |
| GET | `/api/filters/cascading/options` | Cascading filter options |
| GET | `/api/filters/cascading/products` | All available product IDs |
| POST | `/api/dashboard/stats` | Dashboard statistics |
| POST | `/api/analytics/summary` | Summary stats |
| POST | `/api/analytics/price-trends` | Monthly price trend data |
| POST | `/api/analytics/top-performers` | Top products/ports/vendors |
| POST | `/api/export` | Download filtered data (CSV/JSON/Excel) |
| POST | `/api/export/analysis` | Download analysis product selection |
| POST | `/api/admin/reload-data` | Reload CSV data |
| GET | `/api/admin/data-info` | Loaded data metadata |

---

## Data Format

The CSV file must contain these columns:

| Column | Type | Description |
|---|---|---|
| `created_at` | datetime | Record date |
| `product_id` | integer | Product identifier |
| `vendor_id` | integer | Vendor identifier |
| `port` | string | Port name |
| `currency` | string | Currency code |
| `price` | float | Price value |
| `port_id` | integer (optional) | Numeric port identifier |
