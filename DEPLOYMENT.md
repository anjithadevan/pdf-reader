# Full Stack Deployment Guide

Complete guide for deploying the Document Knowledge Ingestion Service with React frontend.

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Development Setup](#development-setup)
3. [Production Deployment](#production-deployment)
4. [Environment Configuration](#environment-configuration)
5. [Troubleshooting](#troubleshooting)

---

## Architecture Overview

### Services

The application consists of 5 Docker containers:

| Service | Technology | Port | Purpose |
|---------|-----------|------|---------|
| **frontend** | React 18 + Vite | 3000 | Web user interface |
| **api** | FastAPI + Python | 8000 | REST API backend |
| **worker** | Celery + Python | - | Background processing |
| **db** | PostgreSQL 15 | 5432 | Database |
| **redis** | Redis 7 | 6379 | Task queue & cache |

### Data Flow

```
User Browser (React)
    ↓ HTTP/REST
FastAPI Backend
    ↓ Queue Task
Redis
    ↓ Process Task
Celery Worker
    ↓ Store Data
PostgreSQL
```

---

## Development Setup

### Prerequisites

- Docker Desktop 20.10+
- Docker Compose 2.0+
- 8GB RAM minimum
- Ports available: 3000, 8000, 5432, 6379

### Quick Start

```bash
# Clone repository
git clone <repository-url>
cd pdf_reader

# Start all services
docker-compose up --build

# Wait for services to start (2-3 minutes first time)
```

### Access Points

- **Frontend**: http://localhost:3000
- **API**: http://localhost:8000
- **API Docs**: http://localhost:8000/docs

### Development Features

**Frontend (React)**:
- Hot reload enabled (changes reflect immediately)
- Vite dev server for fast rebuilds
- Source maps for debugging
- Proxy to backend API (no CORS issues)

**Backend (FastAPI)**:
- Auto-reload on code changes
- Interactive API documentation
- Request validation
- Detailed error messages

### Making Changes

**Frontend Changes**:
```bash
# Edit files in frontend/src/
# Changes auto-reload in browser
# No rebuild needed during development
```

**Backend Changes**:
```bash
# Edit files in app/
# FastAPI auto-reloads
# Check logs: docker-compose logs -f api
```

**Adding Python Dependencies**:
```bash
# Add to requirements.txt
# Rebuild: docker-compose up --build api
```

**Adding Frontend Dependencies**:
```bash
# Edit frontend/package.json
# Rebuild: docker-compose up --build frontend
```

---

## Production Deployment

### Option 1: Docker Compose (Recommended for Small-Medium Scale)

**1. Prepare Environment**

```bash
# Create production environment file
cat > .env.prod << EOF
# Database
POSTGRES_USER=produser
POSTGRES_PASSWORD=CHANGE_THIS_STRONG_PASSWORD
POSTGRES_DB=docknowledge
DATABASE_URL=postgresql://produser:CHANGE_THIS_STRONG_PASSWORD@db:5432/docknowledge

# Security
SECRET_KEY=$(openssl rand -hex 32)
ACCESS_TOKEN_EXPIRE_MINUTES=1440

# Redis
REDIS_URL=redis://redis:6379/0

# File Upload
MAX_FILE_SIZE=20971520
UPLOAD_DIR=/app/uploads

# CORS (your domain)
ALLOWED_ORIGINS=https://yourdomain.com,https://www.yourdomain.com
EOF
```

**2. Production Docker Compose**

Create `docker-compose.prod.yml`:

```yaml
version: '3.8'

services:
  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile.prod
    restart: always
    ports:
      - "80:80"
    depends_on:
      - api
    networks:
      - app-network

  api:
    build: .
    restart: always
    env_file: .env.prod
    depends_on:
      - db
      - redis
    networks:
      - app-network
    volumes:
      - upload-data:/app/uploads

  worker:
    build: .
    command: celery -A app.worker worker --loglevel=info
    restart: always
    env_file: .env.prod
    depends_on:
      - db
      - redis
    networks:
      - app-network
    volumes:
      - upload-data:/app/uploads

  db:
    image: postgres:15-alpine
    restart: always
    env_file: .env.prod
    volumes:
      - postgres-data:/var/lib/postgresql/data
    networks:
      - app-network

  redis:
    image: redis:7-alpine
    restart: always
    networks:
      - app-network

volumes:
  postgres-data:
  upload-data:

networks:
  app-network:
    driver: bridge
```

**3. Frontend Production Dockerfile**

Create `frontend/Dockerfile.prod`:

```dockerfile
# Build stage
FROM node:18-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

# Production stage
FROM nginx:alpine

COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
```

**4. Nginx Configuration**

Create `frontend/nginx.conf`:

```nginx
server {
    listen 80;
    server_name _;

    root /usr/share/nginx/html;
    index index.html;

    # Frontend
    location / {
        try_files $uri $uri/ /index.html;
    }

    # API Proxy
    location /api/ {
        proxy_pass http://api:8000/api/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Increase upload size
    client_max_body_size 20M;
}
```

**5. Deploy**

```bash
# Build and start
docker-compose -f docker-compose.prod.yml up -d --build

# Check status
docker-compose -f docker-compose.prod.yml ps

# View logs
docker-compose -f docker-compose.prod.yml logs -f
```

### Option 2: Kubernetes (Enterprise Scale)

**1. Create Kubernetes Manifests**

```bash
kubectl create namespace docknowledge
```

**2. Deploy PostgreSQL**

```yaml
# postgres-deployment.yaml
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: postgres-pvc
  namespace: docknowledge
spec:
  accessModes:
    - ReadWriteOnce
  resources:
    requests:
      storage: 10Gi
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: postgres
  namespace: docknowledge
spec:
  replicas: 1
  selector:
    matchLabels:
      app: postgres
  template:
    metadata:
      labels:
        app: postgres
    spec:
      containers:
      - name: postgres
        image: postgres:15-alpine
        env:
        - name: POSTGRES_USER
          value: "docuser"
        - name: POSTGRES_PASSWORD
          valueFrom:
            secretKeyRef:
              name: db-secret
              key: password
        - name: POSTGRES_DB
          value: "docknowledge"
        ports:
        - containerPort: 5432
        volumeMounts:
        - name: postgres-storage
          mountPath: /var/lib/postgresql/data
      volumes:
      - name: postgres-storage
        persistentVolumeClaim:
          claimName: postgres-pvc
---
apiVersion: v1
kind: Service
metadata:
  name: postgres
  namespace: docknowledge
spec:
  selector:
    app: postgres
  ports:
  - port: 5432
    targetPort: 5432
```

**3. Deploy Redis**

```yaml
# redis-deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: redis
  namespace: docknowledge
spec:
  replicas: 1
  selector:
    matchLabels:
      app: redis
  template:
    metadata:
      labels:
        app: redis
    spec:
      containers:
      - name: redis
        image: redis:7-alpine
        ports:
        - containerPort: 6379
---
apiVersion: v1
kind: Service
metadata:
  name: redis
  namespace: docknowledge
spec:
  selector:
    app: redis
  ports:
  - port: 6379
    targetPort: 6379
```

**4. Deploy Backend (API + Worker)**

```yaml
# backend-deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: api
  namespace: docknowledge
spec:
  replicas: 3
  selector:
    matchLabels:
      app: api
  template:
    metadata:
      labels:
        app: api
    spec:
      containers:
      - name: api
        image: your-registry/docknowledge-api:latest
        env:
        - name: DATABASE_URL
          valueFrom:
            secretKeyRef:
              name: db-secret
              key: url
        - name: REDIS_URL
          value: "redis://redis:6379/0"
        - name: SECRET_KEY
          valueFrom:
            secretKeyRef:
              name: app-secret
              key: secret-key
        ports:
        - containerPort: 8000
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: worker
  namespace: docknowledge
spec:
  replicas: 2
  selector:
    matchLabels:
      app: worker
  template:
    metadata:
      labels:
        app: worker
    spec:
      containers:
      - name: worker
        image: your-registry/docknowledge-api:latest
        command: ["celery", "-A", "app.worker", "worker", "--loglevel=info"]
        env:
        - name: DATABASE_URL
          valueFrom:
            secretKeyRef:
              name: db-secret
              key: url
        - name: REDIS_URL
          value: "redis://redis:6379/0"
---
apiVersion: v1
kind: Service
metadata:
  name: api
  namespace: docknowledge
spec:
  selector:
    app: api
  ports:
  - port: 8000
    targetPort: 8000
```

**5. Deploy Frontend**

```yaml
# frontend-deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: frontend
  namespace: docknowledge
spec:
  replicas: 2
  selector:
    matchLabels:
      app: frontend
  template:
    metadata:
      labels:
        app: frontend
    spec:
      containers:
      - name: frontend
        image: your-registry/docknowledge-frontend:latest
        ports:
        - containerPort: 80
---
apiVersion: v1
kind: Service
metadata:
  name: frontend
  namespace: docknowledge
spec:
  selector:
    app: frontend
  type: LoadBalancer
  ports:
  - port: 80
    targetPort: 80
```

**6. Deploy Ingress**

```yaml
# ingress.yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: docknowledge-ingress
  namespace: docknowledge
  annotations:
    cert-manager.io/cluster-issuer: "letsencrypt-prod"
spec:
  tls:
  - hosts:
    - yourdomain.com
    secretName: docknowledge-tls
  rules:
  - host: yourdomain.com
    http:
      paths:
      - path: /api
        pathType: Prefix
        backend:
          service:
            name: api
            port:
              number: 8000
      - path: /
        pathType: Prefix
        backend:
          service:
            name: frontend
            port:
              number: 80
```

**7. Apply Kubernetes Resources**

```bash
# Create secrets
kubectl create secret generic db-secret \
  --from-literal=password='YOUR_DB_PASSWORD' \
  --from-literal=url='postgresql://docuser:YOUR_DB_PASSWORD@postgres:5432/docknowledge' \
  -n docknowledge

kubectl create secret generic app-secret \
  --from-literal=secret-key='YOUR_SECRET_KEY' \
  -n docknowledge

# Deploy
kubectl apply -f postgres-deployment.yaml
kubectl apply -f redis-deployment.yaml
kubectl apply -f backend-deployment.yaml
kubectl apply -f frontend-deployment.yaml
kubectl apply -f ingress.yaml

# Check status
kubectl get pods -n docknowledge
kubectl get services -n docknowledge
```

---

## Environment Configuration

### Environment Variables

**Backend** (.env):

```bash
# Database
DATABASE_URL=postgresql://user:password@db:5432/docknowledge

# Redis
REDIS_URL=redis://redis:6379/0

# Security
SECRET_KEY=your-secret-key-here-generate-with-openssl
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=1440

# File Upload
MAX_FILE_SIZE=20971520  # 20MB in bytes
UPLOAD_DIR=/app/uploads

# CORS
ALLOWED_ORIGINS=http://localhost:3000,http://frontend:3000
```

**Frontend** (environment variables injected via Vite):

```bash
# In development, Vite automatically uses proxy from vite.config.js
# In production, API URL should be configured in nginx.conf
```

### Security Best Practices

**1. Generate Strong Secrets**:
```bash
# Generate SECRET_KEY
openssl rand -hex 32

# Generate database password
openssl rand -base64 32
```

**2. Update CORS Origins**:
```python
# app/main.py
origins = [
    "https://yourdomain.com",
    "https://www.yourdomain.com",
]
```

**3. Enable HTTPS**:
- Use Let's Encrypt with Certbot
- Configure SSL certificates in Nginx
- Redirect HTTP to HTTPS

**4. Secure Database**:
- Use strong passwords
- Restrict network access
- Regular backups
- Enable SSL connections

---

## Troubleshooting

### Frontend Issues

**Problem**: Frontend not loading

**Solutions**:
```bash
# Check if container is running
docker-compose ps frontend

# View logs
docker-compose logs frontend

# Rebuild
docker-compose up --build frontend
```

**Problem**: API calls fail with CORS error

**Solutions**:
- Check CORS configuration in backend
- Verify proxy settings in vite.config.js
- Ensure backend allows frontend origin

### Backend Issues

**Problem**: 500 Internal Server Error

**Solutions**:
```bash
# Check API logs
docker-compose logs api

# Check database connection
docker-compose exec api python -c "from app.database import engine; print(engine.connect())"

# Restart API
docker-compose restart api
```

**Problem**: Document stuck in "pending" status

**Solutions**:
```bash
# Check worker logs
docker-compose logs worker

# Restart worker
docker-compose restart worker

# Check Redis
docker-compose exec redis redis-cli PING
```

### Database Issues

**Problem**: Database connection refused

**Solutions**:
```bash
# Check if DB is running
docker-compose ps db

# Check logs
docker-compose logs db

# Restart database
docker-compose restart db

# Verify credentials
docker-compose exec db psql -U docuser -d docknowledge -c "SELECT 1"
```

### Performance Optimization

**1. Scale Workers**:
```bash
docker-compose up --scale worker=3
```

**2. Database Optimization**:
```sql
-- Create indexes
CREATE INDEX idx_documents_user_id ON documents(user_id);
CREATE INDEX idx_documents_status ON documents(status);
CREATE INDEX idx_chunks_document_id ON document_chunks(document_id);
```

**3. Frontend Optimization**:
- Enable Gzip compression in Nginx
- Use CDN for static assets
- Implement caching headers
- Lazy load components

---

## Monitoring

### Health Checks

**API Health**:
```bash
curl http://localhost:8000/health
```

**Database Health**:
```bash
docker-compose exec db pg_isready -U docuser
```

**Redis Health**:
```bash
docker-compose exec redis redis-cli PING
```

### Logs

**View All Logs**:
```bash
docker-compose logs -f
```

**Specific Service**:
```bash
docker-compose logs -f frontend
docker-compose logs -f api
docker-compose logs -f worker
```

### Metrics (Production)

Recommended tools:
- **Prometheus** - Metrics collection
- **Grafana** - Visualization
- **ELK Stack** - Log aggregation
- **Sentry** - Error tracking

---

## Backup and Recovery

### Database Backup

```bash
# Backup
docker-compose exec db pg_dump -U docuser docknowledge > backup.sql

# Restore
docker-compose exec -T db psql -U docuser docknowledge < backup.sql
```

### File Backup

```bash
# Backup uploads directory
docker-compose exec api tar -czf /tmp/uploads.tar.gz /app/uploads
docker-compose cp api:/tmp/uploads.tar.gz ./uploads-backup.tar.gz

# Restore
docker-compose cp ./uploads-backup.tar.gz api:/tmp/uploads.tar.gz
docker-compose exec api tar -xzf /tmp/uploads.tar.gz -C /app
```

---

## Next Steps

1. **Set up monitoring** - Prometheus + Grafana
2. **Configure backups** - Automated database backups
3. **Enable HTTPS** - SSL certificates
4. **CDN integration** - CloudFlare or AWS CloudFront
5. **Implement caching** - Redis for API responses
6. **Add rate limiting** - Protect against abuse
7. **Set up CI/CD** - GitHub Actions or GitLab CI

---

For more information, see:
- [README.md](README.md) - General overview
- [DESIGN.md](DESIGN.md) - Architecture details
- [API.md](API.md) - API documentation
- [frontend/README.md](frontend/README.md) - Frontend documentation
