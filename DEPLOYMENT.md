# Docker Compose deployment

The Compose stack serves the React application through Nginx, proxies API and
Socket.IO traffic to the backend, and can enable automatic HTTPS with Caddy.
MongoDB is external; use a managed MongoDB service or provide another reachable
MongoDB URI.

## Configure

1. Install Docker Engine with Docker Compose v2.
2. Copy the example environment files:

   ```powershell
   Copy-Item .env.example .env
   Copy-Item backend\.env.example backend\.env
   ```

3. Set `DOMAIN` in the root `.env` to the public DNS name for the server.
   Point that domain to the server and allow inbound TCP ports 80 and 443.
4. In `backend/.env`, set `MONGO_URL`, `JWT_SECRET` (at least 32 characters),
   and `FRONTEND_URL` to `https://` followed by the same domain. Set
   `GEMINI_API_KEY` and all three Cloudinary values; the backend validates
   these required settings at startup.

Do not commit either `.env` file. The examples contain placeholders only.

## Deploy the frontend to Vercel

Set the Vercel frontend project's `VITE_API_URL` environment variable to the
backend origin, for example `https://your-backend.onrender.com`. Do not include
`/api` or a trailing slash. Vite embeds this value at build time, so redeploy
after changing it. Set the backend's `FRONTEND_URL` on Render to the frontend's
exact public origin.

For local Vite development, leave `VITE_API_URL` empty to use the configured
proxy to `http://localhost:3000`.

## Run locally

```powershell
docker compose up --build -d
docker compose ps
```

For local Compose, use `FRONTEND_URL=http://127.0.0.1:8080` in
`backend/.env`, then open `http://127.0.0.1:8080`. The backend is published
only on loopback at port 3000; the frontend container proxies browser requests
to it internally.

## Deploy with HTTPS

With DNS and server firewall configured, start the HTTPS profile:

```powershell
docker compose --profile tls up --build -d
docker compose --profile tls ps
```

Caddy obtains and renews the TLS certificate and proxies to the frontend. The
frontend and backend ports remain bound to loopback, so only Caddy is exposed
publicly. Check service output with:

```powershell
docker compose logs --tail 100 backend frontend caddy
```

The backend health check waits for MongoDB connectivity before marking the
service healthy. Persistent application data should be backed up at the
configured MongoDB provider; Caddy certificate state is stored in named
volumes.
