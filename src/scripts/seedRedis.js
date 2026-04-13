import { tokenRedis } from '../config/redis.config.js';
import dotenv from 'dotenv';
dotenv.config();

const seedRedis = async () => {
  for (let i = 1; i <= 1500; i++) {
    await tokenRedis.set(
      `VERIFIED:test${i}@gmail.com`,
      `test${i}@gmail.com`,
      'EX',
      15 * 60
    );
  }
  console.log('Data added to redis compeleted.');
};

await seedRedis();
