import type { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger.js';
import jsonwebtoken from 'jsonwebtoken';

// Extend Express Request type to include user
declare global {
  namespace Express {
    interface Request {
      user?: any;
    }
  }
}

export const authMiddleware = (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  let token = '';

  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1] ?? '';
  } else if (req.query.token && typeof req.query.token === 'string') {
    token = req.query.token;
  }

  if (!token) {
    logger.warn('AUTHORIZATION_DENIED', `Missing token — ip=${req.ip} path=${req.path}`);
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
      // JWT_SECRET is validated at startup by config/index.ts — this is a safeguard only
      logger.error('AUTH_CONFIG_ERROR', 'JWT_SECRET is not set');
      return res.status(500).json({ error: 'Server authentication configuration error' });
    }
    const decoded = jsonwebtoken.verify(token, jwtSecret) as { id: string; role: string };
    req.user = decoded;

    logger.info('AUTHORIZATION_GRANTED', `userId=${decoded.id} path=${req.path}`);
    next();
  } catch {
    logger.warn('AUTHORIZATION_DENIED', `Invalid token — ip=${req.ip} path=${req.path}`);
    res.status(401).json({ error: 'Invalid token' });
  }
};
