const fs = require('fs');
const path = require('path');
const http = require('http');
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { Server } = require('socket.io');
const connectDB = require('./config/db');
const seedDatabase = require('./seed/seedData');

dotenv.config();

const app = express();
const server = http.createServer(app);
const allowedOrigins = [
  process.env.CLIENT_URL,
  process.env.RENDER_EXTERNAL_URL,
  'http://localhost:5173',
  'http://localhost:5000',
].filter(Boolean);

const corsOriginCheck = (origin, callback) => {
  // Allow same-origin requests (Render single-service) and configured origins
  if (!origin || allowedOrigins.includes(origin) || process.env.NODE_ENV === 'production') {
    return callback(null, true);
  }
  return callback(null, true);
};

const io = new Server(server, {
  cors: {
    origin: corsOriginCheck,
    credentials: true,
  },
});

app.set('io', io);

io.on('connection', (socket) => {
  socket.on('join_offer', (offerId) => {
    if (offerId) socket.join(String(offerId));
  });

  socket.on('leave_offer', (offerId) => {
    if (offerId) socket.leave(String(offerId));
  });

  socket.on('typing', ({ offerId, userName }) => {
    if (offerId) {
      socket.to(String(offerId)).emit('partner_typing', { offerId, userName });
    }
  });
});

app.use(
  cors({
    origin: corsOriginCheck,
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'AlangShip Connect API',
    location: 'Alang-Sosiya, Bhavnagar, Gujarat, India',
  });
});

// API Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/vessels', require('./routes/vesselRoutes'));
app.use('/api/offers', require('./routes/offerRoutes'));
app.use('/api/contracts', require('./routes/contractRoutes'));
app.use('/api/transactions', require('./routes/transactionRoutes'));
app.use('/api/rentals', require('./routes/rentalRoutes'));
app.use('/api/tides', require('./routes/tideRoutes'));
app.use('/api/plots', require('./routes/plotRoutes'));
app.use('/api/compliance', require('./routes/complianceRoutes'));
app.use('/api/scrap', require('./routes/scrapRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/dashboard', require('./routes/dashboardRoutes'));
app.use('/api/chat', require('./routes/chatRoutes'));

// Serve built React client in production (Render unified Web Service)
const clientDistPath = path.join(__dirname, '../client/dist');
if (fs.existsSync(path.join(clientDistPath, 'index.html'))) {
  app.use(express.static(clientDistPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/socket.io')) {
      return next();
    }
    return res.sendFile(path.join(clientDistPath, 'index.html'));
  });
}

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: `Route ${req.originalUrl} not found` });
});

// Error handler
app.use((err, _req, res, _next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({ message: err.message || 'Internal Server Error' });
});

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();
  await seedDatabase({ clearExisting: false });
  server.listen(PORT, () => {
    console.log(`AlangShip Connect server + Socket.IO running on http://localhost:${PORT}`);
  });
};

if (require.main === module) {
  startServer();
}

module.exports = app;
