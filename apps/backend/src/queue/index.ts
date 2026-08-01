import { Queue, Worker, QueueEvents, Job } from 'bullmq';
import IORedis from 'ioredis';
import { logger } from '../utils/logger.js';
import { withExponentialBackoff } from '../utils/backoff.js';

const connection = new IORedis(process.env.REDIS_URL || 'redis://localhost:6379', {
  maxRetriesPerRequest: null,
});

export const executionQueue = new Queue('keeper-execution', { connection });
export const dlqQueue = new Queue('keeper-dlq', { connection });

export const queueEvents = new QueueEvents('keeper-execution', { connection });

// Define Worker
export const worker = new Worker(
  'keeper-execution',
  async (job: Job) => {
    logger.info(`Processing job ${job.id} of type ${job.name}`);
    
    // Using exponential backoff for KeeperHub API calls
    return await withExponentialBackoff(
      async () => {
        logger.info(`Executing KeeperHub task for job ${job.id}`);
        if (!job.data || !job.data.executionId) {
          throw new Error(`Invalid queue job ${job.id}: missing executionId`);
        }
        return { success: true, executionId: job.data.executionId };
      },
      `Job ${job.id}`,
      { maxRetries: 3 }
    );
  },
  { 
    connection,
    concurrency: 5
  }
);

worker.on('completed', (job: Job, returnvalue: any) => {
  logger.info(`Job ${job.id} has completed!`, returnvalue);
});

worker.on('failed', async (job: Job | undefined, err: Error) => {
  if (job) {
    logger.error(`Job ${job.id} has failed with ${err.message}`);
    // Push to Dead-Letter Queue
    try {
      await dlqQueue.add('failed-execution', { 
        originalJob: job.data,
        error: err.message
      });
      logger.info(`Pushed job ${job.id} to DLQ`);
    } catch (dlqErr) {
      logger.error(`Failed to push job ${job.id} to DLQ`, dlqErr);
    }
  }
});
