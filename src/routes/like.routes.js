import express from 'express';
import { toggleLike } from '../controllers/likeController.js';
import { isUserActive } from '../middlewares/isUserActive.middleware.js';
import { authMiddleware } from '../middlewares/auth.middleware.js';

const likeRouter = express.Router();

likeRouter.use(authMiddleware, isUserActive);

likeRouter.route('/:postId').post(toggleLike);

export default likeRouter;
