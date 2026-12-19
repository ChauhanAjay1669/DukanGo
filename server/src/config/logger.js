import { env } from './env.js';

function formatMessage(level, message, meta) {
  const timestamp = new Date().toISOString();
  const base = { timestamp, level, message };
  if (meta !== undefined) {
    base.meta = meta;
  }
  return JSON.stringify(base);
}

export const logger = {
  info(message, meta) {
    if (env.NODE_ENV !== 'test') {
      console.log(formatMessage('INFO', message, meta));
    }
  },
  warn(message, meta) {
    if (env.NODE_ENV !== 'test') {
      console.warn(formatMessage('WARN', message, meta));
    }
  },
  error(message, meta) {
    console.error(formatMessage('ERROR', message, meta));
  },
  debug(message, meta) {
    if (env.NODE_ENV === 'development') {
      console.debug(formatMessage('DEBUG', message, meta));
    }
  },
};
