# Development Guide

## Prerequisites

| Tool | Version | Notes |
|---|---|---|
| Node.js | 20+ | ESM (`"type": "module"` in package.json) |
| npm | 9+ | Ships with Node 20 |
| PostgreSQL | 14+ | Local install or Docker |
| Redis | 6+ | Local install or Docker |
| Git | Any | |

---

## Initial Setup

### 1. Clone and install

```bash
git clone <repo-url>
cd hmis-api
npm install
```

### 2. Environment

```bash
cp .env.example .env
```

Edit `.env` — the minimum required for local development:

```env
NODE_ENV=development
WEBSERVER_PORT=5000
DATABASE_URL=postgresql://postgres:yourpassword@localhost:5432/hmis_db
JWT_ACCESS_SECRET=any-long-dev-secret-64-chars-minimum-aaaaaaaaaa
JWT_REFRESH_SECRET=another-different-long-dev-secret-64-chars-bbbb
REDIS_HOST=127.0.0.1
REDIS_PORT=6379
```

Email is optional in development — if `EMAIL_HOST` is not set, email functions will fail silently or throw. Configure a free SMTP service like Mailtrap for testing.

### 3. Start infrastructure (option A — Docker)

```bash
# Start only postgres and redis, not the api
docker compose up postgres redis -d
```

### 3. Start infrastructure (option B — local services)

Make sure `postgresql` and `redis-server` are running on their default ports.

### 4. Prepare the database

```bash
npm run db:generate   # generates Prisma client from schema.prisma
npm run db:migrate    # creates tables via migrations
```

### 5. Start the dev server

```bash
npm run dev
```

Nodemon watches `src/` and restarts on file changes.

The server starts at `http://localhost:5000`.  
Swagger UI: `http://localhost:5000/api/docs`

---

## npm Scripts

| Script | Command | Description |
|---|---|---|
| `npm run dev` | `nodemon src/server.js` | Development server with hot reload |
| `npm start` | `node src/server.js` | Production start (no reload) |
| `npm run db:generate` | `prisma generate` | Regenerate Prisma client after schema changes |
| `npm run db:migrate` | `prisma migrate dev` | Create and apply a new migration |
| `npm run db:push` | `prisma db push` | Push schema changes without creating migration files |
| `npm run db:studio` | `prisma studio` | Open Prisma Studio GUI |
| `npm test` | `jest --detectOpenHandles` | Run all tests |
| `npm run test:unit` | `jest tests/unit` | Unit tests only |
| `npm run test:integration` | `jest tests/integration` | Integration tests only |
| `npm run test:watch` | `jest --watch` | Watch mode |
| `npm run test:coverage` | `jest --coverage` | Coverage report |
| `npm run lint` | `eslint src/` | Lint source files |
| `npm run lint:fix` | `eslint src/ --fix` | Auto-fix lint issues |

---

## Adding a New Module

Follow the consistent file layout used by every existing module.

### Step 1 — Create the module directory and files

```
src/modules/{name}/
├── {name}.route.js
├── {name}.controller.js
├── {name}.service.js
├── {name}.repository.js
└── {name}.validator.js
```

### Step 2 — Implement each layer

**validator.js** — Define Joi schemas:

```javascript
import Joi from 'joi';

export const createThingSchema = Joi.object({
    name: Joi.string().min(2).max(100).required(),
    // ...
});
```

**repository.js** — Database queries only, no business logic:

```javascript
import prisma from '../../config/database.js';

export async function findAll({ skip, limit }) {
    return prisma.thing.findMany({ skip, take: limit });
}

export async function countAll() {
    return prisma.thing.count();
}

export async function create(data) {
    return prisma.thing.create({ data });
}
```

**service.js** — Business logic. Throws `ApiError` subclasses on rule violations:

```javascript
import * as repo from './thing.repository.js';
import { NotFoundError, ConflictError } from '../../utils/ApiError.js';
import { sanitizePagination } from '../../utils/helper.js';

export async function list(query) {
    const { page, limit, skip } = sanitizePagination(query);
    const [data, total] = await Promise.all([repo.findAll({ skip, limit }), repo.countAll()]);
    return { data, total, page, limit };
}

export async function create(dto) {
    // validate business rules here, not in controller
    return repo.create(dto);
}
```

**controller.js** — Thin. Extract request data, call service, send response:

```javascript
import * as service from './thing.service.js';
import { sendSuccess, sendCreated, sendPaginated } from '../../utils/response.js';

export async function list(req, res, next) {
    try {
        const { data, total, page, limit } = await service.list(req.query);
        sendPaginated(res, data, total, page, limit);
    } catch (err) {
        next(err);
    }
}

export async function create(req, res, next) {
    try {
        const thing = await service.create(req.body);
        sendCreated(res, thing);
    } catch (err) {
        next(err);
    }
}
```

**route.js** — Wire routes with middleware:

```javascript
import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { authorize } from '../../middlewares/role.middleware.js';
import { validate, validateParams } from '../../middlewares/validation.middleware.js';
import { ROLES } from '../../utils/constants.js';
import * as controller from './thing.controller.js';
import { createThingSchema } from './thing.validator.js';

const router = Router();
router.use(authenticate);

router.get('/', controller.list);
router.post('/', authorize(ROLES.ADMIN, ROLES.SUPER_ADMIN), validate(createThingSchema), controller.create);

export default router;
```

### Step 3 — Register the route in `src/routes/index.js`

```javascript
import thingRoutes from '../modules/thing/thing.route.js';
router.use('/things', thingRoutes);
```

### Step 4 — Add the Prisma model

Edit `prisma/schema.prisma`, add the model, then:

```bash
npm run db:migrate
npm run db:generate
```

---

## Code Conventions

### Response helpers

Always use the helpers from `src/utils/response.js`:

| Helper | Status | Use case |
|---|---|---|
| `sendSuccess(res, data)` | 200 | Successful GET / action |
| `sendCreated(res, data)` | 201 | Resource created |
| `sendNoContent(res)` | 204 | Delete / logout |
| `sendPaginated(res, data, total, page, limit)` | 200 | List endpoints |

### Error classes

Throw from services — the error handler catches them:

```javascript
import { NotFoundError, BadRequestError, ConflictError } from '../../utils/ApiError.js';

throw new NotFoundError('Patient not found');         // 404
throw new BadRequestError('Insufficient stock');      // 400
throw new ConflictError('Email already registered'); // 409
```

### Pagination

```javascript
import { sanitizePagination } from '../../utils/helper.js';

const { page, limit, skip } = sanitizePagination(req.query);
// page: clamped to [1, ∞]
// limit: clamped to [1, 100]
// skip: (page - 1) * limit — ready for Prisma's skip/take
```

### Excluding sensitive fields

```javascript
import { excludeFields } from '../../utils/helper.js';

return excludeFields(user, ['password', 'roleId']);
```

---

## Project File Layout

```
hmis-api/
├── src/
│   ├── app.js                  # Express app (middleware pipeline only)
│   ├── server.js               # HTTP server + cluster + graceful shutdown
│   ├── routes/index.js         # Root API router
│   ├── config/
│   │   ├── database.js         # pg.Pool + PrismaClient
│   │   ├── redis.js            # ioredis instance
│   │   ├── logger.js           # Winston logger
│   │   └── swagger.js          # Swagger spec + UI
│   ├── middlewares/
│   │   ├── auth.middleware.js       # authenticate, optionalAuthenticate
│   │   ├── role.middleware.js       # authorize, authorizeOwnerOrRoles
│   │   ├── validation.middleware.js # validate, validateParams, validateQuery
│   │   └── error.middleware.js      # notFoundHandler, errorHandler
│   ├── modules/
│   │   ├── auth/
│   │   ├── users/
│   │   ├── patients/
│   │   ├── doctors/
│   │   ├── appointments/
│   │   ├── opd/
│   │   ├── ipd/
│   │   ├── billing/
│   │   ├── pharmacy/
│   │   ├── laboratory/
│   │   └── reports/
│   ├── utils/
│   │   ├── ApiError.js       # Error classes (BadRequestError, NotFoundError, …)
│   │   ├── constants.js      # ROLES, STATUS, PAGINATION, TOKEN_EXPIRY, REDIS_KEYS
│   │   ├── helper.js         # hashPassword, generateOTP, sanitizePagination, …
│   │   ├── jwtToken.js       # signAccessToken, verifyRefreshToken, buildTokenPair
│   │   ├── response.js       # sendSuccess, sendCreated, sendPaginated
│   │   └── email.js          # sendOTPEmail, sendWelcomeEmail, …
│   └── uploads/              # File upload destination (empty, git-kept)
├── prisma/
│   └── schema.prisma
├── logs/                     # Created at runtime; gitignored
├── docs/                     # This documentation
├── tests/                    # Jest tests
├── Dockerfile
├── docker-compose.yml
├── .env.example
└── package.json
```

---

## Logging in Development

Console output is colorized and formatted as:

```
10:32:11 [info]: Server started {"port":5000,"env":"development","pid":12345}
10:32:12 [info]: GET /api/v1/patients {"ip":"::1"}
10:32:12 [debug]: Prisma Query {"query":"SELECT ...","duration":"4ms"}
```

Set `LOG_LEVEL=debug` to see Prisma SQL queries.

---

## Testing

Tests live in `tests/` and use Jest with Supertest:

```bash
npm test                  # all tests
npm run test:unit         # tests/unit/**
npm run test:integration  # tests/integration/**
npm run test:coverage     # generates coverage/
```

Jest config is in `package.json`:

- Coverage collected from `src/modules/**/*.js` and `src/services/**/*.js`
- Routes and validators excluded from coverage (they are tested indirectly via integration tests)
- Transform disabled — tests run natively as ESM

Test environment setup file: `tests/setup.js`.

---

## Swagger / API Docs

Swagger UI is mounted at `/api/docs` via `swagger-jsdoc` + `swagger-ui-express`.

JSDoc `@swagger` comments in route files define the spec. After adding a new route, restart the server — the spec is regenerated at startup.

Access at: `http://localhost:5000/api/docs`
