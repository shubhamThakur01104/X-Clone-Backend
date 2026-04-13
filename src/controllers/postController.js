import { StatusCodes } from 'http-status-codes';
import {
  createPostService,
  deletePostById,
  getAllPostsService,
  getFeedService,
  getPostByIdService,
  retweetPostService,
  updatePostService,
} from '../services/postService.js';
import { asyncHandler } from '../util/asyncHandler.js';
import { ApiResponse } from '../util/ApiResponse.js';

export const getAllPosts = asyncHandler(async (req, res) => {
  const cursor = req.query?.cursor;
  const { posts, nextCursor } = await getAllPostsService(cursor);

  return res
    .status(StatusCodes.OK)
    .json(
      new ApiResponse('Posts fetched Successfully', StatusCodes.OK, {
        posts,
        nextCursor,
      })
    );
});

export const getFeed = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const cursor = req.query?.cursor;
  const { posts, nextCursor } = await getFeedService(userId, cursor);

  return res
    .status(StatusCodes.OK)
    .json(
      new ApiResponse('Feed Fetched Successfully', StatusCodes.OK, {
        posts,
        nextCursor,
      })
    );
});

export const createPost = asyncHandler(async (req, res) => {
  const mediaImg = req.files?.media;
  const userId = req.user?._id;
  const data = req.body;

  const { post } = await createPostService({ ...data, mediaImg, userId });

  return res
    .status(StatusCodes.OK)
    .json(new ApiResponse('Post created successfully', StatusCodes.OK, post));
});

export const getPostById = asyncHandler(async (req, res) => {
  const postId = req.params?.postId;

  const { post } = await getPostByIdService(postId);

  return res
    .status(StatusCodes.OK)
    .json(
      new ApiResponse('Post info fetched successfully', StatusCodes.OK, post)
    );
});

export const updatePost = asyncHandler(async (req, res) => {
  const postId = req.params?.postId;
  const description = req.body?.description;
  const mediaImg = req.files?.media;
  const userId = req.user?._id;

  const { updatedPost } = await updatePostService({
    postId,
    description,
    mediaImg,
    userId,
  });

  return res
    .status(StatusCodes.OK)
    .json(
      new ApiResponse('Post updatedSuccessfully', StatusCodes.OK, updatedPost)
    );
});

export const deletePost = asyncHandler(async (req, res) => {
  const postId = req.params?.postId;
  const userId = req.user?._id;

  await deletePostById(postId, userId);

  return res
    .status(StatusCodes.OK)
    .json(new ApiResponse('Post deleted successfully', StatusCodes.OK));
});

export const retweetPost = asyncHandler(async (req, res) => {
  const postId = req.params?.postId;
  const userId = req.user._id;
  const content = req.body;
  const retweet = await retweetPostService(postId, userId, content);

  return res
    .status(StatusCodes.OK)
    .json(new ApiResponse('Retweeted Successfully', StatusCodes.OK, retweet));
});
