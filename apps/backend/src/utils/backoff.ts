import { logger } from './logger';

export interface BackoffOptions {
  maxRetries?: number;
  initialDelayMs?: number;
  maxDelayMs?: number;
  factor?: number;
}

/**
 * Executes a function with exponential backoff retries.
 * @param fn The async function to execute
 * @param options Configuration for the backoff
 * @param context A string context for logging
 */
export async function withExponentialBackoff<T>(
  fn: () => Promise<T>,
  context: string = 'Operation',
  options: BackoffOptions = {}
): Promise<T> {
  const {
    maxRetries = 3,
    initialDelayMs = 1000,
    maxDelayMs = 10000,
    factor = 2,
  } = options;

  let attempt = 0;
  let currentDelay = initialDelayMs;

  while (attempt <= maxRetries) {
    try {
      return await fn();
    } catch (error: any) {
      attempt++;
      if (attempt > maxRetries) {
        logger.error(`[Backoff] ${context} failed after ${maxRetries} retries`, error);
        throw error;
      }
      
      logger.warn(`[Backoff] ${context} attempt ${attempt} failed. Retrying in ${currentDelay}ms...`, error.message);
      
      await new Promise((resolve) => setTimeout(resolve, currentDelay));
      
      // Calculate next delay with jitter to prevent thundering herd
      const jitter = Math.random() * 200;
      currentDelay = Math.min(currentDelay * factor + jitter, maxDelayMs);
    }
  }
  
  throw new Error('Unreachable code in exponential backoff');
}
