import mongoose, { Schema } from 'mongoose';

const followerSchema = Schema(
  {
    follower: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    following: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

followerSchema.index({ follower: 1, following: 1 }, { unique: true });

export const Follower = new mongoose.model('Follower', followerSchema);
