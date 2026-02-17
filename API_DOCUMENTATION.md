# 📡 API Documentation

Complete API reference for the Offline Maps System backend.

## Base URL

```
http://localhost:5000
```

## Authentication

Currently, no authentication is required. For production, implement JWT or API keys.

---

## Endpoints

### 1. Health Check

Check if the server is running.

**Endpoint:** `GET /health`

**Response:**
```json
{
  "status": "ok",
  "timestamp": 1707654321000
}
```

---

### 2. Get Map Tile

Fetch a map tile (automatically cached).

**Endpoint:** `GET /tiles/:z/:x/:y`

**Parameters:**
- `z` (number): Zoom level (0-19)
- `x` (number): Tile X coordinate
- `y` (number): Tile Y coordinate

**Example:**
```
GET /tiles/13/2412/3078
```

**Response:**
- Content-Type: `image/png`
- Body: PNG image data

**Notes:**
- Tiles are cached in SQLite database
- First request fetches from OpenStreetMap
- Subsequent requests serve from cache
- Respects OpenStreetMap tile usage policy

---

### 3. Calculate Route

Calculate a route between two points.

**Endpoint:** `POST /route`

**Request Body:**
```json
{
  "from": {
    "lat": 40.7128,
    "lon": -74.0060
  },
  "to": {
    "lat": 34.0522,
    "lon": -118.2437
  }
}
```

**Response:**
```json
{
  "route": {
    "distance": 3936000,
    "duration": 283056,
    "waypoints": [
      [40.7128, -74.0060],
      [40.3187, -77.0423],
      [39.9246, -80.0787],
      ...
      [34.0522, -118.2437]
    ],
    "instructions": [
      {
        "distance": 3936000,
        "instruction": "Head west on your route",
        "duration": 283056
      },
      {
        "distance": 0,
        "instruction": "You have arrived at your destination",
        "duration": 0
      }
    ]
  },
  "distance": 3936000,
  "duration": 283056,
  "cached": false
}
```

**Fields:**
- `distance` (number): Total distance in meters
- `duration` (number): Estimated time in seconds
- `waypoints` (array): Array of [lat, lon] coordinates
- `instructions` (array): Turn-by-turn directions
- `cached` (boolean): Whether route was served from cache

**Error Responses:**

```json
// Missing coordinates
{
  "error": "Invalid coordinates"
}

// Database error
{
  "error": "Database error"
}
```

**Status Codes:**
- `200`: Success
- `400`: Bad request (invalid coordinates)
- `500`: Server error

---

### 4. Get All Places

Retrieve all saved places.

**Endpoint:** `GET /places`

**Response:**
```json
{
  "places": [
    {
      "id": 1,
      "name": "Home",
      "lat": 40.7128,
      "lon": -74.0060,
      "type": "saved"
    },
    {
      "id": 2,
      "name": "Office",
      "lat": 40.7580,
      "lon": -73.9855,
      "type": "work"
    }
  ]
}
```

**Status Codes:**
- `200`: Success
- `500`: Database error

---

### 5. Save Place

Save a new place.

**Endpoint:** `POST /places`

**Request Body:**
```json
{
  "name": "Central Park",
  "lat": 40.7829,
  "lon": -73.9654,
  "type": "park"
}
```

**Fields:**
- `name` (string, required): Place name
- `lat` (number, required): Latitude
- `lon` (number, required): Longitude
- `type` (string, optional): Place category

**Response:**
```json
{
  "id": 3,
  "name": "Central Park",
  "lat": 40.7829,
  "lon": -73.9654,
  "type": "park"
}
```

**Error Response:**
```json
{
  "error": "Missing required fields"
}
```

**Status Codes:**
- `200`: Success
- `400`: Missing required fields
- `500`: Database error

---

### 6. Search Places

Search for saved places by name.

**Endpoint:** `GET /search`

**Query Parameters:**
- `q` (string, required): Search query

**Example:**
```
GET /search?q=park
```

**Response:**
```json
{
  "results": [
    {
      "id": 3,
      "name": "Central Park",
      "lat": 40.7829,
      "lon": -73.9654,
      "type": "park"
    },
    {
      "id": 5,
      "name": "Battery Park",
      "lat": 40.7033,
      "lon": -74.0170,
      "type": "park"
    }
  ]
}
```

**Notes:**
- Case-insensitive search
- Partial matching supported
- Limited to 10 results
- Returns empty array if no matches

**Status Codes:**
- `200`: Success
- `400`: Missing query parameter
- `500`: Database error

---

### 7. Download Area

Request tiles for offline use in a specific area.

**Endpoint:** `POST /download-area`

**Request Body:**
```json
{
  "bounds": {
    "north": 40.8,
    "south": 40.6,
    "east": -73.9,
    "west": -74.1
  },
  "zoom": 13
}
```

**Fields:**
- `bounds` (object, required): Bounding box
  - `north` (number): Northern latitude
  - `south` (number): Southern latitude
  - `east` (number): Eastern longitude
  - `west` (number): Western longitude
- `zoom` (number, required): Zoom level (1-19)

**Response:**
```json
{
  "message": "Download initiated",
  "totalTiles": 256,
  "tiles": [
    { "z": 13, "x": 2411, "y": 3078 },
    { "z": 13, "x": 2411, "y": 3079 },
    ...
  ]
}
```

**Notes:**
- Tiles are downloaded asynchronously
- Large areas may take time to complete
- Consider zoom level vs. area size trade-off

**Recommended Zoom Levels:**
- 13-15: City/neighborhood level
- 10-12: Regional level
- 5-9: Country/state level

**Status Codes:**
- `200`: Success
- `400`: Missing bounds or zoom
- `500`: Server error

---

## Data Models

### Tile
```typescript
interface Tile {
  z: number;        // Zoom level
  x: number;        // X coordinate
  y: number;        // Y coordinate
  tile: Buffer;     // PNG image data
  timestamp: number; // Unix timestamp
}
```

### Place
```typescript
interface Place {
  id: number;       // Auto-increment ID
  name: string;     // Place name
  lat: number;      // Latitude
  lon: number;      // Longitude
  type: string;     // Category/type
}
```

### Route
```typescript
interface Route {
  distance: number;           // Meters
  duration: number;           // Seconds
  waypoints: [number, number][]; // [lat, lon] pairs
  instructions: Instruction[];
}

interface Instruction {
  distance: number;    // Meters
  instruction: string; // Human-readable direction
  duration: number;    // Seconds
}
```

### Cached Route
```typescript
interface CachedRoute {
  id: number;
  from_lat: number;
  from_lon: number;
  to_lat: number;
  to_lon: number;
  route_data: string;  // JSON string
  distance: number;
  duration: number;
  timestamp: number;
}
```

---

## Rate Limits

**Current:** No rate limiting

**Recommended for Production:**
- Tiles: 100 requests/minute per IP
- Routes: 20 requests/minute per IP
- Search: 30 requests/minute per IP
- Downloads: 5 requests/hour per IP

---

## Error Handling

All endpoints may return the following errors:

### 400 Bad Request
```json
{
  "error": "Invalid coordinates"
}
```

### 404 Not Found
```json
{
  "error": "Tile not found"
}
```

### 500 Internal Server Error
```json
{
  "error": "Database error"
}
```

---

## CORS Configuration

**Current:** Allows all origins

**For Production:**
```javascript
app.use(cors({
  origin: 'https://your-domain.com',
  credentials: true
}));
```

---

## Examples

### JavaScript (Fetch API)

```javascript
// Calculate route
const calculateRoute = async () => {
  const response = await fetch('http://localhost:5000/route', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      from: { lat: 40.7128, lon: -74.0060 },
      to: { lat: 34.0522, lon: -118.2437 }
    })
  });
  
  const data = await response.json();
  console.log('Distance:', data.distance, 'meters');
  console.log('Duration:', data.duration, 'seconds');
};
```

### Python (requests)

```python
import requests

# Save a place
response = requests.post('http://localhost:5000/places', json={
    'name': 'Favorite Restaurant',
    'lat': 40.7489,
    'lon': -73.9680,
    'type': 'restaurant'
})

print(response.json())
```

### cURL

```bash
# Search places
curl "http://localhost:5000/search?q=park"

# Get health status
curl http://localhost:5000/health

# Calculate route
curl -X POST http://localhost:5000/route \
  -H "Content-Type: application/json" \
  -d '{
    "from": {"lat": 40.7128, "lon": -74.0060},
    "to": {"lat": 34.0522, "lon": -118.2437}
  }'
```

---

## WebSocket Support

**Status:** Not implemented

**Future Enhancement:**
- Real-time route updates
- Live location sharing
- Collaborative mapping

---

## Versioning

**Current Version:** 1.0.0

**API Versioning:** Not implemented

**Future:**
```
/api/v1/route
/api/v2/route
```

---

## OpenStreetMap Attribution

When using map tiles, you must:
- Provide attribution to © OpenStreetMap contributors
- Follow the usage policy
- Respect rate limits
- Cache tiles appropriately

**Attribution Text:**
```
© OpenStreetMap contributors
```

**Usage Policy:**
https://operations.osmfoundation.org/policies/tiles/

---

**Last Updated:** February 2026
