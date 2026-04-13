import express from 'express';
import { authMiddleware } from '../middlewares/auth.middleware.js';
import { isUserActive } from '../middlewares/isUserActive.middleware.js';
import { handleUploadError, upload } from '../middlewares/multer.middleware.js';
import {
  createPost,
  deletePost,
  getAllPosts,
  getFeed,
  getPostById,
  retweetPost,
  updatePost,
} from '../controllers/postController.js';
import {
  tweetLimiter,
  retweetLimiter,
} from '../middlewares/limiter.middleware.js';

const postRouter = express.Router();

postRouter.use(authMiddleware, isUserActive);

postRouter.route('/').get(getAllPosts);

postRouter.route('/feed').get(getFeed);

postRouter.route('/create').post(
  upload.fields([
    {
      name: 'media',
      maxCount: 5,
    },
  ]),
  handleUploadError,
  tweetLimiter,
  createPost
);

postRouter
  .route('/:postId')
  .get(getPostById)
  .patch(
    upload.fields([
      {
        name: 'media',
        maxCount: 10,
      },
    ]),
    updatePost
  )
  .delete(deletePost);

postRouter.route('/retweet/:postId').post(retweetLimiter, retweetPost);

export default postRouter;
