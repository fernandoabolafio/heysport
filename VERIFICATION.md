# HeySport Monorepo Verification

This document contains verification steps to ensure your monorepo is set up correctly.

## ✅ Verification Checklist

### 1. Dependencies Installed

```bash
cd /Users/fernandoabolafio/projects/heysport
pnpm install
```

**Expected**: All packages installed without errors.

### 2. TypeScript Type Checking

```bash
pnpm type-check
```

**Expected Output**:
```
✓ Tasks: 3 successful, 3 total
```

### 3. Workspace Structure

Verify all packages are recognized:

```bash
pnpm list --depth=0
```

**Expected**: Should list all workspace packages:
- @repo/api
- @repo/mobile
- @repo/types
- @repo/typescript-config

### 4. API Server Test

Test the Hono API server:

```bash
cd apps/api
bun run src/index.ts &
sleep 2
curl http://localhost:3001
kill %1
```

**Expected Output**:
```json
{"success":true,"message":"HeySport API is running!"}
```

### 5. Shared Types Working

Check that shared types are properly linked:

```bash
# In API
grep -r "@repo/types" apps/api/src/

# In Mobile
grep -r "@repo/types" apps/mobile/App.tsx
```

**Expected**: Both should show imports of shared types.

### 6. Metro Config (Mobile)

Verify metro.config.js exists and is properly configured:

```bash
cat apps/mobile/metro.config.js
```

**Expected**: Should show monorepo-aware Metro configuration.

### 7. Build Process

```bash
pnpm build
```

**Expected**: Build completes successfully (API shows "Build not required for Bun").

## 🎯 Quick Functionality Tests

### Test 1: API Endpoints

Start the API and test all endpoints:

```bash
cd apps/api
bun dev
```

In another terminal:

```bash
# Health check
curl http://localhost:3001

# Get user
curl http://localhost:3001/api/users/test-123

# Create user
curl -X POST http://localhost:3001/api/users \
  -H "Content-Type: application/json" \
  -d '{"email":"verify@test.com","name":"Verify User"}'
```

### Test 2: Mobile App

```bash
cd apps/mobile
pnpm start
```

- Scan QR code with Expo Go
- Should see "Welcome to HeySport!" with user name displayed

### Test 3: Type Safety

Try making a type error to verify TypeScript is working:

```typescript
// In apps/api/src/index.ts, temporarily change:
const user: User = {
  id,
  // Remove required fields to test
};
```

Run `pnpm type-check` - should show errors.

## 📦 Package Resolution

Verify workspace packages are properly linked:

```bash
# Check API dependencies
cd apps/api
pnpm list @repo/types

# Check Mobile dependencies  
cd ../mobile
pnpm list @repo/types
```

**Expected**: Both should show `@repo/types` linked from workspace.

## 🔧 Turborepo Verification

Check Turborepo is properly configured:

```bash
# View task graph
cd /Users/fernandoabolafio/projects/heysport
turbo run type-check --graph

# Verify caching works (run twice)
pnpm type-check
pnpm type-check
```

**Expected**: Second run should show cached results.

## ✨ Success Criteria

Your setup is complete when:

1. ✅ `pnpm install` completes without errors
2. ✅ `pnpm type-check` passes for all packages
3. ✅ `pnpm build` runs successfully
4. ✅ API server starts and responds to requests
5. ✅ Mobile app starts with Expo
6. ✅ Shared types are imported correctly in both apps
7. ✅ Turborepo caching works

## 🐛 Common Issues

If any verification fails, see SETUP.md for troubleshooting steps.

---

**Status**: All checks should pass for a properly configured monorepo.

