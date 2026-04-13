import mongoose, { Schema } from 'mongoose';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { ENV } from '../util/env.js';

const userSchema = Schema(
  {
    fullName: {
      firstName: {
        type: String,
        required: true,
        minlength: 2,
        maxlength: 50,
        trim: true,
      },
      lastName: {
        type: String,
        minlength: 2,
        maxlength: 50,
        trim: true,
      },
    },
    email: {
      type: String,
      required: true,
      trim: true,
    },
    contactNo: {
      type: String,
      required: true,
    },
    userName: {
      type: String,
      required: true,
      trim: true,
    },
    age: {
      type: Number,
      min: 13,
      max: 100,
    },
    bio: {
      type: String,
      trim: true,
    },
    profileImage: {
      type: String,
    },
    coverImage: {
      type: String,
    },
    profileImage_public_id: {
      type: String,
    },
    coverImage_public_id: {
      type: String,
    },
    refreshToken: {
      type: String,
    },
    password: {
      type: String,
      minlength: 8,
      required: true,
    },
    passwordVersion: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: false,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    role: {
      type: String,
      enum: ['owner', 'user'],
      default: 'user',
    },
    followersCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    followingCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.generateAccessToken = function () {
  return jwt.sign(
    {
      _id: this._id,
      userName: this.userName,
      role: this.role,
      email: this.email,
    },
    ENV.ACCESS_TOKEN_SECRET,
    { expiresIn: ENV.ACCESS_TOKEN_EXPIRY }
  );
};

userSchema.methods.generateRefreshToken = function () {
  return jwt.sign(
    {
      _id: this._id,
      email: this.email,
      passwordVersion: this.passwordVersion,
    },
    ENV.REFRESH_TOKEN_SECRET,
    {
      expiresIn: ENV.REFRESH_TOKEN_EXPIRY,
    }
  );
};

userSchema.methods.comparePassword = async function (password) {
  return bcrypt.compare(password, this.password);
};

userSchema.methods.toSafeObject = function () {
  const user = this.toObject();
  delete user.refreshToken;
  delete user.password;
  delete user.passwordVersion;
  delete user.profileImage_public_id;
  delete user.coverImage_public_id;
  delete user.__v;
  delete user.updatedAt;

  return user;
};

userSchema.index(
  { email: 1 },
  { unique: true, partialFilterExpression: { isActive: true } }
);
userSchema.index(
  { userName: 1 },
  { unique: true, partialFilterExpression: { isActive: true } }
);
userSchema.index(
  { contactNo: 1 },
  { unique: true, partialFilterExpression: { isActive: true } }
);

export const User = new mongoose.model('User', userSchema);
