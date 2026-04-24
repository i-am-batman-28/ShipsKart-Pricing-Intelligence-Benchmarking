from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field
from datetime import datetime
from enum import Enum

class SortOrder(str, Enum):
    asc = "asc"
    desc = "desc"

class SortField(str, Enum):
    created_at = "created_at"
    product_id = "product_id"
    port = "port"
    vendor_id = "vendor_id"
    currency = "currency"
    price = "price"

class ExportFormat(str, Enum):
    csv = "csv"
    json = "json"
    excel = "excel"

class DateRange(BaseModel):
    start: Optional[str] = None
    end: Optional[str] = None

class FilterRequest(BaseModel):
    product_ids: Optional[List[str]] = Field(default_factory=list, description="List of product IDs to filter")
    ports: Optional[List[str]] = Field(default_factory=list, description="List of ports to filter")
    vendor_ids: Optional[List[str]] = Field(default_factory=list, description="List of vendor IDs to filter")
    currencies: Optional[List[str]] = Field(default_factory=list, description="List of currencies to filter")
    year: Optional[int] = Field(None, description="Year to filter")
    month: Optional[int] = Field(None, ge=1, le=12, description="Month to filter (1-12)")
    date_range: Optional[DateRange] = Field(None, description="Date range filter")
    search_term: Optional[str] = Field(None, description="General search term")
    
class PaginationRequest(BaseModel):
    page: int = Field(1, ge=1, description="Page number (1-based)")
    page_size: int = Field(50, ge=1, le=1000, description="Number of items per page")

class SortRequest(BaseModel):
    field: SortField = SortField.created_at
    order: SortOrder = SortOrder.desc

class DataRequest(BaseModel):
    filters: Optional[FilterRequest] = None
    pagination: Optional[PaginationRequest] = None
    sort: Optional[SortRequest] = None

class ExportRequest(BaseModel):
    filters: Optional[FilterRequest] = None
    format: ExportFormat = ExportFormat.csv
    filename: Optional[str] = None

# Response Models
class ShipmentRecord(BaseModel):
    created_at: str
    product_id: str
    port: str
    vendor_id: str
    currency: str
    price: float
    year: Optional[int] = None
    month: Optional[int] = None

class PaginationResponse(BaseModel):
    page: int
    page_size: int
    total_pages: int
    total_records: int
    has_next: bool
    has_previous: bool

class CurrencyStats(BaseModel):
    currency: str
    count: int
    percentage: float
    avg_price: float
    total_value: float

class MonthlyTrend(BaseModel):
    year: int
    month: int
    month_name: str
    avg_price: float
    total_records: int
    total_value: float
    price_change: Optional[float] = None

class TopProduct(BaseModel):
    product_id: str
    avg_price: float
    total_records: int
    total_value: float
    price_range: Dict[str, float]  # min, max, median

class TopPort(BaseModel):
    port: str
    avg_price: float
    total_records: int
    total_value: float
    unique_products: int
    unique_vendors: int

class TopVendor(BaseModel):
    vendor_id: str
    avg_price: float
    total_records: int
    total_value: float
    unique_products: int
    unique_ports: int

class PriceDistribution(BaseModel):
    min_price: float
    max_price: float
    avg_price: float
    median_price: float
    std_dev: float
    quartiles: List[float]  # Q1, Q2 (median), Q3
    price_ranges: Dict[str, int]  # e.g., "0-10": 1000, "10-50": 2000

class DashboardStats(BaseModel):
    total_records: int
    total_value: float
    avg_price: float
    unique_products: int
    unique_ports: int
    unique_vendors: int
    unique_currencies: int
    date_range: Dict[str, str]  # earliest, latest
    currency_stats: List[CurrencyStats]
    monthly_trends: List[MonthlyTrend]
    top_products: List[TopProduct]
    top_ports: List[TopPort]
    top_vendors: List[TopVendor]
    price_distribution: PriceDistribution

class DataResponse(BaseModel):
    data: List[ShipmentRecord]
    pagination: Dict[str, Any]
    success: bool = True
    message: str = ""

class DashboardStatsResponse(BaseModel):
    stats: DashboardStats
    success: bool = True
    message: str = ""

class UniqueValuesResponse(BaseModel):
    values: Dict[str, List]
    success: bool = True
    message: str = ""

class ExportResponse(BaseModel):
    success: bool = True
    message: str = ""
    download_url: Optional[str] = None

class APIResponse(BaseModel):
    success: bool
    message: str
    data: Optional[Any] = None
    error: Optional[str] = None

class HealthCheck(BaseModel):
    status: str
    timestamp: datetime
    version: str
    data_loaded: bool
    total_records: int
