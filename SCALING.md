# Scaling Guide

## Current Architecture Capacity

### Single Instance Limits
- **API**: ~1000 req/sec (FastAPI is very fast)
- **Workers**: 4-8 concurrent documents (default)
- **Database**: ~10,000 documents with millions of chunks
- **Storage**: Limited by disk space

---

## Horizontal Scaling Strategies

### 1. Scale API Servers

**When to Scale:**
- High request volume (>80% CPU)
- Slow response times
- Many concurrent users

**How to Scale:**

Using Docker Compose:
```bash
docker-compose up -d --scale api=3
```

Using Docker Swarm:
```yaml
version: '3.8'
services:
  api:
    deploy:
      replicas: 3
      update_config:
        parallelism: 1
        delay: 10s
```

Add Load Balancer (nginx):
```nginx
upstream api_backend {
    server api:8000;
    server api:8001;
    server api:8002;
}

server {
    listen 80;
    location / {
        proxy_pass http://api_backend;
    }
}
```

**Benefits:**
- Handle more concurrent uploads
- Better availability
- Zero-downtime deployments

---

### 2. Scale Background Workers

**When to Scale:**
- Documents stuck in "pending" too long
- High processing backlog
- Worker CPU/memory maxed out

**How to Scale:**

```bash
# Scale to 5 workers
docker-compose up -d --scale worker=5

# Or edit docker-compose.yml
services:
  worker:
    deploy:
      replicas: 5
```

**Monitor workers:**
```bash
docker-compose exec worker celery -A app.worker.celery_app inspect stats
```

**Benefits:**
- Process more documents in parallel
- Faster processing time
- Better resource utilization

---

### 3. Database Optimization

**When to Optimize:**
- Slow query performance
- High database CPU
- Large number of documents (>100k)

**Read Replicas:**
```yaml
db_primary:
  image: postgres:15-alpine
  
db_replica:
  image: postgres:15-alpine
  command: postgres -c wal_level=replica
```

**Connection Pooling:**
```python
# In database.py
engine = create_engine(
    settings.DATABASE_URL,
    pool_size=20,          # Increase from default 5
    max_overflow=40,       # Handle bursts
    pool_pre_ping=True     # Check connections
)
```

**Indexing:**
```sql
-- Add indexes for common queries
CREATE INDEX idx_document_user_status ON documents(user_id, status);
CREATE INDEX idx_document_uploaded ON documents(uploaded_at DESC);
CREATE INDEX idx_chunk_document ON document_chunks(document_id);
```

**Partitioning (for large datasets):**
```sql
-- Partition by date
CREATE TABLE documents_2026_01 PARTITION OF documents
    FOR VALUES FROM ('2026-01-01') TO ('2026-02-01');
```

---

### 4. Redis Optimization

**When to Optimize:**
- High task latency
- Redis memory warnings
- Many pending tasks

**Redis Cluster:**
```yaml
redis:
  image: redis:7-alpine
  command: redis-server --maxmemory 2gb --maxmemory-policy allkeys-lru
```

**Multiple Redis Instances:**
```yaml
redis_broker:
  image: redis:7-alpine  # For task queue
  
redis_result:
  image: redis:7-alpine  # For results
```

**Configure Celery:**
```python
celery_app.conf.update(
    broker_url=settings.REDIS_BROKER_URL,
    result_backend=settings.REDIS_RESULT_URL,
    broker_pool_limit=50,
    result_expires=3600,  # Clean old results
)
```

---

## Storage Scaling

### Current: Local Disk

**Limitations:**
- Single point of failure
- Not horizontally scalable
- Backup complexity

### Migration to Object Storage (S3/MinIO)

**Benefits:**
- Unlimited storage
- High availability
- Easy backups
- CDN integration

**Implementation:**

```python
# Install: pip install boto3

import boto3
from app.config import settings

s3_client = boto3.client(
    's3',
    endpoint_url=settings.S3_ENDPOINT,
    aws_access_key_id=settings.S3_ACCESS_KEY,
    aws_secret_access_key=settings.S3_SECRET_KEY
)

def upload_to_s3(file_path, bucket, key):
    s3_client.upload_file(file_path, bucket, key)
    return f"s3://{bucket}/{key}"

def download_from_s3(bucket, key, local_path):
    s3_client.download_file(bucket, key, local_path)
```

**Docker Compose with MinIO:**
```yaml
minio:
  image: minio/minio
  command: server /data --console-address ":9001"
  environment:
    MINIO_ROOT_USER: minioadmin
    MINIO_ROOT_PASSWORD: minioadmin
  ports:
    - "9000:9000"
    - "9001:9001"
  volumes:
    - minio_data:/data
```

---

## Caching Strategy

### Add Redis Caching

**For frequently accessed data:**

```python
import redis
from functools import wraps
import json

redis_client = redis.Redis.from_url(settings.REDIS_URL)

def cache_result(expiration=300):
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            cache_key = f"{func.__name__}:{args}:{kwargs}"
            
            # Try to get from cache
            cached = redis_client.get(cache_key)
            if cached:
                return json.loads(cached)
            
            # Execute function
            result = func(*args, **kwargs)
            
            # Store in cache
            redis_client.setex(
                cache_key,
                expiration,
                json.dumps(result)
            )
            
            return result
        return wrapper
    return decorator

@cache_result(expiration=60)
def get_document_list(user_id):
    # ... query database
    pass
```

---

## Monitoring and Observability

### Prometheus + Grafana

**Add metrics collection:**

```python
# Install: pip install prometheus-client

from prometheus_client import Counter, Histogram, make_asgi_app

# Metrics
upload_counter = Counter('documents_uploaded_total', 'Total uploads')
processing_time = Histogram('processing_seconds', 'Processing time')

# Add to FastAPI
from fastapi import FastAPI
from prometheus_client import make_asgi_app

app = FastAPI()
metrics_app = make_asgi_app()
app.mount("/metrics", metrics_app)
```

**Docker Compose:**
```yaml
prometheus:
  image: prom/prometheus
  volumes:
    - ./prometheus.yml:/etc/prometheus/prometheus.yml
  ports:
    - "9090:9090"

grafana:
  image: grafana/grafana
  ports:
    - "3000:3000"
  environment:
    - GF_SECURITY_ADMIN_PASSWORD=admin
```

---

## Load Testing

### Before Scaling

```bash
# Install: pip install locust

# locustfile.py
from locust import HttpUser, task, between

class DocumentUser(HttpUser):
    wait_time = between(1, 3)
    
    def on_start(self):
        # Login
        response = self.client.post("/auth/login", data={
            "username": "testuser",
            "password": "testpass"
        })
        self.token = response.json()["access_token"]
    
    @task
    def list_documents(self):
        self.client.get(
            "/documents/",
            headers={"Authorization": f"Bearer {self.token}"}
        )
    
    @task(2)
    def upload_document(self):
        files = {"file": ("test.txt", b"test content")}
        self.client.post(
            "/documents/upload",
            headers={"Authorization": f"Bearer {self.token}"},
            files=files
        )

# Run: locust -f locustfile.py
```

---

## Deployment Strategies

### 1. Docker Swarm

```bash
# Initialize swarm
docker swarm init

# Deploy stack
docker stack deploy -c docker-compose.yml docservice

# Scale services
docker service scale docservice_worker=5
```

### 2. Kubernetes

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: api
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
        image: docservice:latest
        ports:
        - containerPort: 8000
        resources:
          requests:
            memory: "256Mi"
            cpu: "250m"
          limits:
            memory: "512Mi"
            cpu: "500m"
```

### 3. Cloud Deployment (AWS)

**Services:**
- **API**: ECS Fargate / EC2 Auto Scaling
- **Workers**: ECS Fargate / Lambda
- **Database**: RDS PostgreSQL with read replicas
- **Queue**: Amazon SQS or Amazon MQ
- **Storage**: S3
- **Load Balancer**: Application Load Balancer

---

## Cost Optimization

### 1. Resource Limits

```yaml
services:
  api:
    deploy:
      resources:
        limits:
          cpus: '0.5'
          memory: 512M
        reservations:
          cpus: '0.25'
          memory: 256M
```

### 2. Auto-scaling Rules

**Scale based on queue depth:**
```python
# Celery autoscaler
celery -A app.worker.celery_app worker \
    --autoscale=10,2  # Max 10, min 2 workers
```

### 3. Scheduled Scaling

**Peak hours only:**
```yaml
# Kubernetes HPA
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: worker-hpa
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: worker
  minReplicas: 2
  maxReplicas: 10
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 70
```

---

## High Availability Setup

### Multi-Region Deployment

```
Region 1 (Primary)          Region 2 (Backup)
├── API Servers (3)         ├── API Servers (2)
├── Workers (5)             ├── Workers (3)
├── DB Primary              ├── DB Replica
├── Redis Master            └── Redis Replica
└── File Storage (S3)
```

### Database Replication

```yaml
db_primary:
  image: postgres:15-alpine
  environment:
    POSTGRES_REPLICATION_MODE: master
  
db_replica:
  image: postgres:15-alpine
  environment:
    POSTGRES_REPLICATION_MODE: slave
    POSTGRES_MASTER_SERVICE: db_primary
```

---

## Capacity Planning

### Estimate Requirements

**For 10,000 users, 1M documents:**

- **API Servers**: 5-10 instances
- **Workers**: 20-50 workers
- **Database**: 4-8 vCPUs, 16-32GB RAM
- **Redis**: 4-8GB RAM
- **Storage**: 500GB - 2TB (depends on file sizes)

### Monitor Key Metrics

- API response time (p95 < 200ms)
- Worker queue depth (< 1000)
- Database connection pool usage (< 80%)
- Error rate (< 1%)
- Document processing time (p95 < 60s)

---

## Migration Path

### Phase 1: Single Server (Current)
- Docker Compose
- All services on one machine
- Good for: Testing, small deployments

### Phase 2: Horizontal Scaling
- Multiple API servers
- Multiple workers
- Load balancer
- Good for: Medium traffic

### Phase 3: Distributed System
- Kubernetes / Cloud deployment
- Multi-region
- CDN for file delivery
- Managed services (RDS, ElastiCache)
- Good for: High scale, production

### Phase 4: Microservices
- Separate services for upload, processing, search
- Event-driven architecture
- Message queues (Kafka)
- Service mesh
- Good for: Enterprise scale

---

## Next Steps

1. **Monitor current usage**
   - Track metrics
   - Identify bottlenecks

2. **Test at scale**
   - Load testing
   - Stress testing

3. **Optimize incrementally**
   - Start with database
   - Then workers
   - Finally API

4. **Plan for growth**
   - Predict capacity needs
   - Budget for infrastructure

5. **Implement gradually**
   - Scale one component at a time
   - Monitor impact
   - Adjust as needed
