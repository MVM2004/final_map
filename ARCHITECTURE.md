# 🏗️ System Architecture

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                         User Interface                       │
│                    (React + Leaflet.js)                     │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │   Map View   │  │   Sidebar    │  │   Controls   │     │
│  │  - Markers   │  │  - Route     │  │  - Buttons   │     │
│  │  - Routes    │  │  - Places    │  │  - Inputs    │     │
│  │  - Tiles     │  │  - Stats     │  │  - Search    │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
└─────────────────────────────────────────────────────────────┘
                            │
                            │ HTTP/REST
                            │
┌─────────────────────────────────────────────────────────────┐
│                      Backend API Server                      │
│                   (Node.js + Express.js)                    │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │ Tile Server  │  │ Route Engine │  │ Places API   │     │
│  │  - Caching   │  │  - Haversine │  │  - CRUD      │     │
│  │  - Fetch     │  │  - A* Algo   │  │  - Search    │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
└─────────────────────────────────────────────────────────────┘
                            │
                            │ SQLite
                            │
┌─────────────────────────────────────────────────────────────┐
│                      SQLite Database                         │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │    Tiles     │  │    Routes    │  │    Places    │     │
│  │  - z,x,y     │  │  - from/to   │  │  - name      │     │
│  │  - image     │  │  - data      │  │  - lat/lon   │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
└─────────────────────────────────────────────────────────────┘
                            │
                            │ Fetch (when online)
                            │
┌─────────────────────────────────────────────────────────────┐
│                     OpenStreetMap Tiles                      │
│                    https://tile.osm.org                      │
└─────────────────────────────────────────────────────────────┘
```

## Component Breakdown

### Frontend (React)

```
src/
├── App.js                 # Main component
│   ├── MapContainer       # Leaflet map
│   ├── Sidebar            # Control panel
│   ├── RouteInfo          # Distance/time display
│   ├── SavedPlaces        # Places list
│   └── MapController      # Event handlers
├── App.css                # Styling
└── index.js               # Entry point
```

### Backend (Node.js)

```
backend/
├── server.js              # Main server
│   ├── Express app        # Web framework
│   ├── Routes             # API endpoints
│   ├── Database           # SQLite connection
│   └── Utilities          # Helper functions
└── maps.db               # SQLite database
```

## Data Flow

### Route Calculation Flow

```
1. User clicks start point
   │
   ├─→ Frontend stores coordinates
   │
2. User clicks end point
   │
   ├─→ Frontend stores coordinates
   │
3. User clicks "Get Directions"
   │
   ├─→ POST /route
   │   ├── Request: { from: {lat, lon}, to: {lat, lon} }
   │   │
   │   ├─→ Backend checks cache
   │   │   ├── Found? Return cached route
   │   │   │
   │   │   └─→ Not found?
   │   │       ├── Calculate route (Haversine)
   │   │       ├── Generate waypoints
   │   │       ├── Create instructions
   │   │       ├── Cache in database
   │   │       └── Return route
   │   │
   │   └── Response: { route, distance, duration, cached }
   │
   └─→ Frontend displays route
       ├── Draw polyline on map
       ├── Show distance/time
       ├── Display instructions
       └── Zoom to fit route
```

### Tile Caching Flow

```
1. Map needs tile (z/x/y)
   │
   ├─→ GET /tiles/:z/:x/:y
   │   │
   │   ├─→ Check database cache
   │   │   ├── Found? Return image
   │   │   │
   │   │   └─→ Not found?
   │   │       ├── Fetch from OpenStreetMap
   │   │       ├── Save to database
   │   │       └── Return image
   │   │
   │   └── PNG image response
   │
   └─→ Leaflet displays tile on map
```

## Technology Stack

### Frontend
- **React 18.2** - UI framework
- **Leaflet 1.9** - Interactive maps
- **React-Leaflet 4.2** - React bindings for Leaflet

### Backend
- **Node.js** - Runtime environment
- **Express 4.18** - Web framework
- **SQLite3 5.1** - Database
- **node-fetch 2.7** - HTTP client
- **CORS 2.8** - Cross-origin support

### Database
- **SQLite** - Embedded database
  - Tiles table (BLOB storage)
  - Places table (location data)
  - Cached routes table (JSON storage)

### External Services
- **OpenStreetMap** - Map tile provider

## Deployment Architecture

### Development
```
localhost:3000 (Frontend) ←→ localhost:5000 (Backend)
                                    ↓
                              SQLite Database
```

### Production
```
Frontend (Netlify/Vercel)
    ↓ HTTPS
Backend (Heroku/AWS/DigitalOcean)
    ↓ SQLite/PostgreSQL
Database
```

## Offline Mode

```
┌─────────────────────────┐
│  Initial Online Visit   │
│  - Download tiles       │
│  - Cache in database    │
└───────────┬─────────────┘
            │
            ↓
┌─────────────────────────┐
│   Subsequent Visits     │
│  - Check cache first    │
│  - Use cached tiles     │
│  - Calculate routes     │
│  - No internet needed   │
└─────────────────────────┘
```

## Security Architecture

### Current (v1.0)
```
Frontend ─HTTP─> Backend ─SQL─> Database
   │
   └─> No authentication
   └─> CORS: Allow all
```

### Recommended (Production)
```
Frontend ─HTTPS─> Backend ─SQL─> Database
   │                  │
   └─> JWT Token      ├─> Rate limiting
                      ├─> Input validation
                      ├─> CORS: Specific origin
                      └─> API key required
```

## Performance Optimization

### Caching Strategy
1. **Tile Caching**
   - SQLite BLOB storage
   - Indexed by (z, x, y)
   - Persistent across sessions

2. **Route Caching**
   - JSON storage
   - Fuzzy matching (~0.001° tolerance)
   - TTL: Unlimited (manual clear)

3. **Frontend Caching**
   - Browser cache
   - Service Workers (future)
   - LocalStorage (future)

## Scalability Considerations

### Current Limits
- Single SQLite file
- No load balancing
- No CDN

### Scale-up Path
1. Move to PostgreSQL
2. Add Redis for caching
3. Implement CDN for tiles
4. Add load balancer
5. Horizontal scaling with replicas

## Monitoring & Logging

### Current
- Console logs
- Basic error handling

### Recommended
- Application logging (Winston)
- Error tracking (Sentry)
- Performance monitoring (New Relic)
- Database monitoring
- API analytics

---

*Architecture subject to change as features are added*
