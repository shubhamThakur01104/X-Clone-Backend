import mongoose, { Schema } from 'mongoose';

const commentSchema = Schema(
  {
    postId: {
      type: Schema.Types.ObjectId,
      ref: 'Post',
      required: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    content: {
      type: String,
      required: true,
      minlength: 0,
    },
    parentCommentId: {
      type: Schema.Types.ObjectId,
      ref: 'Comment',
    },
    commentLikeCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

commentSchema.methods.toSafeObject = function () {
  const comment = this.toObject();

  delete comment.__v;

  return comment;
};

export const Comment = await mongoose.model('Comment', commentSchema);
