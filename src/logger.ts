import pino from 'pino';
import { isDevelopment } from './config.js';

const logger = pino(
  isDevelopment
    ? {
        level: 'debug',
        transport: {
          target: 'pino-pretty',
          options: { colorize: true },
        },
      }
    : { level: 'info' }
);

export default logger;
