import express from 'express';
import { authMiddleware } from '../middlewares/auth.middleware.js';
import { isUserActive } from '../middlewares/isUserActive.middleware.js';
import {
  getUserAllPosts,
  getUserByUsername,
  getUserFollowers,
  getUserFollowing,
  searchInfo,
  toggleFollow,
} from '../controllers/userController.js';
import { followOrUnfollowLimiter } from '../middlewares/limiter.middleware.js';

const userRouter = express.Router();

userRouter.route('/search').get(searchInfo);

userRouter.route('/:userName').get(getUserByUsername);
userRouter.route('/:userName/posts').get(getUserAllPosts);
userRouter
  .route('/:userName/followers')
  .get(authMiddleware, isUserActive, getUserFollowers);
userRouter
  .route('/:userName/following')
  .get(authMiddleware, isUserActive, getUserFollowing);

userRouter
  .route('/:userName/follow')
  .post(authMiddleware, isUserActive, followOrUnfollowLimiter, toggleFollow);

export default userRouter;
