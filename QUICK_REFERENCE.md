# 🚀 Quick Reference Card

## Installation

```bash
# Linux/Mac
chmod +x setup.sh
./setup.sh

# Windows
setup.bat

# Manual
cd backend && npm install
cd ../frontend && npm install
```

## Running the App

```bash
# Terminal 1 - Backend
cd backend
npm start

# Terminal 2 - Frontend
cd frontend
npm start
```

## URLs

- **Frontend:** http://localhost:3000
- **Backend:** http://localhost:5000
- **Health Check:** http://localhost:5000/health

## Basic Usage

1. **Set Start Point:** Click on map → Green marker
2. **Set End Point:** Click again → Red marker
3. **Get Route:** Click "Get Directions" button
4. **View Details:** See distance & time in sidebar
5. **Save Place:** Click marker → "Save Location"

## Keyboard Shortcuts

- **+/-:** Zoom in/out
- **Click:** Place marker
- **Drag:** Pan map
- **Esc:** Clear selection (future)

## API Endpoints

```bash
# Health check
GET /health

# Get map tile
GET /tiles/:z/:x/:y

# Calculate route
POST /route
Body: { "from": {"lat": 40.7, "lon": -74}, "to": {"lat": 34, "lon": -118} }

# Get all places
GET /places

# Save place
POST /places
Body: { "name": "Home", "lat": 40.7, "lon": -74 }

# Search places
GET /search?q=park

# Download area
POST /download-area
Body: { "bounds": {...}, "zoom": 13 }
```

## Project Structure

```
offline-maps-system/
├── backend/           # Node.js server
│   ├── server.js     # Main server
│   ├── package.json  # Dependencies
│   └── maps.db       # SQLite database
├── frontend/         # React app
│   ├── src/
│   │   ├── App.js   # Main component
│   │   └── App.css  # Styles
│   └── public/
└── README.md         # Documentation
```

## Common Commands

```bash
# Install all dependencies
npm run install-all

# Start backend only
npm run start-backend

# Start frontend only
npm run start-frontend

# Build for production
cd frontend && npm run build

# Reset database
rm backend/maps.db
```

## Environment Variables

### Backend (.env)
```env
PORT=5000
DB_PATH=./maps.db
DEFAULT_SPEED_KMH=50
```

### Frontend (.env)
```env
REACT_APP_API_URL=http://localhost:5000
REACT_APP_DEFAULT_ZOOM=5
```

## Troubleshooting

### Port Already in Use
```bash
# Kill process on port 5000
lsof -ti:5000 | xargs kill -9

# Kill process on port 3000
lsof -ti:3000 | xargs kill -9
```

### Module Not Found
```bash
rm -rf node_modules package-lock.json
npm install
```

### Map Not Loading
- Check backend is running
- Open browser console (F12)
- Check network tab
- Verify API URL in frontend/.env

### Database Error
```bash
rm backend/maps.db
# Restart backend
```

## File Locations

- **Tiles Cache:** `backend/maps.db`
- **Logs:** Terminal output
- **Config:** `.env` files
- **Build:** `frontend/build/`

## Features Overview

✅ **Available**
- Interactive map
- Route calculation
- Distance/time display
- Offline mode
- Save places
- Turn-by-turn directions

⏳ **Coming Soon**
- Address search
- Multiple routes
- Walking/cycling modes
- Export to GPX

## Performance Tips

1. Cache tiles before going offline
2. Use route cache for repeated queries
3. Limit saved places to 50-100
4. Clear old cache periodically
5. Use moderate zoom levels (10-15)

## Resources

- **Docs:** README.md
- **Setup:** SETUP_GUIDE.md
- **API:** API_DOCUMENTATION.md
- **Features:** FEATURES.md
- **Architecture:** ARCHITECTURE.md

## Support

- Check documentation first
- Review error messages in console
- Ensure both servers are running
- Verify Node.js version (14+)

## Version Info

- **Current:** v1.0.0
- **Node.js:** 14+
- **React:** 18.2
- **Leaflet:** 1.9

## License

MIT License - Free to use and modify

---

**Last Updated:** February 2026

*Keep this card handy for quick reference!*
