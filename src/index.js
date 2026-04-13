import "./instrument.js"
import * as Sentry from "@sentry/node"
import express from 'express';
import { connectDB } from './config/db.config.js';
import { errorMiddleware } from './middlewares/error.middleware.js';
import logger from './util/logger.js';
import { ENV } from './util/env.js';
import cookieParser from 'cookie-parser';
import authRouter from './routes/auth.routes.js';
import userRouter from './routes/user.routes.js';
import postRouter from './routes/post.routes.js';
import likeRouter from './routes/like.routes.js';
import commentRouter from './routes/comment.routes.js';

const app = express();
const PORT = ENV.PORT;

app.use(express.json({ limit: '16kb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

const startServer = async () => {
  try {
    await connectDB();

    app.use('/api/v1/auth', authRouter);
    app.use('/api/v1/user', userRouter);
    app.use('/api/v1/post', postRouter);
    app.use('/api/v1/like', likeRouter);
    app.use('/api/v1/comment', commentRouter);

    Sentry.setupExpressErrorHandler(app);

    app.use(errorMiddleware);

    app.listen(PORT, () => {
      logger.info(`Server is running on PORT : ${PORT}`);
    });
  } catch (error) {
    console.log(error);
    process.exit(1);
  }
};

startServer();
