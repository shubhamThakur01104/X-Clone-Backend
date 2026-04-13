import { StatusCodes } from 'http-status-codes';
import { Post } from '../models/post.model.js';
import { ApiError } from '../util/ApiError.js';
import { validateObjectId, validateString } from '../util/validation.js';
import {
  deleteFromCloudinary,
  updateImage,
  uploadToCloudinary,
} from '../util/cloudinary.js';
import { feedRedis, postRedis } from '../config/redis.config.js';
import { extractHashtags } from '../util/extractHashTag.js';
import { Follower } from '../models/follower.model.js';

export const getAllPostsService = async (cursor = null) => {
  try {
    const start = cursor ? parseInt(cursor) : 0;
    const end = start + 19;

    const cachedFeed = await feedRedis.lrange('post:feed', start, end);

    if (cachedFeed && cachedFeed.length > 0) {
      const posts = cachedFeed.map((post) => JSON.parse(post));
      const nextCursor = posts.length === 20 ? (start + 20).toString() : null;
      return { posts, nextCursor };
    }

    const rawPosts = await Post.find({ isRetweet: false })
      .populate('user', '_id userName fullName profileImage isVerified')
      .sort({ createdAt: -1 })
      .limit(20);

    const posts = rawPosts.map((post) => post.toSafeObject());

    await feedRedis.lpush('post:feed', ...posts.map((p) => JSON.stringify(p)));
    await feedRedis.ltrim('post:feed', 0, 199);
    await feedRedis.expire('post:feed', 60);

    const nextCursor = posts.length === 20 ? (start + 20).toString() : null;
    return { posts, nextCursor };
  } catch (error) {
    console.log(error);
    if (error instanceof ApiError) throw error;
    throw new ApiError(
      'Internal server error',
      StatusCodes.INTERNAL_SERVER_ERROR
    );
  }
};

export const createPostService = async (data) => {
  const mediaImgURL = [];
  const mediaPublicId = [];
  try {
    const { mediaImg, userId, description } = data;

    if (!description) {
      throw new ApiError('Field required', StatusCodes.BAD_REQUEST);
    }
    const isUserValid = validateObjectId(userId, 'User ID');
    const isDescriptionValid = validateString(description, 'Post Description');

    const hashTags = extractHashtags(isDescriptionValid);

    if (mediaImg && mediaImg.length > 0) {
      const result = await Promise.all(
        mediaImg.map((media) => uploadToCloudinary(media.buffer))
      );

      result.forEach((media) => {
        if (!media.success)
          throw new ApiError('Media upload failed', StatusCodes.BAD_REQUEST);
      });

      result.forEach((media) => {
        mediaImgURL.push(media.data.url);
        mediaPublicId.push(media.data.public_id);
      });
    }
    const rawPost = await Post.create({
      user: isUserValid,
      description: isDescriptionValid,
      hashTags,
      media: mediaImgURL,
      media_public_id: mediaPublicId,
    });

    const post = rawPost.toSafeObject();

    await feedRedis.lpush('post:feed', JSON.stringify(post));
    await feedRedis.ltrim('post:feed', 0, 19);
    await feedRedis.expire('post:feed', 1 * 60);

    return { post };
  } catch (error) {
    if (mediaPublicId.length > 0) {
      await Promise.all(mediaPublicId.map((id) => deleteFromCloudinary(id)));
    }
    if (error instanceof ApiError) throw error;
    throw new ApiError(
      'Internal Server Error',
      StatusCodes.INTERNAL_SERVER_ERROR
    );
  }
};

export const getPostByIdService = async (postId) => {
  try {
    const isPostIdValid = validateObjectId(postId, 'Post ID');

    const cachedPostInfo = await postRedis.get(`post:${isPostIdValid}`);

    if (cachedPostInfo) {
      return { post: JSON.parse(cachedPostInfo) };
    }

    const rawPostInfo = await Post.findById(isPostIdValid)
      .populate({
        path: 'retweetOf',
        populate: {
          path: 'user',
          select: '_id userName fullName profileImage isVerified',
        },
      })
      .populate({
        path: 'retweetOf',
        populate: {
          path: 'user',
          select: '_id userName fullName profileImage isVerified',
        },
      });

    console.log(rawPostInfo);

    if (!rawPostInfo) {
      throw new ApiError('Post does not exist', StatusCodes.NOT_FOUND);
    }

    const post = rawPostInfo.toSafeObject();

    await postRedis.set(`post:${isPostIdValid}`, JSON.stringify(post));

    return { post };
  } catch (error) {
    console.log(error);
    if (error instanceof ApiError) throw error;
    throw new ApiError(
      'Internal Server Error',
      StatusCodes.INTERNAL_SERVER_ERROR
    );
  }
};

export const deletePostById = async (postId, userId) => {
  try {
    const isPostIdValid = validateObjectId(postId, 'Post Id');
    const isUserIdValid = validateObjectId(userId, 'User ID');

    const deletedPost = await Post.findOneAndDelete({
      _id: isPostIdValid,
      user: isUserIdValid,
    });

    if (!deletedPost) {
      throw new ApiError('Post does not found', StatusCodes.NOT_FOUND);
    }

    await deleteFromCloudinary(deletedPost.media_public_id);
    await postRedis.del(`post:${isPostIdValid}`);
    await feedRedis.lrem(
      'post:feed',
      1,
      JSON.stringify(deletedPost.toSafeObject())
    );
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(
      'Internal Server Error',
      StatusCodes.INTERNAL_SERVER_ERROR
    );
  }
};

export const updatePostService = async (data) => {
  const mediaImgURL = [];
  const mediaPublicId = [];
  try {
    const { postId, description, mediaImg, userId } = data;
    const isPostIdValid = validateObjectId(postId, 'Post ID');
    const isUserIdValid = validateObjectId(userId, 'User ID');
    const update = {};

    if (description) {
      const isDescriptionValid = validateString(
        description,
        'Post description'
      );
      update.description = isDescriptionValid;
    }

    if (mediaImg && mediaImg.length > 0) {
      const result = await Promise.all(
        mediaImg.map((img) => updateImage(img.buffer))
      );

      result.forEach((media) => {
        if (!media.success)
          throw new ApiError('Media upload failed', StatusCodes.BAD_REQUEST);
      });

      result.forEach((media) => {
        mediaImgURL.push(media.data.url);
        mediaPublicId.push(media.data.public_id);
      });

      update.media = mediaImgURL;
      update.media_public_id = mediaPublicId;
    }

    const rawPost = await Post.findOneAndUpdate(
      { _id: isPostIdValid, user: isUserIdValid },
      update,
      { new: true }
    );

    if (!rawPost) {
      throw new ApiError('Post does not exist', StatusCodes.NOT_FOUND);
    }
    const post = rawPost.toSafeObject();

    await feedRedis.lrem('post:feed', 1, JSON.stringify(post));
    await feedRedis.lpush('post:feed', JSON.stringify(post));
    await postRedis.set(`post:${isPostIdValid}`, JSON.stringify(post));

    return { updatedPost: post };
  } catch (error) {
    if (mediaPublicId.length > 0) {
      await Promise.all(mediaPublicId.map((id) => deleteFromCloudinary(id)));
    }
    if (error instanceof ApiError) throw error;
    throw new ApiError(
      'Internal Server Error',
      StatusCodes.INTERNAL_SERVER_ERROR
    );
  }
};

export const retweetPostService = async (postId, userId, content = null) => {
  try {
    const isPostIdValid = validateObjectId(postId, 'Post ID');
    const isUserIdValid = validateObjectId(userId, 'User ID');

    const isAlreadyRetweeted = await Post.findOne({
      retweetOf: isPostIdValid,
      user: isUserIdValid,
      isRetweet: true,
    });

    if (isAlreadyRetweeted) {
      throw new ApiError('Already retweeted', StatusCodes.CONFLICT);
    }

    const isPostExist = await Post.findByIdAndUpdate(isPostIdValid, {
      $inc: { retweetCount: 1 },
    });

    if (!isPostExist) {
      throw new ApiError('Post does not exist', StatusCodes.BAD_REQUEST);
    }

    const data = {
      retweetOf: isPostExist._id,
      user: isUserIdValid,
      isRetweet: true,
    };

    if (content && content.trim().length > 0) {
      const isContentValid = validateString(content, 'Tweet Content');
      const hashTags = extractHashtags(isContentValid);
      data.description = isContentValid;
      data.hashTags = hashTags;
    }

    const retweet = await Post.create(data);

    if (!retweet) {
      throw new ApiError(
        'Failed to create retweet',
        StatusCodes.INTERNAL_SERVER_ERROR
      );
    }

    return { retweet: retweet.toSafeObject() };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(
      'Internal Server Error',
      StatusCodes.INTERNAL_SERVER_ERROR
    );
  }
};

export const getFeedService = async (userId, cursor = null) => {
  try {
    const isUserIdValid = validateObjectId(userId, 'User ID');

    const start = cursor ? parseInt(cursor) : 0;
    const end = start + 19;

    const cachedPosts = await feedRedis.lrange(
      `feed:${isUserIdValid}`,
      start,
      end
    );

    if (cachedPosts && cachedPosts.length > 0) {
      const posts = cachedPosts.map((p) => JSON.parse(p));
      const nextCursor = posts.length === 20 ? (start + 20).toString() : null;

      return { posts, nextCursor };
    }

    const following = await Follower.find({ follower: isUserIdValid }).select(
      'following'
    );
    const followingIds = following.map((f) => f.following._id);

    const query = {
      user: { $in: followingIds },
      $or: [{ isRetweet: false }, { isRetweet: { $exists: false } }],
    };

    const posts = await Post.find(query)
      .populate('user', '_id userName fullName profileImage isVerified')
      .sort({ createdAt: -1 })
      .limit(20);

    const nextCursor = posts.length === 20 ? (start + 20).toString() : null;

    if (posts.length > 0) {
      await feedRedis.lpush(
        `feed:${isUserIdValid}`,
        ...posts.map((p) => JSON.stringify(p))
      );
      await feedRedis.ltrim(`feed:${isUserIdValid}`, 0, 199);
    }
    return { posts, nextCursor };
  } catch (error) {
    console.log(error);
    if (error instanceof ApiError) throw error;
    throw new ApiError(
      'Internal Server Error',
      StatusCodes.INTERNAL_SERVER_ERROR
    );
  }
};
