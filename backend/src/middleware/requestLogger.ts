import morgan from 'morgan';
import { env } from '../config/env.js';

export const requestLogger = morgan(env.LOG_LEVEL, {
  skip: () => env.NODE_ENV === 'test',
});
