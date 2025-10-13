# Getting Started with HeySport

Welcome to the HeySport monorepo! This guide will help you get up and running quickly.

## 🚀 Quick Start (3 Steps)

### Step 1: Verify Prerequisites

Make sure you have these installed:

```bash
# Check Node.js (need >= 18.0.0)
node --version

# Check pnpm (need >= 9.0.0)
pnpm --version

# Check Bun (need >= 1.0.0)
bun --version
```

**Missing something?** See the [Installation](#installation) section below.

### Step 2: Install Dependencies

```bash
pnpm install
```

This installs all dependencies for:
- API server (Hono + Bun)
- Mobile app (Expo + React Native)
- Shared packages (TypeScript configs + types)

### Step 3: Start Development

```bash
pnpm dev
```

This starts both the API and mobile app simultaneously!

- **API**: http://localhost:3001
- **Mobile**: Expo Metro bundler on port 8082 - Scan QR code with Expo Go app

## 📱 Development

### Running Individual Apps

**API Only:**
```bash
cd apps/api
bun dev
```

**Mobile Only:**
```bash
cd apps/mobile
pnpm dev
```

### Testing the API

```bash
# Health check
curl http://localhost:3001

# Get a user
curl http://localhost:3001/api/users/123
```

### Testing the Mobile App

1. Install **Expo Go** on your phone:
   - [iOS App Store](https://apps.apple.com/app/expo-go/id982107779)
   - [Google Play Store](https://play.google.com/store/apps/details?id=host.exp.exponent)

2. Run `pnpm dev` in `apps/mobile`

3. Scan the QR code with:
   - **iOS**: Camera app → opens in Expo Go
   - **Android**: Expo Go app → Scan QR

## 🏗️ Project Structure

```
heysport/
├── apps/
│   ├── api/                 # Hono API (Bun runtime)
│   │   └── src/index.ts     # API routes & logic
│   └── mobile/              # Expo/React Native app
│       └── App.tsx          # Mobile app entry
├── packages/
│   ├── types/               # Shared TypeScript types
│   └── typescript-config/   # Shared TS configs
├── turbo.json               # Turborepo pipeline
├── pnpm-workspace.yaml      # pnpm workspace config
└── package.json             # Root package.json
```

## 🎯 What's Included

### ✅ Configured & Ready to Use

- **Turborepo** - Fast build system for monorepos
- **pnpm Workspaces** - Efficient dependency management
- **Expo/React Native** - Mobile app development
- **Hono + Bun** - Ultra-fast API server
- **TypeScript** - Full type safety across the monorepo
- **Shared Types** - Type definitions used by both apps
- **Metro Config** - Configured for monorepo structure

### 📦 Shared Packages

**@repo/types** - Shared TypeScript types
```typescript
import type { User, ApiResponse } from '@repo/types';
```

**@repo/typescript-config** - Shared TypeScript configurations
- `base.json` - Base config
- `react-native.json` - For mobile app
- `node.json` - For API server

## 🛠️ Common Tasks

### Type Checking

```bash
pnpm type-check
```

### Building

```bash
pnpm build
```

### Linting (when configured)

```bash
pnpm lint
```

### Adding Dependencies

**To the API:**
```bash
cd apps/api
bun add <package-name>
```

**To the Mobile App:**
```bash
cd apps/mobile
pnpm add <package-name>
```

**To Shared Types:**
```bash
cd packages/types
pnpm add -D <package-name>
```

## 📚 Learn More

- **Turborepo**: https://turbo.build/repo/docs
- **Expo**: https://docs.expo.dev/
- **Hono**: https://hono.dev/
- **Bun**: https://bun.sh/docs
- **pnpm**: https://pnpm.io/

## 💡 Tips

1. **Use TypeScript**: Define shared types in `packages/types` for consistency
2. **Hot Reload**: Both apps support hot reload in development
3. **Turbo Cache**: Second runs are faster thanks to Turborepo caching
4. **Workspace Protocol**: Dependencies use `workspace:*` for monorepo packages

## Installation

### pnpm

```bash
npm install -g pnpm
```

### Bun

```bash
curl -fsSL https://bun.sh/install | bash
```

### Expo CLI (included in dependencies)

Installed automatically with `pnpm install`.

## 🆘 Need Help?

- Check [SETUP.md](./SETUP.md) for detailed setup instructions
- See [VERIFICATION.md](./VERIFICATION.md) for verification steps
- Read [README.md](./README.md) for more details

## 🎉 You're Ready!

Start building amazing things with HeySport!

```bash
pnpm dev
```

Happy coding! 🚀

