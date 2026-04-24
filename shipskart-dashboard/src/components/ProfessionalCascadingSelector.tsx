'use client';

import React, { useState, useEffect } from 'react';
import { ChevronDown, Filter, X, Plus } from 'lucide-react';

interface CascadingOption {
  vendors: number[];
  ports: string[];
  years: number[];
  months: number[];
}

interface FilterValue {
  product_id: string;
  vendor_id: string;
  port: string;
  year: string;
  month: string;
}

interface ProfessionalCascadingSelectorProps {
  onFilterChange: (filters: FilterValue[]) => void;
  onAddToAnalysis: (filter: FilterValue) => void;
}

const MONTH_NAMES = {
  '1': 'January',
  '2': 'February', 
  '3': 'March',
  '4': 'April',
  '5': 'May',
  '6': 'June',
  '7': 'July',
  '8': 'August',
  '9': 'September',
  '10': 'October',
  '11': 'November',
  '12': 'December'
};

const ProfessionalCascadingSelector: React.FC<ProfessionalCascadingSelectorProps> = ({ onFilterChange, onAddToAnalysis }) => {
  const [filters, setFilters] = useState<FilterValue[]>([]);
  const [cascadingOptions, setCascadingOptions] = useState<{ [key: string]: CascadingOption }>({});
  const [isLoading, setIsLoading] = useState<{ [key: string]: boolean }>({});

  const addFilter = () => {
    const newFilter: FilterValue = {
      product_id: '',
      vendor_id: '',
      port: '',
      year: '',
      month: ''
    };
    setFilters([...filters, newFilter]);
  };

  const removeFilter = (index: number) => {
    const newFilters = filters.filter((_, i) => i !== index);
    setFilters(newFilters);
    onFilterChange(newFilters);
  };

    const updateFilter = (index: number, field: keyof FilterValue, value: string) => {
    const newFilters = [...filters];
    
    // Store the full port value including ID for display purposes
    newFilters[index] = { ...newFilters[index], [field]: value };
    
    // Reset dependent fields when parent fields change
    if (field === 'product_id') {
      newFilters[index] = { ...newFilters[index], vendor_id: '', port: '', year: '', month: '' };
      // console.log('Triggering fetchCascadingOptions for product_id:', value);
      fetchCascadingOptions(newFilters[index], index);
    } else if (field === 'vendor_id') {
      newFilters[index] = { ...newFilters[index], port: '', year: '', month: '' };
    } else if (field === 'port') {
      newFilters[index] = { ...newFilters[index], year: '', month: '' };
    } else if (field === 'year') {
      newFilters[index] = { ...newFilters[index], month: '' };
    }
    
    setFilters(newFilters);
    
    if (field !== 'product_id') {
      // console.log('Triggering fetchCascadingOptions for field:', field, 'with product_id:', newFilters[index].product_id);
      fetchCascadingOptions(newFilters[index], index);
    }
    
    onFilterChange(newFilters);
  };

  const fetchCascadingOptions = async (filter: FilterValue, index: number) => {
    const filterKey = `${index}`;
    setIsLoading(prev => ({ ...prev, [filterKey]: true }));

    try {
      const params = new URLSearchParams();
      if (filter.product_id) params.append('product_id', filter.product_id);
      if (filter.vendor_id) params.append('vendor_id', filter.vendor_id);
      if (filter.port) {
        // Extract port name from "Port Name (ID)" format
        const portName = filter.port.includes('(') 
          ? filter.port.split('(')[0].trim() 
          : filter.port;
        params.append('port', portName);
      }
      if (filter.year) params.append('year', filter.year);

      // console.log('Fetching cascading options with params:', params.toString());
      const apiBase = process.env.NEXT_PUBLIC_API_URL || '';
      const response = await fetch(`${apiBase}/api/filters/cascading/options?${params}`);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      // console.log('Received cascading data:', data);
      // console.log('Setting cascading options for filterKey:', filterKey, 'with data:', data.data);
      
      setCascadingOptions(prev => {
        const newOptions = {
          ...prev,
          [filterKey]: data.data  // Use data.data instead of data
        };
        // console.log('Updated cascadingOptions:', newOptions);
        return newOptions;
      });
    } catch (error) {
      console.error('Error fetching cascading options:', error);
      // Clear options on error
      setCascadingOptions(prev => ({
        ...prev,
        [filterKey]: { vendors: [], ports: [], years: [], months: [] }
      }));
    } finally {
      setIsLoading(prev => ({ ...prev, [filterKey]: false }));
    }
  };

  const renderSelect = (
    options: (string | number)[],
    value: string,
    onChange: (value: string) => void,
    placeholder: string,
    disabled: boolean = false
  ) => (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className={`
          w-full px-4 py-3 pr-10 text-sm font-medium border border-gray-300 rounded-lg
          bg-white text-gray-900 shadow-sm
          focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500
          disabled:bg-gray-100 disabled:text-gray-500 disabled:cursor-not-allowed
          appearance-none
        `}
      >
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
      <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-500 pointer-events-none" />
    </div>
  );

  const renderInput = (
    value: string,
    onChange: (value: string) => void,
    placeholder: string,
    type: string = 'text'
  ) => (
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className={`
        w-full px-4 py-3 text-sm font-medium border border-gray-300 rounded-lg
        bg-white text-gray-900 shadow-sm
        focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500
        placeholder-gray-500
      `}
    />
  );

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-2">
          <Filter className="h-5 w-5 text-blue-600" />
          <h3 className="text-lg font-semibold text-gray-900">Product Filters</h3>
        </div>
        <button
          onClick={addFilter}
          className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus className="h-4 w-4" />
          <span className="font-medium">Add Product</span>
        </button>
      </div>

      {filters.length === 0 && (
        <div className="text-center py-8 text-gray-500">
          <Filter className="h-12 w-12 mx-auto mb-3 text-gray-300" />
          <p className="text-lg font-medium mb-1">No filters added</p>
          <p className="text-sm">Click "Add Product" to start filtering your data</p>
        </div>
      )}

      <div className="space-y-4">
        {filters.map((filter, index) => {
          const filterKey = `${index}`;
          const options = cascadingOptions[filterKey];
          const loading = isLoading[filterKey];
          
          // console.log(`Rendering filter ${index}:`, {
          //   filterKey,
          //   options,
          //   loading,
          //   vendors: options?.vendors,
          //   filter_product_id: filter.product_id
          // });

          return (
            <div key={index} className="bg-gray-50 rounded-lg p-4 border border-gray-200">
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-sm font-semibold text-gray-700">Product Filter #{index + 1}</h4>
                <button
                  onClick={() => removeFilter(index)}
                  className="p-1 text-gray-400 hover:text-red-500 transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                {/* Product ID - Input Field */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-2 uppercase tracking-wide">
                    Product ID
                  </label>
                  {renderInput(
                    filter.product_id,
                    (value) => updateFilter(index, 'product_id', value),
                    'Enter Product ID',
                    'number'
                  )}
                </div>

                {/* Vendor ID */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-2 uppercase tracking-wide">
                    Vendor ID
                  </label>
                  {(() => {
                    const vendorOptions = options?.vendors || [];
                    // console.log('Vendor dropdown - options:', vendorOptions, 'disabled:', !filter.product_id || loading);
                    return renderSelect(
                      vendorOptions,
                      filter.vendor_id,
                      (value) => updateFilter(index, 'vendor_id', value),
                      loading ? 'Loading...' : 'Select Vendor',
                      !filter.product_id || loading
                    );
                  })()}
                </div>

                {/* Port */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-2 uppercase tracking-wide">
                    Port
                  </label>
                  {renderSelect(
                    options?.ports || [],
                    filter.port,
                    (value) => updateFilter(index, 'port', value),
                    loading ? 'Loading...' : 'Select Port',
                    !filter.vendor_id || loading
                  )}
                </div>

                {/* Year */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-2 uppercase tracking-wide">
                    Year
                  </label>
                  {renderSelect(
                    options?.years || [],
                    filter.year,
                    (value) => updateFilter(index, 'year', value),
                    loading ? 'Loading...' : 'Select Year',
                    !filter.port || loading
                  )}
                </div>

                {/* Month */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-2 uppercase tracking-wide">
                    Month
                  </label>
                  {renderSelect(
                    (options?.months || []).map(month => MONTH_NAMES[month.toString() as keyof typeof MONTH_NAMES] || month.toString()),
                    filter.month ? MONTH_NAMES[filter.month as keyof typeof MONTH_NAMES] || filter.month : '',
                    (value) => {
                      // Convert display name back to number
                      const monthNumber = Object.keys(MONTH_NAMES).find(
                        key => MONTH_NAMES[key as keyof typeof MONTH_NAMES] === value
                      ) || value;
                      updateFilter(index, 'month', monthNumber);
                    },
                    loading ? 'Loading...' : 'Select Month',
                    !filter.year || loading
                  )}
                </div>
              </div>

              {/* Add to Analysis Button */}
              <div className="mt-4 flex justify-end space-x-2">
                {/* Debug Test Button - COMMENTED OUT
                <button
                  onClick={async () => {
                    alert('Debug button clicked! Check console for logs.');
                    try {
                      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}/health`);
                      const health = await response.json();
                      console.log('Backend health:', health);
                      alert(`Backend status: ${health.status}`);
                    } catch (error) {
                      console.error('Backend connection error:', error);
                      alert('Backend connection failed!');
                    }
                  }}
                  className="px-3 py-2 bg-blue-500 text-white rounded text-sm"
                >
                  Test Backend
                </button>
                */}
                
                {(() => {
                  const isComplete = filter.product_id && filter.vendor_id && filter.port && filter.year && filter.month;
                  // console.log('Button state:', { filter, isComplete, loading });
                  return (
                    <button
                      onClick={() => {
                        // console.log('Button clicked!', filter);
                        // alert('Add to Analysis button clicked!');
                        // Keep the full port name with ID for display purposes
                        const cleanFilter = {
                          ...filter,
                          port: filter.port // Keep the full port name with ID
                        };
                        onAddToAnalysis(cleanFilter);
                      }}
                      disabled={!isComplete || loading}
                      className={`
                        flex items-center space-x-2 px-4 py-2 rounded-lg font-medium transition-all
                        ${isComplete && !loading
                          ? 'bg-green-600 text-white hover:bg-green-700 shadow-sm hover:shadow-md'
                          : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                        }
                      `}
                    >
                      <Plus className="h-4 w-4" />
                      <span>{loading ? 'Loading...' : 'Add to Analysis'}</span>
                    </button>
                  );
                })()}
              </div>

              {loading && (
                <div className="mt-3 flex items-center space-x-2 text-blue-600">
                  <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                  <span className="text-sm font-medium">Loading options...</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default ProfessionalCascadingSelector;
