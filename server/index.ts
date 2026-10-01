import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { aiQuery } from './controllers/aiController.js'; // Must use .js extension in imports for Node ESM

dotenv.config({ path: '.env.local' });

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// API route for AI query
app.post('/api/ai/query', aiQuery);

app.listen(PORT, () => {
  console.log(`Backend server running on http://localhost:${PORT}`);
});
