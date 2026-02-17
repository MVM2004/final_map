# Offline Maps System

This is a React-based offline mapping application with a Node.js backend.

## 📂 Project Structure
- **backend/**: Node.js server (Runs on Port 5002) - Handles routing, database, and search.
- **frontend/**: React application (Runs on Port 3002) - The user interface.

## 🚀 How to Run

### Method 1: The Easy Way (One-Click)
1. Go to the `offline-maps-system` folder.
2. Double-click the file named **`run_app.bat`**.
   *This will open two new windows and start everything for you!*

### Method 2: Manual Way (Terminal)
You need to start both the Frontend and the Backend terminals.

### 1. Start the Backend
1. Open a terminal in the `backend` folder.
2. Run:
   ```bash
   npm start
   ```
   *It will run on http://localhost:5002*

### 2. Start the Frontend
1. Open a new terminal in the `frontend` folder.
2. Run:
   ```bash
   npm start
   ```
   *It will automatically open http://localhost:3002*

## ✨ Features
- **Offline Routing**: Calculates routes even without internet (using cached or straight-line fallback).
- **Search**: Searches online (OpenStreetMap) and caches results for offline use.
- **Save Places**: Save your favorite locations with categories (Home, Work, etc.).
- **Dark Mode UI**: Clean, modern interface.

## ⚠️ Troubleshooting
- If the port `3002` is busy, the startup script will try to free it automatically.
- If search doesn't work offline, make sure you have searched for that place **once while online** to cache it.
