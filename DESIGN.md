# System Design - Document Knowledge Service

## High-Level Architecture

### Architecture Diagram

```
┌──────────────────────────────────────────────────────────────────┐
│                      React Frontend (Port 3000)                   │
│  ┌──────────────┐  ┌──────────────┐  ┌────────────────────────┐  │
│  │   Login &    │  │  Dashboard   │  │   Document Manager     │  │
│  │   Register   │  │              │  │                        │  │
│  └──────────────┘  └──────────────┘  └────────────────────────┘  │
│                                                                    │
│  • JWT Token Storage                                               │
│  • Drag-and-Drop Upload                                            │
│  • Real-time Status Updates                                        │
│  • Responsive Design                                               │
└────────────────────────────┬─────────────────────────────────────┘
                             │
                             │ HTTPS/REST API Calls
                             ▼
┌────────────────────────────────────────────────────────────────────┐
│                        API Layer (FastAPI)                         │
│  ┌──────────────┐  ┌──────────────┐  ┌────────────────────────┐  │
│  │     Auth     │  │   Document   │  │    Health Check        │  │
│  │   Endpoints  │  │   Endpoints  │  │                        │  │
│  └──────────────┘  └──────────────┘  └────────────────────────┘  │
│                                                                    │
│  • JWT Authentication                                              │
│  • Request Validation                                              │
│  • File Upload Handling                                            │
│  • Quick Response (Non-blocking)                                   │
└──────────┬─────────────────────────────────┬─────────────────────┘
           │                                 │
           │                                 │ Task Queue
           │                                 ▼
           │                    ┌────────────────────────┐
           │                    │   Redis (Celery)       │
           │                    │   • Task Queue         │
           │                    │   • Result Backend     │
           │                    └───────────┬────────────┘
           │                                │
           │                                │ Consume Tasks
           │                                ▼
           │                    ┌────────────────────────────┐
           │                    │   Worker (Celery)          │
           │                    │                            │
           │                    │  • Text Extraction         │
           │                    │  • Document Chunking       │
           │                    │  • Retry on Failure        │
           │                    └────────────┬───────────────┘
           │                                 │
           │ Read/Write                      │ Read/Write
           ▼                                 ▼
┌────────────────────────────────────────────────────────────┐
│              PostgreSQL Database                           │
│                                                            │
│  ┌──────────┐  ┌──────────────┐  ┌──────────────────┐    │
│  │  Users   │  │  Documents   │  │ Document Chunks  │    │
│  └──────────┘  └──────────────┘  └──────────────────┘    │
│                                                            │
│  • Metadata Storage                                        │
│  • Status Tracking                                         │
│  • Chunk Storage                                           │
└────────────────────────────────────────────────────────────┘
           │
           ▼
┌────────────────────────────────────────────────────────────┐
│              File System (Persistent Volume)               │
│                                                            │
│              • Raw Document Storage                        │
└────────────────────────────────────────────────────────────┘
```

### Component Flow

1. **Client Request Flow**:
   - User authenticates → Receives JWT token
   - User uploads document → API validates and stores file
   - API returns immediately with document ID and "pending" status
   - Processing happens asynchronously

2. **Processing Flow**:
   - API queues document processing task in Redis
   - Celery worker picks up task
   - Worker extracts text and creates chunks
   - Worker updates document status in database
   - On failure: Worker retries with exponential backoff

3. **Query Flow**:
   - User queries document status → API reads from database
   - User lists documents → API returns metadata with chunk counts
   - User views chunks → API returns document with all chunks

---

## Entity-Relationship Diagram

```
┌─────────────────────────┐
│        Users            │
├─────────────────────────┤
│ PK  id (INT)            │
│     username (VARCHAR)  │◄────┐
│     email (VARCHAR)     │     │
│     hashed_password     │     │
│     created_at          │     │
└─────────────────────────┘     │
                                │ 1:N
                                │
┌─────────────────────────────────────┐
│           Documents                 │
├─────────────────────────────────────┤
│ PK  id (INT)                        │
│ FK  user_id (INT)                   │◄────┐
│     filename (VARCHAR)              │     │
│     file_path (VARCHAR)             │     │
│     file_type (VARCHAR)             │     │
│     file_size (INT)                 │     │
│     status (ENUM)                   │     │ 1:N
│         - pending                   │     │
│         - processing                │     │
│         - completed                 │     │
│         - failed                    │     │
│     error_message (TEXT)            │     │
│     chunk_count (INT)               │     │
│     uploaded_at (TIMESTAMP)         │     │
│     processed_at (TIMESTAMP)        │     │
└─────────────────────────────────────┘     │
                                            │
┌────────────────────────────────────────────┐
│        Document Chunks                     │
├────────────────────────────────────────────┤
│ PK  id (INT)                               │
│ FK  document_id (INT)                      │
│     chunk_index (INT)                      │
│     content (TEXT)                         │
│     char_count (INT)                       │
│     created_at (TIMESTAMP)                 │
└────────────────────────────────────────────┘

Relationships:
- Users → Documents: One-to-Many (user_id FK)
- Documents → DocumentChunks: One-to-Many (document_id FK, with cascade delete)
```

---

## Key Design Decisions

### 1. Processing Trigger and Coordination

**Decision**: Use Celery with Redis for asynchronous task processing

**Rationale**:
- **Non-blocking API**: Upload endpoint returns immediately after storing file and metadata
- **Scalability**: Workers can be scaled independently from API servers
- **Reliability**: Built-in retry mechanism with exponential backoff
- **Monitoring**: Celery provides task tracking and result storage

**Implementation**:
```python
# API enqueues task after saving document
process_document_task.delay(document.id)

# Worker processes task asynchronously
@celery_app.task(bind=True, max_retries=3)
def process_document_task(self, document_id):
    # Extract text, chunk, and save
```

**Alternatives Considered**:
- Background threads: Not scalable across multiple servers
- AWS Lambda: Adds cloud dependency, cold starts
- Direct processing: Blocks user requests

---

### 2. State and Status Tracking

**Decision**: Use enum-based status field with timestamps

**Statuses**:
- `PENDING`: Document uploaded, queued for processing
- `PROCESSING`: Worker actively processing document
- `COMPLETED`: Successfully processed with chunks stored
- `FAILED`: Processing failed after retries

**Fields for Observability**:
- `uploaded_at`: When document was uploaded
- `processed_at`: When processing completed
- `error_message`: Details if processing failed
- `chunk_count`: Number of chunks created

**Benefits**:
- Users can track progress in real-time
- Clear visibility into system state
- Error messages help with debugging
- Timestamps enable SLA monitoring

---

### 3. Failure Handling, Retries, and Idempotency

#### Failure Handling

**Retry Strategy**:
- Celery task configured with `max_retries=3`
- Exponential backoff: 2^retry_count seconds
- After max retries, document marked as `FAILED` with error message

**Graceful Degradation**:
```python
try:
    # Process document
    document.status = DocumentStatus.COMPLETED
except Exception as e:
    document.status = DocumentStatus.FAILED
    document.error_message = str(e)
    self.retry(exc=e, countdown=2 ** self.request.retries)
```

#### Idempotency

**Document Processing**:
- Each task operates on a specific document ID
- Status check prevents duplicate processing
- Database transactions ensure atomic updates
- Chunks are cleared before reprocessing (if retrying)

**Upload Idempotency**:
- Each upload creates a new document with unique ID
- Duplicate uploads create separate documents (by design)
- Could add content hash for deduplication (future enhancement)

#### Error Scenarios Handled

1. **File read errors**: Caught and logged, status set to failed
2. **PDF parsing errors**: Handled by PyPDF2, graceful fallback
3. **Database errors**: Transaction rollback, retry
4. **Worker crashes**: Celery re-queues task
5. **Network issues**: Redis reconnection, task persistence

---

### 4. Key Trade-offs

#### 1. **Chunking Strategy**

**Chosen**: Fixed-size chunks (1000 chars) with overlap (200 chars) and sentence boundary detection

**Trade-offs**:
- ✅ Simple and predictable
- ✅ Good for general purpose retrieval
- ❌ May split semantic units
- ❌ Not optimized for specific document types

**Future**: Could implement semantic chunking or document-type-specific strategies

---

#### 2. **Storage Architecture**

**Chosen**: Raw files on disk, metadata and chunks in PostgreSQL

**Trade-offs**:
- ✅ Simple to implement
- ✅ Good for small-medium scale
- ✅ Keeps raw documents for reprocessing
- ❌ File system not horizontally scalable
- ❌ Backup complexity

**Future**: Move to object storage (S3/MinIO) for production scale

---

#### 3. **Authentication**

**Chosen**: JWT tokens with username/password

**Trade-offs**:
- ✅ Stateless, scalable
- ✅ Standard approach
- ✅ No session storage needed
- ❌ Token revocation requires additional mechanism
- ❌ No OAuth/SSO integration

**Future**: Add refresh tokens, OAuth2 providers

---

#### 4. **Chunk Storage**

**Chosen**: Store all chunks in PostgreSQL

**Trade-offs**:
- ✅ ACID guarantees
- ✅ Easy querying and relationships
- ✅ No additional infrastructure
- ❌ May not scale to millions of chunks
- ❌ Full-text search limited

**Future**: Consider vector database for semantic search, Elasticsearch for full-text search

---

#### 5. **Processing Model**

**Chosen**: Pull-based workers (Celery) vs. Event-driven (Kafka)

**Trade-offs**:
- ✅ Simpler to implement
- ✅ Built-in retry logic
- ✅ Good for moderate scale
- ❌ Less suitable for real-time streaming
- ❌ More difficult to implement complex event chains

**Future**: Consider event-driven architecture for complex workflows

---

## Scaling Considerations

### Current Architecture Supports

1. **Horizontal Scaling**:
   - API servers: Add more containers behind load balancer
   - Workers: Scale worker count independently
   - Database: Read replicas for queries

2. **Throughput**:
   - Workers process documents in parallel
   - API remains responsive under load
   - Redis handles high task throughput

### Future Enhancements for Scale

1. **Multi-region deployment**
2. **Object storage (S3) for files**
3. **Distributed caching (Redis cluster)**
4. **Database sharding by user_id**
5. **Message queue upgrades (RabbitMQ/Kafka)**
6. **CDN for document downloads**
7. **Vector database for semantic search**

---

## Frontend Architecture

### Technology Stack

- **Framework**: React 18 with Vite
- **Routing**: React Router v6
- **HTTP Client**: Axios with interceptors
- **State Management**: React Context API
- **UI Components**: Custom components with modern CSS
- **Notifications**: React Toastify
- **Icons**: Lucide React

### Component Architecture

```
App.jsx
├── AuthContext Provider (Global Auth State)
│
├── Public Routes
│   ├── Login.jsx (Authentication form)
│   └── Register.jsx (User registration)
│
└── Protected Routes
    ├── Layout.jsx (Main wrapper)
    │   └── Navbar.jsx (Navigation & user info)
    │
    ├── Dashboard.jsx (Statistics overview)
    │   └── Status Cards (Pending, Processing, Completed, Failed)
    │
    └── Documents.jsx (Document management)
        ├── DocumentUpload.jsx (Modal with drag-drop)
        └── DocumentDetails.jsx (View chunks & metadata)
```

### State Management

**Authentication State** (AuthContext):
- Current user information
- JWT token storage in localStorage
- Login/logout/register functions
- Protected route guards

**Component State**:
- Document list with refresh capability
- Upload progress tracking
- Modal visibility (upload, details)
- Loading and error states

### API Integration

**API Service** (api.js):
- Axios instance with base URL
- Request interceptor: Inject JWT token
- Response interceptor: Handle 401 errors
- Automatic token refresh on auth failure

**Endpoints Used**:
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User authentication
- `GET /api/auth/me` - Get current user
- `POST /api/documents/upload` - Upload document
- `GET /api/documents` - List user documents
- `GET /api/documents/{id}` - Get document details
- `DELETE /api/documents/{id}` - Delete document

### UI/UX Design

**Design System**:
- Purple gradient color scheme
- Card-based layouts
- Responsive design (mobile-first)
- Smooth animations and transitions
- Toast notifications for user feedback

**Key Features**:
- Drag-and-drop file upload
- Real-time document status updates (auto-refresh every 5s)
- Progress bars during upload
- Status badges (color-coded)
- Modal dialogs for upload and details
- Responsive data tables

### Development Workflow

**Local Development**:
- Vite dev server with hot-reload
- Proxy configuration to backend API
- No CORS issues in development

**Production Build**:
- Vite build optimization
- Static file serving via Nginx
- Docker containerization

### Security

- JWT tokens stored in localStorage
- Tokens automatically attached to requests
- Automatic logout on token expiration
- Protected routes with authentication guards
- CSRF protection via token-based auth

---

## Security Considerations

1. **Authentication**: JWT tokens, password hashing (bcrypt)
2. **Authorization**: Users can only access their own documents
3. **File Validation**: Type and size checks
4. **SQL Injection**: Prevented by SQLAlchemy ORM
5. **File Upload Security**: Unique filenames, size limits

---

## Monitoring and Observability

**Current**:
- Document status tracking
- Error messages logged
- Celery task monitoring

**Future**:
- Application metrics (Prometheus)
- Distributed tracing (Jaeger)
- Log aggregation (ELK stack)
- Alerting (PagerDuty)
