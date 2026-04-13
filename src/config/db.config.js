import mongoose from 'mongoose';
import { ENV } from '../util/env.js';
import logger from '../util/logger.js';

export const connectDB = async () => {
  try {
    const connection = await mongoose.connect(ENV.MONGODB_URI);
    logger.info(connection.connection.host);
  } catch (error) {
    logger.error('DB connection failed', error);
    process.exit(1);
  }
};
