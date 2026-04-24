#!/usr/bin/env python3
"""
ShipsKart Analytics Backend Startup Script
"""
import uvicorn


import os
import sys
import subprocess
import platform

def check_python_version():
    """Check if Python version is 3.8+"""
    if sys.version_info < (3, 8):
        print("❌ Python 3.8+ is required")
        return False
    print(f"✅ Python {sys.version.split()[0]} detected")
    return True

def install_dependencies():
    """Install required dependencies"""
    print("📦 Installing dependencies...")
    try:
        subprocess.check_call([sys.executable, "-m", "pip", "install", "-r", "requirements.txt"])
        print("✅ Dependencies installed successfully")
        return True
    except subprocess.CalledProcessError:
        print("❌ Failed to install dependencies")
        return False

def check_data_file():
    """Check if data file exists"""
    data_paths = [
        "merged_filtered.csv",
        "../merged_filtered.csv",
        "data/merged_filtered.csv"
    ]
    
    for path in data_paths:
        if os.path.exists(path):
            print(f"✅ Data file found at: {path}")
            return True
    
    print("⚠️  Data file 'merged_filtered.csv' not found")
    print("   Please ensure the CSV file is in one of these locations:")
    for path in data_paths:
        print(f"   - {path}")
    return False

def run_server():
    """Start the FastAPI server"""
    print("\n🚀 Starting ShipsKart Analytics API...")
    print("📍 Server will be available at: http://localhost:8000")
    print("📚 API Documentation: http://localhost:8000/docs")
    print("🔧 Admin Panel: http://localhost:8000/redoc")
    print("\n⏹️  Press Ctrl+C to stop the server\n")
    
    try:
        # Import and run with uvicorn
        uvicorn.run(
            "main:app",
            host="0.0.0.0",
            port=8000,
            reload=True,
            access_log=True,
            log_level="info"
        )
    except KeyboardInterrupt:
        print("\n👋 Server stopped")
    except ImportError:
        print("❌ uvicorn not found. Installing...")
        subprocess.check_call([sys.executable, "-m", "pip", "install", "uvicorn"])
        print("✅ uvicorn installed. Please run the script again.")

def main():
    """Main startup function"""
    print("🚢 ShipsKart Analytics Backend")
    print("=" * 40)
    
    # Check Python version
    if not check_python_version():
        sys.exit(1)
    
    # Install dependencies
    if not install_dependencies():
        sys.exit(1)
    
    # Check data file
    check_data_file()  # Non-blocking, just a warning
    
    # Run server
    run_server()

if __name__ == "__main__":
    main()
