import { StatusCodes } from 'http-status-codes';
import { ApiError } from '../util/ApiError.js';
import logger from '../util/logger.js';
import { ENV } from '../util/env.js';

export const errorMiddleware = (err, _, res, next) => {
  let statusCode = err.statusCode || StatusCodes.INTERNAL_SERVER_ERROR;
  let message = err.message || 'Something went wrong.';
  let success = false;

  if (!(err instanceof ApiError)) {
    statusCode = StatusCodes.INTERNAL_SERVER_ERROR;
    message = 'Internal Server Error';
  }

  if (!err.isOperational) {
    console.log(err);
    logger.error(err);
  }

  res.status(statusCode).json({
    success,
    message,
    stack: ENV.NODE_ENV === 'development' ? err.stack : undefined,
  });
};
