import Redis from 'ioredis';

// Purpose: Caching, AI memory, Job Queue, Execution Queue
export const redisClient = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');

redisClient.on('error', (err) => {
  console.error('Redis connection error:', err);
});

redisClient.on('connect', () => {
  console.log('Successfully connected to Redis.');
});
