import mongoose, { Schema } from 'mongoose';

const postSchema = Schema(
  {
    description: {
      type: String,
      required: function () {
        return !this.isRetweet;
      },
      minLength: 10,
    },
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    hashTags: [
      {
        type: String,
      },
    ],
    likeCount: {
      type: Number,
      min: 0,
      default: 0,
    },
    commentCount: {
      type: Number,
      min: 0,
      default: 0,
    },
    retweetCount: {
      type: Number,
      min: 0,
      default: 0,
    },
    media: [
      {
        type: String,
      },
    ],
    media_public_id: [
      {
        type: String,
      },
    ],
    isRetweet: {
      type: Boolean,
      default: false,
    },
    retweetOf: {
      type: Schema.Types.ObjectId,
      ref: 'Post',
    },
  },
  {
    timestamps: true,
  }
);

postSchema.methods.toSafeObject = function () {
  const post = this.toObject();

  delete post.media_public_id;
  delete post.__v;

  return post;
};

postSchema.index({ hashTags: 1 });

export const Post = new mongoose.model('Post', postSchema);
