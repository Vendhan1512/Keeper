import { describe, it, expect, vi } from 'vitest';
import { withExponentialBackoff } from './backoff';

describe('withExponentialBackoff', () => {
  it('should return result on first try if successful', async () => {
    const fn = vi.fn().mockResolvedValue('success');
    const result = await withExponentialBackoff(fn, 'test context');
    expect(result).toBe('success');
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('should retry and succeed on subsequent attempts', async () => {
    const fn = vi.fn()
      .mockRejectedValueOnce(new Error('fail 1'))
      .mockRejectedValueOnce(new Error('fail 2'))
      .mockResolvedValue('success');
      
    const result = await withExponentialBackoff(fn, 'test context', { initialDelayMs: 10 });
    expect(result).toBe('success');
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it('should throw after max retries are exceeded', async () => {
    const fn = vi.fn().mockRejectedValue(new Error('always fail'));
    
    await expect(withExponentialBackoff(fn, 'test context', { 
      maxRetries: 2,
      initialDelayMs: 10 
    })).rejects.toThrow('always fail');
    
    expect(fn).toHaveBeenCalledTimes(3); // Initial + 2 retries
  });
});
