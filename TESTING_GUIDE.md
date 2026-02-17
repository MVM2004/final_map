# 🧪 Testing & Verification Guide

This guide helps you verify that the Offline Maps System is working correctly.

## Pre-Installation Tests

### 1. System Requirements Check

```bash
# Check Node.js version (should be 14+)
node --version
# Expected: v14.x.x or higher

# Check npm version
npm --version
# Expected: 6.x.x or higher

# Check available disk space (need ~500MB)
df -h .
```

## Installation Verification

### 2. Backend Installation

```bash
cd backend
npm install
# Expected: No errors, ~47 packages installed

# Verify key dependencies
npm list express sqlite3 cors
# Expected: All three packages listed
```

### 3. Frontend Installation

```bash
cd frontend
npm install
# Expected: No errors, ~1400+ packages installed

# Verify key dependencies
npm list react leaflet react-leaflet
# Expected: All three packages listed
```

## Startup Verification

### 4. Backend Server

```bash
cd backend
npm start
```

**Expected Console Output:**
```
Database connected
Database tables initialized
🗺️  Offline Maps Backend running on http://localhost:5000
```

**Test Health Endpoint:**
```bash
curl http://localhost:5000/health
# Expected: {"status":"ok","timestamp":...}
```

### 5. Frontend Server

```bash
cd frontend
npm start
```

**Expected Console Output:**
```
Compiled successfully!
You can now view offline-maps-frontend in the browser.
  Local:            http://localhost:3000
```

**Browser Should:**
- Auto-open to http://localhost:3000
- Display map interface
- Show no console errors

## Functional Testing

### 6. Map Display Test

**Steps:**
1. Open http://localhost:3000
2. Observe the map

**Expected Results:**
- ✅ Map tiles load and display
- ✅ Zoom controls visible
- ✅ Can zoom in/out
- ✅ Can pan/drag map
- ✅ Dark theme UI visible
- ✅ Sidebar visible on left

**Troubleshooting:**
- If tiles don't load: Check backend is running
- If blank screen: Check browser console (F12)

### 7. Marker Placement Test

**Steps:**
1. Click anywhere on the map
2. Click somewhere else on the map

**Expected Results:**
- ✅ First click: Green marker appears (Start)
- ✅ Second click: Red marker appears (End)
- ✅ Coordinates displayed in sidebar
- ✅ Both markers have popups on click
- ✅ Clear buttons (✕) work

### 8. Route Calculation Test

**Steps:**
1. Place start marker (click map)
2. Place end marker (click map)
3. Click "Get Directions" button

**Expected Results:**
- ✅ Blue route line appears on map
- ✅ Map zooms to fit entire route
- ✅ Distance displayed (e.g., "123.45 km")
- ✅ Duration displayed (e.g., "2h 30m")
- ✅ Route info panel appears
- ✅ Turn-by-turn section visible

**Test Cases:**

#### Short Route Test
```
Start: 40.7128, -74.0060 (New York)
End:   40.7580, -73.9855 (Times Square)
Expected Distance: ~5-6 km
Expected Duration: ~6-7 minutes
```

#### Medium Route Test
```
Start: 34.0522, -118.2437 (Los Angeles)
End:   37.7749, -122.4194 (San Francisco)
Expected Distance: ~550-600 km
Expected Duration: ~11-12 hours
```

### 9. Save Place Test

**Steps:**
1. Click on a marker
2. Click "Save Location" in popup
3. Enter a name (e.g., "Test Place")
4. Click OK

**Expected Results:**
- ✅ Success alert shown
- ✅ Place appears in "Saved Places" list
- ✅ Place has name and A/B buttons
- ✅ Clicking A sets as start point
- ✅ Clicking B sets as end point

### 10. Clear Route Test

**Steps:**
1. Calculate a route
2. Click "Clear Route" button

**Expected Results:**
- ✅ Both markers removed
- ✅ Route line removed
- ✅ Route info panel disappears
- ✅ Sidebar resets to initial state

## API Testing

### 11. Tile Endpoint Test

```bash
# Test tile fetch
curl -I http://localhost:5000/tiles/13/2412/3078

# Expected:
# HTTP/1.1 200 OK
# Content-Type: image/png
```

### 12. Route Endpoint Test

```bash
curl -X POST http://localhost:5000/route \
  -H "Content-Type: application/json" \
  -d '{
    "from": {"lat": 40.7128, "lon": -74.0060},
    "to": {"lat": 34.0522, "lon": -118.2437}
  }'

# Expected: JSON response with route data
```

### 13. Places Endpoint Test

```bash
# Create place
curl -X POST http://localhost:5000/places \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Location",
    "lat": 40.7128,
    "lon": -74.0060,
    "type": "test"
  }'

# Get all places
curl http://localhost:5000/places

# Search places
curl "http://localhost:5000/search?q=test"
```

## Database Testing

### 14. Database Creation Test

```bash
# Check if database file exists
ls -lh backend/maps.db

# Expected: File exists, size > 0 bytes

# Check database structure (requires sqlite3 CLI)
sqlite3 backend/maps.db ".tables"

# Expected: tiles, places, cached_routes
```

### 15. Tile Caching Test

**Steps:**
1. Navigate to a new area on map
2. Wait for tiles to load
3. Refresh browser (F5)
4. Navigate to same area

**Expected Results:**
- ✅ First time: Tiles load from OpenStreetMap
- ✅ Second time: Tiles load instantly from cache
- ✅ Database file size increases
- ✅ Works offline after caching

## Offline Mode Testing

### 16. Offline Functionality Test

**Steps:**
1. Navigate around map (cache tiles)
2. Stop backend server (Ctrl+C)
3. Refresh frontend

**Expected Results:**
- ✅ "Offline Mode" badge appears
- ✅ Previously viewed tiles still work
- ✅ New tiles show "Tile not found" (expected)
- ✅ Can still view cached routes
- ✅ Cannot calculate new routes

**To Restore:**
```bash
cd backend
npm start
```

## Performance Testing

### 17. Load Time Test

**Metrics to Check:**
- Frontend load: < 3 seconds
- Map tiles load: < 1 second per tile
- Route calculation: < 2 seconds
- Save place: < 500ms

**Tools:**
- Browser DevTools (F12 → Network tab)
- Lighthouse audit (F12 → Lighthouse tab)

### 18. Database Size Test

```bash
# Check database size after some use
du -h backend/maps.db

# Typical sizes:
# Empty: ~100 KB
# Light use: ~10 MB
# Moderate use: ~100 MB
# Heavy use: ~500 MB
```

## Browser Compatibility Testing

### 19. Cross-Browser Test

Test in multiple browsers:

- ✅ Chrome (latest)
- ✅ Firefox (latest)
- ✅ Safari (latest)
- ✅ Edge (latest)

**Each browser should:**
- Display map correctly
- All features work
- No console errors
- Responsive on different screen sizes

## Mobile Testing

### 20. Responsive Design Test

**Test on:**
- Desktop (1920x1080)
- Tablet (768x1024)
- Mobile (375x667)

**Expected Results:**
- ✅ Layout adjusts for screen size
- ✅ Touch gestures work (tap, pinch, drag)
- ✅ Sidebar stacks on mobile
- ✅ All buttons accessible
- ✅ Text readable without zoom

## Error Handling Testing

### 21. Invalid Input Test

**Test Cases:**

1. **Calculate route without markers:**
   - Click "Get Directions" with no markers
   - Expected: Alert message shown

2. **Invalid coordinates:**
   ```bash
   curl -X POST http://localhost:5000/route \
     -H "Content-Type: application/json" \
     -d '{"from": {}, "to": {}}'
   # Expected: 400 Bad Request
   ```

3. **Backend offline:**
   - Stop backend
   - Try to calculate route
   - Expected: Error message, offline badge shown

## Security Testing (Basic)

### 22. CORS Test

```bash
# Should allow requests from frontend origin
curl -H "Origin: http://localhost:3000" \
     -H "Access-Control-Request-Method: POST" \
     -X OPTIONS http://localhost:5000/route

# Expected: CORS headers in response
```

### 23. SQL Injection Test

```bash
# Try SQL injection in place name
curl -X POST http://localhost:5000/places \
  -H "Content-Type: application/json" \
  -d '{
    "name": "'; DROP TABLE places; --",
    "lat": 40.7128,
    "lon": -74.0060
  }'

# Expected: Place saved without executing SQL
```

## Test Results Checklist

### ✅ All Tests Passing Checklist

- [ ] Node.js and npm installed
- [ ] Backend dependencies installed
- [ ] Frontend dependencies installed
- [ ] Backend server starts without errors
- [ ] Frontend server starts without errors
- [ ] Health endpoint responds
- [ ] Map displays correctly
- [ ] Can place start marker
- [ ] Can place end marker
- [ ] Route calculation works
- [ ] Distance displayed correctly
- [ ] Time displayed correctly
- [ ] Can save places
- [ ] Saved places appear in list
- [ ] Can use saved places as start/end
- [ ] Clear route works
- [ ] Tile caching works
- [ ] Offline mode works
- [ ] Database created successfully
- [ ] API endpoints respond correctly
- [ ] Cross-browser compatible
- [ ] Mobile responsive
- [ ] Error handling works

## Automated Testing (Future)

**Planned Tests:**
```bash
# Unit tests
npm test

# E2E tests
npm run test:e2e

# Coverage
npm run test:coverage
```

## Bug Reporting

If any test fails:

1. Note which test failed
2. Check terminal output for errors
3. Check browser console (F12)
4. Verify backend is running
5. Verify correct Node.js version
6. Try clearing cache and restarting

**Report Template:**
```
Test: [Test Number and Name]
Expected: [What should happen]
Actual: [What actually happened]
Environment: [OS, Node version, Browser]
Steps to Reproduce:
1. 
2. 
3. 

Error Messages:
[Paste any error messages]
```

---

## Testing Summary

**Total Tests:** 23
**Required for Basic Functionality:** Tests 1-10
**Required for Production:** All tests
**Recommended Test Frequency:** After each code change

---

**Last Updated:** February 2026
