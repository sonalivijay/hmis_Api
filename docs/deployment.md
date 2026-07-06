# Deployment

## Overview

HMIS API ships with a multi-stage Dockerfile and a `docker-compose.yml` that orchestrates the API, PostgreSQL 16, and Redis 7 as a single deployable stack. In production, the Node.js process runs in cluster mode — one worker per CPU core.

---

## Environment Variables

Copy `.env.example` to `.env` and fill in every value before starting.

| Variable | Required | Default | Description |
|---|---|---|---|
| `NODE_ENV` | Yes | `development` | `production` enables cluster mode and tightens error messages |
| `WEBSERVER_PORT` | No | `5000` | Internal port the Node.js process listens on |
| `WEBSERVER_EXPOSED_PORT` | No | `3000` | Host port mapped to the container in docker-compose |
| `LOG_LEVEL` | No | `info` | Winston log level: `error`, `warn`, `info`, `debug` |
| `CORS_ORIGIN` | No | `*` | Comma-separated allowed origins. **Set explicitly in production.** |
| `DATABASE_URL` | Yes | — | Full PostgreSQL connection string |
| `DBHOST` | Yes (non-Docker) | `localhost` | PG host for direct pg.Pool |
| `DBPORT` | No | `5432` | |
| `DBUSERNAME` | Yes | — | |
| `DBPASSWORD` | Yes | — | |
| `DBNAME` | Yes | `hmis_db` | |
| `JWT_ACCESS_SECRET` | Yes | — | Min 64 random characters |
| `JWT_REFRESH_SECRET` | Yes | — | Min 64 random characters, different from access secret |
| `REDIS_HOST` | No | `127.0.0.1` | Redis hostname |
| `REDIS_PORT` | No | `6379` | |
| `REDIS_PASSWORD` | No | — | Set in production |
| `REDIS_DB` | No | `0` | Redis logical DB index |
| `EMAIL_HOST` | No | — | SMTP server hostname |
| `EMAIL_PORT` | No | `587` | |
| `EMAIL_SECURE` | No | `false` | `true` for port 465 (SSL) |
| `EMAIL_USER` | No | — | SMTP username |
| `EMAIL_PASSWORD` | No | — | App password (not your account password) |
| `EMAIL_FROM` | No | — | Sender address shown in emails |

**Generate strong secrets:**

```bash
# Linux / macOS / Git Bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

---

## Docker — Full Stack

The `docker-compose.yml` brings up three containers on a shared bridge network (`hmis-network`):

| Service | Image | Exposed port |
|---|---|---|
| `api` | Local build (Node 22 Alpine) | `WEBSERVER_EXPOSED_PORT` → 5000 |
| `postgres` | `postgres:16-alpine` | `DBPORT` → 5432 |
| `redis` | `redis:7-alpine` | `REDIS_PORT` → 6379 |

### Step 1 — Create `.env`

```bash
cp .env.example .env
# Edit .env: set DB passwords, JWT secrets, CORS_ORIGIN, email settings
```

### Step 2 — Build and start

```bash
docker compose up --build -d
```

Docker Compose waits for PostgreSQL and Redis health checks to pass before starting the API.

### Step 3 — Run database migrations

The container does not run migrations automatically — run them manually after first startup:

```bash
docker compose exec api npx prisma migrate deploy
```

`prisma migrate deploy` applies pending production migrations without generating new files.

### Step 4 — Verify

```bash
curl http://localhost:3000/api/v1/health
# {"status":"ok","uptime":12.3,"timestamp":"..."}
```

### Useful commands

```bash
# View logs
docker compose logs -f api

# Restart API only
docker compose restart api

# Stop all services
docker compose down

# Stop and remove volumes (destroys data)
docker compose down -v

# Open Prisma Studio against the running DB
docker compose exec api npx prisma studio
```

---

## Dockerfile Deep Dive

The Dockerfile uses a three-stage build to minimize the final image size:

```
Stage 1: base
  └── node:22-alpine + dumb-init

Stage 2: deps
  └── npm ci --omit=dev
      (production dependencies only)

Stage 3: build
  └── npm ci (all deps)
      Copy source
      prisma generate (generates Prisma client)

Stage 4: production
  └── Copy node_modules from deps stage
      Copy .prisma from build stage
      chown logs/ uploads/ to node user
      Run as non-root user (node)
      EXPOSE 5000
      HEALTHCHECK (HTTP GET /health)
      ENTRYPOINT dumb-init (PID 1, correct signal forwarding)
```

**Why dumb-init?** Node.js as PID 1 in Docker does not handle SIGTERM correctly by default. `dumb-init` acts as a minimal init process that forwards signals and reaps zombie processes.

**Why non-root user?** Running as `node` (UID 1000) limits the blast radius of a container escape.

---

## Production Deployment (without Docker)

### 1. Prerequisites on the server

- Node.js 20+
- PostgreSQL 14+ running and accessible
- Redis 6+ running and accessible

### 2. Clone and install

```bash
git clone <repo-url> /opt/hmis-api
cd /opt/hmis-api
npm ci --omit=dev
npx prisma generate
```

### 3. Configure environment

```bash
cp .env.example .env
# Fill in all values with production settings
```

### 4. Run migrations

```bash
npx prisma migrate deploy
```

### 5. Start with a process manager

Use PM2 to manage the process:

```bash
npm install -g pm2

pm2 start src/server.js \
  --name hmis-api \
  --node-args="--env-file=.env" \
  --max-memory-restart 512M

pm2 save
pm2 startup   # generate systemd unit file
```

Because `src/server.js` manages clustering internally, set `--instances 1` in PM2 — the application forks its own workers.

### 6. Nginx reverse proxy

```nginx
upstream hmis_api {
    server 127.0.0.1:5000;
}

server {
    listen 80;
    server_name api.hospital.com;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl;
    server_name api.hospital.com;

    ssl_certificate     /etc/letsencrypt/live/api.hospital.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/api.hospital.com/privkey.pem;

    client_max_body_size 10M;

    location / {
        proxy_pass http://hmis_api;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

---

## Clustering and Scalability

In `NODE_ENV=production`, `src/server.js` forks one worker per CPU core:

```javascript
const NUM_CPUS = os.cpus().length;
// Each worker runs a full Express server on the same PORT
// OS round-robin load-balances incoming connections
```

**Worker crash recovery** — if a worker exits unexpectedly, the primary process detects the `exit` event and forks a replacement automatically. The API remains available during the restart.

**Scaling beyond a single node** — to scale across multiple servers:
1. Move session state to Redis (already done for tokens).
2. Put a load balancer (Nginx, AWS ALB, etc.) in front of multiple instances.
3. Ensure `CORS_ORIGIN` and JWT secrets are consistent across instances.

---

## Database Backup

PostgreSQL data is stored in Docker volume `postgres_data`. Back it up regularly:

```bash
# Create a compressed dump
docker compose exec postgres pg_dump \
  -U $DBUSERNAME \
  -d $DBNAME \
  --format=custom \
  > hmis_backup_$(date +%Y%m%d).dump

# Restore from dump
docker compose exec -T postgres pg_restore \
  -U $DBUSERNAME \
  -d $DBNAME \
  --clean \
  < hmis_backup_20260618.dump
```

For production, automate backups with a cron job or use a managed PostgreSQL service (AWS RDS, Supabase, Railway).

---

## Log Management

Logs are written to `./logs/` (mounted as a volume in Docker):

```
logs/
├── app-2026-06-18.log        # All levels, JSON, 14-day retention
├── error-2026-06-18.log      # Errors only, 30-day retention
├── exceptions-2026-06-18.log # Uncaught exceptions
└── rejections-2026-06-18.log # Unhandled promise rejections
```

Files rotate daily and are deleted automatically at retention limits (20 MB or configured day count). Ship logs to a central aggregator (Datadog, Loki, CloudWatch) for search and alerting in production.

---

## Health Check

```
GET /api/v1/health
```

Returns `200` with uptime and timestamp when the server is ready. The Docker `HEALTHCHECK` and load balancer health probes should target this endpoint.

Swagger UI is available at `/api/docs` for API exploration (disable in production via environment-gated `setupSwagger` call if needed).
