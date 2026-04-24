'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, PieChart, Pie, Cell, AreaChart, Area, ComposedChart
} from 'recharts'
import { 
  Filter, Download, RefreshCw, TrendingUp, TrendingDown, Package, MapPin, 
  Users, DollarSign, Search, ChevronDown, Loader2, Plus, X,
  Calendar, BarChart3, Activity, Globe, Eye, Settings, FileText,
  ArrowUpRight, ArrowDownRight, Minus, AlertCircle, CheckCircle,
  MoreVertical, ExternalLink, Info, Zap, Star, Target
} from 'lucide-react'
import ProfessionalCascadingSelector from './ProfessionalCascadingSelector'
import LoadingScreen from './LoadingScreen'

// API Client
class ApiClient {
  private baseUrl = process.env.NEXT_PUBLIC_API_URL || ''

  async fetchFilteredData(filters: any) {
    const response = await fetch(`${this.baseUrl}/api/data`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        filters,
        pagination: { page: 1, page_size: 1000 },
        sort: { field: 'created_at', order: 'desc' }
      })
    })
    if (!response.ok) throw new Error('Failed to fetch data')
    return response.json()
  }

  async fetchUniqueValues() {
    const response = await fetch(`${this.baseUrl}/api/filters/values`)
    if (!response.ok) throw new Error('Failed to fetch unique values')
    return response.json()
  }

  async fetchAnalytics() {
    const response = await fetch(`${this.baseUrl}/api/analytics/summary`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({})
    })
    if (!response.ok) throw new Error('Failed to fetch analytics')
    return response.json()
  }

  async exportAnalysisProducts(analysisProducts: any[], format: 'csv' | 'json' | 'excel' = 'csv') {
    try {
      const response = await fetch(`${this.baseUrl}/api/export/analysis`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          data: analysisProducts,
          format: format,
          filename: `analysis-products-${new Date().toISOString().split('T')[0]}`
        })
      })

      if (!response.ok) throw new Error('Failed to export data')

      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `analysis-products-${new Date().toISOString().split('T')[0]}.${format}`
      link.click()
      window.URL.revokeObjectURL(url)

      return { success: true }
    } catch (error) {
      console.error('Export failed:', error)
      return { success: false, error: error instanceof Error ? error.message : 'Export failed' }
    }
  }
}

const apiClient = new ApiClient()

// Enhanced Stat Card Component
const ProfessionalStatCard = ({ 
  title, 
  value, 
  icon: Icon, 
  color, 
  description, 
  trend, 
  trendValue,
  className = ""
}: any) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    whileHover={{ y: -2, boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1)" }}
    className={`bg-white/95 backdrop-blur-xl rounded-2xl p-6 border border-slate-200/50 shadow-xl hover:shadow-2xl transition-all duration-300 ${className}`}
  >
    <div className="flex items-center justify-between mb-4">
      <div className={`p-3 rounded-xl bg-gradient-to-br ${color}`}>
        <Icon className="w-6 h-6 text-white" />
      </div>
      {trend && (
        <div className={`flex items-center px-2 py-1 rounded-full text-xs font-medium ${
          trend === 'up' ? 'bg-green-100 text-green-800' : 
          trend === 'down' ? 'bg-red-100 text-red-800' : 
          'bg-gray-100 text-gray-800'
        }`}>
          {trend === 'up' ? <TrendingUp className="w-3 h-3 mr-1" /> : 
           trend === 'down' ? <TrendingDown className="w-3 h-3 mr-1" /> : 
           <Minus className="w-3 h-3 mr-1" />}
          {trendValue}
        </div>
      )}
    </div>
    <div className="space-y-1">
      <h3 className="text-sm font-medium text-slate-600">{title}</h3>
      <p className="text-3xl font-bold text-slate-900">{value}</p>
      <p className="text-xs text-slate-500">{description}</p>
    </div>
  </motion.div>
)

// Professional Chart Container
const ChartContainer = ({ title, children, className = "", toolbar }: any) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    className={`bg-white/95 backdrop-blur-xl rounded-2xl border border-slate-200/50 shadow-xl ${className}`}
  >
    <div className="p-6 border-b border-slate-200/50">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
        </div>
        {toolbar && (
          <div className="flex items-center space-x-2">
            {toolbar}
          </div>
        )}
      </div>
    </div>
    <div className="p-6">
      {children}
    </div>
  </motion.div>
)

// Professional Header
const DashboardHeader = ({ onRefresh, isLoading, onExport }: any) => (
  <div className="bg-white/95 backdrop-blur-xl border-b border-slate-200/50 shadow-sm">
    <div className="px-8 py-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-xl">
              <Package className="w-8 h-8 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-slate-900 to-slate-600 bg-clip-text text-transparent">
                ShipsKart Analytics
              </h1>
              <p className="text-slate-500 font-medium">Professional shipping price intelligence platform</p>
            </div>
          </div>
        </div>
        <div className="flex items-center space-x-3">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={onRefresh}
            disabled={isLoading}
            className="flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium transition-colors duration-200 disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={onExport}
            className="flex items-center px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-xl font-medium transition-colors duration-200"
          >
            <Download className="w-4 h-4 mr-2" />
            Export CSV
          </motion.button>
        </div>
      </div>
    </div>
  </div>
)

// Main Dashboard Component
const ProfessionalDashboard = () => {
  const [data, setData] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedProducts, setSelectedProducts] = useState<any[]>([])
  const [analysisProducts, setAnalysisProducts] = useState<any[]>([])
  const [analytics, setAnalytics] = useState<any>(null)
  const [filters, setFilters] = useState<any>({})
  const [initialLoading, setInitialLoading] = useState(true)

  // Analysis product management
  const handleAddToAnalysis = async (filter: any) => {
    try {
      // Fetch the specific price data for this filter combination
      // Clean port name by removing any parenthetical numbers like "(2)"
      const cleanPort = filter.port.replace(/\s*\(\d+\)\s*$/, '').trim()
      
      const requestData = {
        product_ids: [String(filter.product_id)],
        vendor_ids: [String(filter.vendor_id)],
        ports: [cleanPort],
        year: parseInt(filter.year),      // Convert to number
        month: parseInt(filter.month)     // Convert to number
      }
      
      const response = await apiClient.fetchFilteredData(requestData)
      
      if (response.data && response.data.length > 0) {
        // Create analysis products for ALL matching records, not just the first one
        const newAnalysisProducts = response.data.map((productData: any, index: number) => ({
          id: `${filter.product_id}_${filter.vendor_id}_${filter.port}_${filter.year}_${filter.month}_${index}`,
          product_id: filter.product_id,
          vendor_id: filter.vendor_id,
          port: filter.port,
          year: filter.year,
          month: filter.month,
          price: productData.price,
          currency: productData.currency,
          created_at: productData.created_at
        }))
        
        // Filter out any products that already exist (check by unique combination + index)
        const existingIds = new Set(analysisProducts.map(p => p.id))
        const productsToAdd = newAnalysisProducts.filter((product: any) => !existingIds.has(product.id))
        
        if (productsToAdd.length > 0) {
          setAnalysisProducts(prev => [...prev, ...productsToAdd])
        }
      }
    } catch (error) {
      console.error('Error adding to analysis:', error)
    }
  }

  const handleRemoveFromAnalysis = (productId: string) => {
    setAnalysisProducts(prev => prev.filter(p => p.id !== productId))
  }

  // Product Analytics Card
  const ProductAnalyticsCard = ({ selectedProducts, onAddProduct, onRemoveProduct, onClearProducts }: any) => (
    <ChartContainer 
      title="Smart Product Selection" 
      className="col-span-full"
      toolbar={
        <div className="flex items-center space-x-2">
          <span className="text-sm text-slate-500">Tracking {selectedProducts.length} product(s)</span>
        </div>
      }
    >
      <ProfessionalCascadingSelector 
        onFilterChange={(filters) => {
          console.log('Filters changed:', filters);
          // Handle filter changes here - you can update selectedProducts or trigger data fetching
        }}
        onAddToAnalysis={handleAddToAnalysis}
      />
    </ChartContainer>
  )

  // Simulate initial loading
  useEffect(() => {
    const timer = setTimeout(() => {
      setInitialLoading(false)
    }, 2000)
    return () => clearTimeout(timer)
  }, [])

  // Product management
  const handleAddProduct = (product: any) => {
    setSelectedProducts(prev => [...prev, product])
    // Update filters based on selected products
    updateFiltersFromProducts([...selectedProducts, product])
  }

  const handleRemoveProduct = (productId: string) => {
    const updatedProducts = selectedProducts.filter(p => p.id !== productId)
    setSelectedProducts(updatedProducts)
    updateFiltersFromProducts(updatedProducts)
  }

  const handleClearProducts = () => {
    setSelectedProducts([])
    setFilters({})
  }

  const updateFiltersFromProducts = (products: any[]) => {
    if (products.length === 0) {
      setFilters({})
      return
    }

    // Combine filters from all selected products
    const combinedFilters: any = {}
    
    // For now, we'll use the first product's filters
    // In a real app, you might want to combine them differently
    if (products.length > 0) {
      const firstProduct = products[0]
      if (firstProduct.product_id) combinedFilters.product_id = firstProduct.product_id
      if (firstProduct.vendor_id) combinedFilters.vendor_id = firstProduct.vendor_id
      if (firstProduct.port) combinedFilters.port = firstProduct.port
      if (firstProduct.year) combinedFilters.year = firstProduct.year
      if (firstProduct.month) combinedFilters.month = firstProduct.month
    }

    setFilters(combinedFilters)
  }

  const exportToCSV = () => {
    // Export analysis products if available, otherwise export main data
    const exportData = analysisProducts.length > 0 ? analysisProducts : data
    
    if (exportData.length === 0) {
      alert('No data available to export. Please add products to analysis or load data.')
      return
    }

    const csvHeaders = ['Product ID', 'Vendor ID', 'Port', 'Year', 'Month', 'Price', 'Currency', 'Date Added']
    const csvRows = exportData.map(item => [
      item.product_id,
      item.vendor_id,
      item.port,
      item.year,
      item.month,
      item.price,
      item.currency,
      item.created_at ? new Date(item.created_at).toLocaleDateString() : 'N/A'
    ])

    const csvContent = [csvHeaders, ...csvRows]
      .map(row => row.map(field => `"${field}"`).join(','))
      .join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    
    const dataType = analysisProducts.length > 0 ? 'analysis' : 'dashboard'
    link.download = `shipskart-${dataType}-export-${new Date().toISOString().split('T')[0]}.csv`
    link.click()
    
    console.log(`Exported ${exportData.length} records from ${dataType}`)
  }

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)

      const [filteredData, analyticsData] = await Promise.all([
        apiClient.fetchFilteredData(filters),
        apiClient.fetchAnalytics().catch(() => null),
      ])

      setData(filteredData.data || [])
      if (analyticsData) {
        setAnalytics(analyticsData)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }, [filters])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const formatCurrency = (value: number) => 
    new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value)

  const formatNumber = (value: number) => 
    new Intl.NumberFormat('en-US').format(value)

  const stats = {
    totalRecords: analytics?.total_records ?? data.length,
    avgPrice: analytics?.avg_price ?? (data.length > 0 ? data.reduce((sum: number, item: any) => sum + item.price, 0) / data.length : 0),
    uniqueProducts: analytics?.unique_products ?? new Set(data.map((item: any) => item.product_id)).size,
    activePorts: analytics?.unique_ports ?? new Set(data.map((item: any) => item.port)).size,
  }

  if (initialLoading) {
    return <LoadingScreen />
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      <DashboardHeader onRefresh={fetchData} isLoading={loading} onExport={exportToCSV} />
      
      <div className="p-8 space-y-8">
        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <ProfessionalStatCard
            title="Total Records"
            value={formatNumber(stats.totalRecords)}
            icon={Activity}
            color="from-blue-600 to-blue-700"
            description="Price records found"
          />
          <ProfessionalStatCard
            title="Average Price"
            value={formatCurrency(stats.avgPrice)}
            icon={DollarSign}
            color="from-green-600 to-green-700"
            description="Across all filters"
          />
          <ProfessionalStatCard
            title="Unique Products"
            value={formatNumber(stats.uniqueProducts)}
            icon={Package}
            color="from-orange-600 to-orange-700"
            description="Product varieties"
          />
          <ProfessionalStatCard
            title="Active Ports"
            value={formatNumber(stats.activePorts)}
            icon={MapPin}
            color="from-purple-600 to-purple-700"
            description="Shipping locations"
          />
        </div>

        {/* Product Selection */}
        <ProductAnalyticsCard 
          selectedProducts={selectedProducts}
          onAddProduct={handleAddProduct}
          onRemoveProduct={handleRemoveProduct}
          onClearProducts={handleClearProducts}
        />

        {/* Analysis Charts Row 1 */}
        {analysisProducts.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ChartContainer 
              title={`Price Comparison (${analysisProducts.length} Products)`}
              toolbar={
                <div className="flex items-center space-x-2">
                  <span className="text-sm text-slate-500">Analysis Products</span>
                  <button className="p-1 hover:bg-slate-100 rounded-lg transition-colors">
                    <MoreVertical className="w-4 h-4 text-slate-600" />
                  </button>
                </div>
              }
            >
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={analysisProducts.map(product => ({
                  name: `${product.product_id.slice(0, 8)}...`,
                  price: parseFloat(product.price),
                  fullName: `${product.product_id} - ${product.port} (${product.month}/${product.year})`,
                  port: product.port,
                  vendor: product.vendor_id
                }))}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis 
                    dataKey="name" 
                    stroke="#64748b"
                    fontSize={11}
                    tickLine={false}
                    angle={-45}
                    textAnchor="end"
                    height={80}
                  />
                  <YAxis 
                    stroke="#10b981"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(value) => `$${value.toLocaleString()}`}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'white', 
                      border: '1px solid #e2e8f0',
                      borderRadius: '12px',
                      boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)'
                    }}
                    formatter={(value, name) => [`$${parseFloat(value as string).toLocaleString()}`, 'Price']}
                    labelFormatter={(label, payload) => {
                      if (payload && payload[0]) {
                        return payload[0].payload.fullName
                      }
                      return label
                    }}
                  />
                  <Bar 
                    dataKey="price" 
                    fill="#10b981"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </ChartContainer>

            <ChartContainer 
              title="Port Distribution in Analysis"
              toolbar={
                <span className="text-sm text-slate-500">
                  {new Set(analysisProducts.map(p => p.port)).size} Unique Ports
                </span>
              }
            >
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={(() => {
                      const portCounts = analysisProducts.reduce((acc, product) => {
                        acc[product.port] = (acc[product.port] || 0) + 1
                        return acc
                      }, {} as Record<string, number>)
                      
                      const colors = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#84cc16']
                      
                      return Object.entries(portCounts).map(([port, count], index) => ({
                        name: port,
                        value: count,
                        color: colors[index % colors.length]
                      }))
                    })()}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                    label={({ name, percent }) => `${name} ${((percent || 0) * 100).toFixed(0)}%`}
                  >
                    {(() => {
                      const portCounts = analysisProducts.reduce((acc, product) => {
                        acc[product.port] = (acc[product.port] || 0) + 1
                        return acc
                      }, {} as Record<string, number>)
                      
                      const colors = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#84cc16']
                      
                      return Object.entries(portCounts).map(([port, count], index) => (
                        <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
                      ))
                    })()}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'white', 
                      border: '1px solid #e2e8f0',
                      borderRadius: '12px',
                      boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)'
                    }}
                    formatter={(value) => [`${value} products`, 'Count']}
                  />
                </PieChart>
              </ResponsiveContainer>
            </ChartContainer>
          </div>
        )}

        {/* Analysis Charts Row 2 */}
        {analysisProducts.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ChartContainer 
              title="Vendor Price Analysis"
              toolbar={
                <span className="text-sm text-slate-500">
                  {new Set(analysisProducts.map(p => p.vendor_id)).size} Vendors
                </span>
              }
            >
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={(() => {
                  const vendorPrices = analysisProducts.reduce((acc, product) => {
                    if (!acc[product.vendor_id]) {
                      acc[product.vendor_id] = {
                        vendor: product.vendor_id.slice(0, 10) + '...',
                        fullVendor: product.vendor_id,
                        prices: [],
                        avgPrice: 0,
                        minPrice: Infinity,
                        maxPrice: -Infinity
                      }
                    }
                    const price = parseFloat(product.price)
                    acc[product.vendor_id].prices.push(price)
                    acc[product.vendor_id].avgPrice = acc[product.vendor_id].prices.reduce((sum: number, p: number) => sum + p, 0) / acc[product.vendor_id].prices.length
                    acc[product.vendor_id].minPrice = Math.min(acc[product.vendor_id].minPrice, price)
                    acc[product.vendor_id].maxPrice = Math.max(acc[product.vendor_id].maxPrice, price)
                    return acc
                  }, {} as Record<string, any>)
                  
                  return Object.values(vendorPrices)
                })()}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis 
                    dataKey="vendor" 
                    stroke="#64748b"
                    fontSize={11}
                    tickLine={false}
                    angle={-45}
                    textAnchor="end"
                    height={80}
                  />
                  <YAxis 
                    stroke="#3b82f6"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(value) => `$${value.toLocaleString()}`}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'white', 
                      border: '1px solid #e2e8f0',
                      borderRadius: '12px',
                      boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)'
                    }}
                    formatter={(value, name) => {
                      if (name === 'avgPrice') return [`$${parseFloat(value as string).toLocaleString()}`, 'Avg Price']
                      if (name === 'minPrice') return [`$${parseFloat(value as string).toLocaleString()}`, 'Min Price']
                      if (name === 'maxPrice') return [`$${parseFloat(value as string).toLocaleString()}`, 'Max Price']
                      return [value, name]
                    }}
                    labelFormatter={(label, payload) => {
                      if (payload && payload[0]) {
                        return payload[0].payload.fullVendor
                      }
                      return label
                    }}
                  />
                  <Bar dataKey="avgPrice" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Average Price" />
                  <Bar dataKey="minPrice" fill="#10b981" radius={[4, 4, 0, 0]} name="Min Price" />
                  <Bar dataKey="maxPrice" fill="#ef4444" radius={[4, 4, 0, 0]} name="Max Price" />
                </BarChart>
              </ResponsiveContainer>
            </ChartContainer>

            <ChartContainer 
              title="Time Period Analysis"
              toolbar={
                <span className="text-sm text-slate-500">Monthly Distribution</span>
              }
            >
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={(() => {
                  const timePeriods = analysisProducts.reduce((acc, product) => {
                    const period = `${product.month}/${product.year}`
                    if (!acc[period]) {
                      acc[period] = {
                        period,
                        prices: [],
                        avgPrice: 0,
                        count: 0
                      }
                    }
                    acc[period].prices.push(parseFloat(product.price))
                    acc[period].count++
                    acc[period].avgPrice = acc[period].prices.reduce((sum: number, p: number) => sum + p, 0) / acc[period].prices.length
                    return acc
                  }, {} as Record<string, any>)
                  
                  return Object.values(timePeriods).sort((a: any, b: any) => {
                    const [aMonth, aYear] = a.period.split('/').map(Number)
                    const [bMonth, bYear] = b.period.split('/').map(Number)
                    return aYear !== bYear ? aYear - bYear : aMonth - bMonth
                  })
                })()}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis 
                    dataKey="period" 
                    stroke="#64748b"
                    fontSize={12}
                    tickLine={false}
                  />
                  <YAxis 
                    stroke="#8b5cf6"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(value) => `$${value.toLocaleString()}`}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'white', 
                      border: '1px solid #e2e8f0',
                      borderRadius: '12px',
                      boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)'
                    }}
                    formatter={(value, name) => {
                      if (name === 'avgPrice') return [`$${parseFloat(value as string).toLocaleString()}`, 'Avg Price']
                      if (name === 'count') return [value, 'Products']
                      return [value, name]
                    }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="avgPrice" 
                    stroke="#8b5cf6"
                    strokeWidth={3}
                    dot={{ fill: '#8b5cf6', strokeWidth: 2, r: 4 }}
                    activeDot={{ r: 6, stroke: '#8b5cf6', strokeWidth: 2 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </ChartContainer>
          </div>
        )}

        {/* Empty State Message */}
        {analysisProducts.length === 0 && (
          <div className="col-span-full">
            <ChartContainer title="Analysis Dashboard">
              <div className="flex flex-col items-center justify-center h-64 text-center">
                <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
                  <BarChart3 className="w-8 h-8 text-slate-400" />
                </div>
                <h3 className="text-lg font-medium text-slate-700 mb-2">No Analysis Data Yet</h3>
                <p className="text-slate-500 mb-4 max-w-md">
                  Start adding products to your analysis using the filters above. 
                  Choose your desired product combinations and click "Add to Analysis" to see detailed price comparisons and insights.
                </p>
                <div className="flex items-center space-x-2 text-sm text-slate-400">
                  <TrendingUp className="w-4 h-4" />
                  <span>Charts will appear here once you add products</span>
                </div>
              </div>
            </ChartContainer>
          </div>
        )}

        {/* Analysis Products Table */}
        <ChartContainer 
          title={`Analysis Products (${analysisProducts.length} selected)`}
          className="col-span-full"
          toolbar={
            <div className="flex items-center space-x-2">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
                onClick={() => setAnalysisProducts([])}
              >
                <X className="w-4 h-4 text-slate-600" />
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
                onClick={() => {
                  if (analysisProducts.length === 0) {
                    alert('No analysis products to export. Please add products to analysis first.')
                    return
                  }
                  
                  const csvHeaders = ['Product ID', 'Vendor ID', 'Port', 'Year', 'Month', 'Price', 'Currency', 'Date Added']
                  const csvRows = analysisProducts.map(item => [
                    item.product_id,
                    item.vendor_id,
                    item.port,
                    item.year,
                    item.month,
                    item.price,
                    item.currency,
                    item.created_at ? new Date(item.created_at).toLocaleDateString() : 'N/A'
                  ])

                  const csvContent = [csvHeaders, ...csvRows]
                    .map(row => row.map(field => `"${field}"`).join(','))
                    .join('\n')

                  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
                  const link = document.createElement('a')
                  link.href = URL.createObjectURL(blob)
                  link.download = `shipskart-analysis-products-${new Date().toISOString().split('T')[0]}.csv`
                  link.click()
                  
                  console.log(`Exported ${analysisProducts.length} analysis products`)
                }}
                title="Export Analysis Products to CSV"
              >
                <Download className="w-4 h-4 text-slate-600" />
              </motion.button>
            </div>
          }
        >
          {analysisProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 text-slate-500">
              <Package className="w-12 h-12 mb-4 opacity-50" />
              <h3 className="text-lg font-medium mb-2">No products in analysis</h3>
              <p className="text-sm">Use the filters above to add products to your analysis</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="text-left py-3 px-4 font-semibold text-slate-700">Product ID</th>
                    <th className="text-left py-3 px-4 font-semibold text-slate-700">Vendor ID</th>
                    <th className="text-left py-3 px-4 font-semibold text-slate-700">Port</th>
                    <th className="text-left py-3 px-4 font-semibold text-slate-700">Year</th>
                    <th className="text-left py-3 px-4 font-semibold text-slate-700">Month</th>
                    <th className="text-left py-3 px-4 font-semibold text-slate-700">Currency</th>
                    <th className="text-right py-3 px-4 font-semibold text-slate-700">Price</th>
                    <th className="text-left py-3 px-4 font-semibold text-slate-700">Date</th>
                    <th className="text-center py-3 px-4 font-semibold text-slate-700">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {analysisProducts.map((product, index) => (
                    <motion.tr
                      key={product.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className="border-b border-slate-100 hover:bg-slate-50 transition-colors"
                    >
                      <td className="py-4 px-4 font-medium text-slate-900">{product.product_id}</td>
                      <td className="py-4 px-4 text-slate-600">{product.vendor_id}</td>
                      <td className="py-4 px-4 text-slate-600">{product.port}</td>
                      <td className="py-4 px-4 text-slate-600">{product.year}</td>
                      <td className="py-4 px-4 text-slate-600">{product.month}</td>
                      <td className="py-4 px-4 text-slate-600">{product.currency}</td>
                      <td className="py-4 px-4 text-right font-semibold text-green-600">
                        {typeof product.price === 'number' ? product.price.toFixed(2) : product.price}
                      </td>
                      <td className="py-4 px-4 text-slate-600">
                        {new Date(product.created_at).toLocaleDateString()}
                      </td>
                      <td className="py-4 px-4 text-center">
                        <motion.button
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.9 }}
                          onClick={() => handleRemoveFromAnalysis(product.id)}
                          className="p-1 text-red-500 hover:bg-red-50 rounded-full transition-colors"
                        >
                          <X className="w-4 h-4" />
                        </motion.button>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </ChartContainer>
      </div>
    </div>
  )
}

export default ProfessionalDashboard
