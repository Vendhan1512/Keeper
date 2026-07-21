import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import { loggerMiddleware } from './middleware/loggerMiddleware';
import { v1Routes } from './routes/v1';

const app = express();

app.use(helmet());
app.use(cors());
app.use(compression());
app.use(express.json());
app.use(loggerMiddleware);

app.use('/api/v1', v1Routes);

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Backend running on port ${PORT}`);
});
