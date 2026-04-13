import mongoose, { Schema } from 'mongoose';

const likeSchema = Schema(
  {
    postId: {
      type: Schema.Types.ObjectId,
      ref: 'Post',
      required: true,
    },
    likedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

likeSchema.index({ postId: 1, likedBy: 1 }, { unique: true });

export const Like = new mongoose.model('Like', likeSchema);
