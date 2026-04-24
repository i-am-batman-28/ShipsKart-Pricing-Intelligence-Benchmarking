export interface ShipmentData {
  created_at: string
  product_id: string
  port: string
  vendor_id: string
  currency: string
  price: number
  year?: number
  month?: number
}

export interface FilterState {
  products: string[]
  ports: string[]
  vendors: string[]
  currencies: string[]
  year: string
  month: string
  dateRange: {
    start: string
    end: string
  }
}

export interface DashboardStats {
  totalRecords: number
  totalValue: number
  averagePrice: number
  uniqueProducts: number
  uniquePorts: number
  uniqueVendors: number
  currencyDistribution: Record<string, number>
  monthlyTrends: Array<{
    month: string
    year: number
    avgPrice: number
    totalRecords: number
    totalValue: number
  }>
}

export interface ChartDataPoint {
  name: string
  value: number
  [key: string]: any
}

export interface PriceAnalytics {
  priceRange: {
    min: number
    max: number
    median: number
    quartiles: number[]
  }
  topProducts: Array<{
    product_id: string
    avgPrice: number
    totalRecords: number
  }>
  topPorts: Array<{
    port: string
    avgPrice: number
    totalRecords: number
  }>
  topVendors: Array<{
    vendor_id: string
    avgPrice: number
    totalRecords: number
  }>
}

export type SortDirection = 'asc' | 'desc'
export type SortField = keyof ShipmentData

export interface TableSort {
  field: SortField
  direction: SortDirection
}

export interface ExportOptions {
  format: 'csv' | 'json' | 'excel'
  includeFilters: boolean
  fields: (keyof ShipmentData)[]
}
