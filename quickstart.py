#!/usr/bin/env python3
"""
Quick start script to test the Document Knowledge Service locally
"""
import time
import subprocess
import sys
import os

def run_command(cmd, description):
    """Run a shell command and print results"""
    print(f"\n{'='*60}")
    print(f"🔹 {description}")
    print(f"{'='*60}")
    result = subprocess.run(cmd, shell=True, capture_output=True, text=True)
    if result.stdout:
        print(result.stdout)
    if result.returncode != 0 and result.stderr:
        print(f"❌ Error: {result.stderr}", file=sys.stderr)
        return False
    return True

def main():
    print("""
    ╔════════════════════════════════════════════════════════════╗
    ║     Document Knowledge Service - Quick Start              ║
    ╚════════════════════════════════════════════════════════════╝
    """)
    
    # Check Docker
    print("Checking Docker installation...")
    if not run_command("docker --version", "Checking Docker"):
        print("❌ Docker is not installed or not running!")
        sys.exit(1)
    
    if not run_command("docker-compose --version", "Checking Docker Compose"):
        print("❌ Docker Compose is not installed!")
        sys.exit(1)
    
    # Create .env if it doesn't exist
    if not os.path.exists(".env"):
        print("\n📝 Creating .env file...")
        if os.path.exists(".env.example"):
            if os.name == 'nt':  # Windows
                os.system("copy .env.example .env")
            else:  # Linux/Mac
                os.system("cp .env.example .env")
        else:
            print("❌ .env.example not found!")
            sys.exit(1)
    
    # Start services
    print("\n🚀 Starting services with Docker Compose...")
    run_command("docker-compose up -d", "Starting containers")
    
    print("\n⏳ Waiting for services to be ready (30 seconds)...")
    time.sleep(30)
    
    # Check service status
    run_command("docker-compose ps", "Service Status")
    
    print("""
    ✅ Setup Complete!
    
    📍 Service URLs:
    ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    🌐 API:            http://localhost:8000
    📚 API Docs:       http://localhost:8000/docs
    📖 ReDoc:          http://localhost:8000/redoc
    
    📌 Next Steps:
    ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    1. Open http://localhost:8000/docs in your browser
    2. Register a user using the /auth/register endpoint
    3. Login to get an access token
    4. Upload a document using the /documents/upload endpoint
    5. Check document status with /documents/
    
    💡 Sample document available: sample_document.txt
    📮 Postman collection: postman_collection.json
    
    🔧 Useful Commands:
    ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    View logs:         docker-compose logs -f
    Stop services:     docker-compose down
    Restart:           docker-compose restart
    View API logs:     docker-compose logs -f api
    View worker logs:  docker-compose logs -f worker
    """)

if __name__ == "__main__":
    main()
