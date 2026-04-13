import { StatusCodes } from 'http-status-codes';
import { postRedis } from '../config/redis.config.js';
import { Post } from '../models/post.model.js';
import { ApiError } from '../util/ApiError.js';
import { validateObjectId, validateString } from '../util/validation.js';
import { Comment } from '../models/comment.model.js';

export const createCommentService = async (
  postId,
  commentId,
  content,
  userId
) => {
  try {
    const isPostIdValid = validateObjectId(postId, 'Post ID');
    const isUserIdValid = validateObjectId(userId, 'User ID');
    const isContentValid = validateString(content, 'Comment');

    const isPostExist = await Post.findById(isPostIdValid);

    if (!isPostExist) {
      throw new ApiError('Post does not exist', StatusCodes.BAD_REQUEST);
    }

    const query = {
      postId: isPostIdValid,
      userId: isUserIdValid,
      content: isContentValid,
    };

    let comment;

    if (commentId) {
      const isCommentIdValid = validateObjectId(commentId, 'Comment ID');

      const isCommentExist = await Comment.findById(isCommentIdValid);

      if (!isCommentExist) {
        throw new ApiError('Comment does not exist', StatusCodes.BAD_REQUEST);
      }
      query.parentCommentId = isCommentIdValid;

      comment = await Comment.create(query);
    } else {
      comment = await Comment.create(query);

      await Post.findByIdAndUpdate(isPostIdValid, {
        $inc: { commentCount: 1 },
      });

      const cachedPost = await postRedis.get(`post:${isPostIdValid}`);

      if (cachedPost) {
        const post = JSON.parse(cachedPost);
        post.commentCount = post.commentCount + 1;
        await postRedis.set(
          `post:${isPostIdValid}`,
          JSON.stringify(post),
          'KEEPTTL'
        );
      }
    }
    return { comment: comment.toSafeObject() };
  } catch (error) {
    console.log(error);
    if (error instanceof ApiError) throw error;
    throw new ApiError(
      'Internal Server Error',
      StatusCodes.INTERNAL_SERVER_ERROR
    );
  }
};

export const getAllCommentService = async (
  postId,
  parentCommentId,
  cursor = null
) => {
  try {
    const isPostIdValid = validateObjectId(postId);

    const isPostExist = await Post.findById(isPostIdValid);

    const query = {
      postId: isPostIdValid,
      parentCommentId: null,
    };

    if (cursor) {
      const isCursorIdValid = validateObjectId(cursor, 'Cursor ID');

      query._id = { $lt: isCursorIdValid };
    }

    if (!isPostExist) {
      throw new ApiError('Post does not exist', StatusCodes.BAD_REQUEST);
    }

    if (parentCommentId) {
      const isParentCommentIdValid = validateObjectId(parentCommentId);
      query.parentCommentId = isParentCommentIdValid;
    }

    const allComments = await Comment.find(query)
      .sort({ createdAt: -1 })
      .limit(20);

    const nextCursorId =
      allComments.length === 20
        ? allComments[allComments.length - 1]._id
        : null;

    return {
      allComments: allComments.map((comment) => comment.toSafeObject()),
      nextCursorId,
    };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(
      'Internal Server Error',
      StatusCodes.INTERNAL_SERVER_ERROR
    );
  }
};

export const updateCommentService = async (commentId, userId, content) => {
  try {
    const isCommentIdValid = validateObjectId(commentId, 'Comment ID');
    const isUserIdValid = validateObjectId(userId, 'User ID');
    const isContentValid = validateString(content, 'Comment');

    const doesCommentExist = await Comment.findById(isCommentIdValid);

    if (!doesCommentExist) {
      throw new ApiError('Comment does not exist', StatusCodes.BAD_REQUEST);
    }

    if (doesCommentExist.userId.toString() !== isUserIdValid.toString()) {
      throw new ApiError(
        'You are not authorized to update this comment',
        StatusCodes.FORBIDDEN
      );
    }

    const newComment = await Comment.findByIdAndUpdate(
      isCommentIdValid,
      { content: isContentValid },
      { new: true }
    );

    return { newComment: newComment.toSafeObject() };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(
      'Internal Server Error',
      StatusCodes.INTERNAL_SERVER_ERROR
    );
  }
};

export const deleteCommentService = async (commentId, userId) => {
  try {
    const isCommentIdValid = validateObjectId(commentId, 'Comment ID');
    const isUserIdValid = validateObjectId(userId, 'User ID');

    const doesCommentExist = await Comment.findById(isCommentIdValid);

    if (!doesCommentExist) {
      throw new ApiError('Comment does not exist', StatusCodes.BAD_REQUEST);
    }

    if (doesCommentExist.userId.toString() !== isUserIdValid.toString()) {
      throw new ApiError(
        'You are not authorized to delete this comment',
        StatusCodes.FORBIDDEN
      );
    }

    if (!doesCommentExist.parentComment) {
      await Post.findByIdAndUpdate(
        doesCommentExist.postId,
        { $inc: { commentCount: -1 } },
        { new: true }
      );
      const cachedPost = await postRedis.get(`post:${doesCommentExist.postId}`);

      if (cachedPost) {
        const post = JSON.parse(cachedPost);
        post.commentCount -= 1;
        await postRedis.set(
          `post:${doesCommentExist.postId}`,
          JSON.stringify(post),
          'KEEPTTL'
        );
      }
    }

    await Comment.findByIdAndDelete(isCommentIdValid);
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(
      'Internal Server Error',
      StatusCodes.INTERNAL_SERVER_ERROR
    );
  }
};
