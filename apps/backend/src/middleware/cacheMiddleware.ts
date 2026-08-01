import { Request, Response, NextFunction } from 'express';
import { getCache, setCache } from '../utils/cache.js';

export const cacheMiddleware = (durationInSeconds: number) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    // Only cache GET requests
    if (req.method !== 'GET') {
      return next();
    }

    const key = `cache:${req.originalUrl || req.url}`;
    const cachedResponse = await getCache(key);

    if (cachedResponse) {
      return res.json(cachedResponse);
    }

    // Intercept res.json to cache the response before sending it
    const originalJson = res.json;
    res.json = function (body) {

      res.json = originalJson;
      setCache(key, body, durationInSeconds);
      return res.json(body);
    };

    next();
  };
};
