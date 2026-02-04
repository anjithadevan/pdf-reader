# Troubleshooting Guide

## Common Issues and Solutions

### 1. Docker Services Won't Start

**Symptoms:**
- `docker-compose up` fails
- Containers exit immediately

**Solutions:**

Check Docker is running:
```bash
docker --version
docker ps
```

Check port conflicts:
```bash
# Windows
netstat -ano | findstr :8000
netstat -ano | findstr :5432

# Linux/Mac
lsof -i :8000
lsof -i :5432
```

View detailed logs:
```bash
docker-compose logs
```

Clean start:
```bash
docker-compose down -v
docker-compose up -d
```

---

### 2. Database Connection Failed

**Symptoms:**
- API can't connect to PostgreSQL
- "Connection refused" errors

**Solutions:**

Wait for database to be ready (it takes ~10 seconds):
```bash
docker-compose logs db
```

Check database health:
```bash
docker-compose exec db pg_isready -U docuser
```

Connect to database manually:
```bash
docker-compose exec db psql -U docuser -d docknowledge
```

Restart database:
```bash
docker-compose restart db
```

---

### 3. Worker Not Processing Documents

**Symptoms:**
- Documents stuck in "pending" status
- No chunks created

**Solutions:**

Check worker logs:
```bash
docker-compose logs -f worker
```

Verify Redis is running:
```bash
docker-compose exec redis redis-cli ping
# Should return: PONG
```

Restart worker:
```bash
docker-compose restart worker
```

Check Celery tasks:
```bash
docker-compose exec worker celery -A app.worker.celery_app inspect active
```

---

### 4. File Upload Fails

**Symptoms:**
- 400 Bad Request on upload
- "File type not supported" error

**Solutions:**

Check file type:
- Only PDF and TXT are supported
- File extension must be .pdf or .txt

Check file size:
- Maximum 20MB per file
- Check actual file size in bytes

Test with sample document:
```bash
curl -X POST "http://localhost:8000/documents/upload" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "file=@sample_document.txt"
```

---

### 5. Authentication Issues

**Symptoms:**
- 401 Unauthorized errors
- "Could not validate credentials"

**Solutions:**

Verify token is valid:
```bash
# Get new token
curl -X POST "http://localhost:8000/auth/login" \
  -d "username=youruser&password=yourpass"
```

Check token in request:
```bash
# Use Bearer prefix
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

Token may have expired (default: 30 minutes)
- Login again to get fresh token

---

### 6. API Returns 500 Internal Server Error

**Symptoms:**
- Unexpected 500 errors
- API crashes

**Solutions:**

Check API logs:
```bash
docker-compose logs -f api
```

Check for database issues:
```bash
docker-compose exec api python -c "from app.database import engine; engine.connect()"
```

Restart API:
```bash
docker-compose restart api
```

Check environment variables:
```bash
docker-compose exec api env | grep DATABASE_URL
```

---

### 7. Cannot Access API Documentation

**Symptoms:**
- http://localhost:8000/docs not loading
- Connection refused

**Solutions:**

Check API is running:
```bash
docker-compose ps
# api should show "Up"
```

Check API logs:
```bash
docker-compose logs api
```

Test root endpoint:
```bash
curl http://localhost:8000/
```

Check port mapping:
```bash
docker-compose ps api
# Should show 0.0.0.0:8000->8000/tcp
```

---

### 8. PDF Text Extraction Fails

**Symptoms:**
- Document status: "failed"
- Error: "No text content extracted"

**Possible Causes:**
- PDF is image-based (scanned document)
- PDF is encrypted/password-protected
- Corrupted PDF file

**Solutions:**

Check error message:
```bash
curl http://localhost:8000/documents/{id} \
  -H "Authorization: Bearer YOUR_TOKEN"
# Check "error_message" field
```

Try with a simple text file first
Test with sample_document.txt

For image-based PDFs:
- OCR support not included (future enhancement)
- Convert to text manually first

---

### 9. Database Tables Not Created

**Symptoms:**
- "Table does not exist" errors
- Database is empty

**Solutions:**

Tables are auto-created on startup
Check if tables exist:
```bash
docker-compose exec db psql -U docuser -d docknowledge -c "\dt"
```

Force recreation:
```bash
docker-compose down -v
docker-compose up -d
```

Manually create tables:
```bash
docker-compose exec api python -c "from app.database import Base, engine; Base.metadata.create_all(bind=engine)"
```

---

### 10. Permission Denied Errors

**Symptoms:**
- Cannot write to uploads directory
- File permission errors

**Solutions:**

Check upload directory:
```bash
docker-compose exec api ls -la /app/uploads
```

Fix permissions:
```bash
docker-compose exec api mkdir -p /app/uploads
docker-compose exec api chmod 777 /app/uploads
```

---

## Performance Issues

### Slow Document Processing

**Check worker count:**
```bash
docker-compose up -d --scale worker=3
```

**Monitor worker performance:**
```bash
docker-compose logs -f worker
```

### High Memory Usage

**Check container stats:**
```bash
docker stats
```

**Limit memory:**
Edit docker-compose.yml:
```yaml
worker:
  deploy:
    resources:
      limits:
        memory: 512M
```

---

## Debugging Tips

### Enable Debug Logging

Edit docker-compose.yml:
```yaml
environment:
  - LOG_LEVEL=DEBUG
```

### Access Container Shell

```bash
# API container
docker-compose exec api /bin/bash

# Worker container
docker-compose exec worker /bin/bash

# Database
docker-compose exec db psql -U docuser -d docknowledge
```

### View All Logs

```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f api
docker-compose logs -f worker
docker-compose logs -f db
docker-compose logs -f redis

# Last 100 lines
docker-compose logs --tail=100
```

### Check Environment Variables

```bash
docker-compose exec api env
```

### Test Database Connection

```bash
docker-compose exec api python << EOF
from app.database import engine
try:
    conn = engine.connect()
    print("Database connection successful!")
    conn.close()
except Exception as e:
    print(f"Database connection failed: {e}")
EOF
```

### Test Redis Connection

```bash
docker-compose exec worker python << EOF
from celery import Celery
from app.config import settings
try:
    celery_app = Celery(broker=settings.REDIS_URL)
    result = celery_app.control.ping()
    print("Redis connection successful!")
    print(result)
except Exception as e:
    print(f"Redis connection failed: {e}")
EOF
```

---

## Clean Slate

If all else fails, complete reset:

```bash
# Stop all containers
docker-compose down -v

# Remove images
docker-compose down --rmi all

# Clean up
docker system prune -a

# Rebuild from scratch
docker-compose build --no-cache
docker-compose up -d
```

---

## Getting Help

1. Check logs: `docker-compose logs -f`
2. Review [README.md](README.md)
3. Review [DESIGN.md](DESIGN.md)
4. Check API docs: http://localhost:8000/docs
5. Run test script: `python test_api.py`

## Verification Checklist

- [ ] Docker is installed and running
- [ ] Ports 8000, 5432, 6379 are available
- [ ] .env file exists
- [ ] All containers are running: `docker-compose ps`
- [ ] Database is healthy: `docker-compose exec db pg_isready`
- [ ] Redis is responding: `docker-compose exec redis redis-cli ping`
- [ ] API is accessible: `curl http://localhost:8000/health`
- [ ] Can register user
- [ ] Can login and get token
- [ ] Can upload document
- [ ] Document processes successfully
