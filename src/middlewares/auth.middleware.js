import { StatusCodes } from 'http-status-codes';
import { ApiError } from '../util/ApiError.js';
import jwt from 'jsonwebtoken';
import { ENV } from '../util/env.js';

export const authMiddleware = async (req, _, next) => {
  try {
    const token =
      req.cookies.accessToken ||
      req.headers?.authorization?.split(' ')[1].trim();

    if (!token) {
      throw new ApiError('Unauthorized Access', StatusCodes.UNAUTHORIZED);
    }

    const data = jwt.verify(token, ENV.ACCESS_TOKEN_SECRET);

    req.user = data;
    next();
  } catch (error) {
    if (error instanceof ApiError) return next(error);
    if (error.name === 'TokenExpiredError')
      return next(new ApiError('Access token expired', StatusCodes.FORBIDDEN));
    if (error.name === 'JsonWebTokenError')
      return next(new ApiError('Invalid access token', StatusCodes.FORBIDDEN));
  }
};
