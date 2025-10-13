# HeySport Setup Guide

## Prerequisites

Before starting, ensure you have the following installed:

- **Node.js** >= 18.0.0 ([Download](https://nodejs.org/))
- **pnpm** >= 9.0.0 (Install: `npm install -g pnpm`)
- **Bun** >= 1.0.0 ([Install](https://bun.sh/): `curl -fsSL https://bun.sh/install | bash`)
- **Expo CLI** (Will be installed with dependencies)

### For Mobile Development

- **iOS**: macOS with Xcode installed
- **Android**: Android Studio with Android SDK
- **Expo Go app** on your mobile device (for testing)

## Initial Setup

1. **Clone and Install Dependencies**

```bash
cd /Users/fernandoabolafio/projects/heysport
pnpm install
```

This will install all dependencies across the monorepo.

2. **Verify Installation**

```bash
# Type check all packages
pnpm type-check

# Should output: "Tasks: X successful"
```

## Running the Applications

### Option 1: Run Everything (Recommended)

Start all applications simultaneously:

```bash
pnpm dev
```

This starts:
- **Mobile app** (Expo Metro bundler on port 8082)
- **API server** (Bun server on http://localhost:3001)

### Option 2: Run Individual Apps

**API Server Only:**
```bash
cd apps/api
bun dev
# Server runs on http://localhost:3001
```

**Mobile App Only:**
```bash
cd apps/mobile
pnpm dev
# Expo dev tools will open
```

## Testing the Setup

### Test the API

Once the API is running, test it:

```bash
# Health check
curl http://localhost:3001

# Get a user
curl http://localhost:3001/api/users/123

# Create a user
curl -X POST http://localhost:3001/api/users \
  -H "Content-Type: application/json" \
  -d '{"email":"test@heysport.com","name":"Test User"}'
```

### Test the Mobile App

1. Run `pnpm dev` in the mobile directory
2. Scan the QR code with:
   - **iOS**: Camera app
   - **Android**: Expo Go app
3. The app should load and display "Welcome to HeySport!"

## Project Structure

```
heysport/
├── apps/
│   ├── mobile/              # React Native app (Expo)
│   │   ├── App.tsx          # Main app component
│   │   ├── metro.config.js  # Metro bundler config
│   │   └── package.json
│   └── api/                 # Hono API (Bun)
│       ├── src/
│       │   └── index.ts     # API entry point
│       └── package.json
├── packages/
│   ├── typescript-config/   # Shared TS configs
│   │   ├── base.json
│   │   ├── node.json
│   │   └── react-native.json
│   └── types/               # Shared TypeScript types
│       └── src/
│           └── index.ts     # Type definitions
└── turbo.json               # Turborepo config
```

## Available Commands

From the **root directory**:

- `pnpm dev` - Run all apps in development mode
- `pnpm build` - Build all apps
- `pnpm lint` - Lint all apps
- `pnpm type-check` - Type check all packages
- `pnpm clean` - Clean build artifacts

## Development Workflow

1. **Adding Shared Types**: Edit `packages/types/src/index.ts`
2. **Mobile Development**: Work in `apps/mobile/`
3. **API Development**: Work in `apps/api/src/`
4. **TypeScript Config**: Modify `packages/typescript-config/`

## Common Issues

### Issue: "Cannot find module @repo/types"

**Solution**: Run `pnpm install` from the root directory.

### Issue: Metro bundler errors in mobile app

**Solution**: 
```bash
cd apps/mobile
rm -rf node_modules .expo
cd ../..
pnpm install
```

### Issue: API won't start

**Solution**: Ensure Bun is installed:
```bash
bun --version
# If not installed: curl -fsSL https://bun.sh/install | bash
```

### Issue: Port 3001 already in use

**Solution**: 
```bash
# Kill the process using port 3001
lsof -ti:3001 | xargs kill -9

# Or change the port in apps/api/src/index.ts or set PORT env var
```

### Issue: Port 8082 already in use (Expo)

**Solution**:
```bash
# Kill the process using port 8082
lsof -ti:8082 | xargs kill -9

# Or change the --port flag in apps/mobile/package.json scripts
```

## Next Steps

1. **Configure Environment Variables**: Create `.env` files as needed
2. **Add More Shared Packages**: Create new packages in `packages/`
3. **Set Up Database**: Add database connection in the API
4. **Add Authentication**: Implement auth flow across mobile and API
5. **Add Linting**: Set up ESLint configurations
6. **Add Testing**: Set up Jest or Vitest for testing

## Learn More

- [Turborepo Documentation](https://turbo.build/repo/docs)
- [Expo Documentation](https://docs.expo.dev/)
- [Hono Documentation](https://hono.dev/)
- [Bun Documentation](https://bun.sh/docs)
- [pnpm Workspace](https://pnpm.io/workspaces)

## Support

For issues or questions, please check the documentation links above or consult the team.

