import crypto from 'crypto';
import logger from './logger.js';
import { bloomRedis } from '../config/redis.config.js';

const BIT_SIZE_ARRAY = 10000000;
const HASH_COUNT = 5;

const generateHashFunction = (username, BitSizeArray) => {
  const positions = [];

  for (let i = 0; i < HASH_COUNT; i++) {
    const hash1 = crypto
      .createHash('sha256')
      .update(`${username}${i}`)
      .digest('hex');
    const position = parseInt(hash1.slice(0, 8), 16) % BitSizeArray;

    positions.push(position);
  }

  return positions;
};

export const addToBloomFilter = async (type, value) => {
  try {
    const positions = generateHashFunction(value, BIT_SIZE_ARRAY);
    for (const position of positions) {
      await bloomRedis.setbit(`Bloom:${type}`, position, 1);
    }
    logger.info('Data added into bloom filter.');
  } catch (error) {
    logger.error(`Error while setting bloom Value`, error);
  }
};

export const checkBloomFilter = async (type, value) => {
  try {
    const positions = generateHashFunction(value, BIT_SIZE_ARRAY);
    for (const position of positions) {
      const result = await bloomRedis.getbit(`Bloom:${type}`, position);
      if (result === 0) return false;
    }
    return true;
  } catch (error) {
    logger.error({ err: error }, 'Error while checking bloom filter');
  }
};
