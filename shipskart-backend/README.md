# ShipsKart Analytics Backend

A professional FastAPI-based backend for ShipsKart shipping data analytics and dashboard.

## Features

- **High-Performance Data Processing**: Optimized pandas operations for 3M+ records
- **Comprehensive Analytics**: Dashboard stats, trends, top performers, price distributions
- **Advanced Filtering**: Multi-field filtering with search, date ranges, and pagination
- **Multiple Export Formats**: CSV, JSON, Excel export capabilities
- **Real-time API**: RESTful endpoints with automatic OpenAPI documentation
- **CORS Enabled**: Ready for frontend integration

## Quick Start

### 1. Install Dependencies

```bash
pip install -r requirements.txt
```

### 2. Prepare Data

Ensure your `merged_filtered.csv` file is in one of these locations:
- `/shipskart-backend/merged_filtered.csv`
- `/shipskart-backend/data/merged_filtered.csv`
- `/shipskart/merged_filtered.csv` (parent directory)

### 3. Start the Server

```bash
# Option 1: Use the startup script
python start.py

# Option 2: Direct uvicorn command
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

### 4. Access the API

- **API Server**: http://localhost:8000
- **Interactive Docs**: http://localhost:8000/docs
- **Alternative Docs**: http://localhost:8000/redoc
- **Health Check**: http://localhost:8000/health

## API Endpoints

### Core Data Endpoints

#### `POST /api/data`
Get filtered and paginated shipment data
```json
{
  "filters": {
    "product_ids": ["PROD123"],
    "ports": ["New York"],
    "currencies": ["USD"],
    "date_range": {
      "start": "2024-01-01",
      "end": "2024-12-31"
    }
  },
  "pagination": {
    "page": 1,
    "page_size": 100
  },
  "sort": {
    "field": "price",
    "order": "desc"
  }
}
```

#### `POST /api/dashboard/stats`
Get comprehensive dashboard statistics
```json
{
  "filters": {
    "year": 2024,
    "currencies": ["USD", "EUR"]
  }
}
```

#### `GET /api/filters/values`
Get unique values for filter dropdowns

#### `POST /api/export`
Export filtered data in multiple formats
```json
{
  "filters": {...},
  "format": "csv",
  "filename": "shipskart_export.csv"
}
```

### Quick Filter Endpoints

- `GET /api/quick/products` - Get product IDs
- `GET /api/quick/ports` - Get port names
- `GET /api/quick/vendors` - Get vendor IDs  
- `GET /api/quick/currencies` - Get currencies

### Analytics Endpoints

- `POST /api/analytics/price-trends` - Price trend analysis
- `POST /api/analytics/top-performers` - Top products/ports/vendors
- `POST /api/analytics/summary` - Summary statistics

### Admin Endpoints

- `POST /api/admin/reload-data` - Reload data from CSV
- `GET /api/admin/data-info` - Get data loading status

## Data Models

### Filter Options
- **Product IDs**: Filter by specific products
- **Ports**: Filter by shipping ports
- **Vendor IDs**: Filter by vendor identifiers
- **Currencies**: Filter by currency types
- **Date Ranges**: Filter by creation date
- **Search Terms**: Full-text search across fields

### Sorting Options
- **Fields**: price, created_at, product_id, port, vendor_id
- **Orders**: asc (ascending), desc (descending)

### Export Formats
- **CSV**: Comma-separated values
- **JSON**: JavaScript Object Notation
- **Excel**: Microsoft Excel format (.xlsx)

## Configuration

### Environment Variables
- `CSV_PATH`: Custom path to data file
- `LOG_LEVEL`: Logging level (DEBUG, INFO, WARNING, ERROR)
- `CORS_ORIGINS`: Allowed CORS origins

### Performance Settings
- **Chunk Size**: 100,000 records per chunk for memory efficiency
- **Cache Timeout**: 5 minutes for unique values cache
- **Thread Pool**: 4 workers for concurrent operations

## Development

### Project Structure
```
shipskart-backend/
├── main.py              # FastAPI application
├── models.py            # Pydantic data models
├── data_service.py      # Data processing service
├── requirements.txt     # Python dependencies
├── start.py            # Startup script
└── README.md           # This file
```

### Key Dependencies
- **FastAPI**: Modern, fast web framework
- **Pandas**: Data manipulation and analysis
- **Pydantic**: Data validation and settings management
- **Uvicorn**: ASGI server implementation
- **NumPy**: Numerical computing

### Testing

```bash
# Install test dependencies
pip install pytest pytest-asyncio httpx

# Run tests
pytest
```

## Integration with Frontend

### CORS Configuration
The backend is configured to accept requests from:
- `http://localhost:3000` (Next.js development)
- `http://127.0.0.1:3000`

### API Client Example
```javascript
// Fetch dashboard stats
const response = await fetch('http://localhost:8000/api/dashboard/stats', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    filters: {
      currencies: ['USD'],
      year: 2024
    }
  }),
});

const data = await response.json();
console.log(data.stats);
```

### Error Handling
All endpoints return consistent error responses:
```json
{
  "success": false,
  "message": "Error description",
  "detail": "Detailed error information"
}
```

## Performance Optimizations

1. **Chunked Data Loading**: Large CSV files loaded in chunks
2. **Cached Unique Values**: Filter options cached for performance
3. **Optimized Pandas Operations**: Vectorized operations for speed
4. **Background Tasks**: Non-blocking operations for data reloading
5. **Memory Efficient**: Data type optimization and cleanup

## Monitoring and Logging

- **Health Checks**: `/health` endpoint for monitoring
- **Structured Logging**: JSON-formatted logs for production
- **Performance Metrics**: Request timing and data processing stats
- **Error Tracking**: Comprehensive error logging and handling

## Deployment

### Production Setup
```bash
# Install production server
pip install gunicorn

# Run with gunicorn
gunicorn main:app -w 4 -k uvicorn.workers.UvicornWorker --bind 0.0.0.0:8000
```

### Docker Deployment
```dockerfile
FROM python:3.9-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install -r requirements.txt
COPY . .
EXPOSE 8000
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
```

## API Documentation

Visit `http://localhost:8000/docs` for interactive API documentation with:
- **Request/Response Examples**
- **Schema Definitions** 
- **Try-it-out Functionality**
- **Authentication Details**

## Support

For issues or questions:
1. Check the interactive API docs at `/docs`
2. Review the server logs for detailed error information
3. Ensure your CSV data matches the expected format
4. Verify all dependencies are properly installed

---

**ShipsKart Analytics Backend** - Professional data processing and analytics API
