import { Redis } from 'ioredis';
import { ENV } from '../util/env.js';
import logger from '../util/logger.js';

const redisConfig = {
  maxRetriesPerRequest: 3,
  lazyConnect: true,
  retryStrategy: (times) => {
    const delay = Math.min(times * 50, 2000);
    return delay;
  },
};

const createRedisClient = (db, policy) => {
  const client = new Redis(`${ENV.REDIS_URI}/${db}`, redisConfig);

  client.on('connect', async () => {
    try {
      await client.config('SET', 'maxmemory', '256mb');
      await client.config('SET', 'maxmemory-policy', policy);
      logger.info('Redis connect successfully.');
    } catch (error) {
      logger.error(`Redis db:${db} connection error:`, error);
    }
  });

  client.on('error', (error) => console.log(error), 'Redis connection Error');

  return client;
};

export const authRedis = createRedisClient(0, 'noeviction'); // RefreshTokens
export const cacheRedis = createRedisClient(1, 'allkeys-lru'); // Rate limiting
export const feedRedis = createRedisClient(2, 'allkeys-lru');
export const postRedis = createRedisClient(3, 'allkeys-lru');
export const notifRedis = createRedisClient(4, 'volatile-lru');
export const bloomRedis = createRedisClient(5, 'noeviction');
export const bannedUserRedis = createRedisClient(6, 'noeviction');
export const userRedis = createRedisClient(7, 'volatile-lru');
export const tokenRedis = createRedisClient(8, 'volatile-lru');
