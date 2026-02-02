// server/index.js
import 'dotenv/config';
import express from 'express';
import http from 'http';
import { WebSocketServer } from 'ws';
import cors from 'cors';
import session from 'express-session';
import routes from './routes/index.js';
import { WebSocketController } from './controllers/WebSocketController.js';
import { serve, setup } from 'swagger-ui-express';
import { specs } from './config/swagger.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Create shared session store
const sessionStore = new session.MemoryStore();

const sessionConfig = {
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  store: sessionStore,
  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax'
  }
};

app.set('trust proxy', 1);

app.use(cors({
  origin: 'http://localhost:8080',
  credentials: true
}));

app.use(express.json());

const sessionParser = session(sessionConfig);
app.use(sessionParser);

// API routes
app.use('/api-docs', serve, setup(specs));
app.use('/api', routes);

// Static files
const staticDir = path.join(__dirname, '../client/dist');
app.use(express.static(staticDir, { maxAge: '1d' }));

app.get('*', (req, res) => {
  if (req.url.startsWith('/api') || req.url.startsWith('/api-docs')) {
    return res.status(404).json({ error: 'API endpoint not found' });
  }
  res.sendFile(path.join(staticDir, 'index.html'));
});

// HTTP + WebSocket server
const server = http.createServer(app);
const wss = new WebSocketServer({ noServer: true });

// Handle WebSocket upgrade with session validation
server.on('upgrade', (req, socket, head) => {
  if (req.url !== '/game') {
    socket.destroy();
    return;
  }

  sessionParser(req, {}, () => {
    if (!req.session?.isAuthenticated) {
      socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
      socket.destroy();
      return;
    }

    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit('connection', ws, req);
    });
  });
});

// Handle game logic
wss.on('connection', (ws, req) => {
  WebSocketController.handleConnection(ws, req);
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📘 Swagger UI: http://localhost:${PORT}/api-docs`);
});

// Keep WS alive
setInterval(() => {
  wss.clients.forEach(client => {
    if (client.readyState === client.OPEN) client.ping();
  });
}, 30000);