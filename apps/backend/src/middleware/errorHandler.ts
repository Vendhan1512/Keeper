import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';
import { ZodError } from 'zod';
import { KeeperHubBaseError } from '../../../../packages/keeperhub/src/errors/KeeperHubAuthErrors';

export class AppError extends Error {
  public statusCode: number;
  public isOperational: boolean;
  public details?: any;

  constructor(message: string, statusCode: number = 500, details?: any) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    this.details = details;
    Error.captureStackTrace(this, this.constructor);
  }
}

export const errorHandler = (
  err: Error | AppError | ZodError,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (res.headersSent) {
    return next(err);
  }

  // Handle Zod Validation Errors
  if (err instanceof ZodError) {
    logger.warn('Validation Error', { path: req.path, errors: err.errors });
    return res.status(400).json({
      status: 'error',
      message: 'Invalid input data',
      details: err.errors,
    });
  }

  // Handle KeeperHub Domain Errors
  if (err instanceof KeeperHubBaseError) {
    logger.warn(`KeeperHub Domain Error [${err.errorCode}]: ${err.message}`, { statusCode: err.statusCode, path: req.path });
    return res.status(err.statusCode).json({
      status: 'error',
      code: err.errorCode,
      message: err.message,
      ...(err.details && { details: err.details }),
    });
  }

  // Handle AppError (Operational)
  if (err instanceof AppError && err.isOperational) {
    logger.warn(`Operational Error: ${err.message}`, { statusCode: err.statusCode, path: req.path });
    return res.status(err.statusCode).json({
      status: 'error',
      message: err.message,
      ...(err.details && { details: err.details }),
    });
  }

  // Handle Unknown / Unhandled Errors
  logger.error('Unhandled Error', { err, path: req.path });
  return res.status(500).json({
    status: 'error',
    message: process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message,
  });
};
