import Papa from 'papaparse'
import { ShipmentData, DashboardStats, PriceAnalytics, FilterState } from '@/types/dashboard'

export class DataService {
  private static instance: DataService
  private data: ShipmentData[] = []
  private isLoaded = false

  static getInstance(): DataService {
    if (!DataService.instance) {
      DataService.instance = new DataService()
    }
    return DataService.instance
  }

  async loadData(): Promise<ShipmentData[]> {
    if (this.isLoaded) {
      return this.data
    }

    try {
      const response = await fetch('/merged_filtered.csv')
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }
      const csvText = await response.text()

      return new Promise((resolve, reject) => {
        Papa.parse(csvText, {
          header: true,
          complete: (results) => {
            try {
              this.data = results.data
                .filter((row: any) => row.product_id && row.price && row.port)
                .map((row: any) => {
                  const date = new Date(row.created_at)
                  return {
                    ...row,
                    price: parseFloat(row.price) || 0,
                    year: date.getFullYear(),
                    month: date.getMonth() + 1,
                  } as ShipmentData
                })
                .filter(row => !isNaN(row.price) && row.price > 0)

              this.isLoaded = true
              console.log(`Loaded ${this.data.length} records`)
              resolve(this.data)
            } catch (error) {
              reject(error)
            }
          },
          error: (error: any) => {
            console.error('CSV parsing error:', error)
            reject(error)
          }
        })
      })
    } catch (error) {
      console.error('Data loading error:', error)
      throw error
    }
  }

  getData(): ShipmentData[] {
    return this.data
  }

  getFilteredData(filters: FilterState): ShipmentData[] {
    return this.data.filter(row => {
      // Product filter
      if (filters.products.length > 0 && !filters.products.includes(row.product_id)) {
        return false
      }

      // Port filter
      if (filters.ports.length > 0 && !filters.ports.includes(row.port)) {
        return false
      }

      // Vendor filter
      if (filters.vendors.length > 0 && !filters.vendors.includes(row.vendor_id)) {
        return false
      }

      // Currency filter
      if (filters.currencies.length > 0 && !filters.currencies.includes(row.currency)) {
        return false
      }

      // Year filter
      if (filters.year && row.year !== parseInt(filters.year)) {
        return false
      }

      // Month filter
      if (filters.month && row.month !== parseInt(filters.month)) {
        return false
      }

      // Date range filter
      if (filters.dateRange.start || filters.dateRange.end) {
        const rowDate = new Date(row.created_at)
        if (filters.dateRange.start && rowDate < new Date(filters.dateRange.start)) {
          return false
        }
        if (filters.dateRange.end && rowDate > new Date(filters.dateRange.end)) {
          return false
        }
      }

      return true
    })
  }

  calculateStats(data: ShipmentData[]): DashboardStats {
    if (data.length === 0) {
      return {
        totalRecords: 0,
        totalValue: 0,
        averagePrice: 0,
        uniqueProducts: 0,
        uniquePorts: 0,
        uniqueVendors: 0,
        currencyDistribution: {},
        monthlyTrends: []
      }
    }

    const totalValue = data.reduce((sum, row) => sum + row.price, 0)
    const averagePrice = totalValue / data.length

    const uniqueProducts = new Set(data.map(row => row.product_id)).size
    const uniquePorts = new Set(data.map(row => row.port)).size
    const uniqueVendors = new Set(data.map(row => row.vendor_id)).size

    // Currency distribution
    const currencyDistribution: Record<string, number> = {}
    data.forEach(row => {
      currencyDistribution[row.currency] = (currencyDistribution[row.currency] || 0) + 1
    })

    // Monthly trends
    const monthlyData: Record<string, { prices: number[], count: number }> = {}
    data.forEach(row => {
      const key = `${row.year}-${row.month?.toString().padStart(2, '0')}`
      if (!monthlyData[key]) {
        monthlyData[key] = { prices: [], count: 0 }
      }
      monthlyData[key].prices.push(row.price)
      monthlyData[key].count++
    })

    const monthlyTrends = Object.entries(monthlyData)
      .map(([key, data]) => {
        const [year, month] = key.split('-')
        const totalValue = data.prices.reduce((sum, price) => sum + price, 0)
        return {
          month: key,
          year: parseInt(year),
          avgPrice: totalValue / data.count,
          totalRecords: data.count,
          totalValue
        }
      })
      .sort((a, b) => a.month.localeCompare(b.month))

    return {
      totalRecords: data.length,
      totalValue,
      averagePrice,
      uniqueProducts,
      uniquePorts,
      uniqueVendors,
      currencyDistribution,
      monthlyTrends
    }
  }

  calculatePriceAnalytics(data: ShipmentData[]): PriceAnalytics {
    if (data.length === 0) {
      return {
        priceRange: { min: 0, max: 0, median: 0, quartiles: [0, 0, 0] },
        topProducts: [],
        topPorts: [],
        topVendors: []
      }
    }

    const prices = data.map(row => row.price).sort((a, b) => a - b)
    const min = prices[0]
    const max = prices[prices.length - 1]
    const median = prices[Math.floor(prices.length / 2)]
    
    const q1Index = Math.floor(prices.length * 0.25)
    const q3Index = Math.floor(prices.length * 0.75)
    const quartiles = [prices[q1Index], median, prices[q3Index]]

    // Top products by average price
    const productStats: Record<string, { total: number, count: number }> = {}
    data.forEach(row => {
      if (!productStats[row.product_id]) {
        productStats[row.product_id] = { total: 0, count: 0 }
      }
      productStats[row.product_id].total += row.price
      productStats[row.product_id].count++
    })

    const topProducts = Object.entries(productStats)
      .map(([product_id, stats]) => ({
        product_id,
        avgPrice: stats.total / stats.count,
        totalRecords: stats.count
      }))
      .sort((a, b) => b.avgPrice - a.avgPrice)
      .slice(0, 10)

    // Top ports by average price
    const portStats: Record<string, { total: number, count: number }> = {}
    data.forEach(row => {
      if (!portStats[row.port]) {
        portStats[row.port] = { total: 0, count: 0 }
      }
      portStats[row.port].total += row.price
      portStats[row.port].count++
    })

    const topPorts = Object.entries(portStats)
      .map(([port, stats]) => ({
        port,
        avgPrice: stats.total / stats.count,
        totalRecords: stats.count
      }))
      .sort((a, b) => b.avgPrice - a.avgPrice)
      .slice(0, 10)

    // Top vendors by average price
    const vendorStats: Record<string, { total: number, count: number }> = {}
    data.forEach(row => {
      if (!vendorStats[row.vendor_id]) {
        vendorStats[row.vendor_id] = { total: 0, count: 0 }
      }
      vendorStats[row.vendor_id].total += row.price
      vendorStats[row.vendor_id].count++
    })

    const topVendors = Object.entries(vendorStats)
      .map(([vendor_id, stats]) => ({
        vendor_id,
        avgPrice: stats.total / stats.count,
        totalRecords: stats.count
      }))
      .sort((a, b) => b.avgPrice - a.avgPrice)
      .slice(0, 10)

    return {
      priceRange: { min, max, median, quartiles },
      topProducts,
      topPorts,
      topVendors
    }
  }

  getUniqueValues(): {
    products: string[]
    ports: string[]
    vendors: string[]
    currencies: string[]
    years: number[]
    months: number[]
  } {
    const products = [...new Set(this.data.map(row => row.product_id))].sort()
    const ports = [...new Set(this.data.map(row => row.port))].sort()
    const vendors = [...new Set(this.data.map(row => row.vendor_id))].sort()
    const currencies = [...new Set(this.data.map(row => row.currency))].sort()
    const years = [...new Set(this.data.map(row => row.year).filter(Boolean))].sort() as number[]
    const months = [...new Set(this.data.map(row => row.month).filter(Boolean))].sort() as number[]

    return { products, ports, vendors, currencies, years, months }
  }

  exportData(data: ShipmentData[], format: 'csv' | 'json' = 'csv'): string {
    if (format === 'json') {
      return JSON.stringify(data, null, 2)
    }

    // CSV format
    const headers = ['created_at', 'product_id', 'port', 'vendor_id', 'currency', 'price']
    const csvContent = [
      headers.join(','),
      ...data.map(row => [
        row.created_at,
        row.product_id,
        `"${row.port}"`,
        row.vendor_id,
        row.currency,
        row.price
      ].join(','))
    ].join('\n')

    return csvContent
  }

  downloadData(data: ShipmentData[], filename: string, format: 'csv' | 'json' = 'csv'): void {
    const content = this.exportData(data, format)
    const blob = new Blob([content], { 
      type: format === 'json' ? 'application/json' : 'text/csv' 
    })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${filename}.${format}`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    window.URL.revokeObjectURL(url)
  }
}
