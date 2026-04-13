import { StatusCodes } from 'http-status-codes';
import {
  createCommentService,
  deleteCommentService,
  getAllCommentService,
  updateCommentService,
} from '../services/commentService.js';
import { asyncHandler } from '../util/asyncHandler.js';
import { ApiResponse } from '../util/ApiResponse.js';

export const createComment = asyncHandler(async (req, res) => {
  const postId = req.params?.postId;
  const { commentId, content } = req.body;
  const userId = req.user?._id;

  const { comment } = await createCommentService(
    postId,
    commentId,
    content,
    userId
  );

  return res
    .status(StatusCodes.OK)
    .json(
      new ApiResponse('Comment created successfully', StatusCodes.OK, comment)
    );
});

export const getAllComment = asyncHandler(async (req, res) => {
  const postId = req.params?.postId;
  const parentCommentId = req.body?.parentCommentId;
  const cursor = req.body?.cursor;

  const { allComments, nextCursorId } = await getAllCommentService(
    postId,
    parentCommentId,
    cursor
  );

  const message =
    allComments.length <= 0 ? 'No comments' : 'Comments fetched successfully';

  return res
    .status(StatusCodes.OK)
    .json(
      new ApiResponse(message, StatusCodes.OK, { allComments, nextCursorId })
    );
});

export const updateComment = asyncHandler(async (req, res) => {
  const commentId = req.params?.commentId;
  const userId = req.user?._id;
  const { content } = req.body;

  const { newComment } = await updateCommentService(commentId, userId, content);

  return res
    .status(StatusCodes.OK)
    .json(
      new ApiResponse(
        'Comment updated successfully',
        StatusCodes.OK,
        newComment
      )
    );
});

export const deleteComment = asyncHandler(async (req, res) => {
  const commentId = req.params?.commentId;
  const userId = req.user?._id;

  await deleteCommentService(commentId, userId);

  return res
    .status(StatusCodes.OK)
    .json(new ApiResponse('Comment deleted successfully', StatusCodes.OK));
});
