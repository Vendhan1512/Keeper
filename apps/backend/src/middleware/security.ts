import type { Request, Response, NextFunction } from 'express';
import rateLimit from 'express-rate-limit';

// Global Rate Limiter: max 100 requests per 15 minutes per IP
export const rateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    status: 'error',
    message: 'Too many requests from this IP, please try again later.',
  }
});

export const requireHttps = (req: Request, res: Response, next: NextFunction) => {
  if (process.env.NODE_ENV === 'production' && req.headers['x-forwarded-proto'] !== 'https') {
    return res.status(403).json({
      status: 'error',
      message: 'Please use HTTPS'
    });
  }
  next();
};
