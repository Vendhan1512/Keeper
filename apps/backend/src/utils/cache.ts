import IORedis from 'ioredis';
import { logger } from './logger.js';

const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
export const redisClient = new IORedis(redisUrl, {
  maxRetriesPerRequest: null,
});

redisClient.on('connect', () => {
  logger.info('Connected to Redis Cache');
});

redisClient.on('error', (err) => {
  logger.error('Redis Cache Error', err);
});

export const getCache = async (key: string): Promise<any | null> => {
  try {
    const data = await redisClient.get(key);
    if (data) return JSON.parse(data);
    return null;
  } catch (err) {
    logger.error(`Error reading cache for key ${key}`, err);
    return null;
  }
};

export const setCache = async (key: string, value: any, ttlSeconds: number = 300) => {
  try {
    await redisClient.set(key, JSON.stringify(value), 'EX', ttlSeconds);
  } catch (err) {
    logger.error(`Error setting cache for key ${key}`, err);
  }
};
