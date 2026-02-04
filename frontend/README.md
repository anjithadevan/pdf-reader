# React Frontend Documentation

## Overview

The React.js frontend provides a modern, user-friendly interface for the Document Knowledge Service. Built with React 18, Vite, and a custom CSS design system, it offers a seamless experience for document management.

## Features

### 🔐 Authentication
- User registration with validation
- Secure login with JWT tokens
- Auto-redirect based on auth status
- Persistent sessions

### 📄 Document Management
- Upload documents (PDF/TXT, up to 20MB)
- Drag-and-drop file upload
- Real-time processing status
- View document details and chunks
- Delete documents
- Auto-refresh for processing documents

### 📊 Dashboard
- Overview statistics
- Document status breakdown
- Visual status indicators

### 🎨 UI/UX Features
- Gradient purple theme
- Responsive design
- Loading states
- Toast notifications
- Modal dialogs
- Empty states
- Progress indicators

## Technology Stack

- **React 18** - UI library
- **Vite** - Build tool and dev server
- **React Router v6** - Client-side routing
- **Axios** - HTTP client
- **React Toastify** - Toast notifications
- **Lucide React** - Icon library
- **Custom CSS** - Styling (no framework bloat)

## Project Structure

```
frontend/
├── public/
├── src/
│   ├── components/
│   │   ├── Layout.jsx           # Main layout with navbar
│   │   ├── Navbar.jsx           # Navigation bar
│   │   ├── DocumentUpload.jsx   # Upload modal
│   │   └── DocumentDetails.jsx  # Details modal with chunks
│   ├── contexts/
│   │   └── AuthContext.jsx      # Auth state management
│   ├── pages/
│   │   ├── Login.jsx            # Login page
│   │   ├── Register.jsx         # Registration page
│   │   ├── Dashboard.jsx        # Dashboard page
│   │   └── Documents.jsx        # Documents list page
│   ├── services/
│   │   └── api.js               # API service layer
│   ├── App.jsx                  # Main app component
│   ├── main.jsx                 # Entry point
│   └── index.css                # Global styles
├── index.html
├── package.json
├── vite.config.js
└── Dockerfile
```

## Getting Started

### Local Development (Without Docker)

1. **Install dependencies:**
   ```bash
   cd frontend
   npm install
   ```

2. **Start dev server:**
   ```bash
   npm run dev
   ```

3. **Access the app:**
   Open http://localhost:3000

### Docker Development

The frontend is included in the docker-compose setup:

```bash
docker-compose up -d
```

Access at: http://localhost:3000

## Component Guide

### Pages

#### Login (`src/pages/Login.jsx`)
- Username/password form
- Links to registration
- Auto-redirect if authenticated

#### Register (`src/pages/Register.jsx`)
- User registration form
- Form validation
- Password confirmation
- Link to login

#### Dashboard (`src/pages/Dashboard.jsx`)
- Statistics cards
- Status breakdown
- Visual overview

#### Documents (`src/pages/Documents.jsx`)
- Document list table
- Upload button
- Refresh functionality
- Auto-refresh for processing docs
- Actions (view, delete)

### Components

#### Layout (`src/components/Layout.jsx`)
- Wraps authenticated pages
- Includes navbar
- Content container

#### Navbar (`src/components/Navbar.jsx`)
- Branding
- Navigation links
- User info
- Logout button

#### DocumentUpload (`src/components/DocumentUpload.jsx`)
- Modal dialog
- Drag-and-drop zone
- File validation
- Upload progress
- Success/error handling

#### DocumentDetails (`src/components/DocumentDetails.jsx`)
- Modal dialog
- Document metadata
- Chunk display
- Scrollable chunk list

### Context

#### AuthContext (`src/contexts/AuthContext.jsx`)
- Global auth state
- Login/logout functions
- Register function
- Token management
- Local storage persistence

### Services

#### API Service (`src/services/api.js`)
- Axios instance with interceptors
- Auth endpoints
- Document endpoints
- Token injection
- Error handling

## API Integration

The frontend communicates with the backend API via proxy configuration:

```javascript
// vite.config.js
proxy: {
  '/api': {
    target: 'http://api:8000',
    changeOrigin: true,
    rewrite: (path) => path.replace(/^\/api/, '')
  }
}
```

All API calls use `/api` prefix which is proxied to the backend.

## Styling

### Design System

The app uses a custom CSS design system with:

- **Colors:**
  - Primary: Purple gradient (#667eea to #764ba2)
  - Success: Green (#10b981)
  - Error: Red (#ef4444)
  - Warning: Yellow (#f59e0b)
  - Info: Blue (#3b82f6)

- **Components:**
  - Cards
  - Buttons (primary, secondary, danger)
  - Forms
  - Badges
  - Tables
  - Modals
  - Empty states

### Responsive Design

The app is fully responsive with breakpoints:
- Desktop: > 768px
- Mobile: < 768px

## State Management

### Auth State
Managed by AuthContext:
- User object
- JWT token
- Login/logout functions
- Persistent via localStorage

### Document State
Managed locally in components:
- Document list
- Selected document
- Upload state
- Loading states

## Features in Detail

### File Upload

**Validation:**
- File type: PDF or TXT only
- File size: Max 20MB
- Visual feedback for errors

**Upload Process:**
1. User selects file (click or drag-drop)
2. File is validated
3. Upload starts with progress bar
4. Success notification
5. Document appears in list with "pending" status

**Auto-refresh:**
- Every 5 seconds if pending/processing docs exist
- Stops when all docs are completed/failed

### Document Status

Status badges with colors:
- 🟡 **Pending** - Yellow (queued)
- 🔵 **Processing** - Blue (in progress)
- 🟢 **Completed** - Green (done)
- 🔴 **Failed** - Red (error)

### Toast Notifications

Toasts for:
- Login success/failure
- Registration success/failure
- Upload success/failure
- Delete success/failure
- API errors

## Environment Variables

No environment variables needed for development. The proxy handles API routing.

For production:
```env
VITE_API_URL=https://your-api-domain.com
```

Then update API service to use `import.meta.env.VITE_API_URL`

## Building for Production

```bash
npm run build
```

Output in `dist/` directory.

Preview production build:
```bash
npm run preview
```

## Docker Configuration

**Dockerfile:**
- Node 18 Alpine base
- Installs dependencies
- Copies source code
- Runs dev server

**docker-compose.yml:**
- Mounts source for hot-reload
- Exposes port 3000
- Depends on API service

## Development Tips

### Hot Reload
Vite provides instant hot module replacement (HMR). Changes appear immediately without refresh.

### Debugging
- Use React DevTools browser extension
- Console logs in browser DevTools
- Network tab for API calls

### Adding New Features

1. **New Page:**
   - Create in `src/pages/`
   - Add route in `App.jsx`
   - Add navigation in `Navbar.jsx`

2. **New Component:**
   - Create in `src/components/`
   - Import and use in pages

3. **New API Endpoint:**
   - Add function in `src/services/api.js`
   - Use in components with try/catch

## Security

- JWT tokens stored in localStorage
- Tokens included in all authenticated requests
- Auto-logout on 401 responses
- CORS configured on backend
- XSS protection via React's escaping
- No sensitive data in localStorage

## Performance

- Code splitting with React Router
- Lazy loading potential for large components
- Debounced auto-refresh
- Minimal re-renders with React context
- Vite's optimized build

## Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## Troubleshooting

### "Cannot connect to API"
- Ensure backend is running
- Check proxy configuration
- Verify CORS settings

### "Login fails"
- Check backend logs
- Verify credentials
- Clear localStorage and retry

### "Upload fails"
- Check file type/size
- Ensure backend storage is writable
- Check worker logs

### Styles not loading
- Hard refresh (Ctrl+Shift+R)
- Clear browser cache
- Check console for errors

## Future Enhancements

- [ ] Dark mode toggle
- [ ] Chunk search functionality
- [ ] Batch document upload
- [ ] Export chunks to file
- [ ] Document preview
- [ ] Advanced filters/sorting
- [ ] Pagination for large lists
- [ ] WebSocket for real-time updates
- [ ] Drag-and-drop to reorder
- [ ] Document sharing
- [ ] User settings page
- [ ] i18n (internationalization)

## Contributing

When adding features:
1. Follow existing code style
2. Use functional components with hooks
3. Add proper error handling
4. Update this documentation
5. Test on mobile viewports

## License

MIT License - Same as backend

---

**Frontend URL:** http://localhost:3000
**Backend API:** http://localhost:8000
**API Docs:** http://localhost:8000/docs
