import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './App.css';

// Fix for default marker icons in react-leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
});

let API_URL = 'http://localhost:5002'; // Initial guess
const BACKEND_PORT = 5002;

// Custom marker icons
const startIcon = new L.Icon({
  iconUrl: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzIiIGhlaWdodD0iNDgiIHZpZXdCb3g9IjAgMCAzMiA0OCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCBkPSJNMTYgMEMxMC40NzcgMCA2IDQuNDc3IDYgMTBjMCAxMCAxMCAyOCAxMCAyOHMxMC0xOCAxMC0yOGMwLTUuNTIzLTQuNDc3LTEwLTEwLTEweiIgZmlsbD0iIzIyYzU1ZSIvPjxjaXJjbGUgY3g9IjE2IiBjeT0iMTAiIHI9IjQiIGZpbGw9IndoaXRlIi8+PC9zdmc+',
  iconSize: [32, 48],
  iconAnchor: [16, 48],
  popupAnchor: [0, -48]
});

const endIcon = new L.Icon({
  iconUrl: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzIiIGhlaWdodD0iNDgiIHZpZXdCb3g9IjAgMCAzMiA0OCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCBkPSJNMTYgMEMxMC40NzcgMCA2IDQuNDc3IDYgMTBjMCAxMCAxMCAyOCAxMCAyOHMxMC0xOCAxMC0yOGMwLTUuNTIzLTQuNDc3LTEwLTEwLTEweiIgZmlsbD0iI2VmNDQ0NCIvPjxjaXJjbGUgY3g9IjE2IiBjeT0iMTAiIHI9IjQiIGZpbGw9IndoaXRlIi8+PC9zdmc+',
  iconSize: [32, 48],
  iconAnchor: [16, 48],
  popupAnchor: [0, -48]
});

const userIcon = new L.DivIcon({
  className: 'user-location-marker',
  html: '<div class="user-dot"></div><div class="user-pulse"></div>',
  iconSize: [24, 24],
  iconAnchor: [12, 12]
});

const carIcon = new L.Icon({
  iconUrl: 'data:image/svg+xml;base64,PHN2ZyB3lkdGg9Ijk2IiBoZWlnaHQ9Ijk2IiB2aWV3Qm94PSIwIDAgOTYgOTYiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHBhdGggZD0iTTgwIDU0VjM3YzAtMS43LTEuMy0zLTMtM0gyNGMtMS43IDAtMyAxLjMtMyAzdjE3Yy0yLjIgMC00IDEuOC00IDR2MTRjMCAyLjIgMS44IDQgNCA0aDR2NWMwIDEuNyAxLjMgMyAzIDNoNmMxLjcgMCAzLTEuMyAzLTN2LTVoMzJ2NWMwIDEuNyAxLjMgMyAzIDNoNmMxLjcgMCAzLTEuMyAzLTN2LTVoNHYtMTRjMC0yLjItMS44LTQtNC00em0tMTAgMEgyNnYtMTNoNDR2MTN6bS00NSA4YzAtMi4yIDEuOC00IDQtNHMxLjggNC00IDRzLTEuOC00LTQtNHptNDAgMGMtMi4yIDAtNC0xLjgtNC00czEuOC00IDQtNHM0IDEuOCA0IDRzLTEuOC00LTQtNHoiIGZpbGw9IiMzYjgyZjYiLz48L3N2Zz4=',
  iconSize: [48, 48],
  iconAnchor: [24, 24]
});

const junctionIcon = new L.Icon({
  iconUrl: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzIiIGhlaWdodD0iMzIiIHZpZXdCb3g9IjAgMCAzMiAzMiIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48Y2lyY2xlIGN4PSIxNiIgY3k9IjE2IiByPSIxNCIgZmlsbD0iIzg0MmVmNSIgc3Ryb2tlPSJ3aGl0ZSIgc3Ryb2tlLXdpZHRoPSIyIi8+PHRleHQgeD0iMTYiIHk9IjIxIiBmb250LXNpemU9IjE2IiB0ZXh0LWFuY2hvcl0iY2VudGVyIiBmaWxsPSJ3aGl0ZSIgZm9udC1mYW1pbHk9ImFyaWFsIiBkeT0iLjNlbSIgc3R5bGU9InRleHQtYW5jaG9yOiBtZWRpYW07Ij5KPC90ZXh0Pjwvc3ZnPg==',
  iconSize: [32, 32],
  iconAnchor: [16, 16],
  popupAnchor: [0, -16]
});

// Helper for live distance calculations
const getDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371e3; // metres
  const φ1 = lat1 * Math.PI / 180;
  const φ2 = lat2 * Math.PI / 180;
  const Δφ = (lat2 - lat1) * Math.PI / 180;
  const Δλ = (lon2 - lon1) * Math.PI / 180;

  const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) *
    Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c; // in metres
};

// Component to handle map events and routing
function MapController({ onMapClick, route, currentLocation, isFollowing, isNavigating }) {
  const map = useMap();
  const lastCenter = useRef(null);

  useEffect(() => {
    if (route && route.waypoints && route.waypoints.length > 0 && !isFollowing && !isNavigating) {
      const bounds = L.latLngBounds(route.waypoints);
      map.fitBounds(bounds, { padding: [50, 50] });
    }
  }, [route, map, isFollowing, isNavigating]);

  useEffect(() => {
    if ((isFollowing || isNavigating) && currentLocation) {
      const zoom = isNavigating ? 17 : map.getZoom();

      // Only pan if we've moved significantly to avoid jitter
      const shouldPan = !lastCenter.current ||
        getDistance(lastCenter.current.lat, lastCenter.current.lng, currentLocation.lat, currentLocation.lng) > 5;

      if (shouldPan) {
        map.setView([currentLocation.lat, currentLocation.lng], zoom, { animate: true, duration: 1.0 });
        lastCenter.current = currentLocation;
      }
    }
  }, [currentLocation, isFollowing, isNavigating, map]);

  useEffect(() => {
    const handleClick = (e) => {
      onMapClick(e.latlng);
    };

    map.on('click', handleClick);
    return () => {
      map.off('click', handleClick);
    };
  }, [map, onMapClick]);

  return null;
}

function App() {
  const [fromLocation, setFromLocation] = useState(null);
  const [toLocation, setToLocation] = useState(null);
  const [route, setRoute] = useState(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const [offlineMode, setOfflineMode] = useState(false);
  const [isBackendDown, setIsBackendDown] = useState(false);
  const [isInternetDown, setIsInternetDown] = useState(!navigator.onLine);
  const [backendRetrying, setBackendRetrying] = useState(false);
  const [savedPlaces, setSavedPlaces] = useState([]);
  const [showInstructions, setShowInstructions] = useState(false);
  const [currentLocation, setCurrentLocation] = useState(null);
  const [isFollowing, setIsFollowing] = useState(false);
  const [isNavigating, setIsNavigating] = useState(false);

  const mapRef = useRef(null);

  // Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [connectionError, setConnectionError] = useState(null);

  // Junction State
  const [junctions, setJunctions] = useState([]);
  const [showJunctionModal, setShowJunctionModal] = useState(false);
  const [selectedLatLng, setSelectedLatLng] = useState(null);
  const [newJunctionData, setNewJunctionData] = useState({
    name: '',
    roadCount: 1,
    roadNames: ['']
  });
  const [viewingJunction, setViewingJunction] = useState(null);

  // Load saved places on mount with retry
  useEffect(() => {
    checkConnectivity();

    // Browser online/offline listeners
    const handleOnline = () => {
      setIsInternetDown(false);
      checkConnectivity(); // Try to connect to backend when internet returns
    };
    const handleOffline = () => {
      setIsInternetDown(true);
      setOfflineMode(true);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    if ("geolocation" in navigator) {
      const watchId = navigator.geolocation.watchPosition(
        (position) => {
          setCurrentLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
        },
        (error) => {
          console.error("Error watching position:", error);
        },
        { enableHighAccuracy: true }
      );

      return () => {
        window.removeEventListener('online', handleOnline);
        window.removeEventListener('offline', handleOffline);
        navigator.geolocation.clearWatch(watchId);
      };
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Effect for live re-routing during navigation
  useEffect(() => {
    if (isNavigating && currentLocation && toLocation) {
      const distToStart = route && route.waypoints ?
        getDistance(currentLocation.lat, currentLocation.lng, route.waypoints[0].lat, route.waypoints[0].lng) :
        Infinity;

      // Re-route if moved more than 30 meters from original start
      if (distToStart > 30) {
        console.log('[Diagnostic] Significant movement detected, re-calculating route...');
        calculateRoute(currentLocation);
      }
    }
  }, [currentLocation, isNavigating, toLocation]);

  const checkConnectivity = async () => {
    setBackendRetrying(true);
    console.log('[Diagnostic] Starting backend connectivity probe...');

    // Probing common ports: 5002 (Advanced), 5000 (Legacy), 5003 (Safety)
    const hostnames = ['localhost', '127.0.0.1'];
    const ports = [5002, 5000, 5003];
    let workingURL = null;

    for (const host of hostnames) {
      if (workingURL) break;
      for (const port of ports) {
        try {
          const testURL = `http://${host}:${port}`;
          setConnectionError(`Trying ${testURL}...`);

          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 1000);

          const res = await fetch(`${testURL}/health`, {
            mode: 'cors',
            signal: controller.signal
          });
          clearTimeout(timeoutId);

          if (res.ok) {
            workingURL = testURL;
            console.log(`[Diagnostic] Found working backend at ${workingURL}`);
            break;
          }
        } catch (err) {
          // Continue to next port/host
        }
      }
    }

    if (workingURL) {
      API_URL = workingURL;
      setConnectionError(null);
      setIsBackendDown(false);
      setOfflineMode(false); // Force online mode on success
      console.log(`[Diagnostic] Successfully connected to ${workingURL}. Status badge cleared.`);
      try {
        await fetchSavedPlaces();
        await fetchJunctions();
      } catch (e) {
        console.warn('[Diagnostic] Connected but data fetch failed:', e.message);
      }
    } else {
      setIsBackendDown(true);
      setOfflineMode(true);
      setConnectionError('Backend server not found on expected ports (5000, 5002). Please check if the backend terminal is running.');
    }
    setBackendRetrying(false);
  };

  const handleSearch = async (query) => {
    setSearchQuery(query);
    if (query.length < 3) {
      setSearchResults([]);
      return;
    }

    setIsSearching(true);
    try {
      console.log(`[Diagnostic] Searching at ${API_URL}/search...`);
      const response = await fetch(`${API_URL}/search?q=${encodeURIComponent(query)}`);
      console.log(`[Diagnostic] Search response status: ${response.status}`);
      const data = await response.json();
      setSearchResults(data.results || []);
    } catch (error) {
      console.error('[Diagnostic] Search error:', error);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectResult = (result) => {
    const location = { lat: result.lat, lng: result.lon };
    mapRef.current.setView(location, 14);

    setSearchQuery('');
    setSearchResults([]);

    // Set as temp start/end if not set
    if (!fromLocation) setFromLocation(location);
    else if (!toLocation) setToLocation(location);

    // Open a popup at the location to allow saving
    // We can't programmatically open the Leaflet popup easily without a Marker, 
    // so let's set it as a temporary "Place" or just let the user see it.
    // For better UX, let's select it as a destination if start exists.
  };

  const fetchSavedPlaces = async () => {
    try {
      console.log(`[Diagnostic] Fetching places from ${API_URL}/places...`);
      const response = await fetch(`${API_URL}/places`);
      if (!response.ok) {
        console.warn(`[Diagnostic] Backend returned non-OK status: ${response.status}`);
        throw new Error(`Backend error: ${response.status}`);
      }
      const data = await response.json();
      console.log(`[Diagnostic] Successfully connected to backend. Found ${data.places?.length || 0} places.`);
      setSavedPlaces(data.places || []);
      setOfflineMode(!navigator.onLine);
      setIsBackendDown(false);
    } catch (error) {
      console.error('[Diagnostic] Connectivity failed:', error.message || error);
      setIsBackendDown(true);
      setOfflineMode(true);
      throw error;
    }
  };

  const useCurrentLocationAsStart = () => {
    if (currentLocation) {
      setFromLocation(currentLocation);
      if (mapRef.current) {
        mapRef.current.setView(currentLocation, 14);
      }
    } else {
      alert('Location not available. Please ensure GPS is enabled.');
    }
  };

  const handleMapClick = (latlng) => {
    setSelectedLatLng(latlng);
    if (!fromLocation) {
      setFromLocation(latlng);
    } else if (!toLocation) {
      setToLocation(latlng);
    } else {
      // Reset and start over
      setFromLocation(latlng);
      setToLocation(null);
      setRoute(null);
    }
  };

  const calculateRoute = async (overrideStart = null) => {
    const start = overrideStart || fromLocation;
    if (!start || !toLocation) {
      if (!overrideStart) alert('Please select both start and end points on the map');
      return;
    }

    setIsCalculating(true);

    try {
      console.log(`[Diagnostic] Calculating route using API: ${API_URL}/route`);
      console.log(`[Diagnostic] From:`, start);
      console.log(`[Diagnostic] To:`, toLocation);

      const response = await fetch(`${API_URL}/route`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: { lat: Number(start.lat), lon: Number(start.lng || start.lon) },
          to: { lat: Number(toLocation.lat), lon: Number(toLocation.lng || toLocation.lon) }
        })
      });

      if (!response.ok) {
        let errorMsg = `HTTP error! status: ${response.status}`;
        try {
          const errData = await response.json();
          if (errData.error) errorMsg += ` - ${errData.error}`;
          if (errData.details) errorMsg += ` (${JSON.stringify(errData.details)})`;
        } catch (e) { /* ignore JSON parse error */ }
        throw new Error(errorMsg);
      }

      const data = await response.json();
      console.log(`[Diagnostic] Route data received:`, data);

      if (!data.route || !data.route.waypoints || data.route.waypoints.length === 0) {
        console.warn('[Diagnostic] Received empty or invalid route data');
        alert('Could not find a valid route between these points.');
        return;
      }

      setRoute(data.route);
      setShowInstructions(true);
      setIsBackendDown(false); // Success means we are definitely online
      setOfflineMode(false);
    } catch (error) {
      console.error('[Diagnostic] Route calculation failed:', error);
      alert(`Error calculating route: ${error.message || 'Unknown error'}. Check if the backend terminal is open.`);

      // ONLY set offline mode if it's a network error, NOT a 400 Bad Request
      if (!error.message.includes('400')) {
        setOfflineMode(true);
        setIsBackendDown(true);
      }
    } finally {
      setIsCalculating(false);
    }
  };

  const savePlace = async (location, name, type = 'starred') => {
    try {
      const response = await fetch(`${API_URL}/places`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: name,
          lat: location.lat,
          lon: location.lng,
          type: type
        })
      });

      const data = await response.json();
      setSavedPlaces([...savedPlaces, data]);
      alert('Place saved successfully!');
    } catch (error) {
      console.error('Error saving place:', error);
      alert('Error saving place');
    }
  };

  const clearRoute = () => {
    setFromLocation(null);
    setToLocation(null);
    setRoute(null);
    setShowInstructions(false);
  };

  const formatDistance = (meters) => {
    if (meters < 1000) {
      return `${Math.round(meters)} m`;
    }
    return `${(meters / 1000).toFixed(2)} km`;
  };

  const formatDuration = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);

    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  };

  const fetchJunctions = async () => {
    try {
      console.log(`[Diagnostic] Fetching junctions from ${API_URL}/junctions...`);
      const response = await fetch(`${API_URL}/junctions`);
      if (!response.ok) throw new Error(`Backend error: ${response.status}`);
      const data = await response.json();
      setJunctions(data.junctions || []);
    } catch (error) {
      console.error('[Diagnostic] Junction fetch failed:', error);
    }
  };

  const handleSaveJunction = async () => {
    if (!newJunctionData.name.trim()) {
      alert('Please enter a junction name');
      return;
    }

    try {
      const response = await fetch(`${API_URL}/junctions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: newJunctionData.name,
          lat: selectedLatLng.lat,
          lon: selectedLatLng.lng,
          road_count: newJunctionData.roadCount,
          road_names: newJunctionData.roadNames
        })
      });

      if (!response.ok) throw new Error('Failed to save junction');

      const data = await response.json();
      setJunctions([...junctions, {
        ...data,
        road_names: data.road_names
      }]);
      setShowJunctionModal(false);
      setNewJunctionData({ name: '', roadCount: 1, roadNames: [''] });
      alert('Junction saved successfully!');
    } catch (error) {
      console.error('Error saving junction:', error);
      alert('Error saving junction');
    }
  };

  const useSavedPlace = (place, isStart) => {
    const location = { lat: place.lat, lng: place.lon };
    if (isStart) {
      setFromLocation(location);
    } else {
      setToLocation(location);
    }
  };

  const handleRoadCountChange = (count) => {
    const n = parseInt(count) || 1;
    const names = [...newJunctionData.roadNames];
    if (n > names.length) {
      for (let i = names.length; i < n; i++) names.push('');
    } else {
      names.length = n;
    }
    setNewJunctionData({ ...newJunctionData, roadCount: n, roadNames: names });
  };

  const handleRoadNameChange = (index, value) => {
    const names = [...newJunctionData.roadNames];
    names[index] = value;
    setNewJunctionData({ ...newJunctionData, roadNames: names });
  };

  return (
    <div className="app-container">
      {/* Header */}
      <header className="app-header">
        <div className="header-content">
          <h1 className="app-title">
            <span className="icon">🗺️</span>
            Offline Maps
          </h1>
          <div className="header-status">
            {offlineMode && (
              <div className="status-container">
                <span className={`offline-badge ${isInternetDown ? 'internet-down' : 'backend-down'}`}>
                  <span className="offline-dot"></span>
                  {isInternetDown ? 'No Internet' : `Offline (${connectionError || `Target: ${API_URL}`})`}
                </span>
                {!backendRetrying && isBackendDown && (
                  <button
                    className="retry-btn"
                    onClick={checkConnectivity}
                    title="Retry connection to backend"
                  >
                    🔄 Retry
                  </button>
                )}
                {backendRetrying && <span className="retrying-text">Connecting...</span>}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="main-content">
        {/* Sidebar */}
        <aside className="sidebar">
          <div className="control-panel">
            <h2 className="panel-title">Route Planner</h2>

            {/* Search Bar */}
            <div className="search-container">
              <div className="search-input-wrapper">
                <span className="search-icon">🔍</span>
                <input
                  type="text"
                  className="search-input"
                  placeholder="Search for places..."
                  value={searchQuery}
                  onChange={(e) => handleSearch(e.target.value)}
                />
              </div>
              {searchResults.length > 0 && (
                <div className="search-results">
                  {searchResults.map((result, idx) => (
                    <div
                      key={result.id || idx}
                      className="search-result-item"
                      onClick={() => handleSelectResult(result)}
                    >
                      <span className="result-name">{result.name}</span>
                      <div className="result-details">
                        <span>{result.lat.toFixed(3)}, {result.lon.toFixed(3)}</span>
                        {result.type && <span className="result-type">{result.type}</span>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="location-inputs">
              <div className="input-group">
                <label className="input-label">
                  <div className="label-text-wrapper">
                    <span className="label-icon start">A</span>
                    Start Point
                  </div>
                  <button
                    className="use-location-btn"
                    onClick={useCurrentLocationAsStart}
                    title="Use my current location"
                  >
                    📍 My Location
                  </button>
                </label>
                {fromLocation ? (
                  <div className="location-display">
                    <span className="coords">
                      {fromLocation.lat.toFixed(5)}, {fromLocation.lng.toFixed(5)}
                    </span>
                    <button
                      onClick={() => setFromLocation(null)}
                      className="clear-btn"
                    >
                      ✕
                    </button>
                  </div>
                ) : (
                  <p className="instruction-text">Click on map to set start point</p>
                )}
              </div>

              <div className="input-group">
                <label className="input-label">
                  <span className="label-icon end">B</span>
                  End Point
                </label>
                {toLocation ? (
                  <div className="location-display">
                    <span className="coords">
                      {toLocation.lat.toFixed(5)}, {toLocation.lng.toFixed(5)}
                    </span>
                    <button
                      onClick={() => setToLocation(null)}
                      className="clear-btn"
                    >
                      ✕
                    </button>
                  </div>
                ) : (
                  <p className="instruction-text">Click on map to set end point</p>
                )}
              </div>
            </div>

            <div className="action-buttons">
              <button
                onClick={() => calculateRoute()}
                disabled={!fromLocation || !toLocation || isCalculating}
                className="btn btn-primary"
              >
                {isCalculating ? (
                  <>
                    <span className="spinner"></span>
                    Calculating...
                  </>
                ) : (
                  <>
                    <span>📍</span>
                    Get Directions
                  </>
                )}
              </button>

              {(fromLocation || toLocation || route) && (
                <button
                  onClick={clearRoute}
                  className="btn btn-secondary"
                >
                  Clear Route
                </button>
              )}
            </div>

            {/* Route Information */}
            {route && (
              <div className="route-info">
                <h3 className="info-title">Route Details</h3>
                <div className="info-grid">
                  <div className="info-card">
                    <div className="info-icon">📏</div>
                    <div className="info-content">
                      <span className="info-label">Distance</span>
                      <span className="info-value">{formatDistance(route.distance)}</span>
                    </div>
                  </div>
                  <div className="info-card">
                    <div className="info-icon">⏱️</div>
                    <div className="info-content">
                      <span className="info-label">Duration</span>
                      <span className="info-value">{formatDuration(route.duration)}</span>
                    </div>
                  </div>
                </div>

                {route.instructions && route.instructions.length > 0 && (
                  <div className="instructions-section">
                    <button
                      onClick={() => setShowInstructions(!showInstructions)}
                      className="instructions-toggle"
                    >
                      <span>{showInstructions ? '▼' : '▶'}</span>
                      Turn-by-turn directions
                    </button>

                    {showInstructions && (
                      <div className="instructions-list">
                        {route.instructions.map((instruction, idx) => (
                          <div key={idx} className="instruction-item">
                            <div className="instruction-number">{idx + 1}</div>
                            <div className="instruction-content">
                              <p className="instruction-text">{instruction.instruction}</p>
                              {instruction.distance > 0 && (
                                <span className="instruction-distance">
                                  {formatDistance(instruction.distance)}
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Saved Places */}
            {savedPlaces.length > 0 && (
              <div className="saved-places">
                <h3 className="panel-subtitle">Saved Places</h3>
                <div className="places-list">
                  {savedPlaces.map((place) => (
                    <div key={place.id} className="place-item">
                      <span className="place-name">📍 {place.name}</span>
                      <div className="place-actions">
                        <button
                          onClick={() => useSavedPlace(place, true)}
                          className="place-btn"
                          title="Set as start"
                        >
                          A
                        </button>
                        <button
                          onClick={() => useSavedPlace(place, false)}
                          className="place-btn"
                          title="Set as end"
                        >
                          B
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* Map Container */}
        <div className="map-wrapper">
          <div className="map-controls">
            <button
              onClick={() => setIsFollowing(!isFollowing)}
              className={`map-control-btn ${isFollowing ? 'active' : ''}`}
              title={isFollowing ? 'Stop following location' : 'Follow my location'}
            >
              {isFollowing ? '⏺️' : '🔘'}
            </button>
            {route && (
              <button
                onClick={() => setIsNavigating(!isNavigating)}
                className={`map-control-btn ${isNavigating ? 'navigating-active' : ''}`}
                title={isNavigating ? 'Stop Navigation' : 'Start Navigation'}
              >
                {isNavigating ? '🛑' : '🚀'}
              </button>
            )}
          </div>
          {isNavigating && (
            <div className="navigation-overlay">
              <div className="nav-info">
                <span className="nav-title">LIVE NAVIGATION</span>
                <span className="nav-hint">Following route...</span>
              </div>
            </div>
          )}
          <MapContainer
            center={[20.5937, 78.9629]} // India center
            zoom={5}
            className="map-container"
            ref={mapRef}
          >
            <TileLayer
              url={`${API_URL}/tiles/{z}/{x}/{y}`}
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            />

            <MapController
              onMapClick={handleMapClick}
              route={route}
              currentLocation={currentLocation}
              isFollowing={isFollowing}
              isNavigating={isNavigating}
            />

            {currentLocation && (
              <Marker position={currentLocation} icon={isNavigating ? carIcon : userIcon}>
                <Popup>
                  <div className="popup-content">
                    <strong>{isNavigating ? 'Navigating...' : 'Your Location'}</strong>
                    <p>{currentLocation.lat.toFixed(5)}, {currentLocation.lng.toFixed(5)}</p>
                  </div>
                </Popup>
              </Marker>
            )}

            {junctions.map((junction) => (
              <Marker
                key={`junction-${junction.id}`}
                position={[junction.lat, junction.lon]}
                icon={junctionIcon}
                eventHandlers={{
                  click: () => setViewingJunction(junction),
                }}
              />
            ))}

            {fromLocation && (
              <Marker position={fromLocation} icon={startIcon}>
                <Popup>
                  <div className="popup-content">
                    <strong>Selected Point</strong>
                    <p>{fromLocation.lat.toFixed(5)}, {fromLocation.lng.toFixed(5)}</p>
                    <div className="popup-actions">
                      <button
                        onClick={() => setShowJunctionModal(true)}
                        className="popup-btn junction-btn"
                      >
                        ➕ Mark as Junction
                      </button>
                    </div>
                    <hr />
                    <input
                      type="text"
                      placeholder="Save as Place name"
                      className="popup-input"
                      id="save-start-name"
                    />
                    <select className="popup-select" id="save-start-type">
                      <option value="starred">Starred</option>
                      <option value="home">Home</option>
                      <option value="work">Work</option>
                    </select>
                    <button
                      onClick={() => {
                        const name = document.getElementById('save-start-name').value;
                        const type = document.getElementById('save-start-type').value;
                        if (name) savePlace(fromLocation, name, type);
                        else alert('Please enter a name');
                      }}
                      className="popup-btn"
                    >
                      Save Location
                    </button>
                  </div>
                </Popup>
              </Marker>
            )}

            {toLocation && (
              <Marker position={toLocation} icon={endIcon}>
                <Popup>
                  <div className="popup-content">
                    <strong>End Point</strong>
                    <p>{toLocation.lat.toFixed(5)}, {toLocation.lng.toFixed(5)}</p>
                    <input
                      type="text"
                      placeholder="Name this place"
                      className="popup-input"
                      id="save-end-name"
                    />
                    <select className="popup-select" id="save-end-type">
                      <option value="starred">Starred</option>
                      <option value="home">Home</option>
                      <option value="work">Work</option>
                      <option value="gym">Gym</option>
                      <option value="park">Park</option>
                      <option value="restaurant">Restaurant</option>
                    </select>
                    <button
                      onClick={() => {
                        const name = document.getElementById('save-end-name').value;
                        const type = document.getElementById('save-end-type').value;
                        if (name) savePlace(toLocation, name, type);
                        else alert('Please enter a name');
                      }}
                      className="popup-btn"
                    >
                      Save Location
                    </button>
                  </div>
                </Popup>
              </Marker>
            )}

            {route && route.waypoints && (
              <Polyline
                positions={route.waypoints}
                color="#2563eb"
                weight={5}
                opacity={0.7}
              />
            )}

            {savedPlaces.map((place) => (
              <Marker
                key={place.id}
                position={[place.lat, place.lon]}
              >
                <Popup>
                  <div className="popup-content">
                    <strong>{place.name}</strong>
                    <p>{place.lat.toFixed(5)}, {place.lon.toFixed(5)}</p>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>
      </div>

      {showJunctionModal && (
        <div className="modal-overlay">
          <div className="modal-content junction-modal">
            <h2 className="modal-title">New Junction</h2>
            <div className="form-group">
              <label>Circle Name / Junction Name</label>
              <input
                type="text"
                value={newJunctionData.name}
                onChange={(e) => setNewJunctionData({ ...newJunctionData, name: e.target.value })}
                placeholder="e.g. Central Circle"
                className="modal-input"
              />
            </div>
            <div className="form-group">
              <label>Number of Connected Roads</label>
              <select
                value={newJunctionData.roadCount}
                onChange={(e) => handleRoadCountChange(e.target.value)}
                className="modal-select"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map(n => <option key={n} value={n}>{n}</option>)}
              </select>
            </div>
            <div className="roads-container">
              <label>Road Names</label>
              {newJunctionData.roadNames.map((road, idx) => (
                <div key={idx} className="road-input-wrapper">
                  <input
                    type="text"
                    value={road}
                    onChange={(e) => handleRoadNameChange(idx, e.target.value)}
                    placeholder={`Road ${idx + 1} name`}
                    className="modal-input road-name-input"
                  />
                </div>
              ))}
            </div>
            <div className="modal-actions">
              <button onClick={() => setShowJunctionModal(false)} className="btn btn-secondary">Cancel</button>
              <button onClick={handleSaveJunction} className="btn btn-primary">Save Junction</button>
            </div>
          </div>
        </div>
      )}

      {viewingJunction && (
        <div className="modal-overlay" onClick={() => setViewingJunction(null)}>
          <div className="modal-content junction-modal view-modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Junction Details</h2>
              <button className="close-modal" onClick={() => setViewingJunction(null)}>✕</button>
            </div>
            <div className="view-content">
              <div className="view-group">
                <span className="view-label">Name</span>
                <h3 className="view-value">{viewingJunction.name}</h3>
              </div>
              <div className="view-group">
                <span className="view-label">Connected Roads ({viewingJunction.road_count})</span>
                <ul className="view-road-list">
                  {viewingJunction.road_names.map((road, idx) => (
                    <li key={idx} className="view-road-item">
                      <span className="road-idx">{idx + 1}</span>
                      <span className="road-name">{road || `Unnamed Road ${idx + 1}`}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <div className="modal-actions">
              <button onClick={() => setViewingJunction(null)} className="btn btn-primary">Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
