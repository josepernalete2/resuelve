import 'dotenv/config';
import path from 'node:path';
import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { prisma } from './lib/prisma';
import agenteRoutes from './routes/agente.routes';
import familiaRoutes from './routes/familia.routes';
import gastosRoutes from './routes/gastos.routes';
import hogarRoutes from './routes/hogar.routes';
import imagenesRoutes from './routes/imagenes.routes';
import listaComprasRoutes from './routes/listaCompras.routes';
import notificacionesRoutes from './routes/notificaciones.routes';
import productosRoutes from './routes/productos.routes';
import recetasRoutes from './routes/recetas.routes';
import { AppError, errorHandler } from './utils/errors';

export const app = express();
const PORT = Number(process.env.PORT ?? 3001);
const esProduccion = process.env.NODE_ENV === 'production';

app.disable('x-powered-by');

// Cabeceras HTTP de seguridad con Helmet (permitiendo carga de fotos de /uploads en el frontend)
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  }),
);

// Lista estricta de orígenes CORS permitidos leída desde .env
const origenesConfigurados = (
  process.env.CORS_ALLOWED_ORIGINS ??
  (esProduccion ? '' : 'http://localhost:5173,http://127.0.0.1:5173')
)
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

const origenesPermitidos = new Set(origenesConfigurados);

app.use(
  cors({
    origin: (origin, callback) => {
      // Permitir peticiones sin cabecera Origin (same-origin, proxy local de Vite o healthchecks)
      if (!origin) {
        callback(null, true);
        return;
      }
      if (origenesPermitidos.has(origin)) {
        callback(null, true);
        return;
      }
      callback(
        new AppError(403, 'Origen no permitido por la política de seguridad CORS.'),
      );
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'X-Hogar-Id',
      'X-Miembro-Id',
    ],
  }),
);

// Límite global preventivo contra abuso general de la API
const apiGlobalLimiter = rateLimit({
  windowMs: 60_000,
  limit: esProduccion ? 240 : 600,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (_req, res) => {
    res.status(429).json({
      error: 'Demasiadas solicitudes. Por favor intenta de nuevo en unos segundos.',
    });
  },
});

app.use('/api', apiGlobalLimiter);
app.use(express.json({ limit: '6mb' }));
app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads')));

app.get('/api/health', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: 'ok', database: 'connected' });
  } catch {
    res.status(500).json({ status: 'error', database: 'disconnected' });
  }
});

app.use('/api/hogar', hogarRoutes);
app.use('/api/familia', familiaRoutes);
app.use('/api/productos', productosRoutes);
app.use('/api/recetas', recetasRoutes);
app.use('/api/lista-compras', listaComprasRoutes);
app.use('/api/gastos', gastosRoutes);
app.use('/api/agente', agenteRoutes);
app.use('/api/imagenes', imagenesRoutes);
app.use('/api/notificaciones', notificacionesRoutes);

app.use((_req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada.' });
});

app.use(errorHandler);

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Resuelve API escuchando en http://localhost:${PORT}`);
  });
}
