import { StatusCodes } from 'http-status-codes';
import { ApiError } from '../util/ApiError.js';
import { validateObjectId, validateString } from '../util/validation.js';
import { User } from '../models/user.model.js';
import mongoose from 'mongoose';
import { Follower } from '../models/follower.model.js';
import { cacheRedis, userRedis } from '../config/redis.config.js';
import { Post } from '../models/post.model.js';

const isUserExist = async (isUserNameValid) => {
  const userInfo = await User.findOne({
    userName: isUserNameValid,
  });

  if (!userInfo) {
    throw new ApiError('User not found', StatusCodes.BAD_REQUEST);
  }
  if (!userInfo.isActive) {
    throw new ApiError('User Deactivated', StatusCodes.BAD_REQUEST);
  }

  return userInfo;
};

export const getUserByUsernameService = async (userName) => {
  try {
    const isUserNameValid = validateString(userName);

    const cachedUser = await userRedis.get(`user:${isUserNameValid}`);

    if (cachedUser) {
      return { user: JSON.parse(cachedUser) };
    }

    const userInfo = await isUserExist(isUserNameValid);

    const ttl =
      userInfo.followersCount > 10000 || userInfo.isVerified
        ? 60 * 60
        : 15 * 60;
    await userRedis.set(
      `user:${userInfo.userName}`,
      JSON.stringify(userInfo.toSafeObject()),
      'EX',
      ttl
    );

    return { user: userInfo.toSafeObject() };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(
      'Internal Server Error',
      StatusCodes.INTERNAL_SERVER_ERROR
    );
  }
};

export const toggleFollowService = async (userName, myUserId) => {
  const session = await mongoose.startSession();

  session.startTransaction();

  try {
    const isUserNameValid = validateString(userName, 'UserName');
    const isMyUserIdValid = validateObjectId(myUserId, 'User ID');
    let result;

    const userNameInfo = await User.findOne(
      {
        userName: isUserNameValid,
      },
      { _id: 1, isActive: 1 },
      { session }
    );

    if (!userNameInfo) {
      throw new ApiError('User does not exist', StatusCodes.BAD_REQUEST);
    }

    if (!userNameInfo.isActive) {
      throw new ApiError('User account is deactivated', StatusCodes.FORBIDDEN);
    }

    if (userNameInfo._id.toString() === isMyUserIdValid.toString()) {
      throw new ApiError('You cannot follow yourself', StatusCodes.BAD_REQUEST);
    }

    const userNameFollowerInfo = await Follower.findOne(
      {
        follower: isMyUserIdValid,
        following: userNameInfo._id,
      },
      null,
      { session }
    );

    if (!userNameFollowerInfo) {
      await Follower.create(
        [
          {
            follower: isMyUserIdValid,
            following: userNameInfo._id,
          },
        ],
        { session }
      );

      await User.findByIdAndUpdate(
        userNameInfo._id,
        { $inc: { followersCount: 1 } },
        { session }
      );
      await User.findByIdAndUpdate(
        isMyUserIdValid,
        { $inc: { followingCount: 1 } },
        { session }
      );

      result = true;
    } else {
      await Follower.findOneAndDelete(
        {
          follower: isMyUserIdValid,
          following: userNameInfo._id,
        },
        { session }
      );

      await User.findByIdAndUpdate(
        userNameInfo._id,
        { $inc: { followersCount: -1 } },
        { session }
      );
      await User.findByIdAndUpdate(
        isMyUserIdValid,
        { $inc: { followingCount: -1 } },
        { session }
      );

      result = false;
    }

    await session.commitTransaction();

    return result;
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

export const getUserAllPostsService = async (userName, cursor = null) => {
  try {
    const isUserNameValid = validateString(userName, 'User Name');
    let isCursorValid;
    if (cursor) {
      isCursorValid = validateObjectId(cursor, 'Last Post Id');
    }

    const userInfo = await isUserExist(isUserNameValid);

    const query = { user: userInfo._id };

    if (cursor) {
      query._id = { $lt: isCursorValid };
    }

    const allPosts = await Post.find(query).sort({ createdAt: -1 }).limit(20);

    const nextCursorId =
      allPosts.length === 20 ? allPosts[allPosts.length - 1]._id : null;

    return { posts: allPosts.map((post) => post.toSafeObject()), nextCursorId };
  } catch (error) {
    console.log(error);
    if (error instanceof ApiError) throw error;
    throw new ApiError(
      'Internal Server Error',
      StatusCodes.INTERNAL_SERVER_ERROR
    );
  }
};

export const getUserFollowersService = async (userName, cursor = null) => {
  try {
    const isUserNameValid = validateString(userName, 'User Name');

    let isCursorValid;

    if (cursor) {
      isCursorValid = validateObjectId(cursor, 'Post ID');
    }

    const userInfo = await isUserExist(isUserNameValid);

    const query = {
      following: userInfo._id,
    };

    if (cursor) {
      query._id = { $lt: isCursorValid };
    }

    const userFollowers = await Follower.find(query)
      .sort({ createdAt: -1 })
      .populate('follower', 'userName coverImage')
      .limit(20);

    const nextCursorId =
      userFollowers.length === 20
        ? userFollowers[userFollowers.length - 1]._id
        : null;

    return { followers: userFollowers.map((f) => f.follower), nextCursorId };
  } catch (error) {
    console.log(error);
    if (error instanceof ApiError) throw error;
    throw new ApiError(
      'Internal Server Error',
      StatusCodes.INTERNAL_SERVER_ERROR
    );
  }
};

export const getUserFollowingService = async (userName, cursor = null) => {
  try {
    const isUserNameValid = validateString(userName, 'User Name');

    let isCursorValid;

    if (cursor) {
      isCursorValid = validateObjectId(cursor, 'Post ID');
    }

    const userInfo = await isUserExist(isUserNameValid);

    const query = {
      follower: userInfo._id,
    };

    if (cursor) {
      query._id = { $lt: isCursorValid };
    }

    const userFollowing = await Follower.find(query)
      .sort({ createdAt: -1 })
      .populate('following', 'userName coverImage')
      .limit(20);

    const nextCursorId =
      userFollowing.length === 20
        ? userFollowing[userFollowing.length - 1]._id
        : null;

    return { following: userFollowing.map((f) => f.following), nextCursorId };
  } catch (error) {
    console.log(error);
    if (error instanceof ApiError) throw error;
    throw new ApiError(
      'Internal Server Error',
      StatusCodes.INTERNAL_SERVER_ERROR
    );
  }
};

export const searchInfoService = async (q, filter, cursor = null) => {
  if (!q || q.trim() === '') return { results: [], nextCursor: null };

  let isCursorIdValid;
  if (cursor) {
    isCursorIdValid = validateObjectId(cursor, 'Cursor ID');
  }

  const cleanQuery = q.startsWith('@') ? q.slice(1) : q;
  const cacheKey = `search:${filter}:${cleanQuery}`;

  try {
    // Cache check
    const cached = await cacheRedis.get(cacheKey);
    if (cached) return JSON.parse(cached);

    // --- USER SEARCH LOGIC ---
    if (filter === 'userName') {
      const userPipeline = [
        {
          $search: {
            index: 'username_autocomplete',
            ...(isCursorIdValid && { searchAfter: isCursorIdValid }),
            autocomplete: {
              query: cleanQuery,
              path: 'userName',
              fuzzy: { maxEdits: 1 },
            },
          },
        },
        {
          $project: {
            _id: 1,
            fullName: 1,
            userName: 1,
            profilePic: 1,
            isVerified: 1,
            score: { $meta: 'searchScore' },
            paginationToken: { $meta: 'searchSequenceToken' },
          },
        },
        { $limit: 10 },
      ];

      const users = await User.aggregate(userPipeline);
      const nextCursor =
        users.length > 0 ? users[users.length - 1].paginationToken : null;
      const result = { results: users, nextCursor };

      await cacheRedis.set(cacheKey, JSON.stringify(result), 'EX', 5 * 60);
      return result;
    }

    // --- POSTS / HASHTAGS SEARCH LOGIC ---
    if (filter === 'hashTags' || filter === 'posts') {
      const postPipeline = [
        {
          $search: {
            index: 'hashTags_index',
            ...(isCursorIdValid && { searchAfter: isCursorIdValid }),
            compound: {
              should: [
                {
                  text: {
                    query: q,
                    path: 'hashTags',
                  },
                },
                {
                  text: {
                    query: q,
                    path: 'description',
                    fuzzy: { maxEdits: 1 },
                  },
                },
              ],
            },
          },
        },
        {
          $addFields: {
            score: { $meta: 'searchScore' },
            paginationToken: { $meta: 'searchSequenceToken' },
          },
        },
        { $limit: 20 },
        {
          $project: {
            _id: 1,
            description: 1,
            hashTags: 1,
            user: 1,
            createdAt: 1,
            score: 1,
            paginationToken: 1,
          },
        },
      ];

      const posts = await Post.aggregate(postPipeline);
      const nextCursor =
        posts.length > 0 ? posts[posts.length - 1].paginationToken : null;
      const result = { results: posts, nextCursor };

      await cacheRedis.set(cacheKey, JSON.stringify(result), 'EX', 5 * 60);
      return result;
    }

    throw new Error('Invalid filter type');
  } catch (error) {
    console.log(error);
    if (error instanceof ApiError) throw error;
    throw new ApiError(
      'Internal Server Error',
      StatusCodes.INTERNAL_SERVER_ERROR
    );
  }
};
