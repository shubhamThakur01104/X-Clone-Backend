import { StatusCodes } from 'http-status-codes';
import { ApiError } from '../util/ApiError.js';
import { validateObjectId } from '../util/validation.js';
import { Post } from '../models/post.model.js';
import { Like } from '../models/like.model.js';
import mongoose from 'mongoose';
import { postRedis } from '../config/redis.config.js';

export const toggleLikeService = async (postId, userId) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const isPostIdValid = validateObjectId(postId, 'Post ID');
    const isUserIdValid = validateObjectId(userId, 'User ID');

    // Redis se pehle check karo
    const cachedPost = await postRedis.get(`post:${isPostIdValid}`);

    if (!cachedPost) {
      const isPostExist = await Post.findById(isPostIdValid, null, { session });
      if (!isPostExist) {
        throw new ApiError('Post does not exist.', StatusCodes.BAD_REQUEST);
      }
    }

    const isAlreadyLiked = await Like.findOne(
      {
        postId: isPostIdValid,
        likedBy: isUserIdValid,
      },
      null,
      { session }
    );

    let like;

    if (isAlreadyLiked) {
      await Like.findByIdAndDelete(isAlreadyLiked._id, { session });
      await Post.findByIdAndUpdate(
        isPostIdValid,
        { $inc: { likeCount: -1 } },
        { session }
      );
      like = false;
    } else {
      await Like.create(
        [
          {
            postId: isPostIdValid,
            likedBy: isUserIdValid,
          },
        ],
        { session }
      );
      await Post.findByIdAndUpdate(
        isPostIdValid,
        { $inc: { likeCount: 1 } },
        { session }
      );
      like = true;
    }

    if (cachedPost) {
      const post = JSON.parse(cachedPost);
      post.likeCount = isAlreadyLiked ? post.likeCount - 1 : post.likeCount + 1;
      await postRedis.set(
        `post:${isPostIdValid}`,
        JSON.stringify(post),
        'KEEPTTL'
      );
    }

    await session.commitTransaction();
    return like;
  } catch (error) {
    await session.abortTransaction();
    if (error instanceof ApiError) throw error;
    throw new ApiError(
      'Internal Server Error',
      StatusCodes.INTERNAL_SERVER_ERROR
    );
  } finally {
    session.endSession();
  }
};
