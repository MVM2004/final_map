# 🚀 Quick Setup Guide

This guide will help you get the Offline Maps System running on your local machine in 5 minutes.

## Prerequisites Check

Before starting, ensure you have:

```bash
# Check Node.js version (should be 14+)
node --version

# Check npm version
npm --version
```

If you don't have Node.js installed:
- Download from: https://nodejs.org/
- Install the LTS (Long Term Support) version

## Step-by-Step Setup

### 1️⃣ Extract/Clone the Project

```bash
# If you have the zip file
unzip offline-maps-system.zip
cd offline-maps-system

# Or if cloning from git
git clone <repository-url>
cd offline-maps-system
```

### 2️⃣ Install Backend Dependencies

```bash
cd backend
npm install
```

**Expected output:**
```
added 47 packages, and audited 48 packages in 3s
```

### 3️⃣ Install Frontend Dependencies

```bash
cd ../frontend
npm install
```

**Expected output:**
```
added 1432 packages, and audited 1433 packages in 45s
```

### 4️⃣ Start the Backend Server

Open a new terminal window:

```bash
cd backend
npm start
```

**You should see:**
```
Database connected
Database tables initialized
🗺️  Offline Maps Backend running on http://localhost:5000
```

✅ **Keep this terminal running!**

### 5️⃣ Start the Frontend

Open another terminal window:

```bash
cd frontend
npm start
```

**You should see:**
```
Compiled successfully!

You can now view offline-maps-frontend in the browser.

  Local:            http://localhost:3000
  On Your Network:  http://192.168.x.x:3000
```

✅ Your browser should automatically open to `http://localhost:3000`

## 🎉 You're Ready!

The application should now be running. You should see:
- A dark-themed map interface
- A sidebar on the left with "Route Planner"
- An interactive map on the right

## First Steps

1. **Test the map**: Try zooming and panning around
2. **Set a route**:
   - Click anywhere on the map (green marker appears)
   - Click somewhere else (red marker appears)
   - Click "Get Directions"
3. **View results**: See the route line, distance, and time

## Common Issues & Solutions

### Port Already in Use

**Backend (Port 5000):**
```bash
# Windows
netstat -ano | findstr :5000
taskkill /PID <PID> /F

# Mac/Linux
lsof -ti:5000 | xargs kill -9
```

**Frontend (Port 3000):**
```bash
# Windows
netstat -ano | findstr :3000
taskkill /PID <PID> /F

# Mac/Linux
lsof -ti:3000 | xargs kill -9
```

### Module Not Found

```bash
# Clean install
rm -rf node_modules package-lock.json
npm install
```

### Map Tiles Not Loading

1. Check if backend is running: `http://localhost:5000/health`
2. Check browser console for errors (F12)
3. Verify internet connection (for initial tile download)

### Database Error

```bash
# Delete and recreate database
cd backend
rm maps.db
npm start
```

## Development Mode Features

### Auto-Reload
- Frontend: Changes auto-reload in browser
- Backend: Use `npm run dev` with nodemon for auto-restart

### Debug Mode

**Frontend:**
- Open Chrome DevTools (F12)
- Check Console tab for logs
- Use React DevTools extension

**Backend:**
- Add `console.log()` statements
- Check terminal output
- Use Node.js debugger

## Building for Production

### Frontend Build
```bash
cd frontend
npm run build
```

Creates optimized production build in `/frontend/build`

### Backend Production
```bash
cd backend
npm start
# Or with PM2
pm2 start server.js --name maps-backend
```

## Next Steps

1. Read the full [README.md](README.md) for detailed features
2. Explore the API endpoints
3. Customize the UI theme
4. Add your own saved places
5. Test offline functionality

## Need Help?

- Check the [Troubleshooting Guide](README.md#-troubleshooting)
- Review server logs in the terminal
- Check browser console (F12)
- Ensure both frontend and backend are running

---

**Estimated Setup Time: 5-10 minutes**

Happy mapping! 🗺️
