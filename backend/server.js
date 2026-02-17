const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fetch = require('node-fetch');

const app = express();
const PORT = 5002;

// Middleware
app.use(cors({ origin: '*' })); // Explicitly allow all for connectivity probes
app.use(express.json());

// Request logging middleware
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url} - ${res.statusCode} (${duration}ms)`);
  });
  next();
});

// Initialize SQLite database
const db = new sqlite3.Database('./maps.db', (err) => {
  if (err) {
    console.error('Error opening database:', err);
  } else {
    console.log('Database connected');
    initDatabase();
  }
});

// Create tables for storing map tiles and routes
function initDatabase() {
  db.run(`
    CREATE TABLE IF NOT EXISTS tiles (
      z INTEGER,
      x INTEGER,
      y INTEGER,
      tile BLOB,
      timestamp INTEGER,
      PRIMARY KEY (z, x, y)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS places (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT,
      lat REAL,
      lon REAL,
      type TEXT
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS cached_routes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      from_lat REAL,
      from_lon REAL,
      to_lat REAL,
      to_lon REAL,
      route_data TEXT,
      distance REAL,
      duration REAL,
      timestamp INTEGER
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS junctions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT,
      lat REAL,
      lon REAL,
      road_count INTEGER,
      road_names TEXT
    )
  `);

  console.log('Database tables initialized');
}

// Haversine formula for distance calculation
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Simple routing algorithm using A* for offline routing
function calculateRoute(fromLat, fromLon, toLat, toLon) {
  const distance = calculateDistance(fromLat, fromLon, toLat, toLon);
  const avgSpeed = 50; // km/h average speed
  const duration = (distance / avgSpeed) * 3600; // in seconds

  // Generate waypoints (simplified for offline mode)
  const waypoints = [];
  const steps = 10;
  for (let i = 0; i <= steps; i++) {
    const ratio = i / steps;
    waypoints.push([
      fromLat + (toLat - fromLat) * ratio,
      fromLon + (toLon - fromLon) * ratio
    ]);
  }

  return {
    distance: distance * 1000, // meters
    duration: Math.round(duration),
    waypoints: waypoints,
    instructions: generateInstructions(fromLat, fromLon, toLat, toLon, distance)
  };
}

function generateInstructions(fromLat, fromLon, toLat, toLon, distance) {
  const bearing = calculateBearing(fromLat, fromLon, toLat, toLon);
  const direction = getDirection(bearing);

  return [
    {
      distance: distance * 1000,
      instruction: `Head ${direction} on your route`,
      duration: Math.round((distance / 50) * 3600)
    },
    {
      distance: 0,
      instruction: 'You have arrived at your destination',
      duration: 0
    }
  ];
}

// Fetch route from OSRM public API
async function fetchRouteFromOSRM(fromLat, fromLon, toLat, toLon) {
  try {
    const url = `http://router.project-osrm.org/route/v1/driving/${fromLon},${fromLat};${toLon},${toLat}?overview=full&geometries=geojson&steps=true`;
    console.log('Fetching route from:', url);

    // Use a custom User-Agent to be a good citizen
    const response = await fetch(url, {
      headers: { 'User-Agent': 'OfflineMapsSystem/1.0' }
    });

    if (!response.ok) {
      throw new Error(`OSRM API error: ${response.statusText}`);
    }

    const data = await response.json();

    if (!data.routes || data.routes.length === 0) {
      throw new Error('No route found by OSRM');
    }

    const route = data.routes[0];

    // Convert [lon, lat] to [lat, lon] for our frontend
    const waypoints = route.geometry.coordinates.map(coord => [coord[1], coord[0]]);

    // Extract instructions
    const instructions = route.legs[0].steps.map(step => ({
      distance: step.distance,
      duration: step.duration,
      instruction: `${step.maneuver.type} ${step.maneuver.modifier ? step.maneuver.modifier + ' ' : ''}${step.name ? 'on ' + step.name : ''}`.trim()
    }));

    // Add start and end instructions if needed, or rely on OSRM's
    // OSRM usually gives good steps. We can refine the text if needed.

    return {
      distance: route.distance, // meters
      duration: route.duration, // seconds
      waypoints: waypoints,
      instructions: instructions
    };
  } catch (error) {
    console.error('OSRM Fetch Error:', error);
    return null; // Signal to fallback
  }
}

function calculateBearing(lat1, lon1, lat2, lon2) {
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const y = Math.sin(dLon) * Math.cos(lat2 * Math.PI / 180);
  const x = Math.cos(lat1 * Math.PI / 180) * Math.sin(lat2 * Math.PI / 180) -
    Math.sin(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.cos(dLon);
  const bearing = Math.atan2(y, x) * 180 / Math.PI;
  return (bearing + 360) % 360;
}

function getDirection(bearing) {
  const directions = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'];
  const index = Math.round(bearing / 45) % 8;
  return directions[index];
}

// API Routes

// Get or cache map tile
app.get('/tiles/:z/:x/:y', async (req, res) => {
  const { z, x, y } = req.params;

  // Check if tile exists in database
  db.get(
    'SELECT tile FROM tiles WHERE z = ? AND x = ? AND y = ?',
    [z, x, y],
    async (err, row) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ error: 'Database error' });
      }

      if (row) {
        // Return cached tile
        res.set('Content-Type', 'image/png');
        return res.send(row.tile);
      }

      // Fetch from OpenStreetMap if not cached
      try {
        const tileUrl = `https://tile.openstreetmap.org/${z}/${x}/${y}.png`;
        const response = await fetch(tileUrl, {
          headers: {
            'User-Agent': 'OfflineMapSystem/1.0'
          }
        });

        if (!response.ok) {
          throw new Error('Failed to fetch tile');
        }

        const buffer = await response.buffer();

        // Cache the tile
        db.run(
          'INSERT OR REPLACE INTO tiles (z, x, y, tile, timestamp) VALUES (?, ?, ?, ?, ?)',
          [z, x, y, buffer, Date.now()],
          (err) => {
            if (err) console.error('Error caching tile:', err);
          }
        );

        res.set('Content-Type', 'image/png');
        res.send(buffer);
      } catch (error) {
        console.error('Error fetching tile:', error);
        res.status(404).json({ error: 'Tile not found' });
      }
    }
  );
});

// Calculate route between two points
app.post('/route', async (req, res) => {
  // Ultra-robust coordinate extraction
  // Handles multiple naming conventions: from/to, start/end, origin/destination
  const start = req.body.from || req.body.start || req.body.origin;
  const end = req.body.to || req.body.end || req.body.destination;

  console.log('[DEBUG] Attempting to parse coordinates:');
  console.log('  Start:', JSON.stringify(start));
  console.log('  End:', JSON.stringify(end));

  const fromLat = parseFloat(start?.lat);
  const fromLon = parseFloat(start?.lon !== undefined ? start.lon : (start?.lng || start?.longitude));
  const toLat = parseFloat(end?.lat);
  const toLon = parseFloat(end?.lon !== undefined ? end.lon : (end?.lng || end?.longitude));

  console.log('[DEBUG] Parsed values:', { fromLat, fromLon, toLat, toLon });

  if (isNaN(fromLat) || isNaN(fromLon) || isNaN(toLat) || isNaN(toLon)) {
    console.error('[ERROR] Coordinate parsing failed.');
    return res.status(400).json({
      error: 'Invalid coordinates: Latitude and Longitude must be numbers or valid numeric strings.',
      details: {
        parsed: { fromLat, fromLon, toLat, toLon },
        received: { start, end },
        fullBody: req.body
      }
    });
  }

  // Use the extracted values
  const startPoint = { lat: fromLat, lon: fromLon };
  const endPoint = { lat: toLat, lon: toLon };

  try {
    // Check cache first
    // Increased tolerance to 0.005 (approx 500m) to make it easier to hit cache
    const TOLERANCE = 0.005;

    console.log(`Checking cache with tolerance: ${TOLERANCE}`);

    const cachedRow = await new Promise((resolve, reject) => {
      db.get(
        `SELECT route_data, distance, duration FROM cached_routes 
         WHERE ABS(from_lat - ?) < ? AND ABS(from_lon - ?) < ? 
         AND ABS(to_lat - ?) < ? AND ABS(to_lon - ?) < ?`,
        [startPoint.lat, TOLERANCE, startPoint.lon, TOLERANCE, endPoint.lat, TOLERANCE, endPoint.lon, TOLERANCE],
        (err, row) => {
          if (err) reject(err);
          else resolve(row);
        }
      );
    });

    if (cachedRow) {
      console.log('Cache HIT! Returning saved route.');
      return res.json({
        route: JSON.parse(cachedRow.route_data),
        distance: cachedRow.distance,
        duration: cachedRow.duration,
        cached: true
      });
    }

    console.log('Cache MISS. Attempting to fetch from OSRM...');

    // Try to fetch real route from OSRM
    let route = await fetchRouteFromOSRM(startPoint.lat, startPoint.lon, endPoint.lat, endPoint.lon);
    let isRealRoute = true;

    // Fallback to straight line if OSRM fails (offline/error)
    if (!route) {
      console.log('OSRM failed/offline. Fallback to straight-line.');
      route = calculateRoute(startPoint.lat, startPoint.lon, endPoint.lat, endPoint.lon);
      isRealRoute = false;
    } else {
      console.log('OSRM success. Route fetched.');
    }

    // Cache the route
    if (isRealRoute) {
      console.log('Caching valid OSRM route...');
      db.run(
        `INSERT INTO cached_routes (from_lat, from_lon, to_lat, to_lon, route_data, distance, duration, timestamp)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [startPoint.lat, startPoint.lon, endPoint.lat, endPoint.lon, JSON.stringify(route), route.distance, route.duration, Date.now()],
        (err) => {
          if (err) console.error('Error caching route:', err);
          else console.log('Route successfully cached to SQLite.');
        }
      );
    } else {
      console.log('Not caching straight-line fallback route.');
    }

    res.json({
      route: route,
      distance: route.distance,
      duration: route.duration,
      cached: false,
      type: isRealRoute ? 'road' : 'straight-line'
    });

  } catch (error) {
    console.error('Routing error:', error);
    res.status(500).json({ error: 'Internal server error during routing' });
  }
});

// Search for places
// Search for places (Local DB + Nominatim API)
app.get('/search', async (req, res) => {
  const { q } = req.query;

  if (!q) {
    return res.status(400).json({ error: 'Search query required' });
  }

  try {
    // 1. Search local DB first
    const localResults = await new Promise((resolve, reject) => {
      db.all(
        'SELECT * FROM places WHERE name LIKE ? LIMIT 5',
        [`%${q}%`],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        }
      );
    });

    // 2. Search Nominatim (OpenStreetMap) if we need more results
    let onlineResults = [];
    try {
      console.log(`[DEBUG] Searching Nominatim for: ${q}`);
      const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}&limit=5`, {
        headers: { 'User-Agent': 'OfflineMapsSystem/1.0' }
      });

      console.log(`[DEBUG] Nominatim response status: ${response.status}`);

      if (response.ok) {
        const data = await response.json();
        console.log(`[DEBUG] Nominatim returned ${data.length} results`);

        onlineResults = data.map(item => ({
          id: `online_${item.place_id}`,
          name: item.display_name,
          lat: parseFloat(item.lat),
          lon: parseFloat(item.lon),
          type: item.type || 'searched',
          is_online: true
        }));

        // Cache these results for future offline use!
        onlineResults.forEach(place => {
          console.log(`[DEBUG] Attempting to cache: ${place.name.substring(0, 30)}...`);
          db.run(
            'INSERT INTO places (name, lat, lon, type) VALUES (?, ?, ?, ?)',
            [place.name, place.lat, place.lon, 'cached_search'],
            (err) => {
              if (err) console.error('[ERROR] Error caching search result:', err);
              else console.log(`[SUCCESS] Cached search result: ${place.name.substring(0, 20)}...`);
            }
          );
        });
      } else {
        console.error('[ERROR] Nominatim response not OK');
      }
    } catch (apiError) {
      console.error('[ERROR] Nominatim search failed:', apiError);
    }

    // Combine results: Local first, then Online
    const combinedResults = [...localResults, ...onlineResults];

    res.json({ results: combinedResults });

  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Add a place
app.post('/places', (req, res) => {
  const { name, lat, lon, type } = req.body;

  if (!name || !lat || !lon) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  db.run(
    'INSERT INTO places (name, lat, lon, type) VALUES (?, ?, ?, ?)',
    [name, lat, lon, type || 'custom'],
    function (err) {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ error: 'Database error' });
      }

      res.json({
        id: this.lastID,
        name,
        lat,
        lon,
        type
      });
    }
  );
});

// Get all places
app.get('/places', (req, res) => {
  db.all('SELECT * FROM places', [], (err, rows) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Database error' });
    }

    res.json({ places: rows });
  });
});

// Create a new junction
app.post('/junctions', (req, res) => {
  const { name, lat, lon, road_count, road_names } = req.body;

  if (!name || isNaN(lat) || isNaN(lon)) {
    return res.status(400).json({ error: 'Missing required field: name, lat, or lon' });
  }

  db.run(
    'INSERT INTO junctions (name, lat, lon, road_count, road_names) VALUES (?, ?, ?, ?, ?)',
    [name, lat, lon, road_count || 0, JSON.stringify(road_names || [])],
    function (err) {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ error: 'Database error' });
      }

      res.json({
        id: this.lastID,
        name,
        lat,
        lon,
        road_count,
        road_names
      });
    }
  );
});

// Get all junctions
app.get('/junctions', (req, res) => {
  db.all('SELECT * FROM junctions', [], (err, rows) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Database error' });
    }

    // Parse road_names back to array
    const junctions = rows.map(r => ({
      ...r,
      road_names: JSON.parse(r.road_names || '[]')
    }));

    res.json({ junctions });
  });
});

// Download tiles for offline use (batch download)
app.post('/download-area', async (req, res) => {
  const { bounds, zoom } = req.body;

  if (!bounds || !zoom) {
    return res.status(400).json({ error: 'Missing bounds or zoom level' });
  }

  const { north, south, east, west } = bounds;
  const tiles = [];

  // Calculate tile coordinates
  for (let z = zoom; z <= zoom; z++) {
    const minX = Math.floor((west + 180) / 360 * Math.pow(2, z));
    const maxX = Math.floor((east + 180) / 360 * Math.pow(2, z));
    const minY = Math.floor((1 - Math.log(Math.tan(north * Math.PI / 180) + 1 / Math.cos(north * Math.PI / 180)) / Math.PI) / 2 * Math.pow(2, z));
    const maxY = Math.floor((1 - Math.log(Math.tan(south * Math.PI / 180) + 1 / Math.cos(south * Math.PI / 180)) / Math.PI) / 2 * Math.pow(2, z));

    for (let x = minX; x <= maxX; x++) {
      for (let y = minY; y <= maxY; y++) {
        tiles.push({ z, x, y });
      }
    }
  }

  res.json({
    message: 'Download initiated',
    totalTiles: tiles.length,
    tiles: tiles
  });
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: Date.now() });
});

// Start server with error handling
const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`🗺️  Offline Maps Backend running on http://localhost:${PORT}`);
}).on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`[CRITICAL] Port ${PORT} is already in use.`);
    console.error(`Please close any other running instances of the backend.`);
    process.exit(1);
  } else {
    console.error('Server error:', err);
  }
});

// Graceful shutdown
process.on('SIGINT', () => {
  db.close((err) => {
    if (err) {
      console.error('Error closing database:', err);
    } else {
      console.log('Database connection closed');
    }
    process.exit(0);
  });
});
