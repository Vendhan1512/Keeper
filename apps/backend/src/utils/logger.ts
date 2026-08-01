import pino from 'pino';
import { config } from '../config/index.js';

const pinoOptions: pino.LoggerOptions = {
  level: config.env === 'production' ? 'info' : 'debug',
  formatters: {
    level: (label) => {
      return { level: label.toUpperCase() };
    },
  },
  timestamp: pino.stdTimeFunctions.isoTime,
};

if (config.env === 'development') {
  pinoOptions.transport = {
    target: 'pino-pretty',
    options: {
      colorize: true,
      translateTime: 'SYS:standard',
      ignore: 'pid,hostname'
    }
  };
}

const pinoLogger = pino(pinoOptions);

export const logger = {
  info: (msg: string, ...args: any[]) => pinoLogger.info({ context: args }, msg),
  warn: (msg: string, ...args: any[]) => pinoLogger.warn({ context: args }, msg),
  error: (msg: string, ...args: any[]) => pinoLogger.error({ context: args }, msg),
  debug: (msg: string, ...args: any[]) => pinoLogger.debug({ context: args }, msg),
};
