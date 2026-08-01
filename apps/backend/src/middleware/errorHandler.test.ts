import { describe, it, expect, vi } from 'vitest';
import { errorHandler, AppError } from './errorHandler';
import { Request, Response, NextFunction } from 'express';

describe('errorHandler', () => {
  it('should handle AppError correctly', () => {
    const err = new AppError('Test error', 404);
    const req = {} as Request;
    const res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
      headersSent: false
    } as unknown as Response;
    const next = vi.fn() as NextFunction;

    errorHandler(err, req, res, next);

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({
      status: 'error',
      message: 'Test error'
    });
  });
  
  it('should handle unknown errors with 500', () => {
    const err = new Error('Unknown crash');
    const req = {} as Request;
    const res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
      headersSent: false
    } as unknown as Response;
    const next = vi.fn() as NextFunction;

    errorHandler(err, req, res, next);

    expect(res.status).toHaveBeenCalledWith(500);

    expect(res.json).toHaveBeenCalledWith({
      status: 'error',
      message: 'Unknown crash'
    });
  });
});
