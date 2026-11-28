import { APP_MESSAGES, HTTP_STATUS } from '../constants/index.js';

export class AppError extends Error {
  constructor(message, statusCode = HTTP_STATUS.BAD_REQUEST) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
  }
}

export function asyncHandler(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

export function notFoundHandler(req, res) {
  if (req.path.startsWith('/api/')) {
    return res.status(HTTP_STATUS.NOT_FOUND).json({ error: APP_MESSAGES.NOT_FOUND });
  }
  return res.status(HTTP_STATUS.NOT_FOUND).send(APP_MESSAGES.NOT_FOUND);
}

export function errorHandler(err, req, res, _next) {
  const statusCode = err instanceof AppError ? err.statusCode : (err.statusCode || HTTP_STATUS.INTERNAL_ERROR);
  const isServerError = statusCode >= HTTP_STATUS.INTERNAL_ERROR;

  if (isServerError) {
    console.error('Request failed:', err.message);
  }

  return res.status(statusCode).json({
    error: isServerError ? APP_MESSAGES.GENERIC_SERVER_ERROR : err.message
  });
}
