import { StatusCodes } from 'http-status-codes';
import { bannedUserRedis } from '../config/redis.config.js';
import { ApiError } from '../util/ApiError.js';

export const isUserActive = async (req, _, next) => {
  try {
    const userId = req.user._id;

    const isUserBanned = await bannedUserRedis.get(`Banned:${userId}`);

    if (isUserBanned) {
      throw new ApiError('Your account has been banned', StatusCodes.FORBIDDEN);
    }
    next();
  } catch (error) {
    next(error);
  }
};
