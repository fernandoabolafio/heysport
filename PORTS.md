# HeySport Port Configuration

This document lists all the ports used by the HeySport monorepo applications.

## Port Assignments

| Service | Port | URL | Configurable Via |
|---------|------|-----|------------------|
| **API Server** | 3001 | http://localhost:3001 | `PORT` env var or edit `apps/api/src/index.ts` |
| **Expo Metro Bundler** | 8082 | http://localhost:8082 | `--port` flag in `apps/mobile/package.json` |

## Default Ports (Avoided)

These are common default ports that we're **not** using to avoid conflicts:

- Port 3000 - Often used by other development servers
- Port 8081 - Expo's default Metro bundler port

## Changing Ports

### API Server Port

**Option 1: Environment Variable (Recommended)**
```bash
PORT=4000 bun dev
```

**Option 2: Edit Source Code**
Edit `apps/api/src/index.ts`:
```typescript
const port = process.env.PORT || 3001; // Change 3001 to your preferred port
```

### Expo Metro Bundler Port

**Option 1: Command Line**
```bash
expo start --port 9000
```

**Option 2: Package.json (Already configured)**
The port is already set in `apps/mobile/package.json`:
```json
"scripts": {
  "dev": "expo start --port 8082"
}
```

To change it, edit all script entries in `apps/mobile/package.json`.

## Port Conflict Resolution

If you encounter port conflicts:

### Check What's Using a Port
```bash
# Check port 3001
lsof -i :3001

# Check port 8082
lsof -i :8082
```

### Kill Process on a Port
```bash
# Kill process on port 3001
lsof -ti:3001 | xargs kill -9

# Kill process on port 8082
lsof -ti:8082 | xargs kill -9
```

### Find Available Port
```bash
# Let Expo choose an available port automatically
expo start --port 0

# For API, just set a different PORT env var
PORT=0 bun dev  # Port 0 typically won't work for Bun, choose a specific port
```

## Quick Reference

Start everything with custom ports:
```bash
# In terminal 1 (API on port 4000)
cd apps/api
PORT=4000 bun dev

# In terminal 2 (Expo on port 9000)
cd apps/mobile
expo start --port 9000
```

Or from root with Turborepo:
```bash
# Uses configured ports (3001 and 8082)
pnpm dev
```

## Notes

- The Expo mobile app also opens additional ports for the development server and websockets, but these are managed automatically by Expo
- When running the mobile app on a physical device, make sure your device is on the same network as your development machine
- The API CORS is configured to allow all origins in development - adjust in production

## Related Files

- API Port: `apps/api/src/index.ts` (line 54)
- Expo Port: `apps/mobile/package.json` (scripts section)

