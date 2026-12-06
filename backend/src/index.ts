import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import { prisma } from './lib/prisma';
import agenteRoutes from './routes/agente.routes';
import familiaRoutes from './routes/familia.routes';
import gastosRoutes from './routes/gastos.routes';
import hogarRoutes from './routes/hogar.routes';
import listaComprasRoutes from './routes/listaCompras.routes';
import productosRoutes from './routes/productos.routes';
import recetasRoutes from './routes/recetas.routes';
import { errorHandler } from './utils/errors';

export const app = express();
const PORT = Number(process.env.PORT ?? 3001);

app.use(cors());
app.use(express.json());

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

app.use((_req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada.' });
});

app.use(errorHandler);

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Resuelve API escuchando en http://localhost:${PORT}`);
  });
}
