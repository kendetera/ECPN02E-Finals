import express from 'express';
import cookieParser from 'cookie-parser';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import authRoutes from './routes/auth.js';
import userRoutes from './routes/users.js';
import employeeRoutes from './routes/employees.js';
import payrollRoutes from './routes/payroll.js';
import salesRoutes from './routes/sales.js';
import dashboardRoutes from './routes/dashboard.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientDist = path.join(__dirname, '..', 'client', 'dist');

// Builds the app around a data store, so tests can pass an in-memory one.
export function createApp({ store }) {
  const app = express();
  app.set('trust proxy', 1); // behind Caddy
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  app.get('/api/health', (_req, res) => res.json({ ok: true }));
  app.use('/api/auth', authRoutes(store));
  app.use('/api/users', userRoutes(store));
  app.use('/api/employees', employeeRoutes(store));
  app.use('/api/payroll', payrollRoutes(store));
  app.use('/api/sales', salesRoutes(store));
  app.use('/api/dashboard', dashboardRoutes(store));
  app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }));

  // Serve the built React app; any other path returns index.html (client-side routing).
  app.use(express.static(clientDist));
  app.get('/{*splat}', (_req, res) => res.sendFile(path.join(clientDist, 'index.html')));

  app.use((err, _req, res, _next) => {
    // Problems with the request itself are the sender's, not the server's.
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'The request could not be read. Reload the page and try again.' });
    }
    if (err.type === 'entity.too.large') {
      return res.status(413).json({ error: 'That is too much data to send at once.' });
    }
    console.error(err);
    res.status(500).json({ error: 'Something went wrong on the server. Try again; if it keeps happening, tell the admin.' });
  });
  return app;
}
