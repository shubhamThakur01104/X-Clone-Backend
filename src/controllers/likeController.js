import { StatusCodes } from 'http-status-codes';
import { toggleLikeService } from '../services/likeService.js';
import { asyncHandler } from '../util/asyncHandler.js';
import { ApiResponse } from '../util/ApiResponse.js';

export const toggleLike = asyncHandler(async (req, res) => {
  const postId = req.params?.postId;
  const userId = req.user?._id;
  const like = await toggleLikeService(postId, userId);

  const message = like ? 'Liked Successfully' : 'Unlike Successfully';

  return res
    .status(StatusCodes.OK)
    .json(new ApiResponse(message, StatusCodes.OK));
});
