# Document Knowledge Service

An AI-powered document ingestion and processing service that extracts text from documents and breaks them into searchable chunks.

## Features

- 🔐 **JWT Authentication** - Secure user registration and login
- 📄 **Document Upload** - Support for PDF and TXT files (up to 20MB)
- ⚡ **Async Processing** - Non-blocking document processing with Celery
- 🔍 **Status Tracking** - Real-time document processing status
- 📊 **Chunk Management** - Automatic text chunking with overlap
- 🐳 **Dockerized** - Complete Docker setup for easy deployment
- 📈 **Scalable** - Independent scaling of API and processing workers
- 🎨 **React Frontend** - Modern web UI with drag-and-drop upload

## Architecture

The service consists of:
- **React Frontend** - Modern web UI (http://localhost:3000)
- **FastAPI** - REST API server (http://localhost:8000)
- **PostgreSQL** - Database for metadata and chunks
- **Redis** - Task queue and result backend
- **Celery** - Background worker for document processing

See [DESIGN.md](DESIGN.md) for detailed architecture and design decisions.

## Quick Start

### Prerequisites

- Docker and Docker Compose
- Git (optional)

### Setup and Run

#### On Windows:
```bash
# Clone or navigate to the project directory
cd pdf_reader

# Copy environment variables
copy .env.example .env

# Start all services
docker-compose up -d

# Check services status
docker-compose ps
```

#### On Linux/Mac:
```bash
# Clone or navigate to the project directory
cd pdf_reader

# Copy environment variables
cp .env.example .env

# Start all services
docker-compose up -d

# Check services status
docker-compose ps
```
services will be available at:
- **Frontend UI:** http://localhost:3000
- **API:** http://localhost:8000
- **API Documentation:** http://localhost:8000/docs
API Documentation: **http://localhost:8000/docs**

### Stopping Services

```bash
docker-compose down
```

### Viewing Logs

```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f api
docker-compose logs -f worker
docker-compose logs -f db
```
Using the Web Interface

### Quick Start

1. **Open the web app:** http://localhost:3000
2. **Register an account:** Click "Register here" and fill the form
3. **Login:** Use your credentials to login
4. **Upload documents:** Click "Upload Document" button
5. **View documents:** See all your documents with status
6. **View details:** Click the eye icon to see chunks

### Features

- 📤 **Drag-and-drop upload** - Easy file upload
- 🔄 **Auto-refresh** - Real-time status updates
- 📊 **Dashboard** - Visual statistics
- 🔍 **Document details** - View all chunks
- 🗑️ **Delete documents** - Remove unwanted files

See [frontend/README.md](frontend/README.md) for detailed frontend documentation.

---

## API Usage Examples (Advanced)
## API Usage Examples

### 1. Register a User

```bash
curl -X POST "http://localhost:8000/auth/register" \
  -H "Content-Type: application/json" \
  -d '{
    "username": "john_doe",
    "email": "john@example.com",
    "password": "securepassword123"
  }'
```

**Response:**
```json
{
  "id": 1,
  "username": "john_doe",
  "email": "john@example.com",
  "created_at": "2026-01-28T10:30:00"
}
```

---

### 2. Login (Get Access Token)

```bash
curl -X POST "http://localhost:8000/auth/login" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "username=john_doe&password=securepassword123"
```

**Response:**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer"
}
```

**Save the token for subsequent requests!**

---

### 3. Upload a Document

```bash
curl -X POST "http://localhost:8000/documents/upload" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -F "file=@/path/to/document.pdf"
```

**Response:**
```json
{
  "id": 1,
  "filename": "document.pdf",
  "file_type": "pdf",
  "file_size": 245678,
  "status": "pending",
  "message": "Document uploaded successfully and is being processed"
}
```

---

### 4. List All Documents

```bash
curl -X GET "http://localhost:8000/documents/" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

**Response:**
```json
{
  "documents": [
    {
      "id": 1,
      "filename": "document.pdf",
      "file_type": "pdf",
      "file_size": 245678,
      "status": "completed",
      "error_message": null,
      "chunk_count": 15,
      "uploaded_at": "2026-01-28T10:35:00",
      "processed_at": "2026-01-28T10:35:30"
    }
  ],
  "total": 1
}
```

---

### 5. Get Document Details

```bash
curl -X GET "http://localhost:8000/documents/1" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

**Response:**
```json
{
  "id": 1,
  "filename": "document.pdf",
  "file_type": "pdf",
  "file_size": 245678,
  "status": "completed",
  "error_message": null,
  "chunk_count": 15,
  "uploaded_at": "2026-01-28T10:35:00",
  "processed_at": "2026-01-28T10:35:30"
}
```

---

### 6. Get Document with Chunks

```bash
curl -X GET "http://localhost:8000/documents/1/details" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

**Response:**
```json
{
  "id": 1,
  "filename": "document.pdf",
  "file_type": "pdf",
  "file_size": 245678,
  "status": "completed",
  "error_message": null,
  "chunk_count": 15,
  "uploaded_at": "2026-01-28T10:35:00",
  "processed_at": "2026-01-28T10:35:30",
  "chunks": [
    {
      "id": 1,
      "chunk_index": 0,
      "content": "This is the first chunk of text from the document...",
      "char_count": 1000,
      "created_at": "2026-01-28T10:35:30"
    },
    {
      "id": 2,
      "chunk_index": 1,
      "content": "This is the second chunk with some overlap...",
      "char_count": 1000,
      "created_at": "2026-01-28T10:35:30"
    }
  ]
}
```

---

### 7. Delete a Document

```bash
curl -X DELETE "http://localhost:8000/documents/1" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

**Response:** `204 No Content`

---

## Document Processing States

| State | Description |
|-------|-------------|
| `pending` | Document uploaded, queued for processing |
| `processing` | Worker is actively processing the document |
| `completed` | Successfully processed with chunks created |
| `failed` | Processing failed (check `error_message`) |

## Configuration

Edit the `.env` file to customize:

```env
# Database
DATABASE_URL=postgresql://docuser:docpass@db:5432/docknowledge

# Redis
REDIS_URL=redis://redis:6379/0

# JWT
SECRET_KEY=your-secret-key-change-in-production
ACCESS_TOKEN_EXPIRE_MINUTES=30

# File Upload
UPLOAD_DIR=/app/uploads
MAX_UPLOAD_SIZE_MB=20
```

## Project Structure

```
pdf_reader/
├── app/
│   ├── __init__.py
│   ├── main.py              # FastAPI application
│   ├── config.py            # Configuration settings
│   ├── database.py          # Database connection
│   ├── models.py            # SQLAlchemy models
│   ├── schemas.py           # Pydantic schemas
│   ├── auth.py              # Authentication logic
│   ├── worker.py            # Celery worker tasks
│   ├── routers/
│   │   ├── __init__.py
│   │   ├── auth.py          # Auth endpoints
│   │   └── documents.py     # Document endpoints
│   └── services/
│       ├── __init__.py
│       └── document_processor.py  # Text extraction & chunking
├── docker-compose.yml       # Docker orchestration
├── Dockerfile               # Container image
├── requirements.txt         # Python dependencies
├── .env.example             # Environment template
├── DESIGN.md               # Architecture documentation
└── README.md               # This file
```

## Development

### Running Tests

```bash
# Install test dependencies
pip install pytest pytest-asyncio httpx

# Run tests
pytest tests/
```

### Adding New Features

1. **Database Changes**: Modify `app/models.py`, create migration
2. **New Endpoints**: Add to `app/routers/`
3. **Processing Logic**: Update `app/services/document_processor.py`
4. **Background Tasks**: Modify `app/worker.py`

## Assumptions and Limitations

### Assumptions

1. **File Storage**: Local disk storage is acceptable (production should use S3/object storage)
2. **Authentication**: Simple JWT is sufficient (no OAuth/SSO required initially)
3. **Chunking**: Fixed-size chunking with overlap is adequate for initial version
4. **Scale**: System designed for moderate scale (thousands of documents)
5. **Concurrency**: Celery workers handle concurrent processing

### Current Limitations

1. **Storage**: Files stored on local disk (not horizontally scalable)
2. **Search**: No full-text search or semantic search capabilities
3. **File Types**: Only PDF and TXT supported
4. **Size**: 20MB file size limit
5. **Deduplication**: No content-based deduplication
6. **Rate Limiting**: No API rate limiting implemented
7. **Monitoring**: Basic logging only (no metrics/tracing)

### Future Enhancements

- [ ] Object storage (S3/MinIO) for files
- [ ] Vector embeddings for semantic search
- [ ] Support for more file types (DOCX, HTML, etc.)
- [ ] Advanced chunking strategies (semantic, hierarchical)
- [ ] Full-text search with Elasticsearch
- [ ] Real-time processing notifications (WebSockets)
- [ ] Batch upload capabilities
- [ ] API rate limiting
- [ ] Comprehensive monitoring and alerting
- [ ] Multi-tenancy with organization support

## Troubleshooting

### Services Not Starting

```bash
# Check Docker is running
docker --version

# View service logs
docker-compose logs

# Restart services
docker-compose restart
```

### Database Connection Issues

```bash
# Check PostgreSQL is ready
docker-compose exec db pg_isready -U docuser

# Access database directly
docker-compose exec db psql -U docuser -d docknowledge
```

### Worker Not Processing

```bash
# Check worker logs
docker-compose logs -f worker

# Check Redis connection
docker-compose exec redis redis-cli ping
```

### File Upload Fails

- Check file size (max 20MB)
- Verify file type (PDF or TXT only)
- Check disk space in Docker volume

## API Documentation

Interactive API documentation is available at:
- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc

## License

This project is created for a machine test assessment.

## Support

For issues or questions, please check:
1. [DESIGN.md](DESIGN.md) - Architecture and design decisions
2. API docs at http://localhost:8000/docs
3. Docker logs: `docker-compose logs`
