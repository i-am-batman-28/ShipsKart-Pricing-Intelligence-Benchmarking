import React from 'react'
import { motion } from 'framer-motion'
import { Package, Loader2 } from 'lucide-react'

const LoadingScreen = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex items-center justify-center">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="text-center space-y-6"
      >
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
          className="w-16 h-16 mx-auto bg-gradient-to-br from-blue-600 to-indigo-700 rounded-2xl flex items-center justify-center"
        >
          <Package className="w-8 h-8 text-white" />
        </motion.div>
        
        <div className="space-y-2">
          <h2 className="text-2xl font-bold text-slate-900">Loading ShipsKart Analytics</h2>
          <p className="text-slate-600">Preparing your shipping intelligence dashboard...</p>
        </div>
        
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: "100%" }}
          transition={{ duration: 3, ease: "easeInOut" }}
          className="w-64 h-1 bg-slate-200 rounded-full mx-auto overflow-hidden"
        >
          <motion.div
            animate={{ x: [-100, 200] }}
            transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
            className="h-full w-1/3 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-full"
          />
        </motion.div>
      </motion.div>
    </div>
  )
}

export default LoadingScreen
