require('dotenv').config();
const express = require('express');
const cors = require('cors');
const config = require('./config');
const connectMongo = require('./config/mongo');
const { syncDatabase } = require('./config/sync');
const swagger = require('./config/swagger');

// Routes
const ownerAuthRoutes = require('./routes/ownerAuth.routes');
const userAuthRoutes = require('./routes/userAuth.routes');
const ownerRoutes = require('./routes/owner.routes');
const workspaceRoutes = require('./routes/workspace.routes');
const ticketRoutes = require('./routes/tickets.routes');
const publicRoutes = require('./routes/public.routes');
const knowledgeRoutes = require('./routes/knowledge.routes');

const app = express();
const PORT = config.port;

// ---- Middleware ----
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ---- Swagger ----
swagger.setup(app);

// ---- Health / Root ----
app.get('/', (req, res) => {
  res.json({
    name: 'SupCrud by Crudzaso API',
    version: '1.0.0',
    team: 'Crudzaso',
    docs: '/api-docs',
    health: '/health',
    endpoints: {
      ownerAuth: '/api/owner/auth',
      userAuth: '/api/auth',
      ownerPanel: '/api/owner',
      workspace: '/api/workspace',
      tickets: '/api/tickets',
      public: '/api/public',
      knowledgeBase: '/api/kb'
    }
  });
});

app.get('/health', async (req, res) => {
  const mongoose = require('mongoose');
  res.json({
    status: 'ok',
    message: 'SupCrud by Crudzaso API is running',
    timestamp: new Date().toISOString(),
    services: {
      mongo: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
    }
  });
});

// ---- API Routes ----
app.use('/api/owner/auth', ownerAuthRoutes);
app.use('/api/auth', userAuthRoutes);
app.use('/api/owner', ownerRoutes);
app.use('/api/workspace', workspaceRoutes);
app.use('/api/tickets', ticketRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/kb', knowledgeRoutes);

// ---- 404 handler ----
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Ruta no encontrada: ${req.method} ${req.originalUrl}`,
    docs: '/api-docs'
  });
});

// ---- Error handler ----
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    success: false,
    message: err.message || 'Error interno del servidor'
  });
});

// ---- Startup ----
const start = async () => {
  try {
    await connectMongo();
    await syncDatabase();
    app.listen(PORT, () => {
      console.log(`SupCrud by Crudzaso API running on port ${PORT}`);
      console.log(`Docs: http://localhost:${PORT}/api-docs`);
    });
  } catch (err) {
    console.error('Startup error:', err);
    process.exit(1);
  }
};

start();

module.exports = app;
