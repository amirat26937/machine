import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import helmet from 'helmet';
import { RateLimiterMemory } from 'rate-limiter-flexible';
import http from 'http';
import authRoutes from './routes/auth.js';
import productRoutes from './routes/products.js';
import adminRoutes from './routes/admin.js';
import chatRoutes from './routes/chat.js';
import adapter from './lib/adapter.js';

dotenv.config();
const app = express();

// Security & Middleware
app.use(helmet());
app.use(cors({ origin: '*' }));
app.use(express.json({ limit: '10mb' }));

// Rate Limiting
const rateLimiter = new RateLimiterMemory({ keyPrefix: 'api', points: 100, duration: 60 });
app.use((req, res, next) => rateLimiter.consume(req.ip).then(() => next()).catch(() => res.status(429).json({ error: 'Too Many Requests' })));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/chat', chatRoutes);

// Static Files
app.use(express.static('public'));

// No MongoDB used: the app uses a file-based adapter in `lib/adapter.js` for persistence

// Server (use http server so we can attach sockets)
const PORT = process.env.PORT || 3000;
const server = http.createServer(app);

// simple health check
app.get('/_health', (req, res) => res.json({ ok: true, timestamp: new Date().toISOString() }));

process.on('uncaughtException', (err) => {
	console.error('Uncaught Exception', err && err.stack || err);
});
process.on('unhandledRejection', (reason) => {
	console.error('Unhandled Rejection', reason);
});

// Try to dynamically enable Socket.IO for realtime chat. If Socket.IO is not installed
// the app will continue to work with REST-based chat endpoints.
(async () => {
	try {
		const { Server } = await import('socket.io');
		const io = new Server(server, { cors: { origin: '*' } });
		console.log('Socket.IO enabled');

		io.use(async (socket, next) => {
			try {
				const token = socket.handshake.auth && socket.handshake.auth.token || (socket.handshake.headers && socket.handshake.headers.authorization && socket.handshake.headers.authorization.split(' ')[1]);
				if (!token) return next();
				// lazy import of jwt to avoid failing when not used
				const jwt = await import('jsonwebtoken');
				const payload = jwt.verify(token, process.env.JWT_SECRET || 'devsecret');
				socket.user = { id: payload.id, role: payload.role, email: payload.email };
				return next();
			} catch (err) {
				console.warn('Socket auth failed', err && err.message);
				return next();
			}
		});

		io.on('connection', (socket) => {
			const uid = socket.user ? socket.user.id : null;
			console.log('Socket connected', uid || socket.id);

			socket.on('joinThread', async (threadId) => {
				if (!threadId) return;
				socket.join('thread:' + threadId);
			});

			socket.on('message', async (payload) => {
				try {
					// payload: { threadId, text }
					if (!payload || !payload.threadId || !payload.text) return;
					const fromId = socket.user ? socket.user.id : payload.from || 'guest';
					const msg = await adapter.addMessage(payload.threadId, fromId, payload.text);
					io.to('thread:' + payload.threadId).emit('message', { threadId: payload.threadId, message: msg });
				} catch (err) {
					console.error('socket message error', err && err.message);
				}
			});
		});
	} catch (err) {
		console.log('Socket.IO not enabled (package missing). Realtime chat unavailable until you install socket.io');
	}
})();

server.listen(PORT, () => console.log('Server running on http://localhost:' + PORT));

server.on('error', (err) => {
	console.error('Server error', err && err.message);
});
