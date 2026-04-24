from fastapi import FastAPI, HTTPException, Depends, Query, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse, JSONResponse
from contextlib import asynccontextmanager
import io
import logging
import os
import uvicorn
from datetime import datetime
from typing import List, Dict, Any, Optional
from dotenv import load_dotenv

load_dotenv()

from models import (
    FilterRequest, DataRequest, ShipmentRecord, DashboardStats,
    PaginationRequest, SortRequest, ExportRequest, DataResponse,
    UniqueValuesResponse, DashboardStatsResponse, ExportResponse
)
from data_service import data_service

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    logger.info("Starting ShipsKart Analytics API...")
    
    # Load data on startup
    success = await data_service.load_data()
    if not success:
        logger.error("Failed to load data on startup!")
    else:
        logger.info("Data loaded successfully on startup")
    
    yield
    
    # Shutdown
    logger.info("Shutting down ShipsKart Analytics API...")

# Create FastAPI app
app = FastAPI(
    title="ShipsKart Analytics API",
    description="Professional backend API for ShipsKart shipping data analytics and dashboard",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan
)

_default_origins = (
    "http://localhost:3000,http://127.0.0.1:3000,"
    "http://localhost:3001,http://127.0.0.1:3001,"
    "http://localhost:3002,http://127.0.0.1:3002"
)
_cors_origins = [
    o.strip()
    for o in os.getenv("CORS_ORIGINS", _default_origins).split(",")
    if o.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=_cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Health check endpoint
@app.get("/health")
async def health_check():
    """Health check endpoint to verify API status"""
    return {
        "status": "healthy",
        "service": "ShipsKart Analytics API",
        "data_loaded": data_service.data_loaded,
        "total_records": data_service.total_records
    }

# Root endpoint
@app.get("/")
async def read_root():
    """Root endpoint with API information"""
    return {
        "message": "ShipsKart Analytics API",
        "version": "1.0.0",
        "docs": "/docs",
        "health": "/health"
    }

# Data endpoints
@app.post("/api/data", response_model=DataResponse)
async def get_data(request: DataRequest):
    """
    Get filtered and paginated shipment data
    
    - **filters**: Apply various filters to the data
    - **pagination**: Control page size and page number
    - **sort**: Sort results by specified field and order
    """
    try:
        if not data_service.data_loaded:
            raise HTTPException(status_code=503, detail="Data not loaded")
        
        records, pagination_info = await data_service.get_filtered_data(request)
        
        return DataResponse(
            data=records,
            pagination=pagination_info,
            success=True,
            message=f"Retrieved {len(records)} records"
        )
        
    except Exception as e:
        logger.error(f"Error in get_data: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@app.get("/api/product/{product_id}")
async def get_product_data(product_id: str, port: Optional[str] = None, vendor_id: Optional[str] = None):
    """Get specific product data with optional port and vendor filtering"""
    try:
        if not data_service.data_loaded:
            raise HTTPException(status_code=503, detail="Data not loaded")
            
        # Build filter request
        filters = {"product_id": [product_id]}
        if port:
            filters["port"] = [port]
        if vendor_id:
            filters["vendor_id"] = [vendor_id]
        
            
        request = DataRequest(
            filters=filters,
            pagination=PaginationRequest(page=1, page_size=1000),
            sort=SortRequest(field="created_at", order="desc")
        )
        
        records, pagination_info = await data_service.get_filtered_data(request)
        
        return {
            "product_id": product_id,
            "port": port,
            "vendor_id": vendor_id,
            "data": records,
            "pagination": pagination_info,
            "total_records": len(records)
        }
    except Exception as e:
        logger.error(f"Error in get_product_data: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/product/{product_id}/prices")
async def get_product_prices(product_id: str, port: Optional[str] = None, vendor_id: Optional[str] = None):
    """Get price history for a specific product"""
    try:
        if not data_service.data_loaded:
            raise HTTPException(status_code=503, detail="Data not loaded")
            
        # Build filter request
        filters = {"product_id": [product_id]}
        if port:
            filters["port"] = [port]
        if vendor_id:
            filters["vendor_id"] = [vendor_id]
            
        request = DataRequest(
            filters=filters,
            pagination=PaginationRequest(page=1, page_size=10000),
            sort=SortRequest(field="created_at", order="asc")
        )
        
        records, _ = await data_service.get_filtered_data(request)
        
        # Group by date for price trends
        price_data = {}
        for record in records:
            date = record["created_at"][:10] if "created_at" in record else record.get("date", "unknown")[:10]
            if date not in price_data:
                price_data[date] = []
            price_data[date].append(record.get("price", 0))
        
        # Calculate daily averages
        trends = []
        for date, prices in price_data.items():
            if prices:  # Only add if we have prices
                trends.append({
                    "date": date,
                    "avg_price": sum(prices) / len(prices),
                    "min_price": min(prices),
                    "max_price": max(prices),
                    "count": len(prices)
                })
        
        return {
            "product_id": product_id,
            "port": port,
            "vendor_id": vendor_id,
            "total_records": len(records),
            "price_trends": sorted(trends, key=lambda x: x["date"])
        }
    except Exception as e:
        logger.error(f"Error in get_product_prices: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/dashboard/stats", response_model=DashboardStatsResponse)
async def get_dashboard_stats(filters: Optional[FilterRequest] = None):

    """
    Get comprehensive dashboard statistics with optional filters
    
    - **filters**: Optional filters to apply before calculating statistics
    """
    try:
        if not data_service.data_loaded:
            raise HTTPException(status_code=503, detail="Data not loaded")
        
        stats = await data_service.calculate_dashboard_stats(filters)
        
        return DashboardStatsResponse(
            stats=stats,
            success=True,
            message="Dashboard statistics calculated successfully"
        )
        
    except Exception as e:
        logger.error(f"Error in get_dashboard_stats: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@app.get("/api/filters/values", response_model=UniqueValuesResponse)
async def get_unique_values():
    """
    Get unique values for filter dropdowns
    
    Returns unique values for:
    - Products
    - Ports
    - Vendors
    - Currencies
    - Years
    - Months
    """
    try:
        if not data_service.data_loaded:
            raise HTTPException(status_code=503, detail="Data not loaded")
        
        unique_values = await data_service.get_unique_values()
        
        return UniqueValuesResponse(
            values=unique_values,
            success=True,
            message="Unique values retrieved successfully"
        )
        
    except Exception as e:
        logger.error(f"Error in get_unique_values: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@app.post("/api/export")
async def export_data(request: ExportRequest):
    """
    Export filtered data in specified format
    
    - **filters**: Optional filters to apply before export
    - **format**: Export format (csv, json, excel)
    - **filename**: Optional custom filename
    """
    try:
        if not data_service.data_loaded:
            raise HTTPException(status_code=503, detail="Data not loaded")
        
        # Export data
        data_bytes = await data_service.export_data(
            filters=request.filters,
            format_type=request.format
        )
        
        # Determine content type and filename
        content_types = {
            'csv': 'text/csv',
            'json': 'application/json',
            'excel': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        }
        
        extensions = {
            'csv': '.csv',
            'json': '.json',
            'excel': '.xlsx'
        }
        
        content_type = content_types.get(request.format, 'application/octet-stream')
        extension = extensions.get(request.format, '.dat')
        
        filename = request.filename or f"shipskart_export{extension}"
        if not filename.endswith(extension):
            filename += extension
        
        # Create streaming response
        return StreamingResponse(
            io.BytesIO(data_bytes),
            media_type=content_type,
            headers={"Content-Disposition": f"attachment; filename={filename}"}
        )
        
    except Exception as e:
        logger.error(f"Error in export_data: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@app.post("/api/export/analysis")
async def export_analysis_products(request: dict):
    """
    Export analysis products data in specified format
    
    - **data**: Array of analysis products to export
    - **format**: Export format (csv, json, excel)
    - **filename**: Optional custom filename
    """
    try:
        analysis_products = request.get('data', [])
        format_type = request.get('format', 'csv')
        filename = request.get('filename', f'analysis-products-{datetime.now().strftime("%Y-%m-%d")}')
        
        if not analysis_products:
            raise HTTPException(status_code=400, detail="No analysis products data provided")
        
        # Convert to CSV format
        if format_type == 'csv':
            import csv
            from io import StringIO, BytesIO
            
            output = StringIO()
            writer = csv.writer(output)
            
            # Write headers
            headers = ['Product ID', 'Vendor ID', 'Port', 'Year', 'Month', 'Price', 'Currency', 'Date Added']
            writer.writerow(headers)
            
            # Write data rows
            for product in analysis_products:
                writer.writerow([
                    product.get('product_id', ''),
                    product.get('vendor_id', ''),
                    product.get('port', ''),
                    product.get('year', ''),
                    product.get('month', ''),
                    product.get('price', ''),
                    product.get('currency', ''),
                    product.get('created_at', '')
                ])
            
            csv_content = output.getvalue()
            output.close()
            
            # Create streaming response
            return StreamingResponse(
                BytesIO(csv_content.encode('utf-8')),
                media_type='text/csv',
                headers={"Content-Disposition": f"attachment; filename={filename}.csv"}
            )
        
        elif format_type == 'json':
            import json
            from io import BytesIO
            json_content = json.dumps(analysis_products, indent=2)
            
            return StreamingResponse(
                BytesIO(json_content.encode('utf-8')),
                media_type='application/json',
                headers={"Content-Disposition": f"attachment; filename={filename}.json"}
            )
        
        else:
            raise HTTPException(status_code=400, detail=f"Unsupported format: {format_type}")
        
    except Exception as e:
        logger.error(f"Error in export_analysis_products: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

# Quick filter endpoints for frontend convenience
@app.get("/api/quick/products")
async def get_products(limit: int = Query(100, description="Maximum number of products to return")):
    """Get list of product IDs for quick filtering"""
    try:
        if not data_service.data_loaded:
            raise HTTPException(status_code=503, detail="Data not loaded")
        
        unique_values = await data_service.get_unique_values()
        products = unique_values.get('products', [])[:limit]
        
        return {"products": products, "total": len(unique_values.get('products', []))}
        
    except Exception as e:
        logger.error(f"Error in get_products: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@app.get("/api/quick/ports")
async def get_ports(limit: int = Query(100, description="Maximum number of ports to return")):
    """Get list of ports for quick filtering"""
    try:
        if not data_service.data_loaded:
            raise HTTPException(status_code=503, detail="Data not loaded")
        
        unique_values = await data_service.get_unique_values()
        ports = unique_values.get('ports', [])[:limit]
        
        return {"ports": ports, "total": len(unique_values.get('ports', []))}
        
    except Exception as e:
        logger.error(f"Error in get_ports: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@app.get("/api/quick/vendors")
async def get_vendors(limit: int = Query(100, description="Maximum number of vendors to return")):
    """Get list of vendor IDs for quick filtering"""
    try:
        if not data_service.data_loaded:
            raise HTTPException(status_code=503, detail="Data not loaded")
        
        unique_values = await data_service.get_unique_values()
        vendors = unique_values.get('vendors', [])[:limit]
        
        return {"vendors": vendors, "total": len(unique_values.get('vendors', []))}
        
    except Exception as e:
        logger.error(f"Error in get_vendors: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@app.get("/api/quick/currencies")
async def get_currencies():
    """Get list of currencies for filtering"""
    try:
        if not data_service.data_loaded:
            raise HTTPException(status_code=503, detail="Data not loaded")
        
        unique_values = await data_service.get_unique_values()
        currencies = unique_values.get('currencies', [])
        
        return {"currencies": currencies}
        
    except Exception as e:
        logger.error(f"Error in get_currencies: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

# Advanced analytics endpoints
@app.post("/api/analytics/price-trends")
async def get_price_trends(filters: Optional[FilterRequest] = None):
    """Get detailed price trend analysis"""
    try:
        if not data_service.data_loaded:
            raise HTTPException(status_code=503, detail="Data not loaded")
        
        stats = await data_service.calculate_dashboard_stats(filters)
        
        return {
            "monthly_trends": stats.monthly_trends,
            "price_distribution": stats.price_distribution,
            "success": True
        }
        
    except Exception as e:
        logger.error(f"Error in get_price_trends: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@app.post("/api/analytics/top-performers")
async def get_top_performers(filters: Optional[FilterRequest] = None):
    """Get top performing products, ports, and vendors"""
    try:
        if not data_service.data_loaded:
            raise HTTPException(status_code=503, detail="Data not loaded")
        
        stats = await data_service.calculate_dashboard_stats(filters)
        
        return {
            "top_products": stats.top_products,
            "top_ports": stats.top_ports,
            "top_vendors": stats.top_vendors,
            "success": True
        }
        
    except Exception as e:
        logger.error(f"Error in get_top_performers: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@app.post("/api/analytics/summary")
async def get_summary_stats(filters: Optional[FilterRequest] = None):
    """Get summary statistics overview"""
    try:
        if not data_service.data_loaded:
            raise HTTPException(status_code=503, detail="Data not loaded")
        
        stats = await data_service.calculate_dashboard_stats(filters)
        
        return {
            "total_records": stats.total_records,
            "total_value": stats.total_value,
            "avg_price": stats.avg_price,
            "unique_products": stats.unique_products,
            "unique_ports": stats.unique_ports,
            "unique_vendors": stats.unique_vendors,
            "unique_currencies": stats.unique_currencies,
            "date_range": stats.date_range,
            "currency_stats": stats.currency_stats,
            "success": True
        }
        
    except Exception as e:
        logger.error(f"Error in get_summary_stats: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

# Data management endpoints
@app.post("/api/admin/reload-data")
async def reload_data(background_tasks: BackgroundTasks):
    """Reload data from CSV file (admin function)"""
    try:
        # Reload data in background
        background_tasks.add_task(data_service.load_data)
        
        return {
            "message": "Data reload initiated",
            "success": True
        }
        
    except Exception as e:
        logger.error(f"Error in reload_data: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@app.get("/api/admin/data-info")
async def get_data_info():
    """Get information about loaded data"""
    try:
        return {
            "data_loaded": data_service.data_loaded,
            "total_records": data_service.total_records,
            "unique_values_cached": bool(data_service.unique_values_cache),
            "cache_keys": list(data_service.unique_values_cache.keys()) if data_service.unique_values_cache else [],
            "last_cache_update": data_service.last_cache_update.isoformat() if data_service.last_cache_update else None
        }
        
    except Exception as e:
        logger.error(f"Error in get_data_info: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

# Exception handlers
@app.exception_handler(404)
async def not_found_handler(request, exc):
    return JSONResponse(
        status_code=404,
        content={"message": "Endpoint not found", "success": False}
    )

# Cascading Filter Endpoints
@app.get("/api/filters/cascading/options")
async def get_cascading_options(
    product_id: Optional[int] = Query(None, description="Product ID to filter by"),
    vendor_id: Optional[int] = Query(None, description="Vendor ID to filter by"),
    port: Optional[str] = Query(None, description="Port name to filter by"),
    year: Optional[int] = Query(None, description="Year to filter by"),
    month: Optional[int] = Query(None, description="Month to filter by")
):
    """Get available filter options based on current selections (cascading)."""
    try:
        options = await data_service.get_cascading_filter_options({
            'product_id': product_id,
            'vendor_id': vendor_id,
            'port': port,
            'year': year,
            'month': month
        })
        return {
            "status": "success",
            "data": options,
            "message": "Cascading filter options retrieved successfully"
        }
    except Exception as e:
        logger.error(f"Error getting cascading options: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/filters/cascading/products")
async def get_available_products():
    """Get all available product IDs for initial selection."""
    try:
        products = await data_service.get_available_products()
        return {
            "status": "success", 
            "data": {"products": products},
            "message": f"Found {len(products)} available products"
        }
    except Exception as e:
        logger.error(f"Error getting available products: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.exception_handler(500)
async def internal_error_handler(request, exc):
    return JSONResponse(
        status_code=500,
        content={"message": "Internal server error", "success": False}
    )

if __name__ == "__main__":
    uvicorn.run(
        "main:app",
        host=os.getenv("HOST", "0.0.0.0"),
        port=int(os.getenv("PORT", "8000")),
        reload=os.getenv("RELOAD", "false").lower() == "true",
        access_log=True,
        log_level=os.getenv("LOG_LEVEL", "info"),
    )
