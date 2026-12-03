import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function getRequestedPort(): number {
  if (process.env.PORT) return Number(process.env.PORT) || 3000;
  const idx = process.argv.indexOf('--port');
  if (idx !== -1 && process.argv[idx + 1]) {
    return Number(process.argv[idx + 1]) || 3000;
  }
  return 3000;
}

async function startServer() {
  const app = express();
  const port = getRequestedPort();
  const isProd = process.env.NODE_ENV === 'production';

  app.set('trust proxy', 1);

  // Fast health probe available immediately on boot
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, timestamp: new Date().toISOString() });
  });

  let ready = false;
  let initError: unknown = null;
  let readyPromise: Promise<void> = Promise.resolve();

  // Gatekeeper waits for async route/vite initialization if a request arrives during boot
  app.use(async (_req, res, next) => {
    if (initError) {
      return res.status(500).json({ error: 'Server failed to initialize' });
    }
    if (!ready) {
      try {
        await readyPromise;
      } catch (err) {
        initError = err;
        return res.status(500).json({ error: 'Server initialization failed' });
      }
    }
    return next();
  });

  const httpServer = http.createServer(app);

  readyPromise = (async () => {
    const uploadsDir = path.resolve(__dirname, 'uploads');
    app.use('/uploads', express.static(uploadsDir, { maxAge: '30d' }));

    const { registerApiRoutes } = await import('./src/server/routes.ts');
    registerApiRoutes(app);

    if (!isProd) {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: {
          middlewareMode: true,
          hmr: false,
        },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    } else {
      const distDir = path.resolve(__dirname, 'dist');
      app.use(
        '/assets',
        express.static(path.join(distDir, 'assets'), {
          maxAge: '1y',
          immutable: true,
        })
      );
      app.use(express.static(distDir, { maxAge: '1h' }));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }

    ready = true;
    console.log('Marxlyte routes and frontend middleware ready');
  })();

  readyPromise.catch((err) => {
    initError = err;
    console.error('Server initialization error:', err);
  });

  // Bind port 3000 immediately so readiness checks pass without waiting on Vite/module loading
  await new Promise<void>((resolve, reject) => {
    httpServer.once('error', reject);
    httpServer.listen(port, '0.0.0.0', () => {
      console.log(`Marxlyte server listening on http://0.0.0.0:${port} (${isProd ? 'production' : 'development'})`);
      resolve();
    });
  });
}

startServer().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});
