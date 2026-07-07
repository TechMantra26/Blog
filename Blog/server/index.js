import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from './config.js';
import contentRoutes from './routes/contentRoutes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

app.use(cors({ origin: true }));
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/health', (_req, res) => {
	res.json({ status: 'ok', service: 'blog-cms', port: config.port });
});

app.use('/api/content', contentRoutes);

app.get('/', (_req, res) => {
	res.redirect('/admin.html');
});

app.use((error, _req, res, _next) => {
	console.error(error);
	res.status(500).json({ error: 'Internal server error', message: error.message });
});

app.listen(config.port, () => {
	console.log(`CMS server running at http://localhost:${config.port}`);
	console.log(`Admin panel: http://localhost:${config.port}/admin.html`);
});
