import express from 'express';
import { authMiddleware } from '../middlewares/auth.middleware.js';
import { isUserActive } from '../middlewares/isUserActive.middleware.js';
import {
  createComment,
  deleteComment,
  getAllComment,
  updateComment,
} from '../controllers/commentController.js';
import { commentLimiter } from '../middlewares/limiter.middleware.js';

const commentRouter = express.Router();

commentRouter.use(authMiddleware, isUserActive);

commentRouter
  .route('/:postId')
  .get(getAllComment)
  .post(commentLimiter, createComment);
commentRouter.route('/:commentId').patch(updateComment).delete(deleteComment);

export default commentRouter;
