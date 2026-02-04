# 🚀 Quick Start Guide

## Complete Document Knowledge Service - Ready in 5 Minutes!

### Prerequisites ✅

Before starting, ensure you have:
- **Docker Desktop** installed and running
- **8GB RAM** available
- **Ports free**: 3000 (Frontend), 8000 (API), 5432 (PostgreSQL), 6379 (Redis)

Check Docker:
```bash
docker --version
docker-compose --version
```

---

## 📦 Installation

### Option 1: Automated Setup (Recommended)

**Windows:**
```bash
cd pdf_reader
start.bat
```

**Linux/Mac:**
```bash
cd pdf_reader
chmod +x start.sh
./start.sh
```

**Python Script:**
```bash
cd pdf_reader
python quickstart.py
```

### Option 2: Manual Setup

```bash
# 1. Navigate to project
cd pdf_reader

# 2. Create environment file
copy .env.example .env        # Windows
cp .env.example .env          # Linux/Mac

# 3. Start all services
docker-compose up -d

# 4. Wait 10-15 seconds for services to initialize

# 5. Verify services are running
docker-compose ps
```

---

## 🎯 First Steps

### 1. Access the Application

Open your browser:
- **Web UI**: http://localhost:3000 (Recommended for most users)
- **API Documentation**: http://localhost:8000/docs
- **Alternative Docs**: http://localhost:8000/redoc

### 2. Web Interface Quick Start

**Register and Login:**
1. Go to http://localhost:3000
2. Click "Register here"
3. Fill in:
   - Username: `demo`
   - Email: `demo@example.com`
   - Password: `password123`
4. Click "Sign Up"
5. Login with your credentials

**Upload a Document:**
1. Click "Upload Document" button
2. Drag and drop a file (or click to browse)
3. Supported: PDF, TXT (max 20MB)
4. Watch the status change: Pending → Processing → Completed

**View Document Details:**
1. Click the eye icon on any document
2. See filename, size, status, chunk count
3. View all extracted chunks

### 3. Test the Service (API)

Run the automated test script:
```bash
python test_api.py
```

This will:
- ✅ Register a test user
- ✅ Login and get token
- ✅ Upload a document
- ✅ Check processing status
- ✅ Retrieve chunks

---

## 📝 Manual API Testing (Advanced)

### Step 1: Register a User

**Request:**
```bash
curl -X POST "http://localhost:8000/api/auth/register" \
  -H "Content-Type: application/json" \
  -d '{
    "username": "john",
    "email": "john@example.com",
    "password": "secure123"
  }'
```

**Response:**
```json
{
  "id": 1,
  "username": "john",
  "email": "john@example.com",
  "created_at": "2026-01-28T10:00:00"
}
```

### Step 2: Login

**Request:**
```bash
curl -X POST "http://localhost:8000/api/auth/login" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "username=john&password=secure123"
```

**Response:**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer"
}
```

**💡 Save this token!** You'll need it for all subsequent requests.

### Step 3: Upload a Document

**Using sample file:**
```bash
curl -X POST "http://localhost:8000/api/documents/upload" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -F "file=@sample_document.txt"
```

**Response:**
```json
{
  "id": 1,
  "filename": "sample_document.txt",
  "file_type": "txt",
  "file_size": 3542,
  "status": "pending",
  "message": "Document uploaded successfully and is being processed"
}
```

### Step 4: Check Document Status

**Wait 5-10 seconds, then:**
```bash
curl -X GET "http://localhost:8000/api/documents/1" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

**Response:**
```json
{
  "id": 1,
  "filename": "sample_document.txt",
  "file_type": "txt",
  "file_size": 3542,
  "status": "completed",
  "error_message": null,
  "chunk_count": 4,
  "uploaded_at": "2026-01-28T10:01:00",
  "processed_at": "2026-01-28T10:01:08"
}
```

### Step 5: View Chunks

```bash
curl -X GET "http://localhost:8000/api/documents/1/details" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

---

## 🔧 Using Postman

### Import Collection

1. Open Postman
2. Click **Import**
3. Select `postman_collection.json`
4. Collection is ready to use!

### Set Base URL

In Collection Variables:
- `base_url`: `http://localhost:8000`

### Workflow

1. **Register User** → Creates account
2. **Login** → Auto-saves token to variable
3. **Upload Document** → Uses token automatically
4. **List Documents** → See all your documents
5. **Get Document** → Check specific document

---

## 📊 Using Swagger UI

### Interactive Documentation

1. Open: http://localhost:8000/docs
2. Click **Authorize** button (top right)
3. Enter token: `Bearer YOUR_TOKEN`
4. Click **Authorize**
5. Try any endpoint!

**Benefits:**
- ✅ Interactive API testing
- ✅ Auto-generated examples
- ✅ Schema validation
- ✅ No command line needed

---

## 🎨 Sample Workflow

### Complete Example (Bash)

```bash
# 1. Register
curl -X POST "http://localhost:8000/api/auth/register" \
  -H "Content-Type: application/json" \
  -d '{"username": "alice", "email": "alice@example.com", "password": "pass123"}'

# 2. Login and save token
TOKEN=$(curl -X POST "http://localhost:8000/api/auth/login" \
  -d "username=alice&password=pass123" | jq -r '.access_token')

# 3. Upload document
curl -X POST "http://localhost:8000/api/documents/upload" \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@sample_document.txt"

# 4. Wait a bit
sleep 10

# 5. List all documents
curl -X GET "http://localhost:8000/api/documents/" \
  -H "Authorization: Bearer $TOKEN" | jq

# 6. Get document with chunks
curl -X GET "http://localhost:8000/api/documents/1/details" \
  -H "Authorization: Bearer $TOKEN" | jq
```

---

## 🔍 Monitoring

### View Logs

```bash
# All services
docker-compose logs -f

# API only
docker-compose logs -f api

# Worker only
docker-compose logs -f worker

# Last 50 lines
docker-compose logs --tail=50
```

### Check Service Status

```bash
docker-compose ps
```

Expected output:
```
NAME                STATUS              PORTS
pdf_reader-frontend Up 2 minutes        0.0.0.0:3000->3000/tcp
pdf_reader-api      Up 2 minutes        0.0.0.0:8000->8000/tcp
pdf_reader-worker   Up 2 minutes
pdf_reader-db       Up 2 minutes        0.0.0.0:5432->5432/tcp
pdf_reader-redis    Up 2 minutes        0.0.0.0:6379->6379/tcp
```

---

## 🛠️ Useful Commands

### Restart Services

```bash
docker-compose restart
```

### Stop Services

```bash
docker-compose down
```

### Clean Restart

```bash
docker-compose down -v  # Removes data!
docker-compose up -d
```

### View Database

```bash
docker-compose exec db psql -U docuser -d docknowledge

# Inside psql:
\dt                    # List tables
\d users              # Describe users table
SELECT * FROM users;  # Query users
\q                    # Exit
```

### View Redis

```bash
docker-compose exec redis redis-cli

# Inside redis-cli:
PING                  # Test connection
KEYS *                # List all keys
GET key_name          # Get value
EXIT                  # Exit
```

---

## 📚 Next Steps

### Learn More

1. **[README.md](README.md)** - Complete documentation
2. **[DESIGN.md](DESIGN.md)** - Architecture details
3. **[TROUBLESHOOTING.md](TROUBLESHOOTING.md)** - Fix common issues
4. **[SCALING.md](SCALING.md)** - Production scaling guide

### Development

1. **Run Tests:**
   ```bash
   docker-compose exec api pytest tests/ -v
   ```

2. **Install Dev Tools:**
   ```bash
   pip install -r requirements-dev.txt
   ```

3. **Code Formatting:**
   ```bash
   black app/
   flake8 app/
   ```

### Production Deployment

1. **Update .env file:**
   - Change `SECRET_KEY`
   - Update database credentials
   - Configure production URLs

2. **Use proper secrets management**

3. **Enable HTTPS**

4. **Set up monitoring**

5. **Configure backups**

---

## ❓ Common Issues

### Can't access http://localhost:8000

**Check Docker:**
```bash
docker-compose ps
```

**Check logs:**
```bash
docker-compose logs api
```

**Restart:**
```bash
docker-compose restart api
```

### Document stuck in "pending"

**Check worker:**
```bash
docker-compose logs worker
```

**Restart worker:**
```bash
docker-compose restart worker
```

### "Unauthorized" errors

**Token expired?**
- Login again to get new token
- Tokens expire after 30 minutes

**Token format:**
- Must include "Bearer " prefix
- `Authorization: Bearer eyJhbG...`

### More help

See **[TROUBLESHOOTING.md](TROUBLESHOOTING.md)** for detailed solutions.

---

## 🎉 Success Checklist

After setup, verify:

- [ ] All 4 containers running
- [ ] Can access http://localhost:8000/docs
- [ ] Can register a user
- [ ] Can login and get token
- [ ] Can upload sample_document.txt
- [ ] Document processes successfully
- [ ] Can view chunks
- [ ] test_api.py runs successfully

---

## 📞 Support

If you encounter issues:

1. Check [TROUBLESHOOTING.md](TROUBLESHOOTING.md)
2. Review logs: `docker-compose logs`
3. Test with: `python test_api.py`
4. Check Docker: `docker-compose ps`

---

## 🌟 Features at a Glance

✅ **JWT Authentication** - Secure user management
✅ **Document Upload** - PDF and TXT files (up to 20MB)
✅ **Async Processing** - Non-blocking background jobs
✅ **Smart Chunking** - Intelligent text splitting
✅ **Status Tracking** - Real-time progress monitoring
✅ **RESTful API** - Clean, intuitive endpoints
✅ **Auto Documentation** - Interactive API docs
✅ **Dockerized** - One command setup
✅ **Production Ready** - Scalable architecture

---

**🚀 Ready to go! Start building with the Document Knowledge Service.**

For questions or issues, refer to the documentation files or check the API docs at http://localhost:8000/docs
