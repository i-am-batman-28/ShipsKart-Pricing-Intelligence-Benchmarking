import pandas as pd
import numpy as np
import logging
from typing import List, Dict, Any, Optional, Tuple
from datetime import datetime, timedelta
import os
import asyncio
from concurrent.futures import ThreadPoolExecutor
import threading

from models import (
    FilterRequest, DataRequest, ShipmentRecord, DashboardStats,
    CurrencyStats, MonthlyTrend, TopProduct, TopPort, TopVendor,
    PriceDistribution, SortRequest, SortOrder, SortField
)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class DataService:
    _instance = None
    _lock = threading.Lock()
    
    def __new__(cls):
        if cls._instance is None:
            with cls._lock:
                if cls._instance is None:
                    cls._instance = super(DataService, cls).__new__(cls)
        return cls._instance
    
    def __init__(self):
        if not hasattr(self, 'initialized'):
            self.df: Optional[pd.DataFrame] = None
            self.data_loaded = False
            self.total_records = 0
            self.unique_values_cache = {}
            self.stats_cache = {}
            self.cache_timeout = 300  # 5 minutes
            self.last_cache_update = None
            self.executor = ThreadPoolExecutor(max_workers=4)
            self.initialized = True
    
    async def load_data(self, csv_path: Optional[str] = None) -> bool:
        """Load CSV data into memory with optimizations"""
        try:
            if csv_path is None:
                env_path = os.getenv("DATA_FILE_PATH")
                if env_path:
                    csv_path = os.path.abspath(env_path)
                else:
                    # Look for the new CSV file with port_id in parent directory first
                    csv_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'merged_filtered_with_port_id.csv')
                    # Also check current directory and data subdirectory
                    if not os.path.exists(csv_path):
                        csv_path = os.path.join(os.path.dirname(__file__), 'merged_filtered_with_port_id.csv')
                    if not os.path.exists(csv_path):
                        csv_path = os.path.join(os.path.dirname(__file__), 'data', 'merged_filtered_with_port_id.csv')
                    # Fallback to old file if new one doesn't exist
                    if not os.path.exists(csv_path):
                        csv_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'merged_filtered.csv')
            
            if not os.path.exists(csv_path):
                logger.error(f"CSV file not found at {csv_path}")
                return False
            
            logger.info(f"Loading data from {csv_path}")
            
            # Load data in chunks for memory efficiency
            chunk_list = []
            chunk_size = 100000
            
            for chunk in pd.read_csv(csv_path, chunksize=chunk_size):
                # Data cleaning and preprocessing
                required_columns = ['product_id', 'price', 'port', 'vendor_id']
                chunk = chunk.dropna(subset=required_columns)
                chunk['price'] = pd.to_numeric(chunk['price'], errors='coerce')
                chunk = chunk[chunk['price'] > 0]  # Remove invalid prices
                
                # Date processing
                chunk['created_at'] = pd.to_datetime(chunk['created_at'], errors='coerce')
                chunk = chunk.dropna(subset=['created_at'])
                chunk['year'] = chunk['created_at'].dt.year
                chunk['month'] = chunk['created_at'].dt.month
                chunk['day'] = chunk['created_at'].dt.day
                
                # Data type optimization
                chunk['product_id'] = pd.to_numeric(chunk['product_id'], errors='coerce').astype('Int64')
                chunk['vendor_id'] = pd.to_numeric(chunk['vendor_id'], errors='coerce').astype('Int64')
                chunk['port'] = chunk['port'].astype(str)
                chunk['currency'] = chunk['currency'].astype('category')
                
                # Handle port_id if it exists in the new CSV
                if 'port_id' in chunk.columns:
                    chunk['port_id'] = pd.to_numeric(chunk['port_id'], errors='coerce').astype('Int64')
                
                # Remove any rows with invalid numeric IDs
                chunk = chunk.dropna(subset=['product_id', 'vendor_id'])
                
                chunk_list.append(chunk)
                logger.info(f"Processed chunk with {len(chunk)} records")
            
            # Combine all chunks
            self.df = pd.concat(chunk_list, ignore_index=True)
            self.total_records = len(self.df)
            self.data_loaded = True
            
            # Sort by date for faster range queries
            self.df.sort_values('created_at', inplace=True)
            self.df.reset_index(drop=True, inplace=True)
            
            logger.info(f"Data loaded successfully: {self.total_records:,} records")
            
            # Pre-compute unique values
            await self._update_unique_values_cache()
            
            return True
            
        except Exception as e:
            logger.error(f"Error loading data: {str(e)}")
            return False
    
    async def _update_unique_values_cache(self):
        """Update cache of unique values for filters"""
        if self.df is None:
            return
        
        try:
            self.unique_values_cache = {
                'products': sorted(self.df['product_id'].unique().tolist()),
                'ports': sorted(self.df['port'].unique().tolist()),
                'vendors': sorted(self.df['vendor_id'].unique().tolist()),
                'currencies': sorted(self.df['currency'].unique().tolist()),
                'years': sorted(self.df['year'].unique().tolist()),
                'months': sorted(self.df['month'].unique().tolist())
            }
            
            logger.info("Unique values cache updated")
            
        except Exception as e:
            logger.error(f"Error updating unique values cache: {str(e)}")
    
    def _apply_filters(self, df: pd.DataFrame, filters: Optional[FilterRequest]) -> pd.DataFrame:
        """Apply filters to dataframe"""
        if filters is None:
            return df
        
        filtered_df = df.copy()
        
        # Product ID filter
        if filters.product_ids:
            # Convert string IDs to integers for comparison
            product_ids = [int(pid) for pid in filters.product_ids if pid.isdigit()]
            filtered_df = filtered_df[filtered_df['product_id'].isin(product_ids)]
        
        # Port filter
        if filters.ports:
            filtered_df = filtered_df[filtered_df['port'].isin(filters.ports)]
        
        # Vendor ID filter
        if filters.vendor_ids:
            # Convert string IDs to integers for comparison
            vendor_ids = [int(vid) for vid in filters.vendor_ids if vid.isdigit()]
            filtered_df = filtered_df[filtered_df['vendor_id'].isin(vendor_ids)]
        
        # Currency filter
        if filters.currencies:
            filtered_df = filtered_df[filtered_df['currency'].isin(filters.currencies)]
        
        # Year filter
        if filters.year:
            filtered_df = filtered_df[filtered_df['year'] == filters.year]
        
        # Month filter
        if filters.month:
            filtered_df = filtered_df[filtered_df['month'] == filters.month]
        
        # Date range filter
        if filters.date_range:
            if filters.date_range.start:
                start_date = pd.to_datetime(filters.date_range.start)
                filtered_df = filtered_df[filtered_df['created_at'] >= start_date]
            
            if filters.date_range.end:
                end_date = pd.to_datetime(filters.date_range.end)
                filtered_df = filtered_df[filtered_df['created_at'] <= end_date]
        
        # Search term filter (searches across multiple columns)
        if filters.search_term:
            search_term = filters.search_term.lower()
            mask = (
                filtered_df['product_id'].astype(str).str.lower().str.contains(search_term, na=False) |
                filtered_df['port'].str.lower().str.contains(search_term, na=False) |
                filtered_df['vendor_id'].astype(str).str.lower().str.contains(search_term, na=False) |
                filtered_df['currency'].str.lower().str.contains(search_term, na=False)
            )
            filtered_df = filtered_df[mask]
        
        return filtered_df
    
    def _apply_sorting(self, df: pd.DataFrame, sort: Optional[SortRequest]) -> pd.DataFrame:
        """Apply sorting to dataframe"""
        if sort is None:
            return df.sort_values('created_at', ascending=False)
        
        ascending = sort.order == SortOrder.asc
        return df.sort_values(sort.field.value, ascending=ascending)
    
    async def get_filtered_data(self, request: DataRequest) -> Tuple[List[ShipmentRecord], Dict[str, Any]]:
        """Get filtered and paginated data"""
        if self.df is None:
            raise ValueError("Data not loaded")
        
        # Apply filters
        filtered_df = self._apply_filters(self.df, request.filters)
        
        # Apply sorting
        filtered_df = self._apply_sorting(filtered_df, request.sort)
        
        total_records = len(filtered_df)
        
        # Apply pagination
        if request.pagination:
            page = request.pagination.page
            page_size = request.pagination.page_size
            start_idx = (page - 1) * page_size
            end_idx = start_idx + page_size
            paginated_df = filtered_df.iloc[start_idx:end_idx]
            
            pagination_info = {
                'page': page,
                'page_size': page_size,
                'total_pages': (total_records + page_size - 1) // page_size,
                'total_records': total_records,
                'has_next': end_idx < total_records,
                'has_previous': page > 1
            }
        else:
            paginated_df = filtered_df
            pagination_info = {
                'page': 1,
                'page_size': total_records,
                'total_pages': 1,
                'total_records': total_records,
                'has_next': False,
                'has_previous': False
            }
        
        # Convert to records
        records = []
        for _, row in paginated_df.iterrows():
            records.append(ShipmentRecord(
                created_at=row['created_at'].isoformat(),
                product_id=str(int(row['product_id'])),
                port=str(row['port']),
                vendor_id=str(int(row['vendor_id'])),
                currency=str(row['currency']),
                price=float(row['price']),
                year=int(row['year']) if pd.notna(row['year']) else None,
                month=int(row['month']) if pd.notna(row['month']) else None
            ))
        
        return records, pagination_info
    
    async def calculate_dashboard_stats(self, filters: Optional[FilterRequest] = None) -> DashboardStats:
        """Calculate comprehensive dashboard statistics"""
        if self.df is None:
            raise ValueError("Data not loaded")
        
        # Apply filters to get the subset of data
        filtered_df = self._apply_filters(self.df, filters)
        
        if len(filtered_df) == 0:
            # Return empty stats if no data
            return DashboardStats(
                total_records=0,
                total_value=0.0,
                avg_price=0.0,
                unique_products=0,
                unique_ports=0,
                unique_vendors=0,
                unique_currencies=0,
                date_range={"earliest": "", "latest": ""},
                currency_stats=[],
                monthly_trends=[],
                top_products=[],
                top_ports=[],
                top_vendors=[],
                price_distribution=PriceDistribution(
                    min_price=0.0, max_price=0.0, avg_price=0.0, median_price=0.0,
                    std_dev=0.0, quartiles=[0.0, 0.0, 0.0], price_ranges={}
                )
            )
        
        # Basic stats
        total_records = len(filtered_df)
        total_value = filtered_df['price'].sum()
        avg_price = filtered_df['price'].mean()
        unique_products = filtered_df['product_id'].nunique()
        unique_ports = filtered_df['port'].nunique()
        unique_vendors = filtered_df['vendor_id'].nunique()
        unique_currencies = filtered_df['currency'].nunique()
        
        # Date range
        date_range = {
            "earliest": filtered_df['created_at'].min().isoformat(),
            "latest": filtered_df['created_at'].max().isoformat()
        }
        
        # Currency statistics
        currency_stats = []
        currency_groups = filtered_df.groupby('currency').agg({
            'price': ['count', 'mean', 'sum']
        }).round(2)
        
        for currency in currency_groups.index:
            count = int(currency_groups.loc[currency, ('price', 'count')])
            avg_price_curr = float(currency_groups.loc[currency, ('price', 'mean')])
            total_value_curr = float(currency_groups.loc[currency, ('price', 'sum')])
            percentage = (count / total_records) * 100
            
            currency_stats.append(CurrencyStats(
                currency=currency,
                count=count,
                percentage=round(percentage, 2),
                avg_price=avg_price_curr,
                total_value=total_value_curr
            ))
        
        # Monthly trends
        monthly_trends = []
        monthly_groups = filtered_df.groupby(['year', 'month']).agg({
            'price': ['count', 'mean', 'sum']
        }).round(2)
        
        month_names = [
            'January', 'February', 'March', 'April', 'May', 'June',
            'July', 'August', 'September', 'October', 'November', 'December'
        ]
        
        prev_avg_price = None
        for (year, month) in monthly_groups.index:
            count = int(monthly_groups.loc[(year, month), ('price', 'count')])
            avg_price_month = float(monthly_groups.loc[(year, month), ('price', 'mean')])
            total_value_month = float(monthly_groups.loc[(year, month), ('price', 'sum')])
            
            price_change = None
            if prev_avg_price is not None:
                price_change = ((avg_price_month - prev_avg_price) / prev_avg_price) * 100
            
            monthly_trends.append(MonthlyTrend(
                year=year,
                month=month,
                month_name=month_names[month - 1],
                avg_price=avg_price_month,
                total_records=count,
                total_value=total_value_month,
                price_change=round(price_change, 2) if price_change is not None else None
            ))
            
            prev_avg_price = avg_price_month
        
        # Top products
        top_products = []
        product_groups = filtered_df.groupby('product_id').agg({
            'price': ['count', 'mean', 'sum', 'min', 'max', 'median']
        }).round(2)
        
        product_groups = product_groups.sort_values(('price', 'mean'), ascending=False).head(10)
        
        for product_id in product_groups.index:
            count = int(product_groups.loc[product_id, ('price', 'count')])
            avg_price_prod = float(product_groups.loc[product_id, ('price', 'mean')])
            total_value_prod = float(product_groups.loc[product_id, ('price', 'sum')])
            min_price = float(product_groups.loc[product_id, ('price', 'min')])
            max_price = float(product_groups.loc[product_id, ('price', 'max')])
            median_price = float(product_groups.loc[product_id, ('price', 'median')])
            
            top_products.append(TopProduct(
                product_id=str(product_id),
                avg_price=avg_price_prod,
                total_records=count,
                total_value=total_value_prod,
                price_range={"min": min_price, "max": max_price, "median": median_price}
            ))
        
        # Top ports
        top_ports = []
        port_groups = filtered_df.groupby('port').agg({
            'price': ['count', 'mean', 'sum'],
            'product_id': 'nunique',
            'vendor_id': 'nunique'
        }).round(2)
        
        port_groups = port_groups.sort_values(('price', 'mean'), ascending=False).head(10)
        
        for port in port_groups.index:
            count = int(port_groups.loc[port, ('price', 'count')])
            avg_price_port = float(port_groups.loc[port, ('price', 'mean')])
            total_value_port = float(port_groups.loc[port, ('price', 'sum')])
            unique_products_port = int(port_groups.loc[port, ('product_id', 'nunique')])
            unique_vendors_port = int(port_groups.loc[port, ('vendor_id', 'nunique')])
            
            top_ports.append(TopPort(
                port=str(port),
                avg_price=avg_price_port,
                total_records=count,
                total_value=total_value_port,
                unique_products=unique_products_port,
                unique_vendors=unique_vendors_port
            ))
        
        # Top vendors
        top_vendors = []
        vendor_groups = filtered_df.groupby('vendor_id').agg({
            'price': ['count', 'mean', 'sum'],
            'product_id': 'nunique',
            'port': 'nunique'
        }).round(2)
        
        vendor_groups = vendor_groups.sort_values(('price', 'mean'), ascending=False).head(10)
        
        for vendor_id in vendor_groups.index:
            count = int(vendor_groups.loc[vendor_id, ('price', 'count')])
            avg_price_vendor = float(vendor_groups.loc[vendor_id, ('price', 'mean')])
            total_value_vendor = float(vendor_groups.loc[vendor_id, ('price', 'sum')])
            unique_products_vendor = int(vendor_groups.loc[vendor_id, ('product_id', 'nunique')])
            unique_ports_vendor = int(vendor_groups.loc[vendor_id, ('port', 'nunique')])
            
            top_vendors.append(TopVendor(
                vendor_id=str(vendor_id),
                avg_price=avg_price_vendor,
                total_records=count,
                total_value=total_value_vendor,
                unique_products=unique_products_vendor,
                unique_ports=unique_ports_vendor
            ))
        
        # Price distribution
        prices = filtered_df['price']
        min_price = float(prices.min())
        max_price = float(prices.max())
        median_price = float(prices.median())
        std_dev = float(prices.std())
        quartiles = [float(prices.quantile(0.25)), median_price, float(prices.quantile(0.75))]
        
        # Price ranges
        price_ranges = {}
        ranges = [(0, 10), (10, 50), (50, 100), (100, 500), (500, 1000), (1000, float('inf'))]
        for start, end in ranges:
            if end == float('inf'):
                count = len(prices[prices >= start])
                range_key = f"{start}+"
            else:
                count = len(prices[(prices >= start) & (prices < end)])
                range_key = f"{start}-{end}"
            price_ranges[range_key] = count
        
        price_distribution = PriceDistribution(
            min_price=min_price,
            max_price=max_price,
            avg_price=float(avg_price),
            median_price=median_price,
            std_dev=std_dev,
            quartiles=quartiles,
            price_ranges=price_ranges
        )
        
        return DashboardStats(
            total_records=total_records,
            total_value=float(total_value),
            avg_price=float(avg_price),
            unique_products=unique_products,
            unique_ports=unique_ports,
            unique_vendors=unique_vendors,
            unique_currencies=unique_currencies,
            date_range=date_range,
            currency_stats=currency_stats,
            monthly_trends=monthly_trends,
            top_products=top_products,
            top_ports=top_ports,
            top_vendors=top_vendors,
            price_distribution=price_distribution
        )
    
    async def get_unique_values(self) -> Dict[str, List]:
        """Get unique values for filter dropdowns"""
        if not self.unique_values_cache:
            await self._update_unique_values_cache()
        
        return self.unique_values_cache
    
    async def get_cascading_filter_options(self, current_filters: Dict[str, Any]) -> Dict[str, Any]:
        """Get available filter options based on current selections (cascading)"""
        if self.df is None:
            raise ValueError("Data not loaded")
        
        # Debug logging
        logger.info(f"Cascading filter called with: {current_filters}")
        logger.info(f"DataFrame shape: {self.df.shape}")
        logger.info(f"DataFrame columns: {list(self.df.columns)}")
        
        # Start with all data
        filtered_df = self.df.copy()
        
        # Apply current filters sequentially with proper type conversion
        if current_filters.get('product_id') is not None:
            product_id = current_filters['product_id']
            if isinstance(product_id, str):
                product_id = int(product_id)
            
            logger.info(f"Filtering for product_id: {product_id} (type: {type(product_id)})")
            logger.info(f"DataFrame product_id dtype: {filtered_df['product_id'].dtype}")
            logger.info(f"Sample product_ids: {filtered_df['product_id'].head(10).tolist()}")
            
            before_count = len(filtered_df)
            filtered_df = filtered_df[filtered_df['product_id'] == product_id]
            after_count = len(filtered_df)
            
            logger.info(f"Records before: {before_count}, after: {after_count}")
            
            if after_count == 0:
                # Check if product exists
                exists = (self.df['product_id'] == product_id).any()
                logger.info(f"Product {product_id} exists in data: {exists}")
        
        if current_filters.get('vendor_id') is not None:
            vendor_id = current_filters['vendor_id']
            if isinstance(vendor_id, str):
                vendor_id = int(vendor_id)
            filtered_df = filtered_df[filtered_df['vendor_id'] == vendor_id]
        
        if current_filters.get('port') is not None:
            port = current_filters['port']
            filtered_df = filtered_df[filtered_df['port'] == port]
        
        if current_filters.get('year') is not None:
            year = current_filters['year']
            if isinstance(year, str):
                year = int(year)
            filtered_df = filtered_df[filtered_df['year'] == year]
        
        if current_filters.get('month') is not None:
            month = current_filters['month']
            if isinstance(month, str):
                month = int(month)
            filtered_df = filtered_df[filtered_df['month'] == month]
        
        # Get available options for next level
        result = {
            'vendors': sorted([int(x) for x in filtered_df['vendor_id'].unique() if pd.notna(x)]),
            'ports': self._get_port_options(filtered_df),
            'years': sorted([int(x) for x in filtered_df['year'].unique() if pd.notna(x)]),
            'months': sorted([int(x) for x in filtered_df['month'].unique() if pd.notna(x)]),
            'data_count': len(filtered_df),
            'price_range': {
                'min': float(filtered_df['price'].min()) if len(filtered_df) > 0 else 0,
                'max': float(filtered_df['price'].max()) if len(filtered_df) > 0 else 0,
                'avg': float(filtered_df['price'].mean()) if len(filtered_df) > 0 else 0
            }
        }
        
        logger.info(f"Cascading result: {result['data_count']} records")
        return result
    
    def _get_port_options(self, filtered_df: pd.DataFrame) -> List[str]:
        """Get port options with format 'Port Name (Port_ID)' if port_id available"""
        if 'port_id' in filtered_df.columns:
            # Create port options with ID in parentheses
            port_groups = filtered_df.groupby(['port', 'port_id']).size().reset_index(name='count')
            port_options = []
            for _, row in port_groups.iterrows():
                port_name = str(row['port'])
                port_id = row['port_id']
                if pd.notna(port_id):
                    port_option = f"{port_name} ({int(port_id)})"
                else:
                    port_option = port_name
                port_options.append(port_option)
            return sorted(port_options)
        else:
            # Fallback to just port names if no port_id column
            return sorted([str(x) for x in filtered_df['port'].unique() if pd.notna(x)])
    
    async def get_available_products(self) -> List[int]:
        """Get all available product IDs"""
        if self.df is None:
            raise ValueError("Data not loaded")
        
        # Get unique product IDs, sorted
        products = sorted([int(x) for x in self.df['product_id'].unique() if pd.notna(x)])
        return products
    
    async def export_data(self, filters: Optional[FilterRequest] = None, format_type: str = 'csv') -> bytes:
        """Export filtered data in specified format"""
        if self.df is None:
            raise ValueError("Data not loaded")
        
        filtered_df = self._apply_filters(self.df, filters)
        
        if format_type == 'csv':
            return filtered_df.to_csv(index=False).encode('utf-8')
        elif format_type == 'json':
            return filtered_df.to_json(orient='records', date_format='iso').encode('utf-8')
        elif format_type == 'excel':
            from io import BytesIO
            buffer = BytesIO()
            with pd.ExcelWriter(buffer, engine='xlsxwriter') as writer:
                filtered_df.to_excel(writer, sheet_name='ShipsKart Data', index=False)
            return buffer.getvalue()
        else:
            raise ValueError(f"Unsupported format: {format_type}")

# Global instance
data_service = DataService()
