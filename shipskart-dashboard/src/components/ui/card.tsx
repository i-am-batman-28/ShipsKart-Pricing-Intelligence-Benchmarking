'use client'

import React from 'react'
import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'

interface CardProps {
  children: React.ReactNode
  hover?: boolean
  className?: string
}

export function Card({ children, className, hover = true }: CardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      whileHover={hover ? { y: -2, scale: 1.02 } : {}}
      className={cn(
        'bg-white/95 backdrop-blur-sm border border-gray-200 rounded-xl shadow-lg p-6',
        'transition-all duration-300 ease-in-out',
        hover && 'hover:shadow-xl hover:border-blue-200',
        className
      )}
    >
      {children}
    </motion.div>
  )
}

interface StatCardProps {
  title: string
  value: string | number
  icon: React.ReactNode
  trend?: {
    value: number
    isPositive: boolean
  }
  className?: string
}

export function StatCard({ title, value, icon, trend, className }: StatCardProps) {
  return (
    <Card className={cn('relative overflow-hidden', className)}>
      <div className="flex items-start justify-between">
        <div className="space-y-2">
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
          {trend && (
            <div className={cn(
              'flex items-center text-sm font-medium',
              trend.isPositive ? 'text-green-600' : 'text-red-600'
            )}>
              <span className={cn(
                'mr-1',
                trend.isPositive ? 'text-green-500' : 'text-red-500'
              )}>
                {trend.isPositive ? '↗' : '↘'}
              </span>
              {Math.abs(trend.value).toFixed(1)}%
            </div>
          )}
        </div>
        <div className="p-3 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg text-white">
          {icon}
        </div>
      </div>
      <div className="absolute inset-0 bg-gradient-to-r from-blue-500/5 to-purple-600/5 pointer-events-none" />
    </Card>
  )
}
