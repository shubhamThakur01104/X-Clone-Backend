import { rateLimit } from 'express-rate-limit';
import { RedisStore } from 'rate-limit-redis';
import { cacheRedis } from '../config/redis.config.js';

const createLimiterConfig = (prefix) => ({
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  store: new RedisStore({
    sendCommand: (...args) => cacheRedis.call(...args),
    prefix,
  }),
  handler: (req, res) => {
    res.status(429).json({
      error: 'Too many signups',
      retryAfter: req.rateLimit.resetTime,
    });
  },
});

export const SignupLimiter = rateLimit({
  windowMs: 1 * 60 * 60 * 1000,
  limit: 5,
  skipFailedRequests: true,
  ...createLimiterConfig('signup-limiter'),
});

export const LoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  ...createLimiterConfig('login-limiter'),
});

export const ForgotPasswordLimiter = rateLimit({
  windowMs: 1 * 60 * 60 * 1000,
  limit: 3,
  skipFailedRequests: true,
  ...createLimiterConfig('forgot-password-limiter'),
});

export const tweetLimiter = rateLimit({
  windowMs: 1 * 60 * 60 * 1000,
  limit: 20,
  skipFailedRequests: true,
  ...createLimiterConfig('tweet-limiter'),
});

export const commentLimiter = rateLimit({
  windowMs: 1 * 60 * 60 * 1000,
  limit: 30,
  skipFailedRequests: true,
  ...createLimiterConfig('comment-limiter'),
});

export const retweetLimiter = rateLimit({
  windowMs: 1 * 60 * 60 * 1000,
  limit: 20,
  skipFailedRequests: true,
  ...createLimiterConfig('retweet-limiter'),
});

export const followOrUnfollowLimiter = rateLimit({
  windowMs: 1 * 60 * 60 * 1000,
  limit: 50,
  skipFailedRequests: true,
  ...createLimiterConfig('follow-unfollow-limiter'),
});

export const resetPasswordLimiter = rateLimit({
  windowMs: 1 * 60 * 60 * 1000,
  limit: 5,
  ...createLimiterConfig('resetPassword-limiter'),
});
