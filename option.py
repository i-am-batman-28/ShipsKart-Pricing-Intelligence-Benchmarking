import pandas as pd

# Load CSV
dfss = pd.read_csv("merged_filtered.csv")

# Ensure created_at is datetime
dfss['created_at'] = pd.to_datetime(dfss['created_at'])

# --------------------------
# 1. Filter by Product ID
# --------------------------
def filter_by_product(product_id, start_date=None, end_date=None, year=None):
    filtered = dfss[dfss['product_id'] == product_id]

    if year:
        filtered = filtered[filtered['created_at'].dt.year == year]
    if start_date and end_date:
        filtered = filtered[(filtered['created_at'] >= start_date) & (filtered['created_at'] <= end_date)]

    return filtered[['port', 'vendor_id', 'currency', 'price', 'created_at']].drop_duplicates()


# --------------------------
# 2. Filter by Product + Port
# --------------------------
def filter_by_port(product_id, port, start_date=None, end_date=None, year=None):
    filtered = dfss[(dfss['product_id'] == product_id) & (dfss['port'] == port)]

    if year:
        filtered = filtered[filtered['created_at'].dt.year == year]
    if start_date and end_date:
        filtered = filtered[(filtered['created_at'] >= start_date) & (filtered['created_at'] <= end_date)]

    return filtered[['vendor_id', 'currency', 'price', 'created_at']].drop_duplicates()


# --------------------------
# 3. Filter by Product + Port + Vendor
# --------------------------
def filter_by_vendor(product_id, port, vendor_id, start_date=None, end_date=None, year=None):
    filtered = dfss[(dfss['product_id'] == product_id) & 
                    (dfss['port'] == port) & 
                    (dfss['vendor_id'] == vendor_id)]

    if year:
        filtered = filtered[filtered['created_at'].dt.year == year]
    if start_date and end_date:
        filtered = filtered[(filtered['created_at'] >= start_date) & (filtered['created_at'] <= end_date)]

    return filtered[['currency', 'price', 'created_at']].drop_duplicates()


# --------------------------
# Example Usage
# --------------------------

# 1. For a product_id, show available ports, vendors, currency & price
print(filter_by_product(262236, year=2025))

# 2. For a product_id + port, show vendors, currency & price
print(filter_by_port(262236, "Durban", year=2025))

# 3. For product_id + port + vendor, show final currency & price
print(filter_by_vendor(262236, "Durban", 574, year=2025))
