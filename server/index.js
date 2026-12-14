import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { initSchema } from './db.js';
import { seedStarterData } from './seedData.js';
import biblesRouter from './routes/bibles.js';
import studyRouter from './routes/study.js';
import libraryRouter from './routes/library.js';
import assistantRouter from './routes/assistant.js';
import settingsRouter from './routes/settings.js';

initSchema();
seedStarterData();

const app = express();
const PORT = Number(process.env.PORT || 3001);

app.use(cors());
app.use(express.json({ limit: '5mb' }));

app.get('/api/health', (req, res) => {
  res.json({ ok: true, time: new Date().toISOString() });
});

app.use('/api/bibles', biblesRouter);
app.use('/api/study', studyRouter);
app.use('/api/library', libraryRouter);
app.use('/api/assistant', assistantRouter);
app.use('/api/settings', settingsRouter);

// Serve built frontend in production
const distDir = path.resolve(process.cwd(), 'dist');
if (process.env.NODE_ENV === 'production' && fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('/{*splat}', (req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.use((err, req, res, next) => {
  console.error('API Error:', err);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`Hermeneutics Bible Study API running on http://localhost:${PORT}`);
});
