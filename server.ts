import 'dotenv/config';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { WebSocket, WebSocketServer } from 'ws';
import { createApp } from './server/app.ts';
import { authStore } from './server/authStore.ts';
import { notificationStore } from './server/notificationStore.ts';

/**
 * Local development / self-hosted entry point.
 *
 * Vercel deploys use `api/index.ts` (serverless) instead, which imports the
 * same `createApp()` factory but without Vite middleware or WebSockets.
 */
function resolveListenPort(): number {
  const portArgIndex = process.argv.findIndex(
    (arg) => arg === '--port' || arg.startsWith('--port=')
  );
  if (portArgIndex >= 0) {
    const arg = process.argv[portArgIndex];
    const raw = arg.includes('=') ? arg.split('=')[1] : process.argv[portArgIndex + 1];
    const cliPort = Number(raw);
    if (Number.isFinite(cliPort) && cliPort > 0) {
      return cliPort;
    }
  }

  const envPort = Number(process.env.PORT);
  const nginxPort = Number(process.env.NGINX_PORT);
  const defaultAppPort = Number(process.env.DEFAULT_APP_PORT || 3000);
  if (Number.isFinite(envPort) && envPort > 0 && envPort !== nginxPort) {
    return envPort;
  }

  return Number.isFinite(defaultAppPort) && defaultAppPort > 0 ? defaultAppPort : 3000;
}

async function startServer() {
  const app = createApp();
  const port = resolveListenPort();
  const isProd = process.env.NODE_ENV === 'production';

  // ------------------------------------------------------------------
  // HTTP + Real-Time WebSocket Server (/ws/notifications)
  // ------------------------------------------------------------------

  const httpServer = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });

  const clients = new Map<WebSocket, { userId: string | null }>();

  const unsubscribeStore = notificationStore.subscribe((event) => {
    for (const [socket, meta] of clients.entries()) {
      if (socket.readyState !== WebSocket.OPEN) continue;

      if (event.type === 'notification:new') {
        const target = event.notification.targetUserId;
        if (target === null || target === meta.userId) {
          socket.send(
            JSON.stringify({
              type: 'notification:new',
              notification: event.notification,
            })
          );
        }
      } else {
        const expectedKey = meta.userId ? `user:${meta.userId}` : 'guest';
        if (event.viewerKey === expectedKey) {
          socket.send(JSON.stringify(event));
        }
      }
    }
  });

  wss.on('error', (err) => {
    console.error('WebSocketServer error:', err);
  });

  wss.on('connection', (socket) => {
    const meta: { userId: string | null } = { userId: null };
    clients.set(socket, meta);

    socket.on('error', () => {
      clients.delete(socket);
    });

    socket.send(
      JSON.stringify({
        type: 'notifications:init',
        notifications: notificationStore.listForViewer(null),
      })
    );

    socket.on('message', (rawData) => {
      try {
        const msg = JSON.parse(String(rawData)) as { type?: string; token?: string };
        if (msg.type === 'auth') {
          const user = msg.token ? authStore.getUserByToken(msg.token) : null;
          meta.userId = user?.id ?? null;
          socket.send(
            JSON.stringify({
              type: 'notifications:init',
              notifications: notificationStore.listForViewer(meta.userId),
            })
          );
        }
      } catch {
        // ignore malformed frames
      }
    });

    socket.on('close', () => {
      clients.delete(socket);
    });
  });

  httpServer.on('upgrade', (req, socket, head) => {
    socket.on('error', () => {
      // ignore abrupt client socket resets during upgrade
    });
    try {
      const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
      if (url.pathname === '/ws/notifications') {
        wss.handleUpgrade(req, socket, head, (wsClient) => {
          wss.emit('connection', wsClient, req);
        });
      } else {
        socket.destroy();
      }
    } catch {
      socket.destroy();
    }
  });

  // ------------------------------------------------------------------
  // Vite Middleware (Dev) or Static Dist Serving (Production)
  // ------------------------------------------------------------------

  if (!isProd) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
        watch:
          process.env.DISABLE_HMR === 'true'
            ? null
            : { ignored: ['**/data/**', '**/dev-dist/**', '**/dist/**'] },
      },
      plugins: [
        {
          name: 'disable-vite-hmr-client-ws',
          enforce: 'post',
          transform(code, id) {
            if (
              (id.includes('vite/dist/client/client.mjs') || id.endsWith('/@vite/client')) &&
              /const createWebSocketModuleRunnerTransport\s*=/.test(code)
            ) {
              return {
                code: code.replace(
                  /const createWebSocketModuleRunnerTransport\s*=\s*\([^)]*\)\s*=>\s*\{/,
                  'const createWebSocketModuleRunnerTransport = () => ({ async connect() {}, disconnect() {}, send() {} }); const _unusedCreateWebSocketModuleRunnerTransport = (options) => {'
                ),
                map: null,
              };
            }
            return undefined;
          },
        },
      ],
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.use((_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  httpServer.on('close', () => {
    unsubscribeStore();
  });

  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`Kumars MED server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Kumars MED server:', err);
  process.exit(1);
});
