# API Development Guide: Blueprint Library and Easy-RPC

This guide explains how to build API endpoints using the Blueprint library and Easy-RPC system. It's designed for AI agents and developers to understand the architecture and correctly implement new API endpoints.

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Blueprint Library](#blueprint-library)
3. [Easy-RPC System](#easy-rpc-system)
4. [Creating a New API Endpoint](#creating-a-new-api-endpoint)
5. [Type Safety and Compilation](#type-safety-and-compilation)
6. [Best Practices](#best-practices)
7. [Common Patterns](#common-patterns)

## Architecture Overview

The API system consists of three main components:

```
┌─────────────────┐
│  Blueprint Lib  │  ← Type definitions & service interfaces
│  (TypeScript)   │
└────────┬────────┘
         │
         │ Defines types
         │
┌────────▼────────┐
│   API Service   │  ← Implementation of endpoints
│   (Fastify)     │
└────────┬────────┘
         │
         │ Uses Easy-RPC
         │
┌────────▼────────┐
│   Easy-RPC      │  ← RPC routing & serialization
│   (Fastify)     │
└─────────────────┘
```

### Component Responsibilities

- **Blueprint Library**: Defines TypeScript types, request/response interfaces, and service contracts
- **API Service**: Implements the actual business logic for endpoints
- **Easy-RPC**: Handles HTTP routing, request/response serialization, and endpoint discovery

## Blueprint Library

### Purpose

The Blueprint library (`libs/{project}-blueprint/`) serves as the **single source of truth** for:
- Request/Response type definitions
- Service interface contracts
- Shared data models
- Type-safe API contracts

### Structure

```
libs/{project}-blueprint/
├── ts/                          # Source TypeScript files
│   ├── service/                # Service definitions
│   │   └── {service-name}/      # Service-specific types
│   │       ├── index.ts         # Service interface
│   │       └── {endpoint}/      # Endpoint-specific types
│   │           └── {endpoint}.ts
│   └── {models}/                # Shared data models
├── ts_gen/                      # Generated files (typia)
├── ts_dist/                     # Compiled output
└── package.json
```

### TypeScript Compilation Flow

1. **Source Files** (`ts/`) - You write TypeScript with typia decorators
2. **Typia Generation** (`ts_gen/`) - Typia generates optimized code
3. **TypeScript Compilation** (`ts_dist/`) - TypeScript compiles to JavaScript
4. **Auto-compilation** - Watch mode compiles on save via nodemon

### Key Concepts

#### Service Interface

A service interface defines the contract for a group of related endpoints:

```typescript
// libs/{project}-blueprint/ts/service/api/index.ts
import { rpc } from 'easy-rpc/index';
import { GetUserRequest, GetUserResponse } from './user/getUser';
import { CreateUserRequest, CreateUserResponse } from './user/createUser';

export default interface ApiService<Ctx> {
  user: {
    getUser: rpc<GetUserRequest, GetUserResponse, Ctx>;
    createUser: rpc<CreateUserRequest, CreateUserResponse, Ctx>;
  };
}
```

#### Request/Response Types

Each endpoint has its own request and response types:

```typescript
// libs/{project}-blueprint/ts/service/api/user/getUser.ts
export interface GetUserRequest {
  id: string;
}

export interface GetUserResponse {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

// Optional: Validation function using typia
export function assertRequest(body: unknown): GetUserRequest {
  return typia.assert<GetUserRequest>(body);
}
```

#### The `rpc` Type

The `rpc<Req, Res, Ctx>` type from `easy-rpc/index` defines an RPC function signature:

```typescript
type rpc<Req, Res, Ctx> = (req: Req, ...rest: Ctx[]) => Promise<Res>;
```

This ensures type safety between the service interface and implementation.

## Easy-RPC System

### Purpose

Easy-RPC provides:
- Automatic endpoint routing based on object structure
- Type-safe RPC calls
- Support for nested endpoints
- WebSocket support (optional)

### How It Works

Easy-RPC uses the service object structure to create HTTP endpoints:

```typescript
// Service structure
{
  user: {
    getUser: async (req, ctx) => { ... },
    createUser: async (req, ctx) => { ... }
  }
}

// Creates endpoints:
// POST /rpc/api/user/getUser
// POST /rpc/api/user/createUser
```

### Two Variants

#### `fastify` (Path-based routing)

Uses wildcard paths: `POST /rpc/api/*`

```typescript
import { createService } from 'easy-rpc/fastify';

app.register(createService('/rpc/api', apiService));
// Endpoint: POST /rpc/api/user/getUser
```

#### `fastify2` (Direct routing)

Creates direct routes: `POST /rpc/api/user/getUser`

```typescript
import { createService } from 'easy-rpc/fastify2';

app.register(createService('/rpc/api', apiService));
// Endpoint: POST /rpc/api/user/getUser
```

### Context

The context provides access to:
- `req`: FastifyRequest object
- `reply`: FastifyReply object
- `db`: Database connection function (if configured)

```typescript
export interface Context {
  req: FastifyRequest;
  reply: FastifyReply;
  db: (dbName?: string) => Promise<Connection>;
}
```

## Creating a New API Endpoint

### Step-by-Step Guide

#### Step 1: Define Types in Blueprint

Create the request/response types in the Blueprint library:

```typescript
// libs/{project}-blueprint/ts/service/api/user/getUser.ts
import typia from 'typia';

export interface GetUserRequest {
  id: string;
}

export interface GetUserResponse {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

// Optional: Validation function
export function assertRequest(body: unknown): GetUserRequest {
  return typia.assert<GetUserRequest>(body);
}
```

#### Step 2: Add to Service Interface

Update the service interface in Blueprint:

```typescript
// libs/{project}-blueprint/ts/service/api/index.ts
import { rpc } from 'easy-rpc/index';
import { GetUserRequest, GetUserResponse } from './user/getUser';

export default interface ApiService<Ctx> {
  user: {
    getUser: rpc<GetUserRequest, GetUserResponse, Ctx>;
    // ... other endpoints
  };
}
```

#### Step 3: Implement in API Service

Create the implementation in the API service:

```typescript
// services/{project}-api/src/api/user/getUser.ts
import { Context } from '../../core/rpc';
import {
  assertRequest,
  GetUserRequest,
  GetUserResponse,
} from '{project}-blueprint/service/api/user/getUser';
import HTTPError from '{project}-error'; // or similar

export default async function getUser(
  body: GetUserRequest,
  ctx: Context
): Promise<GetUserResponse> {
  // Validate request
  const { id } = assertRequest(body);

  // Get database connection
  const db = await ctx.db();

  // Implement business logic
  const [users] = await db.query(
    'SELECT * FROM users WHERE id = ?',
    [id]
  );

  if (users.length === 0) {
    throw new HTTPError(404, 'User not found');
  }

  const user = users[0];

  // Return response matching GetUserResponse type
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt.toISOString(),
  };
}
```

#### Step 4: Export from Service Module

Add to the service index:

```typescript
// services/{project}-api/src/api/user/index.ts
import getUser from './getUser';

export default {
  getUser,
};
```

#### Step 5: Register in Main Service

Ensure the service is registered in the main API service:

```typescript
// services/{project}-api/src/api/index.ts
import userService from './user';

export default {
  user: userService,
  // ... other services
};
```

#### Step 6: Verify Registration

Check that the service is registered in the server:

```typescript
// services/{project}-api/src/server.ts
import apiService from './api';

// Service is registered via:
app.register(createService('/rpc/api', apiService));
```

### Endpoint URL Structure

The endpoint URL is constructed from:
- Base path: `/rpc/api` (from `createService`)
- Service path: `user` (from service object key)
- Method path: `getUser` (from method name)

**Final URL**: `POST /rpc/api/user/getUser`

## Type Safety and Compilation

### Blueprint Compilation

The Blueprint library uses a special compilation process:

1. **Source** (`ts/`) → Typia processes decorators
2. **Generated** (`ts_gen/`) → Typia output
3. **Compiled** (`ts_dist/`) → Final JavaScript

### Watch Mode

Run `pnpm watch` in the Blueprint library to auto-compile on save:

```bash
cd libs/{project}-blueprint
pnpm watch
```

This uses nodemon to watch for changes and automatically:
1. Runs typia generation
2. Compiles TypeScript
3. Fixes source maps

### Importing from Blueprint

Always import from the compiled output:

```typescript
// ✅ Correct
import { GetUserRequest } from '{project}-blueprint/service/api/user/getUser';

// ❌ Wrong - don't import from ts/ directly
import { GetUserRequest } from '{project}-blueprint/ts/service/api/user/getUser';
```

The package.json exports are configured to point to `ts_dist/`.

## Best Practices

### 1. Always Define Types First

Define request/response types in Blueprint **before** implementing the endpoint. This ensures type safety across the entire system.

### 2. Use Validation Functions

Use `assertRequest` or similar validation functions to validate incoming requests:

```typescript
export default async function getUser(body: GetUserRequest, ctx: Context) {
  const { id } = assertRequest(body);
  // id is now guaranteed to be a string
}
```

### 3. Match Service Structure

Keep the service implementation structure matching the Blueprint interface:

```typescript
// Blueprint interface
export default interface ApiService<Ctx> {
  user: {
    getUser: rpc<...>;
  };
}

// Implementation must match
export default {
  user: {
    getUser: async (body, ctx) => { ... }
  }
}
```

### 4. Use Context for Dependencies

Access database connections, authentication, etc. through the context:

```typescript
// ✅ Good
const db = await ctx.db();
const user = auth.verify(ctx.req);

// ❌ Bad - don't create connections directly
const db = await createConnection(...);
```

### 5. Return Proper Types

Always return objects that match the response type exactly:

```typescript
// ✅ Good - matches GetUserResponse
return {
  id: user.id,
  name: user.name,
  email: user.email,
  createdAt: user.createdAt.toISOString(),
};

// ❌ Bad - missing fields or wrong types
return {
  id: user.id,
  name: user.name,
  // Missing email and createdAt
};
```

### 6. Handle Errors Properly

Use HTTPError for HTTP errors:

```typescript
import HTTPError from '{project}-error';

if (!user) {
  throw new HTTPError(404, 'User not found');
}
```

### 7. Use Nested Structures for Organization

Group related endpoints under nested objects:

```typescript
// Blueprint
export default interface ApiService<Ctx> {
  user: {
    profile: {
      get: rpc<...>;
      update: rpc<...>;
    };
    settings: {
      get: rpc<...>;
      update: rpc<...>;
    };
  };
}

// Creates endpoints:
// POST /rpc/api/user/profile/get
// POST /rpc/api/user/profile/update
// POST /rpc/api/user/settings/get
// POST /rpc/api/user/settings/update
```

## Common Patterns

### Pattern 1: Simple CRUD Endpoint

```typescript
// Blueprint: libs/{project}-blueprint/ts/service/api/user/getUser.ts
export interface GetUserRequest {
  id: string;
}

export interface GetUserResponse {
  id: string;
  name: string;
  email: string;
}

// Implementation: services/{project}-api/src/api/user/getUser.ts
export default async function getUser(
  body: GetUserRequest,
  ctx: Context
): Promise<GetUserResponse> {
  const { id } = assertRequest(body);
  const db = await ctx.db();

  const [users] = await db.query(
    'SELECT * FROM users WHERE id = ?',
    [id]
  );

  if (users.length === 0) {
    throw new HTTPError(404, 'User not found');
  }

  return {
    id: users[0].id,
    name: users[0].name,
    email: users[0].email,
  };
}
```

### Pattern 2: Nested Endpoints

```typescript
// Blueprint
export default interface ApiService<Ctx> {
  user: {
    profile: {
      get: rpc<GetProfileRequest, GetProfileResponse, Ctx>;
      update: rpc<UpdateProfileRequest, UpdateProfileResponse, Ctx>;
    };
  };
}

// Implementation structure
export default {
  user: {
    profile: {
      get: async (body, ctx) => { ... },
      update: async (body, ctx) => { ... },
    },
  },
};
```

### Pattern 3: Authentication

```typescript
import auth from '../../core/auth';

export default async function getUser(
  body: GetUserRequest,
  ctx: Context
): Promise<GetUserResponse> {
  // Verify authentication
  const { sub: accountId } = auth.verify(ctx.req);

  // Use accountId in query
  const db = await ctx.db();
  const [users] = await db.query(
    'SELECT * FROM users WHERE id = ? AND accountId = ?',
    [body.id, accountId]
  );

  // ...
}
```

### Pattern 4: Database Transactions

```typescript
export default async function createUser(
  body: CreateUserRequest,
  ctx: Context
): Promise<CreateUserResponse> {
  const db = await ctx.db();

  await db.beginTransaction();
  try {
    await db.query('INSERT INTO users ...', [...]);
    await db.query('INSERT INTO user_profiles ...', [...]);
    await db.commit();

    return { success: true };
  } catch (error) {
    await db.rollback();
    throw error;
  }
}
```

## Summary

1. **Blueprint defines types** - All request/response types live in the Blueprint library
2. **Service interface defines contract** - The service interface in Blueprint defines the API contract
3. **API service implements logic** - The API service implements the actual business logic
4. **Easy-RPC handles routing** - Easy-RPC automatically creates HTTP endpoints from the service structure
5. **Type safety throughout** - TypeScript ensures types match between Blueprint and implementation

### Quick Checklist for New Endpoints

- [ ] Define `Request` and `Response` interfaces in Blueprint
- [ ] Add endpoint to service interface in Blueprint
- [ ] Create implementation function in API service
- [ ] Export from service module
- [ ] Verify service is registered in server
- [ ] Test endpoint: `POST /rpc/api/{service}/{method}`
- [ ] Ensure types match between Blueprint and implementation

### Key Files to Modify

When creating a new endpoint:

1. **Blueprint**: `libs/{project}-blueprint/ts/service/{service}/{endpoint}/{endpoint}.ts`
2. **Blueprint**: `libs/{project}-blueprint/ts/service/{service}/index.ts`
3. **API**: `services/{project}-api/src/api/{service}/{endpoint}/{endpoint}.ts`
4. **API**: `services/{project}-api/src/api/{service}/index.ts`
5. **API**: `services/{project}-api/src/api/index.ts` (if new service)

This architecture ensures type safety, clear separation of concerns, and maintainable code.
