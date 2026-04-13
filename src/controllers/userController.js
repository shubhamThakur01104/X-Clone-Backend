import { StatusCodes } from 'http-status-codes';
import {
  getUserAllPostsService,
  getUserByUsernameService,
  getUserFollowersService,
  getUserFollowingService,
  searchInfoService,
  toggleFollowService,
} from '../services/userService.js';
import { ApiResponse } from '../util/ApiResponse.js';
import { asyncHandler } from '../util/asyncHandler.js';

export const getUserByUsername = asyncHandler(async (req, res) => {
  const userName = req.params?.userName;

  const { user } = await getUserByUsernameService(userName);
  return res
    .status(StatusCodes.OK)
    .json(new ApiResponse('User fecthed successfully', StatusCodes.OK, user));
});

export const getUserAllPosts = asyncHandler(async (req, res) => {
  const userName = req.params?.userName;
  const cursor = req.body;

  const { posts, nextCursorId } = await getUserAllPostsService(
    userName,
    cursor
  );

  return res
    .status(StatusCodes.OK)
    .json(
      new ApiResponse('Posts fetched successfully', StatusCodes.OK, {
        posts,
        nextCursorId,
      })
    );
});

export const getUserFollowers = asyncHandler(async (req, res) => {
  const userName = req.params?.userName;
  const cursor = req.body;

  const { followers, nextCursorId } = await getUserFollowersService(
    userName,
    cursor
  );

  return res
    .status(StatusCodes.OK)
    .json(
      new ApiResponse('Followers fetched successfully', StatusCodes.OK, {
        followers,
        nextCursorId,
      })
    );
});

export const getUserFollowing = asyncHandler(async (req, res) => {
  const userName = req.params?.userName;
  const cursor = req.body;

  const { following, nextCursorId } = await getUserFollowingService(
    userName,
    cursor
  );

  return res
    .status(StatusCodes.OK)
    .json(
      new ApiResponse('Followers fetched successfully', StatusCodes.OK, {
        following,
        nextCursorId,
      })
    );
});

export const toggleFollow = asyncHandler(async (req, res) => {
  const userName = req.params?.userName;
  const myUserId = req.user?._id;

  const result = await toggleFollowService(userName, myUserId);

  if (result) {
    return res
      .status(StatusCodes.OK)
      .json(new ApiResponse('Follow Successfully', StatusCodes.OK));
  } else {
    return res
      .status(StatusCodes.OK)
      .json(new ApiResponse('Unfollow Successfully', StatusCodes.OK));
  }
});

export const searchInfo = asyncHandler(async (req, res) => {
  const { q, filter, cursor } = req.query;

  const result = await searchInfoService(q, filter, cursor);

  return res
    .status(StatusCodes.OK)
    .json(new ApiResponse('Data fetched Successfully', StatusCodes.OK, result));
});
