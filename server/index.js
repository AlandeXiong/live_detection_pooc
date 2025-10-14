import express from 'express';
import morgan from 'morgan';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

import { router as apiRouter } from './routes/api.js';

dotenv.config();

// Debug: Log environment variables on startup
console.log('Environment variables loaded:');
console.log('FACE_ENDPOINT:', process.env.FACE_ENDPOINT || '(not set)');
console.log('FACE_APIKEY:', process.env.FACE_APIKEY ? '***' + process.env.FACE_APIKEY.slice(-4) : '(not set)');
console.log('PORT:', process.env.PORT || '(not set)');

// Initialize __dirname for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

app.use(morgan('dev'));
app.use(cors());
app.use(express.json({ limit: '2mb' }));

// Serve uploaded files
const uploadsPath = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsPath)) {
  fs.mkdirSync(uploadsPath, { recursive: true });
}
app.use('/uploads', express.static(uploadsPath));

// API routes
app.use('/api', apiRouter);

// Serve static client build in production or when it exists
const clientDist = path.join(__dirname, '../client/dist');
const clientIndex = path.join(clientDist, 'index.html');

if (process.env.NODE_ENV === 'production' || fs.existsSync(clientIndex)) {
  app.use(express.static(clientDist));
  app.get('*', (req, res) => {
    res.sendFile(clientIndex);
  });
}

const port = process.env.PORT || 3001;
app.listen(port, () => {
  console.log(`Server listening on http://localhost:${port}`);
});


